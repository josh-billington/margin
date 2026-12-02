import { z } from 'zod'
import { cameraSchema, preferencesSchema } from './ipc/contract'

/** The app's name; macOS keeps its settings in ~/Library/Application Support/<APP_NAME>. */
export const APP_NAME = 'Margin'
/** The library folder created in Documents unless the user chooses another. */
export const DEFAULT_LIBRARY_FOLDER = 'Margin'
export const STUDIES_FOLDER = 'studies'
export const STUDY_SUFFIX = '.study.json'
export const studyFileName = (id: string) => `${id}${STUDY_SUFFIX}`
/** The study ID a filename names, or undefined for any other file. */
export const studyIdOf = (fileName: string) =>
	fileName.endsWith(STUDY_SUFFIX) ? fileName.slice(0, -STUDY_SUFFIX.length) : undefined

/** Settings file in the app's data folder. */
export const PREFS_FILE = 'prefs.json'
export const settingsSchema = z.object({
	libraryPath: z.string().optional(),
	setup: z.enum(['pending', 'done']).default('done'),
	preferences: preferencesSchema.default({
		defaultTranslation: 'kjv',
		oldTestamentTranslation: 'kjv',
		defaultNoteFont: 'handwritten',
		displayNotesInPlainFont: false,
	}),
	cameras: z.record(z.string(), cameraSchema).default({}),
})
export type Settings = z.infer<typeof settingsSchema>
