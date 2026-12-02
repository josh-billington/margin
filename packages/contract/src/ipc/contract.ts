import { z } from 'zod'
import { bdbEntriesSchema } from '../lexicon/bdb'
import {
	strongIdSchema,
	lexiconEntrySchema,
	lookupRequestSchema,
	lookupResultSchema,
} from '../lexicon/types'
import type { AppCommandId } from './commands'
import {
	passageRangeSchema,
	verseRefSchema,
	passageTextSchema,
	textEditionSchema,
	translationIdSchema,
} from '../bible/types'
import { insertionPreviewSchema } from '../bible/reference'
import { bibleSearchPageSchema, bibleSearchRequestSchema } from '../bible/search'
import {
	paletteColorSchema,
	studyFileEnvelopeSchema,
	studyMetadataSchema,
	ulidSchema,
} from '../study/types'

export const ipcErrorSchema = z.object({
	code: z.enum([
		'NOT_IMPLEMENTED',
		'INVALID_REQUEST',
		'FORBIDDEN',
		'INTERNAL_ERROR',
		'SAVE_FAILED',
	]),
	message: z.string(),
})
export type IpcError = z.infer<typeof ipcErrorSchema>
export const resultSchema = <T extends z.ZodType>(data: T) =>
	z.discriminatedUnion('ok', [
		z.object({ ok: z.literal(true), data }),
		z.object({ ok: z.literal(false), error: ipcErrorSchema }),
	])
export const appearanceSchema = z.enum(['system', 'light', 'dark'])
export type Appearance = z.infer<typeof appearanceSchema>
/** A glass tint amount on macOS's scale: 0 clear to 1 tinted. */
export const glassTintSchema = z.number().min(0).max(1)
export const glassTintAmountSchema = z.union([z.literal('system'), glassTintSchema])
export type GlassTintAmount = z.infer<typeof glassTintAmountSchema>
export const preferencesSchema = z.object({
	defaultTranslation: translationIdSchema,
	oldTestamentTranslation: translationIdSchema,
	defaultNoteFont: z.enum(['handwritten', 'plain']),
	displayNotesInPlainFont: z.boolean(),
	/** Native Liquid Glass / vibrancy on the title bar and sidebar. Applied at launch; on unless false. */
	liquidGlass: z.boolean().optional(),
	/**
	 * How tinted the glass is, on macOS's own scale (its Liquid Glass slider, 0 clear to 1 tinted):
	 * 'system' follows that slider, a number is Margin's own. 'system' unless set; applied live.
	 */
	glassTintAmount: glassTintAmountSchema.optional(),
	/** Window appearance. Follows the system unless set; applied live. */
	appearance: appearanceSchema.optional(),
	/** Colour new plain highlights get in Highlight mode; amber unless set. */
	highlightColor: paletteColorSchema.optional(),
	/** The study to reopen on the next launch. */
	lastOpenedStudyId: ulidSchema.optional(),
})
export type Preferences = z.infer<typeof preferencesSchema>
export const cameraSchema = z.object({
	x: z.number().finite(),
	y: z.number().finite(),
	z: z.number().min(0.1).max(4),
})
export type Camera = z.infer<typeof cameraSchema>
export const mappedPassageSchema = z.object({
	kind: z.enum(['mapped', 'confirmation-required', 'incomplete']),
	translation: translationIdSchema,
	ranges: z.array(passageRangeSchema),
	unmapped: z.array(z.object({ ref: verseRefSchema, reason: z.string() })),
	partialGroups: z.array(
		z.object({ source: z.array(verseRefSchema), target: z.array(verseRefSchema) }),
	),
})
export type MappedPassage = z.infer<typeof mappedPassageSchema>
const studyIdRequest = z.object({ studyId: ulidSchema })
export const lockNoticeSchema = z.object({
	host: z.string().min(1),
	since: z.string().nullable(),
})
export type LockNotice = z.infer<typeof lockNoticeSchema>
const libraryFolderSchema = z.object({
	name: z.string().min(1),
	location: z.string(),
})
export type LibraryFolder = z.infer<typeof libraryFolderSchema>
const librarySchema = z.object({
	path: z.string().min(1),
	folder: libraryFolderSchema,
	setup: z.enum(['pending', 'done']),
	error: z.string().nullable().optional(),
	readOnly: z.boolean(),
	/** Set only when another computer holds the library lock. */
	lock: lockNoticeSchema.nullable(),
})
export const studySummarySchema = studyMetadataSchema.pick({
	id: true,
	title: true,
	updatedAt: true,
})
const operation = <const C extends string, I extends z.ZodType, O extends z.ZodType>(
	channel: C,
	request: I,
	data: O,
) => ({
	channel,
	request,
	response: resultSchema(data),
})

