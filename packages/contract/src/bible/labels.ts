import { referenceBookName } from './books'
import type { PassageRange, VerseRef } from './types'

export const verseLabel = (ref: VerseRef) => `${ref.chapter}:${ref.verse}`

/** "Psalm 23:1", "John 3:16–18", "Genesis 1:1–2:3". */
export function formatRange({ start, end }: PassageRange): string {
	const same = start.chapter === end.chapter
	const tail = same ? (start.verse === end.verse ? '' : `–${end.verse}`) : `–${verseLabel(end)}`
	return `${referenceBookName({ id: start.book, oneChapter: same })} ${verseLabel(start)}${tail}`
}

export const formatRanges = (ranges: readonly PassageRange[]) => ranges.map(formatRange).join(', ')

export const formatVerse = (ref: VerseRef) => formatRange({ start: ref, end: ref })
