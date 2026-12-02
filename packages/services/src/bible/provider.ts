import type { Database } from '../ports'
import { z } from 'zod'
import { books } from '@margin/contract/bible/books'
import { expandRanges, mapPassage } from '@margin/contract/bible/versification'
import { verseKey } from '@margin/contract/bible/refs'
import versificationJson from './edition-maps.v1.json'
import { loadEditionMaps, editionPairMap } from '@margin/contract/bible/editionMaps'
import type { EditionMaps } from '@margin/contract/bible/editionMaps'
import { parseReference } from '@margin/contract/bible/reference'
import type { InsertionPreview } from '@margin/contract/bible/reference'
import { bookIdSchema, textEditionSchema, translationIdSchema } from '@margin/contract/bible/types'
import { STORAGE_VERSION, decodeVerseTokens } from '@margin/contract/bible/storage'
import type {
	BibleProvider,
	BookId,
	PassageRange,
	PassageText,
	TextEdition,
	TranslationId,
	VerseRef,
} from '@margin/contract/bible/types'

const rowSchema = z.object({
	book: bookIdSchema,
	chapter: z.number().int(),
	verse: z.number().int(),
	paragraphBreakBefore: z.number().int().min(0).max(1),
	content: z.string(),
})

export class SqliteBibleProvider implements BibleProvider {
	readonly edition: TextEdition
	readonly name: string
	readonly books: BookId[]
	private readonly db: Database
	private constructor(args: {
		db: Database
		edition: TextEdition
		books: BookId[]
		refs: readonly VerseRef[]
	}) {
		this.db = args.db
		this.edition = args.edition
		this.name = this.edition.editionName
		this.books = args.books
		this.refs = args.refs
		for (const ref of args.refs) {
			const key = `${ref.book}:${ref.chapter}`
			const verses = this.chapters.get(key) ?? []
			verses.push(ref.verse)
			this.chapters.set(key, verses)
		}
	}
	/** Rows are trusted: checkBibleStorage has already matched the database's storage version. */
	static async open({ db, edition }: { db: Database; edition: TextEdition }) {
		const { translationId } = edition
		const books = (
			(await db.all('SELECT id FROM books WHERE translationId = ? ORDER BY ordinal', [
				translationId,
			])) as { id: BookId }[]
		).map((book) => book.id)
		const refs = (await db.all(
			'SELECT book,chapter,verse FROM verses WHERE translationId=? ORDER BY book,chapter,verse',
			[translationId],
		)) as VerseRef[]
		return new SqliteBibleProvider({ db, edition, books, refs })
	}
	private readonly refs: readonly VerseRef[]
	allRefs(): readonly VerseRef[] {
		return this.refs
	}
	private chapters = new Map<string, number[]>()
	verseNumbers(book: BookId, chapter: number): number[] {
		return this.chapters.get(`${book}:${chapter}`) ?? []
	}

	async getPassage(input: readonly PassageRange[]): Promise<PassageText> {
		const ranges = [...input]
		const selected = new Map<string, PassageText['verses'][number]>()
		for (const range of ranges) {
			if (
				!this.verseNumbers(range.start.book, range.start.chapter).includes(range.start.verse) ||
				!this.verseNumbers(range.end.book, range.end.chapter).includes(range.end.verse)
			)
				throw new RangeError(
					'This translation does not contain that verse. Choose another verse or translation.',
				)
			for (let chapter = range.start.chapter; chapter <= range.end.chapter; chapter++) {
				if (!this.verseNumbers(range.start.book, chapter).length)
					throw new RangeError(
						'This translation does not contain that chapter. Choose another chapter or translation.',
					)
			}
			const rows = await this.db.all(
				`SELECT book, chapter, verse, paragraphBreakBefore, content FROM verses
				WHERE translationId = ? AND book = ? AND (chapter > ? OR (chapter = ? AND verse >= ?))
				AND (chapter < ? OR (chapter = ? AND verse <= ?)) ORDER BY chapter, verse`,
				[
					this.edition.translationId,
					range.start.book,
					range.start.chapter,
					range.start.chapter,
					range.start.verse,
					range.end.chapter,
					range.end.chapter,
					range.end.verse,
				],
			)
			for (const input of rows) {
				const row = rowSchema.parse(input)
				selected.set(verseKey(row), {
					ref: { book: row.book, chapter: row.chapter, verse: row.verse },
					paragraphBreakBefore: Boolean(row.paragraphBreakBefore),
					tokens: decodeVerseTokens(row.content),
				})
			}
		}
		const verses = [...selected.values()].sort(
			(a, b) =>
				this.books.indexOf(a.ref.book) - this.books.indexOf(b.ref.book) ||
				a.ref.chapter - b.ref.chapter ||
				a.ref.verse - b.ref.verse,
		)
		return { edition: this.edition, ranges, verses }
	}
}

