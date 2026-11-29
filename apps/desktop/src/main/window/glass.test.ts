import { afterEach, expect, it, vi } from 'vitest'
import { GLASS_SYSTEM_TINT_CHANNEL } from '@shared/ipc/contract'

const fake = vi.hoisted(() => ({
	tint: 0 as unknown,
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
		shouldUseDarkColors: true,
		on: (_name: string, listener: () => void) => fake.theme.add(listener),
		removeListener: (_name: string, listener: () => void) => fake.theme.delete(listener),
	},
}))

function fakeWindow() {
	const events = new Map<string, () => void>()
	const send = vi.fn()
	const window = {
		on: (name: string, listener: () => void) => events.set(name, listener),
		isDestroyed: () => false,
		webContents: { send, isDestroyed: () => false, once: vi.fn() },
	}
	return { window: window as never, events, send }
}
const darwin = process.platform === 'darwin'
afterEach(() => {
	fake.tint = 0
})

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
