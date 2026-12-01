import { nativeTheme } from 'electron'
import { chromeGlassAlpha } from '@shared/ipc/contract'
import type { Appearance } from '@shared/ipc/contract'

/** Opaque window colors, matching --canvas-bg in @margin/ui's tokens.ts. */
const WINDOW_BACKGROUND = { dark: '#141115', light: '#f7f4f0' }
/** Native Liquid Glass tint hue, matching --glass-scrim's (--canvas-bg). */
const GLASS_TINT = { dark: '#141115', light: '#f7f4f0' }

export type ResolvedAppearance = 'light' | 'dark'

/** Makes system materials and prefers-color-scheme follow the preference; 'system' tracks macOS. */
export function applyAppearance(preference: Appearance | undefined) {
	nativeTheme.themeSource = preference ?? 'system'
}
export const resolvedAppearance = (): ResolvedAppearance =>
	nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
export const windowBackground = () => WINDOW_BACKGROUND[resolvedAppearance()]
/** The native tint (RRGGBBAA) at a glass opacity: as thin as the scrim over it, from the same value. */
export const glassTint = (opacity: number) => {
	const alpha = Math.round(chromeGlassAlpha(opacity) * 255)
	return `${GLASS_TINT[resolvedAppearance()]}${alpha.toString(16).padStart(2, '0')}`
}
