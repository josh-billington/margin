// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GLASS_OPACITY_DEFAULT, GLASS_OPACITY_TINTED } from '@shared/ipc/contract'
import type { GlassMode, Preferences } from '@shared/ipc/contract'

vi.mock('@margin/ui/toast', () => ({ toast: { error: vi.fn() } }))

const stored: Preferences = {
	defaultTranslation: 'kjv',
	oldTestamentTranslation: 'kjv',
	defaultNoteFont: 'handwritten',
	displayNotesInPlainFont: false,
}

/** A host like the desktop preload: main's launch values, and its two glass channels. */
function stubHost({ opacity, systemTint }: { opacity?: number; systemTint: number }) {
	const mode = new Set<(mode: GlassMode) => void>()
	const tint = new Set<(tint: number) => void>()
	const subscribe =
		<T>(listeners: Set<(value: T) => void>) =>
		(listener: (value: T) => void) => {
			listeners.add(listener)
			return () => void listeners.delete(listener)
		}
	vi.stubGlobal('margin', {
		glass: {
			mode: 'native',
			opacity,
			onChange: subscribe(mode),
			systemTint,
			onSystemTintChange: subscribe(tint),
		},
		appearance: { mode: 'dark', onChange: () => () => {} },
	})
	return {
		setMode: (next: GlassMode) => mode.forEach((listener) => listener(next)),
		setSystemTint: (next: number) => tint.forEach((listener) => listener(next)),
	}
}
const opacity = () => document.documentElement.style.getPropertyValue('--glass-opacity')
const glassData = () => document.documentElement.dataset.glass

beforeEach(() => vi.resetModules())
afterEach(() => {
	vi.unstubAllGlobals()
	document.documentElement.removeAttribute('style')
	window.history.replaceState(null, '', '/')
})

it('picks the flag, then the Settings preview, then the preference against the system tint', async () => {
	stubHost({ systemTint: 0 })
	const { glassOpacity } = await import('./glass')
	const base = { flag: undefined, launch: 0.3, prefs: null, systemTint: 1, preview: undefined }
	expect(glassOpacity(base)).toBe(0.3)
	expect(glassOpacity({ ...base, prefs: {} })).toBe(GLASS_OPACITY_TINTED)
	expect(glassOpacity({ ...base, prefs: { glassTintAmount: 'system' } })).toBe(GLASS_OPACITY_TINTED)
	expect(glassOpacity({ ...base, prefs: { glassTintAmount: 0 } })).toBe(GLASS_OPACITY_DEFAULT)
	expect(glassOpacity({ ...base, prefs: { glassTintAmount: 0 }, preview: 0.5 })).toBe(0.45)
	expect(glassOpacity({ ...base, prefs: { glassTintAmount: 0 }, flag: 1 })).toBe(1)
})

it('follows main at launch, then the preference store, the system tint and the preview, live', async () => {
	const host = stubHost({ opacity: 0.3, systemTint: 0.5 })
	const { previewGlassTint, syncGlassMode } = await import('./glass')
	const { usePreferences } = await import('../lib/preferences')
	const stop = syncGlassMode()
	try {
		// Before the preferences load: what main resolved at launch.
		expect(opacity()).toBe('0.3')
		expect(glassData()).toBe('native')
		usePreferences.setState({ prefs: stored })
		expect(opacity()).toBe('0.45')
		host.setSystemTint(1)
		expect(opacity()).toBe(String(GLASS_OPACITY_TINTED))
		usePreferences.setState({ prefs: { ...stored, glassTintAmount: 0 } })
		expect(opacity()).toBe(String(GLASS_OPACITY_DEFAULT))
		// Margin's own value ignores the system.
		host.setSystemTint(0.5)
		expect(opacity()).toBe(String(GLASS_OPACITY_DEFAULT))
		previewGlassTint(1)
		expect(opacity()).toBe(String(GLASS_OPACITY_TINTED))
		previewGlassTint(undefined)
		expect(opacity()).toBe(String(GLASS_OPACITY_DEFAULT))
		host.setMode('none')
		expect(glassData()).toBe('none')
	} finally {
		stop()
	}
})

it('keeps the capture flag over every live change, and 1 is glass off', async () => {
	window.history.replaceState(null, '', '/?glass=1')
	const host = stubHost({ opacity: 0.3, systemTint: 0 })
	const { syncGlassMode } = await import('./glass')
	const { usePreferences } = await import('../lib/preferences')
	const stop = syncGlassMode()
	try {
		expect(opacity()).toBe('1')
		expect(glassData()).toBe('none')
		usePreferences.setState({ prefs: { ...stored, glassTintAmount: 0.5 } })
		host.setSystemTint(1)
		host.setMode('vibrancy')
		expect(opacity()).toBe('1')
		expect(glassData()).toBe('none')
	} finally {
		stop()
	}
})

it('leaves the token’s default on a host with no tint, whatever the preference says', async () => {
	stubHost({ systemTint: 0 })
	const { glassOpacity, previewGlassTint, syncGlassMode } = await import('./glass')
	const { usePreferences } = await import('../lib/preferences')
	const base = { flag: undefined, launch: undefined, systemTint: 1, preview: undefined }
	expect(glassOpacity({ ...base, prefs: { glassTintAmount: 1 } })).toBeUndefined()
	expect(glassOpacity({ ...base, prefs: null, flag: 0.5 })).toBe(0.5)
	const stop = syncGlassMode()
	try {
		usePreferences.setState({ prefs: { ...stored, glassTintAmount: 1 } })
		previewGlassTint(1)
		expect(opacity()).toBe('')
		previewGlassTint(undefined)
	} finally {
		stop()
	}
})