export const ipcContract = {
	library: {
		getLibrary: operation('margin:library:get', z.void(), librarySchema.nullable()),
		completeSetup: operation('margin:library:complete-setup', z.void(), librarySchema),
		chooseLibraryFolder: operation(
			'margin:library:choose-folder',
			z.void(),
			librarySchema.nullable(),
		),
		createStudy: operation(
			'margin:library:create-study',
			z.object({
				title: z.string().trim().min(1),
				document: studyFileEnvelopeSchema.shape.document,
			}),
			studyFileEnvelopeSchema,
		),
		listStudies: operation('margin:library:list-studies', z.void(), z.array(studySummarySchema)),
		openStudy: operation('margin:library:open-study', studyIdRequest, studyFileEnvelopeSchema),
		saveStudy: operation(
			'margin:library:save-study',
			z.object({
				study: studyFileEnvelopeSchema,
				sequence: z.number().int().nonnegative(),
				base: z.string(),
			}),
			z.object({ study: studyFileEnvelopeSchema, conflict: z.boolean() }),
		),
		closeStudy: operation('margin:library:close-study', studyIdRequest, z.null()),
		stageStudy: operation(
			'margin:library:stage',
			z.object({ study: studyFileEnvelopeSchema, sequence: z.number().int().nonnegative() }),
			z.null(),
		),
		flush: operation('margin:library:flush', z.void(), z.null()),
		takeOver: operation('margin:library:take-over', z.void(), librarySchema),
		deleteStudy: operation('margin:library:delete-study', studyIdRequest, z.null()),
	},
	bible: {
		search: operation('margin:bible:search', bibleSearchRequestSchema, bibleSearchPageSchema),
		resolveReference: operation(
			'margin:bible:resolve-reference',
			z.object({
				reference: z.string().trim().min(1),
				translationId: translationIdSchema,
				oldTestamentTranslationId: translationIdSchema.optional(),
			}),
			insertionPreviewSchema,
		),
		getPassage: operation(
			'margin:bible:get-passage',
			z.object({ translationId: translationIdSchema, ranges: z.array(passageRangeSchema).min(1) }),
			passageTextSchema,
		),
		mapPassage: operation(
			'margin:bible:map-passage',
			z.object({
				from: translationIdSchema,
				to: translationIdSchema,
				ranges: z.array(passageRangeSchema).min(1),
			}),
			mappedPassageSchema,
		),
		listTranslations: operation(
			'margin:bible:list-translations',
			z.void(),
			z.array(textEditionSchema),
		),
	},
	lexicon: {
		copyEntry: operation(
			'margin:lexicon:copy-entry',
			z.object({ id: strongIdSchema, dictionary: z.enum(['strongs', 'bdb']).optional() }),
			z.null(),
		),
		lookupSelection: operation('margin:lexicon:selection', lookupRequestSchema, lookupResultSchema),
		getEntry: operation(
			'margin:lexicon:entry',
			z.object({ id: strongIdSchema }),
			lexiconEntrySchema.nullable(),
		),
		getBdbEntries: operation(
			'margin:lexicon:bdb-entries',
			z.object({ id: strongIdSchema }),
			bdbEntriesSchema,
		),
		contextMenu: operation(
			'margin:lexicon:context-menu',
			z.object({ word: z.string().max(500), multiple: z.boolean() }),
			z.null(),
		),
	},
	prefs: {
		get: operation('margin:prefs:get', z.void(), preferencesSchema),
		set: operation('margin:prefs:set', preferencesSchema.partial(), preferencesSchema),
	},
	camera: {
		get: operation('margin:camera:get', studyIdRequest, cameraSchema.nullable()),
		set: operation(
			'margin:camera:set',
			z.object({ studyId: ulidSchema, camera: cameraSchema }),
			z.null(),
		),
	},
}

