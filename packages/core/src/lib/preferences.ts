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
/** Counts finished saves, so a read that started before one can't overwrite its answer. */
let saved = 0
/** Saves still waiting for the main process. */
let saving = 0

/** Reads the preferences once and shares them; after a failure the next call tries again. */
export function loadPreferences() {
	const since = saved
	// Inside `then`, so a missing bridge rejects (and toasts) rather than throwing at the caller.
	return (loading ??= Promise.resolve()
		.then(() => window.margin.prefs.get())
		.then(
			(result) => {
				if (result.ok) {
					if (saved === since) usePreferences.setState({ prefs: result.data })
					return
				}
				loading = null
				if (saved === since) toast.error(result.error.message)
			},
			() => {
				loading = null
				// A save answered meanwhile with the full stored preferences, so nothing is missing.
				if (saved === since) toast.error('Margin couldn’t load your settings. Try again.')
			},
		))
}

/**
 * Saves a change. It shows at once (once the preferences have loaded), then the main process's
 * answer replaces it. A failed save puts back what it changed, unless a later change has since.
 */
export async function updatePreferences(patch: Partial<Preferences>): Promise<boolean> {
	const before = usePreferences.getState().prefs
	if (before) usePreferences.setState({ prefs: { ...before, ...patch } })
	saving++
	let message = 'Margin couldn’t save your settings. Try again.'
	try {
		const result = await window.margin.prefs.set(patch)
		if (result.ok) {
			saved++
			// With another save still out, its change stays shown; its own answer will follow.
			if (saving === 1) usePreferences.setState({ prefs: result.data })
			return true
		}
		message = result.error.message
	} catch {
		// Falls through to the shared failure below.
	} finally {
		saving--
	}
	const now = usePreferences.getState().prefs
	if (before && now) {
		const restored: Record<string, unknown> = { ...now }
		for (const key of Object.keys(patch) as (keyof Preferences)[])
			if (now[key] === patch[key]) restored[key] = before[key]
		usePreferences.setState({ prefs: restored as Preferences })
	}
	toast.error(message)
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
