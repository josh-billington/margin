import { referenceBookName } from '@shared/bible/books'
import { chapterLastVerses } from '@shared/bible/chapterVerses'
import { translationNames } from '@shared/bible/translationNames'
import type { PassageRange, TranslationId, VerseRef } from '@shared/bible/types'

export { translationNames }

export const translationOrder = [
	'kjv',
	'bsb',
	'web',
	'asv',
	'jps1917',
] as const satisfies readonly TranslationId[]
export const wholeBibleTranslations = translationOrder.filter((id) => id !== 'jps1917')

const verseLabel = (ref: VerseRef) => `${ref.chapter}:${ref.verse}`

export function formatRange({ start, end }: PassageRange): string {
	const same = start.chapter === end.chapter
	const tail = same ? (start.verse === end.verse ? '' : `–${end.verse}`) : `–${verseLabel(end)}`
	return `${referenceBookName({ id: start.book, oneChapter: same })} ${verseLabel(start)}${tail}`
}

export const formatRanges = (ranges: readonly PassageRange[]) => ranges.map(formatRange).join(', ')

export type BlockNoun = 'verse' | 'verses' | 'chapter' | 'chapters'

function coversWholeChapters({ start, end }: PassageRange, translation: TranslationId) {
	const last = chapterLastVerses[translation][end.book]?.[end.chapter - 1]
	return start.verse === 1 && last !== undefined && end.verse === last
}

export function blockNoun(ranges: readonly PassageRange[], translation: TranslationId): BlockNoun {
	if (ranges.length > 0 && ranges.every((range) => coversWholeChapters(range, translation))) {
		const chapters = ranges.reduce(
			(sum, { start, end }) => sum + end.chapter - start.chapter + 1,
			0,
		)
		return chapters === 1 ? 'chapter' : 'chapters'
	}
	const [only] = ranges
	return ranges.length === 1 && only && verseLabel(only.start) === verseLabel(only.end)
		? 'verse'
		: 'verses'
}

export function formatBlockRange(range: PassageRange, translation: TranslationId): string {
	if (!coversWholeChapters(range, translation)) return formatRange(range)
	const { start, end } = range
	const oneChapter = end.chapter === start.chapter
	return `${referenceBookName({ id: start.book, oneChapter })} ${start.chapter}${oneChapter ? '' : `–${end.chapter}`}`
}

export const formatBlockRanges = (ranges: readonly PassageRange[], translation: TranslationId) =>
	ranges.map((range) => formatBlockRange(range, translation)).join(', ')

export const blockTitle = (ranges: readonly PassageRange[], translation: TranslationId) =>
	`${formatBlockRanges(ranges, translation)} · ${translationNames[translation].short}`
