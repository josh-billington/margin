import { useEffect } from 'react'
import { create } from 'zustand'
import { toast } from '@margin/ui/toast'
import type { Preferences } from '@margin/contract/ipc/contract'

export const usePreferences = create<{ prefs: Preferences | null }>(() => ({ prefs: null }))

type Notes = Pick<Preferences, 'defaultNoteFont' | 'displayNotesInPlainFont'>
export const NOTE_DEFAULTS: Notes = {
	defaultNoteFont: 'handwritten',
	displayNotesInPlainFont: false,
}

let confirmed: Preferences | null = null
const pending: Partial<Preferences>[] = []
let confirmedSaves = 0
let loading: Promise<void> | null = null

const show = () =>
	usePreferences.setState({
		prefs:
			confirmed &&
			pending.reduce<Preferences>((prefs, patch) => ({ ...prefs, ...patch }), confirmed),
	})

export function currentPreference<K extends keyof Preferences>(key: K): Preferences[K] | undefined {
	const prefs = usePreferences.getState().prefs
	if (prefs) return prefs[key]
	return pending.filter((patch) => key in patch).at(-1)?.[key]
}

export function loadPreferences() {
	const since = confirmedSaves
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
				if (!confirmed) toast.error('Margin couldn’t load your settings. Try again.')
			},
		))
}

export async function updatePreferences(patch: Partial<Preferences>): Promise<boolean> {
	pending.push(patch)
	show()
	const result = await window.margin.prefs.set(patch).catch(() => null)
	if (result?.ok) {
		confirmed = result.data
		confirmedSaves++
	}
	pending.splice(pending.indexOf(patch), 1)
	show()
	if (result?.ok) return true
	toast.error(result?.error.message ?? 'Margin couldn’t save your settings. Try again.')
	return false
}

export function usePrefs() {
	const prefs = usePreferences((state) => state.prefs)
	useEffect(() => void loadPreferences(), [])
	return { prefs, update: updatePreferences }
}

export type NoteFontChoice = 'handwritten' | 'system-new' | 'system-all'
export function noteFontChoice(prefs: Notes): NoteFontChoice {
	if (prefs.displayNotesInPlainFont) return 'system-all'
	return prefs.defaultNoteFont === 'plain' ? 'system-new' : 'handwritten'
}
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
