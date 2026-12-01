// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { toast } from '@margin/ui/toast'
import type { Preferences } from '@shared/ipc/contract'
import type { NoteFontChoice } from './preferences'

vi.mock('@margin/ui/toast', () => ({ toast: { error: vi.fn() } }))

const stored: Preferences = {
	defaultTranslation: 'kjv',
	oldTestamentTranslation: 'kjv',
	defaultNoteFont: 'handwritten',
	displayNotesInPlainFont: false,
}
/** A fresh module each test: the store and its load promise are module state. */
const fresh = () => import('./preferences')
beforeEach(() => vi.resetModules())
afterEach(() => {
	vi.unstubAllGlobals()
	vi.clearAllMocks()
})
const stubPrefs = (prefs: Record<string, unknown>) => vi.stubGlobal('window', { margin: { prefs } })

it('reads every stored combination of the two note preferences as one choice', async () => {
	const { noteFontChoice } = await fresh()
	const read = (defaultNoteFont: 'handwritten' | 'plain', displayNotesInPlainFont: boolean) =>
		noteFontChoice({ defaultNoteFont, displayNotesInPlainFont })
	expect(read('handwritten', false)).toBe('handwritten')
	expect(read('plain', false)).toBe('system-new')
	expect(read('plain', true)).toBe('system-all')
	expect(read('handwritten', true)).toBe('system-all')
})

it('writes each choice so it reads back the same', async () => {
	const { noteFontChoice, noteFontPreferences } = await fresh()
	for (const choice of ['handwritten', 'system-new', 'system-all'] as NoteFontChoice[])
		for (const from of [
			{ defaultNoteFont: 'handwritten', displayNotesInPlainFont: false },
			{ defaultNoteFont: 'plain', displayNotesInPlainFont: true },
		] as const)
			expect(noteFontChoice({ ...from, ...noteFontPreferences(choice) })).toBe(choice)
})

it('retries preferences on a later mount after a rejected load', async () => {
	const { usePrefs } = await fresh()
	const get = vi
		.fn()
		.mockRejectedValueOnce(new Error('Disconnected'))
		.mockResolvedValueOnce({ ok: true, data: { ...stored, defaultNoteFont: 'plain' } })
	stubPrefs({ get })
	vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
	const container = document.createElement('div')
	const root = createRoot(container)
	function Preferences() {
		return usePrefs().prefs?.defaultNoteFont ?? 'Loading'
	}
	try {
		await act(async () => root.render(createElement(Preferences, { key: 'first' })))
		expect(toast.error).toHaveBeenCalledWith('Margin couldn’t load your settings. Try again.')
		await act(async () => root.render(createElement(Preferences, { key: 'retry' })))
		expect(get).toHaveBeenCalledTimes(2)
		expect(container.textContent).toBe('plain')
	} finally {
		await act(() => root.unmount())
	}
})

it('reads the preferences once however many callers ask', async () => {
	const { loadPreferences } = await fresh()
	const get = vi.fn().mockResolvedValue({ ok: true, data: stored })
	stubPrefs({ get })
	await Promise.all([loadPreferences(), loadPreferences()])
	await loadPreferences()
	expect(get).toHaveBeenCalledTimes(1)
})

it('shares a saved change with every reader, note and app preferences alike', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	let saved = stored
	const set = vi.fn((patch: Partial<Preferences>) =>
		Promise.resolve({ ok: true, data: (saved = { ...saved, ...patch }) }),
	)
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }), set })
	await loadPreferences()
	await updatePreferences({ defaultNoteFont: 'plain' })
	await updatePreferences({ defaultTranslation: 'web' })
	expect(usePreferences.getState().prefs).toMatchObject({
		defaultNoteFont: 'plain',
		defaultTranslation: 'web',
	})
})

