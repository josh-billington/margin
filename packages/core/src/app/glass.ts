import { useSyncExternalStore } from 'react'
import { parseGlassOpacity } from '@shared/ipc/contract'
import type { GlassMode, ResolvedAppearance } from '@shared/ipc/contract'

/**
 * `?glass=0…1` sets the glass opacity for that window, for captures; it wins over main's value. It
 * reaches only the CSS layers (the surfaces and the chrome scrim): the native tint is main's, from
 * MARGIN_GLASS_OPACITY, so a capture sets both (the e2e harness does).
 */
const URL_FLAG = 'glass'

/**
 * Mirrors the window material onto <html data-glass>, and the glass opacity onto --glass-opacity
 * (@margin/ui's `glassOpacity` token; a host that passes none keeps its default). CSS makes the
 * title bar and sidebar transparent only for 'native' / 'vibrancy', and the floating surfaces glass
 * unless 'none'. Opacity 1 is solid, so it is 'none' too: the same solid look, with no blur behind.
 */
export function syncGlassMode() {
	const root = document.documentElement
	const opacity =
		parseGlassOpacity(new URLSearchParams(window.location.search).get(URL_FLAG)) ??
		window.margin.glass.opacity
	if (opacity !== undefined) root.style.setProperty('--glass-opacity', String(opacity))
	const apply = (mode: GlassMode) => {
		root.dataset.glass = opacity !== undefined && opacity >= 1 ? 'none' : mode
	}
	apply(window.margin.glass.mode)
	return window.margin.glass.onChange(apply)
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
