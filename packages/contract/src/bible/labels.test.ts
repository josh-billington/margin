import { describe, expect, it } from 'vitest'
import { formatRange, formatRanges, formatVerse } from './labels'
import type { BookId } from './types'

const ref = (book: BookId, chapter: number, verse: number) => ({ book, chapter, verse })

describe('reference labels', () => {
	it('names a single psalm in the singular', () => {
		expect(formatVerse(ref('PSA', 23, 1))).toBe('Psalm 23:1')
		expect(formatRange({ start: ref('PSA', 23, 1), end: ref('PSA', 23, 6) })).toBe('Psalm 23:1–6')
	})
	it('names several psalms in the plural', () => {
		expect(formatRange({ start: ref('PSA', 23, 1), end: ref('PSA', 24, 2) })).toBe(
			'Psalms 23:1–24:2',
		)
	})
	it('joins ranges', () => {
		expect(
			formatRanges([
				{ start: ref('JHN', 3, 16), end: ref('JHN', 3, 18) },
				{ start: ref('GEN', 1, 1), end: ref('GEN', 2, 3) },
			]),
		).toBe('John 3:16–18, Genesis 1:1–2:3')
	})
})
