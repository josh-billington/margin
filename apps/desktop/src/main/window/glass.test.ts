import { createRequire } from 'node:module'
import { afterEach, expect, it, vi } from 'vitest'
import { GLASS_SYSTEM_TINT_CHANNEL } from '@shared/ipc/contract'
import type { GlassTintAmount } from '@shared/ipc/contract'

const fake = vi.hoisted(() => ({
	tint: 0 as unknown,
	dark: true,
	notifications: new Map<number, () => void>(),
	theme: new Set<() => void>(),
}))
vi.mock('electron', () => ({
	systemPreferences: {
		getUserDefault: (key: string, type: string) =>
			key === 'NSGlassTintAmount' && type === 'float' ? fake.tint : undefined,
		subscribeLocalNotification: (name: string, callback: () => void) => {
			expect(name).toBe('NSGlassEffectDiffusionDidChangeNotification')
			const id = fake.notifications.size + 1
			fake.notifications.set(id, callback)
			return id
		},
		unsubscribeLocalNotification: (id: number) => fake.notifications.delete(id),
	},
	nativeTheme: {
		prefersReducedTransparency: false,
		get shouldUseDarkColors() {
			return fake.dark
		},
		on: (_name: string, listener: () => void) => fake.theme.add(listener),
		removeListener: (_name: string, listener: () => void) => fake.theme.delete(listener),
	},
}))

function fakeWindow() {
	const events = new Map<string, () => void>()
	const loads: (() => void)[] = []
	const send = vi.fn()
	const window = {
		on: (name: string, listener: () => void) => events.set(name, listener),
		isDestroyed: () => false,
		getNativeWindowHandle: () => Buffer.alloc(8),
		webContents: {
			send,
			isDestroyed: () => false,
			on: (name: string, listener: () => void) =>
				name === 'did-finish-load' && loads.push(listener),
			once: (name: string, listener: () => void) =>
				name === 'did-finish-load' && loads.push(listener),
		},
	}
	const load = () => {
		for (const listener of loads) listener()
	}
	return { window: window as never, events, send, load }
}
const darwin = process.platform === 'darwin'
afterEach(() => {
	fake.tint = 0
	fake.dark = true
	vi.useRealTimers()
})

/** Stands in for electron-liquid-glass, which glass.ts requires lazily; records each view added. */
const liquidGlass = {
	addView: vi.fn<(handle: Buffer, options: { tintColor: string }) => number>(() => 1),
}
const nodeRequire = createRequire(import.meta.url)
const liquidGlassPath = nodeRequire.resolve('electron-liquid-glass')
nodeRequire.cache[liquidGlassPath] = { exports: liquidGlass } as never
const tints = () => liquidGlass.addView.mock.calls.map(([, options]) => options.tintColor)

it.runIf(darwin)(
	'reads macOS’s tint amount, rounded and clamped, and 0 when unreadable',
	async () => {
		const { readSystemGlassTint } = await import('./glass')
		for (const [stored, read] of [
			[0.699999988079071, 0.7],
			[0, 0],
			[1, 1],
			[3, 1],
			[-1, 0],
			[undefined, 0],
			[Number.NaN, 0],
		] as const) {
			fake.tint = stored
			expect(readSystemGlassTint()).toBe(read)
		}
	},
)

it.runIf(darwin)(
	'tells the renderer when the system tint changes: on AppKit’s notice, on focus and on a theme change',
	async () => {
		const { attachGlass, resolveGlassOpacity } = await import('./glass')
		fake.tint = 0
		expect(resolveGlassOpacity(undefined)).toBe(0.15)
		expect(resolveGlassOpacity(1)).toBe(0.75)
		const { window, events, send } = fakeWindow()
		attachGlass(window, 'none', () => 'system')
		const sent = () => send.mock.calls.filter(([channel]) => channel === GLASS_SYSTEM_TINT_CHANNEL)
		fake.tint = 0.5
		for (const notify of fake.notifications.values()) notify()
		expect(sent()).toEqual([[GLASS_SYSTEM_TINT_CHANNEL, 0.5]])
		// Unchanged: nothing more is sent.
		events.get('focus')?.()
		expect(sent()).toHaveLength(1)
		fake.tint = 1
		events.get('focus')?.()
		fake.tint = 0.25
		for (const listener of fake.theme) listener()
		expect(sent().map(([, tint]) => tint)).toEqual([0.5, 1, 0.25])
		events.get('closed')?.()
		expect(fake.notifications.size).toBe(0)
		expect(fake.theme.size).toBe(0)
	},
)

it.runIf(darwin)(
	'sends the current system tint on every load, so a change before the renderer listens isn’t lost',
	async () => {
		const { attachGlass } = await import('./glass')
		const { window, events, send, load } = fakeWindow()
		attachGlass(window, 'none', () => 'system')
		const sent = () => send.mock.calls.filter(([channel]) => channel === GLASS_SYSTEM_TINT_CHANNEL)
		// Changed after the window opened, before the renderer subscribed: main's notice of it, if any,
		// went nowhere.
		fake.tint = 0.4
		load()
		expect(sent()).toEqual([[GLASS_SYSTEM_TINT_CHANNEL, 0.4]])
		// A reload gets it again, unchanged.
		load()
		expect(sent()).toEqual([
			[GLASS_SYSTEM_TINT_CHANNEL, 0.4],
			[GLASS_SYSTEM_TINT_CHANNEL, 0.4],
		])
		events.get('closed')?.()
	},
)

