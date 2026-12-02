import Database from 'better-sqlite3'
import { isDeepStrictEqual } from 'node:util'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { books } from '@margin/contract/bible/books'
import { decodeVerseTokens } from '@margin/contract/bible/storage'
import { textEditionSchema } from '@margin/contract/bible/types'
import { importUsfm } from '../import-bible/usfm'
import { readSource, sha256, sourcePinSchema } from '../import-bible/sources'
import { readZip } from '../import-bible/zip'
import { annotatedTokens, assertTokenEquality } from './spans'
import { parseDictionary } from './dictionaries'
import { mapBdb, parseBdb } from './bdb'
import {
	decodeSpans,
	encodeSpans,
	tokenFingerprint,
	LEXICON_STORAGE_VERSION,
} from '../../src/main/adapters/lexiconStorage'

const dictionaryPin = sourcePinSchema.omit({ translationId: true, book: true, retrievedAt: true })
const bdbFiles = z.enum(['BrownDriverBriggs.xml', 'LexicalIndex.xml', 'AugIndex.xml', 'readme.md'])
const coverage = ({ ids, mapped }: { ids: Set<string>; mapped: ReadonlySet<string> }) => ({
	total: ids.size,
	matched: [...ids].filter((id) => mapped.has(id)).length,
})

