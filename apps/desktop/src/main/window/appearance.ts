import { nativeTheme } from 'electron'
import { chromeGlassAlpha } from '@margin/contract/ipc/contract'
import type { Appearance } from '@margin/contract/ipc/contract'

const WINDOW_BACKGROUND = { dark: '#141115', light: '#f7f4f0' }
const GLASS_TINT = { dark: '#141115', light: '#f7f4f0' }

export type ResolvedAppearance = 'light' | 'dark'

export function applyAppearance(preference: Appearance | undefined) {
	nativeTheme.themeSource = preference ?? 'system'
}
export const resolvedAppearance = (): ResolvedAppearance =>
	nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
export const windowBackground = () => WINDOW_BACKGROUND[resolvedAppearance()]
export const glassTint = (opacity: number) => {
	const alpha = Math.round(chromeGlassAlpha(opacity) * 255)
	return `${GLASS_TINT[resolvedAppearance()]}${alpha.toString(16).padStart(2, '0')}`
}
