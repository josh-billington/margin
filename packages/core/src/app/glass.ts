import { useSyncExternalStore } from 'react'
import {
	effectiveGlassTint,
	glassOpacityForTint,
	parseGlassOpacity,
} from '@margin/contract/ipc/contract'
import type { GlassMode, Preferences, ResolvedAppearance } from '@margin/contract/ipc/contract'
import { usePreferences } from '../lib/preferences'

const URL_FLAG = 'glass'

export interface GlassInputs {
	flag: number | undefined
	launch: number | undefined
	prefs: Pick<Preferences, 'glassTintAmount'> | null
	systemTint: number
	preview: number | undefined
}

export function glassOpacity({ flag, launch, prefs, systemTint, preview }: GlassInputs) {
	if (flag !== undefined) return flag
	if (launch === undefined) return undefined
	if (preview !== undefined) return glassOpacityForTint(preview)
	if (!prefs) return launch
	return glassOpacityForTint(effectiveGlassTint(prefs.glassTintAmount, systemTint))
}

let systemTint = window.margin.glass.systemTint
let preview: number | undefined
const systemTintListeners = new Set<() => void>()
let applyOpacity = () => {}
let glassMode: GlassMode = window.margin.glass.mode
const glassModeListeners = new Set<() => void>()

export function previewGlassTint(tint: number | undefined) {
	preview = tint
	applyOpacity()
}

const subscribeSystemTint = (listener: () => void) => {
	systemTintListeners.add(listener)
	return () => systemTintListeners.delete(listener)
}
export const useSystemGlassTint = () => useSyncExternalStore(subscribeSystemTint, () => systemTint)

const subscribeGlassMode = (listener: () => void) => {
	glassModeListeners.add(listener)
	return () => glassModeListeners.delete(listener)
}
export const useGlassMode = () => useSyncExternalStore(subscribeGlassMode, () => glassMode)

export function syncGlassMode() {
	const root = document.documentElement
	const flag = parseGlassOpacity(new URLSearchParams(window.location.search).get(URL_FLAG))
	let opacity: number | undefined
	const apply = () => {
		root.dataset.glass = opacity !== undefined && opacity >= 1 ? 'none' : glassMode
	}
	applyOpacity = () => {
		const next = glassOpacity({
			flag,
			launch: window.margin.glass.opacity,
			prefs: usePreferences.getState().prefs,
			systemTint,
			preview,
		})
		if (next === opacity) return
		opacity = next
		if (opacity === undefined) root.style.removeProperty('--glass-opacity')
		else root.style.setProperty('--glass-opacity', String(opacity))
		apply()
	}
	applyOpacity()
	apply()
	const unsubscribers = [
		window.margin.glass.onChange((next) => {
			glassMode = next
			for (const listener of glassModeListeners) listener()
			apply()
		}),
		window.margin.glass.onSystemTintChange((next) => {
			systemTint = next
			for (const listener of systemTintListeners) listener()
			applyOpacity()
		}),
		usePreferences.subscribe(applyOpacity),
	]
	return () => {
		for (const unsubscribe of unsubscribers) unsubscribe()
		applyOpacity = () => {}
	}
}

let appearance: ResolvedAppearance = window.margin.appearance.mode
const appearanceListeners = new Set<() => void>()

export function syncAppearance() {
	const apply = (mode: ResolvedAppearance) => {
		appearance = mode
		document.documentElement.dataset.appearance = mode
		for (const listener of appearanceListeners) listener()
	}
	apply(appearance)
	return window.margin.appearance.onChange(apply)
}

const subscribeAppearance = (listener: () => void) => {
	appearanceListeners.add(listener)
	return () => appearanceListeners.delete(listener)
}
export const useAppearance = () => useSyncExternalStore(subscribeAppearance, () => appearance)