it('shows a change before the main process answers', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	let answer: (value: unknown) => void = () => {}
	const set = vi.fn(() => new Promise((resolve) => (answer = resolve)))
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }), set })
	await loadPreferences()
	const saving = updatePreferences({ highlightColor: 'rose' })
	expect(usePreferences.getState().prefs?.highlightColor).toBe('rose')
	answer({ ok: true, data: { ...stored, highlightColor: 'rose' } })
	await expect(saving).resolves.toBe(true)
})

it('puts back what a failed save changed, without reading again', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	const get = vi.fn().mockResolvedValue({ ok: true, data: { ...stored, appearance: 'light' } })
	stubPrefs({ get, set: vi.fn().mockRejectedValue(new Error('Disconnected')) })
	await loadPreferences()
	await expect(updatePreferences({ appearance: 'dark' })).resolves.toBe(false)
	expect(toast.error).toHaveBeenCalledWith('Margin couldn’t save your settings. Try again.')
	expect(usePreferences.getState().prefs?.appearance).toBe('light')
	expect(get).toHaveBeenCalledTimes(1)
})

it('keeps a later change when an earlier save fails', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	const answers: ((value: unknown) => void)[] = []
	const fails: ((error: Error) => void)[] = []
	const set = vi.fn(
		() =>
			new Promise((resolve, reject) => {
				answers.push(resolve)
				fails.push(reject)
			}),
	)
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }), set })
	await loadPreferences()
	const first = updatePreferences({ defaultTranslation: 'web' })
	const second = updatePreferences({ defaultTranslation: 'asv' })
	fails[0]!(new Error('Disconnected'))
	await first
	expect(usePreferences.getState().prefs?.defaultTranslation).toBe('asv')
	answers[1]!({ ok: true, data: { ...stored, defaultTranslation: 'asv' } })
	await second
	expect(usePreferences.getState().prefs?.defaultTranslation).toBe('asv')
})

it('keeps a change shown while an earlier save answers', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	const answers: ((value: unknown) => void)[] = []
	const set = vi.fn(() => new Promise((resolve) => answers.push(resolve)))
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }), set })
	await loadPreferences()
	const font = updatePreferences({ defaultNoteFont: 'plain' })
	const colour = updatePreferences({ highlightColor: 'rose' })
	answers[0]!({ ok: true, data: { ...stored, defaultNoteFont: 'plain' } })
	await font
	expect(usePreferences.getState().prefs).toMatchObject({
		defaultNoteFont: 'plain',
		highlightColor: 'rose',
	})
	answers[1]!({ ok: true, data: { ...stored, defaultNoteFont: 'plain', highlightColor: 'rose' } })
	await colour
	expect(usePreferences.getState().prefs?.highlightColor).toBe('rose')
})

it('shows what is stored after several saves, some failing, answer in turn', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	const calls: { resolve: (value: unknown) => void; reject: (error: Error) => void }[] = []
	const set = vi.fn(() => new Promise((resolve, reject) => calls.push({ resolve, reject })))
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }), set })
	await loadPreferences()
	const dark = updatePreferences({ appearance: 'dark' })
	const light = updatePreferences({ appearance: 'light' })
	const darkAgain = updatePreferences({ appearance: 'dark' })
	calls[0]!.reject(new Error('Disconnected'))
	await dark
	expect(usePreferences.getState().prefs?.appearance).toBe('dark')
	calls[1]!.resolve({ ok: true, data: { ...stored, appearance: 'light' } })
	await light
	calls[2]!.reject(new Error('Disconnected'))
	await darkAgain
	expect(usePreferences.getState().prefs?.appearance).toBe('light')
})