it.runIf(darwin)(
	'Match system never re-tints the native view for the system slider, only for a theme change',
	async () => {
		vi.useFakeTimers()
		liquidGlass.addView.mockClear()
		const { attachGlass, refreshGlassTint } = await import('./glass')
		const { window, events, load } = fakeWindow()
		attachGlass(window, 'native', () => 'system')
		load()
		// The clear end's tint: chromeGlassAlpha(0.15) = 0.66, 0xa8.
		expect(tints()).toEqual(['#141115a8'])
		for (const tint of [0.3, 0.7, 1]) {
			fake.tint = tint
			for (const notify of fake.notifications.values()) notify()
			events.get('focus')?.()
		}
		refreshGlassTint()
		vi.advanceTimersByTime(1000)
		expect(tints()).toHaveLength(1)
		fake.dark = false
		for (const listener of fake.theme) listener()
		expect(tints()).toEqual(['#141115a8', '#f7f4f0a8'])
		// An unchanged theme (Reduce Transparency, say) adds nothing.
		for (const listener of fake.theme) listener()
		expect(tints()).toHaveLength(2)
		events.get('closed')?.()
	},
)

it.runIf(darwin)(
	'Custom re-tints once its commits settle, and not when the tint is unchanged',
	async () => {
		vi.useFakeTimers()
		liquidGlass.addView.mockClear()
		const { attachGlass, refreshGlassTint, RETINT_DELAY_MS } = await import('./glass')
		let preference: GlassTintAmount = 0
		const { window, events, load } = fakeWindow()
		attachGlass(window, 'native', () => preference)
		load()
		expect(tints()).toEqual(['#141115a8'])
		// A run of commits (arrow keys) re-tints once, after the last.
		for (const value of [0.25, 0.5, 0.75, 1]) {
			preference = value
			refreshGlassTint()
			vi.advanceTimersByTime(RETINT_DELAY_MS - 1)
		}
		expect(tints()).toHaveLength(1)
		vi.advanceTimersByTime(1)
		// Opacity 0.75: alpha 0.6 + 0.4 × 0.75 = 0.9, 0xe6.
		expect(tints()).toEqual(['#141115a8', '#141115e6'])
		// The system slider moving changes Custom's native tint, which only adds the excess over it:
		// opacity 0.15 + 0.6 × 0.8 = 0.63, alpha 0.6 + 0.4 × 0.63 = 0.852, 0xd9.
		fake.tint = 0.2
		events.get('focus')?.()
		vi.advanceTimersByTime(RETINT_DELAY_MS)
		expect(tints()).toEqual(['#141115a8', '#141115e6', '#141115d9'])
		// Back to Match system: the clear end's tint again; then the same value twice adds nothing.
		preference = 'system'
		refreshGlassTint()
		vi.advanceTimersByTime(RETINT_DELAY_MS)
		expect(tints()).toEqual(['#141115a8', '#141115e6', '#141115d9', '#141115a8'])
		preference = 0
		refreshGlassTint()
		vi.advanceTimersByTime(RETINT_DELAY_MS)
		expect(tints()).toHaveLength(4)
		events.get('closed')?.()
	},
)

it.runIf(darwin)(
	'Custom at the system’s amount has the native tint Match system has, and never goes below it',
	async () => {
		const { nativeGlassOpacity } = await import('./glass')
		for (const system of [0, 0.3, 0.7, 1]) {
			expect(nativeGlassOpacity(system, system)).toBe(nativeGlassOpacity('system', system))
			expect(nativeGlassOpacity(system / 2, system)).toBe(nativeGlassOpacity('system', system))
		}
		expect(nativeGlassOpacity(0.5, 0)).toBe(0.45)
		expect(nativeGlassOpacity(1, 0.4)).toBe(0.51)
	},
)

it.runIf(darwin)('a failed add is not recorded, so a later retint tries again', async () => {
	vi.useFakeTimers()
	liquidGlass.addView.mockClear()
	liquidGlass.addView.mockReturnValueOnce(1).mockReturnValueOnce(-1)
	const { attachGlass, refreshGlassTint, RETINT_DELAY_MS } = await import('./glass')
	let preference: GlassTintAmount = 0
	const { window, events, load } = fakeWindow()
	attachGlass(window, 'native', () => preference)
	load()
	preference = 0.5
	refreshGlassTint()
	vi.advanceTimersByTime(RETINT_DELAY_MS)
	expect(tints()).toHaveLength(2)
	// The second add failed, so the same tint is tried again.
	refreshGlassTint()
	vi.advanceTimersByTime(RETINT_DELAY_MS)
	expect(tints()).toHaveLength(3)
	refreshGlassTint()
	vi.advanceTimersByTime(RETINT_DELAY_MS)
	expect(tints()).toHaveLength(3)
	events.get('closed')?.()
})
