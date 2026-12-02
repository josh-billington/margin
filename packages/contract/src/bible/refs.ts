import { books } from './books'
import type { BookId, VerseRef } from './types'

/** "JHN.3.16": a verse's identity as a map key or DOM attribute value. */
export const verseKey = (ref: VerseRef) => `${ref.book}.${ref.chapter}.${ref.verse}`
/** "JHN.3.16:4": a word's identity within a passage. */
export const wordKey = (word: { verse: VerseRef; token: number }) =>
	`${verseKey(word.verse)}:${word.token}`
export const sameVerse = (a: VerseRef | undefined, b: VerseRef) =>
	!!a && a.book === b.book && a.chapter === b.chapter && a.verse === b.verse

const byId = new Map<string, (typeof books)[number]>(books.map((book) => [book.id, book]))
export const bookById = (id: BookId | string) => byId.get(id)
