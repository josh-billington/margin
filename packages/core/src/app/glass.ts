import { useSyncExternalStore } from 'react'
import { effectiveGlassTint, glassOpacityForTint, parseGlassOpacity } from '@shared/ipc/contract'
import type { GlassMode, Preferences, ResolvedAppearance } from '@shared/ipc/contract'
import { glassMediaUnknown } from '@margin/ui'
import { usePreferences } from '../lib/preferences'

/**
 * `?glass=0…1` sets the glass opacity for that window, for captures; it wins over everything else.
 * It reaches only the CSS layers (the surfaces and the chrome scrim): main's native tint keeps
 * following the preference, less the system's amount under Custom (`nativeTint` in the desktop's
 * window/glass.ts).
 */
const URL_FLAG = 'glass'

/** What decides the glass opacity in the renderer; see `glassOpacity`. */
export interface GlassInputs {
	/** The `?glass=` flag. */
	flag: number | undefined
	/**
	 * Main's value at launch, for the moment before the preferences load. A host that passes none
	 * (the iPad) has no glass tint: the preference doesn't apply there.
	 */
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

const subscribeGlassMode = (listener: () => void) => {
	glassModeListeners.add(listener)
	return () => glassModeListeners.delete(listener)
}
/**
 * The window material showing now, live ('none' under Reduce Transparency too); not the saved
 * `liquidGlass`, which applies at the next launch.
 */
export const useGlassMode = () => useSyncExternalStore(subscribeGlassMode, () => glassMode)

/**
 * Mirrors the window material onto <html data-glass>, and the glass opacity onto --glass-opacity
 * (@margin/ui's `glassOpacity` token), live as the preference, the system tint or the Settings
 * preview change. A host with no launch opacity, and no `?glass=` flag, never gets the property, so
 * it keeps the token's default. CSS makes the title bar and sidebar transparent only for 'native' /
 * 'vibrancy', and the floating surfaces glass unless 'none'.
 * Opacity 1 is solid, so it is 'none' too: the same solid look, with no blur behind.
 */
export function syncGlassMode() {
	const root = document.documentElement
	// Safari and Firefox don't know the media feature, so the glass styles' query never matches there.
	if (
		!window.matchMedia('(prefers-reduced-transparency), (not (prefers-reduced-transparency))')
			.matches
	)
		root.setAttribute(glassMediaUnknown, 'unknown')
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
