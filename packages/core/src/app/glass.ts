import { useSyncExternalStore } from 'react'
import { effectiveGlassTint, glassOpacityForTint, parseGlassOpacity } from '@shared/ipc/contract'
import type { Preferences, ResolvedAppearance } from '@shared/ipc/contract'
import { usePreferences } from '../lib/preferences'

/**
 * `?glass=0…1` sets the glass opacity for that window, for captures; it wins over everything else.
 * It reaches only the CSS layers (the surfaces and the chrome scrim), not the native tint.
 */
const URL_FLAG = 'glass'

/** What decides the glass opacity in the renderer; see `glassOpacity`. */
export interface GlassInputs {
	/** The `?glass=` flag. */
	flag: number | undefined
	/** Main's value at launch, for the moment before the preferences load. */
	launch: number | undefined
	prefs: Pick<Preferences, 'glassTintAmount'> | null
	/** macOS's tint amount, as main last reported it. */
	systemTint: number
	/** Settings' slider while it is being dragged, before the value is saved. */
	preview: number | undefined
}

/** The glass opacity in effect, or undefined to leave the token's default. */
export function glassOpacity({ flag, launch, prefs, systemTint, preview }: GlassInputs) {
	if (flag !== undefined) return flag
	if (preview !== undefined) return glassOpacityForTint(preview)
	if (!prefs) return launch
	return glassOpacityForTint(effectiveGlassTint(prefs.glassTintAmount, systemTint))
}

let systemTint = window.margin.glass.systemTint
let preview: number | undefined
const systemTintListeners = new Set<() => void>()
let applyOpacity = () => {}

/** Shows a tint amount before it is saved (Settings' slider mid-drag); undefined ends it. */
export function previewGlassTint(tint: number | undefined) {
	preview = tint
	applyOpacity()
}

const subscribeSystemTint = (listener: () => void) => {
	systemTintListeners.add(listener)
	return () => systemTintListeners.delete(listener)
}
/** macOS's glass tint amount (0 clear to 1 tinted), live. */
export const useSystemGlassTint = () => useSyncExternalStore(subscribeSystemTint, () => systemTint)

/**
 * Mirrors the window material onto <html data-glass>, and the glass opacity onto --glass-opacity
 * (@margin/ui's `glassOpacity` token; a host that passes none keeps its default), live as the
 * preference, the system tint or the Settings preview change. CSS makes the title bar and sidebar
 * transparent only for 'native' / 'vibrancy', and the floating surfaces glass unless 'none'.
 * Opacity 1 is solid, so it is 'none' too: the same solid look, with no blur behind.
 */
export function syncGlassMode() {
	const root = document.documentElement
	const flag = parseGlassOpacity(new URLSearchParams(window.location.search).get(URL_FLAG))
	let mode = window.margin.glass.mode
	let opacity: number | undefined
	const apply = () => {
		root.dataset.glass = opacity !== undefined && opacity >= 1 ? 'none' : mode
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
		if (opacity !== undefined) root.style.setProperty('--glass-opacity', String(opacity))
		apply()
	}
	applyOpacity()
	apply()
	const unsubscribers = [
		window.margin.glass.onChange((next) => {
			mode = next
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

/** Mirrors the resolved appearance (preference + system, decided in main) onto <html data-appearance>. */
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
