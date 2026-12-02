import { nativeTheme, systemPreferences } from 'electron'
import type { BrowserWindow } from 'electron'
import { release } from 'node:os'
import type liquidGlassDefault from 'electron-liquid-glass'
import {
	effectiveGlassTint,
	GLASS_CHANNEL,
	GLASS_SYSTEM_TINT_CHANNEL,
	glassOpacityForTint,
} from '@margin/contract/ipc/contract'
import type { GlassMode, GlassTintAmount } from '@margin/contract/ipc/contract'
import { glassTint } from './appearance'

/** Darwin 25 is macOS 26, the first release with NSGlassEffectView. */
const supportsLiquidGlass = () =>
	process.platform === 'darwin' && Number.parseInt(release(), 10) >= 25

/**
 * macOS's glass tint amount, the Liquid Glass slider in System Settings > Appearance (macOS 27):
 * 0 clear to 1 tinted. Unset, and before macOS 27, it reads 0, the clear end. A `-NSGlassTintAmount
 * <x>` launch argument overrides it for this process (the e2e tests use that).
 */
export function readSystemGlassTint(): number {
	if (process.platform !== 'darwin') return 0
	const value = Number(systemPreferences.getUserDefault('NSGlassTintAmount', 'float'))
	// A float default reads back as 0.699999988 for 0.7.
	return Number.isFinite(value) ? Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000 : 0
}

export const resolveGlassOpacity = (preference: GlassTintAmount | undefined) =>
	glassOpacityForTint(effectiveGlassTint(preference, readSystemGlassTint()))

export function resolveGlassMode(enabled: boolean | undefined): GlassMode {
	if (process.platform !== 'darwin' || process.env.MARGIN_GLASS === '0' || enabled === false)
		return 'none'
	if (nativeTheme.prefersReducedTransparency) return 'none'
	return supportsLiquidGlass() ? 'native' : 'vibrancy'
}

const retinters = new Set<() => void>()
export const refreshGlassTint = () => {
	for (const retint of retinters) retint()
}

/**
 * The native tint's glass opacity for a preference. The native view follows the system slider by
 * itself, even with a tint colour set (the probe in docs/plans/design-system.md), so its colour only
 * adds what Margin's value has beyond the system's: Match system keeps the clear end's, and Custom
 * at the system's amount gets exactly that too, so switching between them doesn't darken the chrome.
 * Below the system's amount the native view can't be made lighter. Only the CSS layers use the
 * whole amount.
 */
export const nativeGlassOpacity = (preference: GlassTintAmount | undefined, system: number) =>
	glassOpacityForTint(typeof preference === 'number' ? Math.max(0, preference - system) : 0)

/** AppKit posts this in-process when the glass slider moves (seen in AppKit; see attachGlass). */
const DIFFUSION_CHANGED = 'NSGlassEffectDiffusionDidChangeNotification'
export const RETINT_DELAY_MS = 400

type LiquidGlass = typeof liquidGlassDefault

export function attachGlass(
	window: BrowserWindow,
	initial: GlassMode,
	preference: () => GlassTintAmount | undefined,
): void {
	let systemTint = readSystemGlassTint()
	const nativeTint = () => glassTint(nativeGlassOpacity(preference(), systemTint))
	const send = (channel: string, payload: unknown) => {
		if (!window.isDestroyed() && !window.webContents.isDestroyed())
			window.webContents.send(channel, payload)
	}
	/** The material that actually works; Reduce Transparency hides it without removing it. */
	let material: GlassMode = initial
	let glassModule: LiquidGlass | null = null
	let tinted = ''
	const addGlass = (glass: LiquidGlass) => {
		const tint = nativeTint()
		const id = glass.addView(window.getNativeWindowHandle(), {
			cornerRadius: 0,
			tintColor: tint,
			opaque: false,
		})
		if (id >= 0) tinted = tint
		return id
	}
	// electron-liquid-glass (prebuilt, with no remove or tint API) can only re-add: the new view
	// replaces the old one, which the module keeps in its id map, so each re-add leaks one detached
	// view. So it happens only when the tint colour changes: at most one leaked view per theme switch
	// and per settled Custom value, and, under Custom, per settled system slider move too (the native
	// tint is the preference less the system's amount). Match system never re-adds for the slider.
	let retintTimer: ReturnType<typeof setTimeout> | undefined
	const retint = () => {
		clearTimeout(retintTimer)
		if (!glassModule || window.isDestroyed() || tinted === nativeTint()) return
		try {
			if (addGlass(glassModule) < 0) console.error('Liquid Glass retint failed.')
		} catch (error) {
			console.error('Liquid Glass retint failed.', error)
		}
	}
	const scheduleRetint = () => {
		clearTimeout(retintTimer)
		retintTimer = setTimeout(retint, RETINT_DELAY_MS)
	}
	retinters.add(scheduleRetint)
	const readSystemTint = () => {
		if (window.isDestroyed()) return
		const next = readSystemGlassTint()
		if (next === systemTint) return
		systemTint = next
		send(GLASS_SYSTEM_TINT_CHANNEL, next)
		scheduleRetint()
	}
	const notification =
		process.platform === 'darwin'
			? systemPreferences.subscribeLocalNotification(DIFFUSION_CHANGED, readSystemTint)
			: undefined
	window.on('focus', readSystemTint)
	window.webContents.on('did-finish-load', () => {
		systemTint = readSystemGlassTint()
		send(GLASS_SYSTEM_TINT_CHANNEL, systemTint)
		scheduleRetint()
	})
	const applyVibrancy = () => {
		try {
			window.setVibrancy('sidebar')
			return true
		} catch {
			return false
		}
	}
	if (initial !== 'none')
		window.webContents.once('did-finish-load', () => {
			if (material === 'native') {
				try {
					// eslint-disable-next-line @typescript-eslint/no-require-imports
					const glass = require('electron-liquid-glass') as LiquidGlass
					if (addGlass(glass) < 0) throw new Error('Liquid Glass is unavailable')
					glassModule = glass
					return
				} catch (error) {
					console.error('Liquid Glass failed; falling back to vibrancy.', error)
					material = applyVibrancy() ? 'vibrancy' : 'none'
					send(GLASS_CHANNEL, material)
				}
			} else if (!applyVibrancy()) {
				material = 'none'
				send(GLASS_CHANNEL, material)
			}
		})
	const onThemeChange = () => {
		if (window.isDestroyed()) return
		readSystemTint()
		retint()
		if (initial === 'none') return
		if (nativeTheme.prefersReducedTransparency) {
			if (material === 'vibrancy') window.setVibrancy(null)
			send(GLASS_CHANNEL, 'none')
		} else {
			if (material === 'vibrancy') applyVibrancy()
			send(GLASS_CHANNEL, material)
		}
	}
	nativeTheme.on('updated', onThemeChange)
	window.on('closed', () => {
		clearTimeout(retintTimer)
		retinters.delete(scheduleRetint)
		if (notification !== undefined) systemPreferences.unsubscribeLocalNotification(notification)
		nativeTheme.removeListener('updated', onThemeChange)
	})
}