export async function checkBibleStorage(db: Database) {
	const storage = await db.userVersion()
	if (storage !== STORAGE_VERSION)
		throw new Error(
			`Bible storage version ${String(storage)} is not supported (expected ${STORAGE_VERSION}). Run pnpm import:bible.`,
		)
}

/** Thrown by a synchronous lookup that needs a translation whose verse inventory isn't loaded yet. */
class InventoryNotLoaded extends Error {
	constructor(readonly translationId: TranslationId) {
		super(`The ${translationId} verse inventory is not loaded.`)
	}
}

export class BibleService {
	private readonly db: Database
	private readonly editions: Record<TranslationId, TextEdition>
	private readonly loaded: Partial<Record<TranslationId, SqliteBibleProvider>> = {}
	private readonly loading = new Map<TranslationId, Promise<SqliteBibleProvider>>()
	private constructor(db: Database, editions: Record<TranslationId, TextEdition>) {
		this.db = db
		this.editions = editions
	}
	/** Opens the Bible with every translation's inventory loaded, for scripts that read them all. */
	static async open(db: Database) {
		try {
			await checkBibleStorage(db)
			const service = await BibleService.create(db)
			await Promise.all(translationIdSchema.options.map((id) => service.load(id)))
			return service
		} catch (error) {
			await db.close()
			throw error
		}
	}
	/** Reads only the editions; each translation's verse inventory loads the first time it's needed. */
	static async create(db: Database) {
		const editions = {} as Record<TranslationId, TextEdition>
		for (const id of translationIdSchema.options)
			editions[id] = textEditionSchema.parse(
				await db.get('SELECT * FROM editions WHERE translationId = ?', [id]),
			)
		return new BibleService(db, editions)
	}
	/** Every provider; complete only once each translation is loaded, as open() does. */
	get providers(): Readonly<Record<TranslationId, SqliteBibleProvider>> {
		return this.loaded as Record<TranslationId, SqliteBibleProvider>
	}
	private load(id: TranslationId) {
		let task = this.loading.get(id)
		if (!task) {
			task = SqliteBibleProvider.open({ db: this.db, edition: this.editions[id] }).then(
				(provider) => (this.loaded[id] = provider),
				(error: unknown) => {
					this.loading.delete(id)
					throw error
				},
			)
			this.loading.set(id, task)
		}
		return task
	}
	private provider(id: TranslationId) {
		const provider = this.loaded[id]
		if (!provider) throw new InventoryNotLoaded(id)
		return provider
	}
	/** Runs a synchronous lookup, loading each translation it turns out to need. */
	async withInventory<T>(lookup: () => T): Promise<T> {
		for (;;) {
			try {
				return lookup()
			} catch (error) {
				if (!(error instanceof InventoryNotLoaded)) throw error
				await this.load(error.translationId)
			}
		}
	}

	private maps?: EditionMaps
	mapPassage(from: TranslationId, ranges: readonly PassageRange[], to: TranslationId) {
		const boundaries = (translation: TranslationId, book: BookId, chapter: number) =>
			this.provider(translation).verseNumbers(book, chapter)
		this.maps ??= loadEditionMaps(versificationJson, this.listTranslations())
		const selected = [
			...new Map(
				expandRanges(ranges, from, boundaries).map((ref) => [verseKey(ref), ref]),
			).values(),
		].sort((a, b) =>
			a.book < b.book ? -1 : a.book > b.book ? 1 : a.chapter - b.chapter || a.verse - b.verse,
		)
		const map = editionPairMap(this.maps, from, to, (id) =>
			selected.filter((ref) => boundaries(id, ref.book, ref.chapter).includes(ref.verse)),
		)
		return mapPassage(map, from, ranges, boundaries, to)
	}
	close() {
		return this.db.close()
	}
	listTranslations() {
		return translationIdSchema.options.map((id) => this.editions[id])
	}
	resolveReference(
		reference: string,
		translationId: TranslationId,
		oldTestamentTranslationId?: TranslationId,
	): InsertionPreview {
		const parsed = parseReference(
			reference,
			translationId,
			(translation, book, chapter) => this.provider(translation).verseNumbers(book, chapter),
			oldTestamentTranslationId,
		)
		if (parsed.kind === 'error') return parsed
		const edition = this.editions[parsed.translation]
		return { ...parsed, edition, numberingSystem: edition.versificationId }
	}
	async getPassage(translationId: TranslationId, ranges: readonly PassageRange[]) {
		return (await this.load(translationId)).getPassage(ranges)
	}
	refExists(translationId: TranslationId, ref: VerseRef): boolean {
		return (
			books.some((book) => book.id === ref.book) &&
			this.provider(translationId).verseNumbers(ref.book, ref.chapter).includes(ref.verse)
		)
	}
}