type ContractApi<C> = {
	[G in keyof C]: {
		[M in keyof C[G]]: C[G][M] extends {
			request: infer I extends z.ZodType
			response: infer O extends z.ZodType
		}
			? (request: z.input<I>) => Promise<z.output<O>>
			: never
	}
}
export const libraryEventSchema = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('keep-open') }),
	z.object({ kind: z.literal('lock-lost') }),
	z.object({ kind: z.literal('reload'), study: studyFileEnvelopeSchema }),
	z.object({ kind: z.literal('conflict'), study: studyFileEnvelopeSchema, originalId: ulidSchema }),
	z.object({ kind: z.literal('recovery'), study: studyFileEnvelopeSchema }),
	z.object({ kind: z.literal('deleted'), studyId: ulidSchema }),
	z.object({ kind: z.literal('error'), studyId: z.string(), message: z.string() }),
	z.object({ kind: z.literal('list') }),
])
export type LibraryEvent = z.infer<typeof libraryEventSchema>
export const flushReportSchema = z.union([
	z.boolean(),
	z.object({
		dirty: z.array(z.object({ studyId: ulidSchema, sequence: z.number().int().nonnegative() })),
	}),
])
export type FlushReport = z.infer<typeof flushReportSchema>
export type StudySummary = z.infer<typeof studySummarySchema>
/** 'surfaces' is glass on the floating surfaces only, over opaque chrome: a host with no window material (the web). */
export const glassModeSchema = z.enum(['native', 'vibrancy', 'surfaces', 'none'])
export type GlassMode = z.infer<typeof glassModeSchema>
export const resolvedAppearanceSchema = z.enum(['light', 'dark'])
export type ResolvedAppearance = z.infer<typeof resolvedAppearanceSchema>
export const APPEARANCE_CHANNEL = 'margin:appearance'
export const APPEARANCE_ARGUMENT = '--margin-appearance='
export const GLASS_CHANNEL = 'margin:glass'
export const GLASS_ARGUMENT = '--margin-glass='
/**
 * How solid the glass surfaces are at launch, for the moment before the renderer's preferences load:
 * main resolves it from the tint preference and the system, so from GLASS_OPACITY_DEFAULT to
 * GLASS_OPACITY_TINTED; whether there is glass at all is `liquidGlass`. (The renderer still shows 1,
 * which only its `?glass=` flag reaches, as solid.) @margin/ui's `glassOpacity` token holds the
 * default for hosts that pass nothing.
 */
export const GLASS_OPACITY_ARGUMENT = '--margin-glass-opacity='
/** macOS's glass tint amount (`NSGlassTintAmount`, 0 to 1) at launch, and later changes. */
export const GLASS_SYSTEM_TINT_ARGUMENT = '--margin-glass-system-tint='
export const GLASS_SYSTEM_TINT_CHANNEL = 'margin:glass-system-tint'
export const GLASS_OPACITY_DEFAULT = 0.15
/**
 * The opacity at macOS's fully tinted end. Not 1: tinted glass is still glass (blurred, the desktop
 * showing through), while opacity 1 is the solid window of glass off, which can't be switched live.
 */
