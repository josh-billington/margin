import { nativeTheme, systemPreferences } from 'electron'
import type { BrowserWindow } from 'electron'
import { release } from 'node:os'
import type liquidGlassDefault from 'electron-liquid-glass'
import {
	effectiveGlassTint,
	GLASS_CHANNEL,
	GLASS_SYSTEM_TINT_CHANNEL,
	glassOpacityForTint,
} from '@shared/ipc/contract'
import type { GlassMode, GlassTintAmount } from '@shared/ipc/contract'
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

/** The glass opacity a window opens with: the preference, or the system's tint when it follows it. */
export const resolveGlassOpacity = (preference: GlassTintAmount | undefined) =>
	glassOpacityForTint(effectiveGlassTint(preference, readSystemGlassTint()))

/**
 * The window material to start with. `enabled` is the persisted preference; MARGIN_GLASS=0 always wins.
 * With 'none' the window is opaque and the chrome is solid.
 */
export function resolveGlassMode(enabled: boolean | undefined): GlassMode {
	if (process.platform !== 'darwin' || process.env.MARGIN_GLASS === '0' || enabled === false)
		return 'none'
	if (nativeTheme.prefersReducedTransparency) return 'none'
	return supportsLiquidGlass() ? 'native' : 'vibrancy'
}

/** Each open window's re-tint for a changed preference. */
const retinters = new Set<() => void>()
/** The glass tint preference changed: every window re-tints (the renderer follows its own store). */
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
/**
 * A Custom tint is re-applied to the native view once its commits settle (Settings saves a slider's
 * run of values, a drag's end or each arrow key, after its own delay).
 */
export const RETINT_DELAY_MS = 400

type LiquidGlass = typeof liquidGlassDefault

/**
 * Native Liquid Glass (macOS 26) behind the title bar and sidebar, or Electron's public vibrancy
 * before that. The glass view fills the whole window; only the transparent chrome in the renderer
 * lets it show, while the canvas stays opaque. Any failure degrades to solid chrome.
 *
 * It also follows the glass tint: macOS's amount, read again when AppKit reports a change, when the
 * window takes focus (System Settings had it while the slider moved) and when the system theme
 * changes, and sent to the renderer, again on every load so a change before the renderer listens
 * still reaches it; and the preference (`refreshGlassTint`). The native view's tint alpha comes from
 * `nativeGlassOpacity`, so only a theme change or a settled Custom value (or system amount) re-tints it.
 */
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
	/** The tint the native view has, so an unchanged one isn't re-added. */
	let tinted = ''
	const addGlass = (glass: LiquidGlass) => {
		const tint = nativeTint()
		const id = glass.addView(window.getNativeWindowHandle(), {
			cornerRadius: 0,
			tintColor: tint,
			opaque: false,
		})
		// Only a view that was added counts, or a failed add would stop every later retint.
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
		// A Custom native tint is relative to it (a no-op under Match system, whose colour is fixed).
		scheduleRetint()
	}
	const notification =
		process.platform === 'darwin'
			? systemPreferences.subscribeLocalNotification(DIFFUSION_CHANGED, readSystemTint)
			: undefined
	window.on('focus', readSystemTint)
	// The renderer listens once its script runs, so a change between the launch argument and then
	// would be lost: every load (reloads too) gets the current amount, changed or not.
	window.webContents.on('did-finish-load', () => {
		systemTint = readSystemGlassTint()
		send(GLASS_SYSTEM_TINT_CHANNEL, systemTint)
		// A reload may follow a system change nobody was told of, which leaves a Custom native tint
		// stale. On first load addGlass runs first (it is the later listener), so this is a no-op then.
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
					// Optional native module, loaded lazily so a load failure cannot break startup.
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
		// The tint's hue follows the appearance: re-tint at once.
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
