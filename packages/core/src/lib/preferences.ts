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

/** The preferences as the main process last reported them (null until it first answers). */
let confirmed: Preferences | null = null
/** Changes still being saved, oldest first. They show over `confirmed` until each answers. */
const pending: Partial<Preferences>[] = []
/** Counts saves the main process confirmed, so an older read can't overwrite one. */
let confirmedSaves = 0
let loading: Promise<void> | null = null

const show = () =>
	usePreferences.setState({
		prefs:
			confirmed &&
			pending.reduce<Preferences>((prefs, patch) => ({ ...prefs, ...patch }), confirmed),
	})

/**
 * One preference as the readers outside React see it. Before the preferences load that is the
 * latest change still being saved, so a choice made right after launch applies at once (`prefs`
 * stays null, which is how readers tell the preferences haven't loaded).
 */
export function currentPreference<K extends keyof Preferences>(key: K): Preferences[K] | undefined {
	const prefs = usePreferences.getState().prefs
	if (prefs) return prefs[key]
	return pending.filter((patch) => key in patch).at(-1)?.[key]
}

/** Reads the preferences once and shares them; after a failure the next call tries again. */
export function loadPreferences() {
	const since = confirmedSaves
	// Inside `then`, so a missing bridge rejects (and toasts) rather than throwing at the caller.
	return (loading ??= Promise.resolve()
		.then(() => window.margin.prefs.get())
		.then(
			(result) => {
				if (result.ok) {
					if (confirmedSaves === since) {
						confirmed = result.data
						show()
					}
					return
				}
				loading = null
				if (!confirmed) toast.error(result.error.message)
			},
			() => {
				loading = null
				// A save that answered meanwhile already brought every stored preference.
				if (!confirmed) toast.error('Margin couldn’t load your settings. Try again.')
			},
		))
}

/**
 * Saves a change. It shows at once (once the preferences have loaded) and stays shown while it is
 * being saved. A failed save just drops it, so what's shown goes back to what is stored.
 */
export async function updatePreferences(patch: Partial<Preferences>): Promise<boolean> {
	pending.push(patch)
	show()
	let message = 'Margin couldn’t save your settings. Try again.'
	try {
		const result = await window.margin.prefs.set(patch)
		if (result.ok) {
			// The main process queues saves, so their answers come back in the order they were sent.
			confirmed = result.data
			confirmedSaves++
			return true
		}
		message = result.error.message
	} catch {
		// Falls through to the toast below.
	} finally {
		pending.splice(pending.indexOf(patch), 1)
		show()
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
