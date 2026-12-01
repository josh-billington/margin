// @vitest-environment happy-dom
import { act, createElement } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GlassMode, Preferences } from '@shared/ipc/contract'
import type { SliderProps } from '@margin/ui'
import type * as PreferencesModule from '../lib/preferences'

// Settings with its controls stubbed: the Tint slider's handlers are called directly, as Radix would.
const host = vi.hoisted(() => ({
	prefs: null as Preferences | null,
	update: vi.fn(),
	preview: vi.fn(),
	mode: 'native' as GlassMode,
	slider: null as SliderProps | null,
	selects: [] as { disabled?: boolean }[],
}))
vi.mock('../lib/platform', () => ({ platform: { kind: 'mac' } }))
vi.mock('./glass', () => ({
	previewGlassTint: host.preview,
	useGlassMode: () => host.mode,
	useSystemGlassTint: () => 0.4,
}))
vi.mock('../lib/preferences', async (original) => ({
	...(await original<typeof PreferencesModule>()),
	usePreferences: (select: (state: { prefs: Preferences | null }) => unknown) =>
		select({ prefs: host.prefs }),
	usePrefs: () => ({ prefs: host.prefs, update: host.update }),
}))
vi.mock('@margin/ui', () => {
	const pass = ({ children }: { children?: ReactNode }) => children ?? null
	return {
		Dialog: ({ open, children }: { open: boolean; children: ReactNode }) =>
			open ? children : null,
		DialogActions: pass,
		DialogClose: pass,
		Button: pass,
		CheckRow: () => null,
		Select: (props: { disabled?: boolean }) => {
			host.selects.push(props)
			return null
		},
		Slider: (props: SliderProps) => {
			host.slider = props
			return null
		},
	}
})

const stored: Preferences = {
	defaultTranslation: 'kjv',
	oldTestamentTranslation: 'kjv',
	defaultNoteFont: 'handwritten',
	displayNotesInPlainFont: false,
	glassTintAmount: 0.2,
}
let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
	vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
	vi.useFakeTimers()
	host.prefs = stored
	host.mode = 'native'
	host.slider = null
	host.update.mockReset()
	host.preview.mockReset()
	container = document.createElement('div')
	document.body.append(container)
	root = createRoot(container)
})
afterEach(async () => {
	await act(() => root.unmount())
	container.remove()
	vi.useRealTimers()
	vi.unstubAllGlobals()
})

async function render(open: boolean) {
	const { SettingsDialog } = await import('./SettingsDialog')
	host.selects = []
	await act(() => root.render(createElement(SettingsDialog, { open, onOpenChange: () => {} })))
}
const slider = () => {
	if (!host.slider) throw new Error('No Tint slider')
	return host.slider
}

it('shows each Tint commit at once and saves once the commits pause', async () => {
	const { TINT_SAVE_DELAY_MS } = await import('./SettingsDialog')
	await render(true)
	for (const value of [0.25, 0.3, 0.35]) {
		await act(() => slider().onCommit?.(value))
		expect(host.preview).toHaveBeenLastCalledWith(value)
		expect(slider().value).toBe(value)
		await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS - 1))
	}
	expect(host.update).not.toHaveBeenCalled()
	await act(() => vi.advanceTimersByTime(1))
	expect(host.update.mock.calls).toEqual([[{ glassTintAmount: 0.35 }]])
})

it('does not cut off a drag that starts within the delay of a commit', async () => {
	const { TINT_SAVE_DELAY_MS } = await import('./SettingsDialog')
	await render(true)
	await act(() => slider().onCommit?.(0.5))
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS - 100))
	await act(() => slider().onChange(0.7))
	// The old save would fire mid-drag and snap the thumb back to 0.5.
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS))
	expect(host.update).not.toHaveBeenCalled()
	expect(slider().value).toBe(0.7)
	await act(() => slider().onCommit?.(0.7))
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS))
	expect(host.update.mock.calls).toEqual([[{ glassTintAmount: 0.7 }]])
})

it('still saves a tint when a second drag ends back on it, at the latest on close', async () => {
	const { TINT_SAVE_DELAY_MS } = await import('./SettingsDialog')
	await render(true)
	await act(() => slider().onCommit?.(0.5))
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS - 100))
	// Grab again, move away and back, release: Radix reports no commit.
	await act(() => slider().onChange(0.6))
	await act(() => slider().onChange(0.5))
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS))
	expect(host.update).not.toHaveBeenCalled()
	await render(false)
	expect(host.update.mock.calls).toEqual([[{ glassTintAmount: 0.5 }]])
})

it('saves keyboard steps, which Radix commits before it changes', async () => {
	const { TINT_SAVE_DELAY_MS } = await import('./SettingsDialog')
	await render(true)
	await act(() => {
		slider().onCommit?.(0.25)
		slider().onChange(0.25)
	})
	await act(() => vi.advanceTimersByTime(TINT_SAVE_DELAY_MS))
	expect(host.update.mock.calls).toEqual([[{ glassTintAmount: 0.25 }]])
})

it('saves a waiting tint when Settings closes, and drops the draft and the preview', async () => {
	await render(true)
	await act(() => slider().onCommit?.(0.6))
	host.preview.mockClear()
	await render(false)
	expect(host.update.mock.calls).toEqual([[{ glassTintAmount: 0.6 }]])
	expect(host.preview).toHaveBeenCalledWith(undefined)
	await act(() => vi.runAllTimers())
	expect(host.update).toHaveBeenCalledTimes(1)
})

it('drops a drag’s preview on close even when the drag committed nothing', async () => {
	await render(true)
	// A drag that ends on its start value: Radix reports no commit.
	await act(() => slider().onChange(0.9))
	expect(slider().value).toBe(0.9)
	host.preview.mockClear()
	await render(false)
	expect(host.preview).toHaveBeenCalledWith(undefined)
	expect(host.update).not.toHaveBeenCalled()
	await render(true)
	expect(slider().value).toBe(0.2)
})

it('follows the glass showing now, not the saved preference', async () => {
	host.prefs = { ...stored, liquidGlass: false }
	await render(true)
	expect(slider().disabled).toBe(false)
	expect(host.selects.at(-1)?.disabled).toBe(false)
	host.prefs = { ...stored }
	host.mode = 'none'
	await render(true)
	expect(slider().disabled).toBe(true)
	expect(host.selects.at(-1)?.disabled).toBe(true)
})