export const GLASS_OPACITY_TINTED = 0.75
/**
 * The glass opacity at a tint amount on macOS's scale: clear is Margin's default look, tinted is
 * GLASS_OPACITY_TINTED, and in between is a straight line, as the system slider is.
 */
export const glassOpacityForTint = (tint: number) =>
	Math.round(
		(GLASS_OPACITY_DEFAULT + (GLASS_OPACITY_TINTED - GLASS_OPACITY_DEFAULT) * clampUnit(tint)) *
			1000,
	) / 1000
/** The tint amount in effect: Margin's own, or the system's when the preference follows it. */
export const effectiveGlassTint = (preference: GlassTintAmount | undefined, system: number) =>
	typeof preference === 'number' ? preference : system
const clampUnit = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)
/**
 * The window chrome's floor with Liquid Glass: the native glass tint and the title bar and sidebar
 * scrim each start at this alpha at opacity 0 and reach 1 at opacity 1, so together they keep chrome
 * text, muted text included, at 4.5:1 over any desktop at the minimum (@margin/ui's
 * `glassFloorChrome`; vibrancy, with no tint, raises the scrim's own floor in the CSS). The native
 * tint in fact never goes below the clear end's opacity (main's `nativeGlassOpacity`).
 */
export const GLASS_CHROME_FLOOR = 0.6
/** A glass opacity from text (a launch argument, an environment variable, a URL flag), or nothing. */
export function parseGlassOpacity(text: string | null | undefined): number | undefined {
	if (text == null || text.trim() === '') return undefined
	const value = Number(text)
	return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : undefined
}
/** The alpha a chrome layer (native tint or scrim) takes at `opacity`. */
export const chromeGlassAlpha = (opacity: number) =>
	GLASS_CHROME_FLOOR + (1 - GLASS_CHROME_FLOOR) * opacity
/** Development only: `MARGIN_PLATFORM=ipad` on an unpackaged build runs the iPad renderer paths. */
export const PLATFORM_ARGUMENT = '--margin-platform=ipad'
export const platformSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('mac'),
		nativeMenu: z.literal(true),
		nativeContextMenu: z.literal(true),
		freehandInk: z.literal(true),
		libraryFolderPicker: z.literal(true),
	}),
	z.object({
		kind: z.literal('ipad'),
		nativeMenu: z.literal(false),
		nativeContextMenu: z.literal(false),
		freehandInk: z.literal(true),
		/** The library lives in the app's Documents folder; there is no folder to choose. */
		libraryFolderPicker: z.literal(false),
	}),
	z.object({
		kind: z.literal('web'),
		nativeMenu: z.literal(false),
		nativeContextMenu: z.literal(false),
		freehandInk: z.literal(true),
		/** The library lives in the browser's storage; there is no folder to choose. */
		libraryFolderPicker: z.literal(false),
	}),
])
export type Platform = z.infer<typeof platformSchema>
export type MarginApi = ContractApi<typeof ipcContract> & {
	platform: Platform
	/** The appearance in effect (preference resolved against the system): at launch, and later changes. */
	appearance: {
		mode: ResolvedAppearance
		onChange: (listener: (mode: ResolvedAppearance) => void) => () => void
	}
	/**
	 * Window material behind the title bar and sidebar: the mode at launch, and later changes; the
	 * glass opacity main resolved at launch, before the preferences load (absent on a host that
	 * leaves it to the default); and macOS's glass tint amount, which the preference can follow.
	 */
	glass: {
		mode: GlassMode
		opacity?: number
		onChange: (listener: (mode: GlassMode) => void) => () => void
		systemTint: number
		onSystemTintChange: (listener: (tint: number) => void) => () => void
	}
	menu: { setSidebarShown: (shown: boolean) => void }
	events: {
		onLibrary: (listener: (event: LibraryEvent) => void) => () => void
		onFlush: (listener: (reason: 'checkpoint' | 'close') => Promise<FlushReport>) => () => void
		onCommand: (listener: (id: AppCommandId) => void) => () => void
	}
}