export async function buildLexicon(root: string) {
	const pins = z
		.object({
			sources: z.array(sourcePinSchema),
			lexiconSources: z.array(dictionaryPin).length(2),
			bdbSources: z.array(dictionaryPin.extend({ filename: bdbFiles })).length(4),
		})
		.parse(JSON.parse(await readFile(join(root, 'data/sources.json'), 'utf8')))
	const kjv = pins.sources.find((pin) => pin.translationId === 'kjv')
	if (!kjv) throw new Error('Missing KJV source pin')
	const zip = readZip(await readSource(kjv, join(root, 'data/raw')))
	const dictionaries = await Promise.all(
		pins.lexiconSources.map(async (pin) => ({
			pin,
			raw: (await readSource(pin, join(root, 'data/raw'))).toString('utf8'),
		})),
	)
	const bdbSources = new Map(
		await Promise.all(
			pins.bdbSources.map(async (pin): Promise<[z.infer<typeof bdbFiles>, string]> => [
				pin.filename,
				(await readSource(pin, join(root, 'data/raw'))).toString('utf8'),
			]),
		),
	)
	const bdbSource = (filename: z.infer<typeof bdbFiles>) => {
		const source = bdbSources.get(filename)
		if (!source) throw new Error(`Missing BDB source: ${filename}`)
		return source
	}
	const bdb = parseBdb(bdbSource('BrownDriverBriggs.xml'))
	if (bdb.size !== 11845) throw new Error(`BDB inventory mismatch: ${bdb.size}`)
	const { byStrong, missingBdb, augmentedMismatches } = mapBdb({
		entries: bdb,
		lexicalXml: bdbSource('LexicalIndex.xml'),
		augmentedXml: bdbSource('AugIndex.xml'),
	})
	const bdbNotice = bdbSource('readme.md')
	const otHebrewIds = new Set<string>()
	const dictionaryHebrewIds = new Set<string>()
	const out = join(root, 'resources/lexicon')
	await mkdir(out, { recursive: true })
	const temporary = join(root, 'data/raw/margin-lexicon.build.sqlite')
	await rm(temporary, { force: true })
	const bible = new Database(join(root, 'resources/bible/margin-bible.sqlite'), {
		readonly: true,
		fileMustExist: true,
	})
	const db = new Database(temporary)
	let verseCount = 0,
		spanCount = 0,
		entryCount = 0
	try {
		const edition = textEditionSchema.parse(
			bible.prepare("SELECT * FROM editions WHERE translationId='kjv'").get(),
		)
		db.exec(`CREATE TABLE metadata (edition TEXT NOT NULL);
			CREATE TABLE verses (book TEXT, chapter INTEGER, verse INTEGER, fingerprint TEXT NOT NULL, spans BLOB NOT NULL, PRIMARY KEY(book,chapter,verse)) WITHOUT ROWID;
			CREATE TABLE entries (id TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID;
			CREATE TABLE bdb_entries (id TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID;
			PRAGMA user_version = ${LEXICON_STORAGE_VERSION};`)
		db.prepare('INSERT INTO metadata VALUES (?)').run(JSON.stringify(edition))
		const insertVerse = db.prepare('INSERT INTO verses VALUES (?,?,?,?,?)')
		const insertEntry = db.prepare('INSERT INTO entries VALUES (?,?)')
		const insertBdb = db.prepare('INSERT INTO bdb_entries VALUES (?,?)')
		const corpusVerse = bible.prepare(
			"SELECT content FROM verses WHERE translationId='kjv' AND book=? AND chapter=? AND verse=?",
		)
		db.transaction(() => {
			for (const book of books) {
				const file = [...zip].find(([name]) => name.endsWith(`${book.id}eng-kjv.usfm`))
				if (!file) throw new Error(`Missing ${book.id}`)
				const source = file[1].toString('utf8')
				const imported = importUsfm(book.id, source)
				let chapter = 0
				for (const line of source.split(/\r?\n/)) {
					const c = /^\\c\s+(\d+)/.exec(line)
					if (c) chapter = Number(c[1])
					const v = /^\\v\s+(\d+)\s+([\s\S]*)$/.exec(line)
					if (!v) continue
					const verseNumber = Number(v[1])
					const ref = { book: book.id, chapter, verse: verseNumber }
					const verse = imported.verses.find(
						(value) => value.ref.chapter === chapter && value.ref.verse === verseNumber,
					)
					if (!verse) throw new Error(`Missing imported verse ${JSON.stringify(ref)}`)
					const text = (v[2] ?? '')
						.trim()
						.replace(/\\f\s[\s\S]*?\\f\*/g, '')
						.replace(/^¶\s*/, '')
						.trim()
					const annotated = annotatedTokens(ref, text)
					const label = `${book.id} ${chapter}:${verseNumber}`
					assertTokenEquality(annotated.tokens, verse.tokens, label)
					const row = z
						.object({ content: z.string() })
						.parse(corpusVerse.get(book.id, chapter, verseNumber))
					assertTokenEquality(annotated.tokens, decodeVerseTokens(row.content), label)
					const compact = encodeSpans(annotated.spans, verse.tokens)
					if (!isDeepStrictEqual(decodeSpans(compact, ref, verse.tokens), annotated.spans))
						throw new Error(`Lexicon span round trip failed at ${label}`)
					insertVerse.run(book.id, chapter, verseNumber, tokenFingerprint(verse.tokens), compact)
					verseCount++
					spanCount += annotated.spans.length
					if (book.testament === 'old') {
						for (const span of annotated.spans) {
							for (const id of span.ids) if (id.startsWith('H')) otHebrewIds.add(id)
						}
					}
				}
			}
			if (
				verseCount !== 31102 ||
				z
					.object({ n: z.number() })
					.parse(bible.prepare("SELECT count(*) n FROM verses WHERE translationId='kjv'").get())
					.n !== verseCount
			)
				throw new Error('KJV inventory mismatch')
			for (const { pin, raw } of dictionaries) {
				const language = pin.filename.includes('hebrew') ? 'Hebrew' : 'Greek'
				for (const entry of parseDictionary(raw, language)) {
					insertEntry.run(entry.id, JSON.stringify(entry))
					if (language === 'Hebrew') dictionaryHebrewIds.add(entry.id)
					entryCount++
				}
			}
			for (const [id, entries] of byStrong) insertBdb.run(id, JSON.stringify(entries))
		})()
		db.exec('VACUUM')
		if (db.pragma('integrity_check', { simple: true }) !== 'ok')
			throw new Error('Lexicon integrity check failed')
		const mapped = new Set(byStrong.keys())
		const bdbCoverage = {
			kjvOldTestamentHebrewIds: coverage({ ids: otHebrewIds, mapped }),
			strongsHebrewDictionaryIds: coverage({ ids: dictionaryHebrewIds, mapped }),
		}
		const manifest = {
			schemaVersion: LEXICON_STORAGE_VERSION,
			importerVersion: 3,
			edition,
			verseCount,
			spanCount,
			entryCount,
			bibleSource: kjv,
			dictionarySources: pins.lexiconSources,
			license:
				'Original Strong dictionaries are public domain. Their Open Scriptures digital editions and Margin’s adapted Strong data are CC BY-SA 3.0. The separate BDB data and indexes are CC BY 4.0; see the BDB notice and attribution. Margin bundles content only, no Open Scriptures code.',
			normalization:
				'JSON data parsed without evaluation. Fields renamed, whitespace trimmed. USFM source spans mapped to unchanged display tokens; every KJV verse compared with the read-only bundled Bible DB. No inferred tags.',
			sourceNotices: dictionaries.map(({ pin, raw }) => ({
				filename: pin.filename,
				notice: raw.slice(0, raw.indexOf('*/') + 2),
			})),
			bdb: {
				sources: pins.bdbSources,
				license: 'Creative Commons Attribution 4.0 International',
				licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
				attribution: 'Open Scriptures Hebrew Bible Project',
				notice: bdbNotice,
				normalization:
					'XML converted to typed, plain-text sense trees with expanded grammar; Strong’s links come from LexicalIndex, ordered by AugIndex where consistent. No spelling-based matches.',
				entryCount: bdb.size,
				mappedStrongIds: byStrong.size,
				coverage: bdbCoverage,
				missingBdb,
				augmentedMismatches,
			},
			checksum: sha256(await readFile(temporary)),
		}
		await writeFile(join(out, 'lexicon.manifest.json'), JSON.stringify(manifest, null, '\t') + '\n')
		console.info('BDB Strong’s coverage:', bdbCoverage)
	} finally {
		db.close()
		bible.close()
	}
	await rename(temporary, join(out, 'margin-lexicon.sqlite'))
	console.info(`Lexicon: ${verseCount} verified verses, ${spanCount} spans, ${entryCount} entries`)
}
