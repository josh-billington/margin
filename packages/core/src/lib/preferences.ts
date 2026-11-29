import { useEffect } from 'react'
import { create } from 'zustand'
import { toast } from '@margin/ui/toast'
import type { Preferences } from '@shared/ipc/contract'

/**
 * The main-process preferences: one copy for the whole renderer, so a change in Settings reaches
 * every reader. `prefs` is null until the first read completes; readers that can't wait for it
 * fall back to the defaults (see NOTE_DEFAULTS).
 */
export const usePreferences = create<{ prefs: Preferences | null }>(() => ({ prefs: null }))

type Notes = Pick<Preferences, 'defaultNoteFont' | 'displayNotesInPlainFont'>
/** What notes use until the preferences load. */
export const NOTE_DEFAULTS: Notes = {
	defaultNoteFont: 'handwritten',
	displayNotesInPlainFont: false,
}

let loading: Promise<void> | null = null
/** Counts finished writes, so a read that started before one can't overwrite its answer. */
let written = 0

/** Reads the preferences once and shares them; after a failure the next call tries again. */
export function loadPreferences() {
	const since = written
	return (loading ??= window.margin.prefs.get().then(
		(result) => {
			if (!result.ok) {
				loading = null
				toast.error(result.error.message)
			} else if (written === since) usePreferences.setState({ prefs: result.data })
		},
		() => {
			loading = null
			toast.error('Margin couldn’t load your settings. Try again.')
		},
	))
}

/**
 * Saves a change. It shows at once, then the main process's answer replaces it. If the save fails,
 * the preferences are read again, so what's shown is what's stored.
 */
export async function updatePreferences(patch: Partial<Preferences>): Promise<boolean> {
	const before = usePreferences.getState().prefs
	if (before) usePreferences.setState({ prefs: { ...before, ...patch } })
	let message = 'Margin couldn’t save your settings. Try again.'
	try {
		const result = await window.margin.prefs.set(patch)
		if (result.ok) {
			written++
			usePreferences.setState({ prefs: result.data })
			return true
		}
		message = result.error.message
	} catch {
		// Falls through to the shared failure below.
	}
	toast.error(message)
	if (before) {
		loading = null
		void loadPreferences()
	}
	return false
}

/** For components: the preferences (null until loaded) and the setter. Loads them if needed. */
export function usePrefs() {
	const prefs = usePreferences((state) => state.prefs)
	useEffect(() => void loadPreferences(), [])
	return { prefs, update: updatePreferences }
}

/** Settings’ one “Note font” choice, stored as the two existing note preferences. */
export type NoteFontChoice = 'handwritten' | 'system-new' | 'system-all'
export function noteFontChoice(prefs: Notes): NoteFontChoice {
	if (prefs.displayNotesInPlainFont) return 'system-all'
	return prefs.defaultNoteFont === 'plain' ? 'system-new' : 'handwritten'
}
/**
 * “System for all notes” only changes how notes are shown, so each note keeps its own font and a
 * later switch back shows it as written.
 */
export function noteFontPreferences(choice: NoteFontChoice): Partial<Notes> {
	switch (choice) {
		case 'handwritten':
			return { defaultNoteFont: 'handwritten', displayNotesInPlainFont: false }
		case 'system-new':
			return { defaultNoteFont: 'plain', displayNotesInPlainFont: false }
		case 'system-all':
			return { displayNotesInPlainFont: true }
	}
}
