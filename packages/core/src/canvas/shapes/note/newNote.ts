import { currentPreference, NOTE_DEFAULTS } from '../../../lib/preferences'

/** New notes follow the plain-font default setting (SPEC §6.2). */
export const newNoteProps = () => ({
	font: currentPreference('defaultNoteFont') ?? NOTE_DEFAULTS.defaultNoteFont,
})
