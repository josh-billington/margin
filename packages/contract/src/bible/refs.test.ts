import { expect, it } from 'vitest'
import { bookById, sameVerse, verseKey, wordKey } from './refs'

const ref = { book: 'JHN', chapter: 3, verse: 16 } as const

it('keys verses and words', () => {
	expect(verseKey(ref)).toBe('JHN.3.16')
	expect(wordKey({ verse: ref, token: 4 })).toBe('JHN.3.16:4')
})

it('compares verses by value', () => {
	expect(sameVerse({ ...ref }, ref)).toBe(true)
	expect(sameVerse({ ...ref, verse: 17 }, ref)).toBe(false)
	expect(sameVerse(undefined, ref)).toBe(false)
})

it('finds books by id', () => {
	expect(bookById('PSA')?.name).toBe('Psalms')
	expect(bookById('XYZ')).toBeUndefined()
})