it('fills the preferences from a save that answers while an older read is out', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	let answerRead: (value: unknown) => void = () => {}
	const get = vi.fn(() => new Promise((resolve) => (answerRead = resolve)))
	const calls: { resolve: (value: unknown) => void; reject: (error: Error) => void }[] = []
	const set = vi.fn(() => new Promise((resolve, reject) => calls.push({ resolve, reject })))
	stubPrefs({ get, set })
	const reading = loadPreferences()
	await Promise.resolve()
	const study = updatePreferences({ lastOpenedStudyId: 'x' })
	const appearance = updatePreferences({ appearance: 'dark' })
	calls[0]!.resolve({ ok: true, data: { ...stored, lastOpenedStudyId: 'x' } })
	await study
	answerRead({ ok: true, data: stored })
	await reading
	calls[1]!.reject(new Error('Disconnected'))
	await appearance
	expect(usePreferences.getState().prefs).toMatchObject({ lastOpenedStudyId: 'x' })
	expect(usePreferences.getState().prefs?.appearance).toBeUndefined()
})

it('reports a missing bridge as a failed load instead of throwing', async () => {
	const { loadPreferences } = await fresh()
	vi.stubGlobal('window', {})
	await expect(loadPreferences()).resolves.toBeUndefined()
	expect(toast.error).toHaveBeenCalledWith('Margin couldn’t load your settings. Try again.')
})

it('stays quiet about a failed read once a save has answered with everything', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	let failRead: (error: Error) => void = () => {}
	const get = vi.fn(() => new Promise((_, reject) => (failRead = reject)))
	const set = vi.fn(() =>
		Promise.resolve({ ok: true, data: { ...stored, lastOpenedStudyId: 'x' } }),
	)
	stubPrefs({ get, set })
	const reading = loadPreferences()
	await Promise.resolve()
	await updatePreferences({ lastOpenedStudyId: 'x' })
	failRead(new Error('Disconnected'))
	await reading
	expect(toast.error).not.toHaveBeenCalled()
	expect(usePreferences.getState().prefs?.lastOpenedStudyId).toBe('x')
})

it('keeps a saved change when an older read answers after it', async () => {
	const { loadPreferences, updatePreferences, usePreferences } = await fresh()
	let answerRead: (value: unknown) => void = () => {}
	const get = vi.fn(() => new Promise((resolve) => (answerRead = resolve)))
	const set = vi.fn((patch: Partial<Preferences>) =>
		Promise.resolve({ ok: true, data: { ...stored, ...patch } }),
	)
	stubPrefs({ get, set })
	const reading = loadPreferences()
	await updatePreferences({ defaultTranslation: 'asv' })
	answerRead({ ok: true, data: stored })
	await reading
	expect(usePreferences.getState().prefs?.defaultTranslation).toBe('asv')
})

it('lets readers see a change saved before the preferences load, and drops it if the save fails', async () => {
	const { currentPreference, loadPreferences, updatePreferences, usePreferences } = await fresh()
	const get = vi.fn(() => new Promise(() => {}))
	const calls: { reject: (error: Error) => void }[] = []
	const set = vi.fn(() => new Promise((_, reject) => calls.push({ reject })))
	stubPrefs({ get, set })
	void loadPreferences()
	expect(currentPreference('defaultNoteFont')).toBeUndefined()
	const first = updatePreferences({ defaultNoteFont: 'plain' })
	const second = updatePreferences({ defaultNoteFont: 'handwritten' })
	// Still not loaded for the components, but the readers see the latest change.
	expect(usePreferences.getState().prefs).toBeNull()
	expect(currentPreference('defaultNoteFont')).toBe('handwritten')
	expect(currentPreference('highlightColor')).toBeUndefined()
	calls[1]!.reject(new Error('Disconnected'))
	await second
	expect(currentPreference('defaultNoteFont')).toBe('plain')
	calls[0]!.reject(new Error('Disconnected'))
	await first
	expect(currentPreference('defaultNoteFont')).toBeUndefined()
})

it('reads from the loaded preferences once they are there', async () => {
	const { currentPreference, loadPreferences } = await fresh()
	stubPrefs({ get: vi.fn().mockResolvedValue({ ok: true, data: stored }) })
	await loadPreferences()
	expect(currentPreference('defaultNoteFont')).toBe('handwritten')
	expect(currentPreference('highlightColor')).toBeUndefined()
})
