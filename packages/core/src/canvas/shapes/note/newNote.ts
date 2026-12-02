import { currentPreference, NOTE_DEFAULTS } from '../../../lib/preferences'

export const newNoteProps = () => ({
	font: currentPreference('defaultNoteFont') ?? NOTE_DEFAULTS.defaultNoteFont,
})
