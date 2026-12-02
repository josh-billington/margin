/// <reference lib="webworker" />
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'
import type { Database as SqliteDb, SAHPoolUtil, Sqlite3Static } from '@sqlite.org/sqlite-wasm'
import type { Corpus } from '@margin/services/ports'
import type { CorpusManifest, OpenReport, WorkerRequest, WorkerResponse } from './protocol'

/**
 * Both corpora, opened read-only in this one worker. Each is fetched once and kept: in the
 * opfs-sahpool VFS when this tab can take the pool (file-backed, little memory), otherwise as bytes
 * in the Cache API, deserialized into memory. The pool is exclusive, so a second tab falls back.
 */
declare const self: DedicatedWorkerGlobalScope

const POOL = 'margin-corpora'
const CACHE = 'margin-corpora-v1'

let sqlite3: Promise<Sqlite3Static> | undefined
let pool: Promise<SAHPoolUtil | null> | undefined
let manifest: Promise<CorpusManifest> | undefined
const handles = new Map<number, SqliteDb>()
let nextHandle = 1

const init = () => (sqlite3 ??= sqlite3InitModule())
const getManifest = () =>
	(manifest ??= fetch('/corpus/manifest.json').then(async (response) => {
		if (!response.ok) throw new Error(`Corpus manifest: HTTP ${response.status}`)
		return (await response.json()) as CorpusManifest
	}))
const getPool = () =>
	(pool ??= init().then(async (sqlite) => {
		try {
			// Without preserveOnInitFailure a failed install (another tab holds the pool) tries to
			// delete the whole pool directory, which would throw away the other tab's corpora.
			return await sqlite.installOpfsSAHPoolVfs({
				name: POOL,
				initialCapacity: 6,
				preserveOnInitFailure: true,
			})
		} catch (error) {
			console.warn('[margin-web] opfs-sahpool unavailable, using memory', error)
			return null
		}
	}))

/** A stream of the corpus from the network; the browser decodes its brotli `Content-Encoding`. */
async function download(url: string) {
	const response = await fetch(url)
	if (!response.ok || !response.body) throw new Error(`Corpus download: HTTP ${response.status}`)
	return response.body
}

async function openInPool({
	util,
	corpus,
	digestName,
	url,
}: {
	util: SAHPoolUtil
	corpus: Corpus
	digestName: string
	url: string
}): Promise<{ db: SqliteDb; downloaded: boolean }> {
	const target = `/${digestName}`
	const names = util.getFileNames()
	let downloaded = false
	if (!names.includes(target)) {
		for (const name of names) if (name.startsWith(`/margin-${corpus}.`)) util.unlink(name)
		const reader = (await download(url)).getReader()
		await util.importDb(target, async () => {
			const { done, value } = await reader.read()
			return done ? undefined : value
		})
		downloaded = true
	}
	return { db: new util.OpfsSAHPoolDb(target), downloaded }
}

async function openInMemory({
	sqlite,
	url,
}: {
	sqlite: Sqlite3Static
	url: string
}): Promise<{ db: SqliteDb; downloaded: boolean }> {
	const cache = await caches.open(CACHE)
	const cached = await cache.match(url)
	let downloaded = false
	let bytes: Uint8Array<ArrayBuffer>
	if (cached) bytes = new Uint8Array(await cached.arrayBuffer())
	else {
		bytes = new Uint8Array(await new Response(await download(url)).arrayBuffer())
		downloaded = true
		// Keeping a copy is best effort: the bytes in hand open either way. (Playwright's WebKit
		// loses Cache Storage across a reload; a private window may refuse it.)
		try {
			await cache.put(url, new Response(bytes))
			// Old corpus versions are other URLs in the same cache.
			for (const request of await cache.keys())
				if (!request.url.endsWith(url) && sameCorpus(request.url, url)) await cache.delete(request)
		} catch (error) {
			console.warn('[margin-web] corpus not cached', error)
		}
	}
	const db = new sqlite.oo1.DB(':memory:', 'c')
	const pointer = sqlite.wasm.allocFromTypedArray(bytes)
	const result = sqlite.capi.sqlite3_deserialize(
		db.pointer!,
		'main',
		pointer,
		bytes.byteLength,
		bytes.byteLength,
		sqlite.capi.SQLITE_DESERIALIZE_FREEONCLOSE | sqlite.capi.SQLITE_DESERIALIZE_READONLY,
	)
	if (result !== 0) {
		db.close()
		throw new Error(`sqlite3_deserialize failed: ${result}`)
	}
	return { db, downloaded }
}

const sameCorpus = (a: string, b: string) =>
	a.split('/').pop()?.split('.')[0] === b.split('/').pop()?.split('.')[0]

async function open(corpus: Corpus): Promise<{ handle: number; report: OpenReport }> {
	const started = performance.now()
	const [sqlite, entries] = await Promise.all([init(), getManifest()])
	const entry = entries[corpus]
	const digestName = entry.url.split('/').pop()!
	const util = await getPool()
	const { db, downloaded } = util
		? await openInPool({ util, corpus, digestName, url: entry.url })
		: await openInMemory({ sqlite, url: entry.url })
	db.exec('PRAGMA query_only = 1')
	const handle = nextHandle++
	handles.set(handle, db)
	return {
		handle,
		report: {
			corpus,
			storage: util ? 'opfs-sahpool' : 'memory',
			downloaded,
			encodedBytes: entry.encodedBytes,
			bytes: entry.bytes,
			ms: Math.round(performance.now() - started),
		},
	}
}

function db(handle: number) {
	const found = handles.get(handle)
	if (!found) throw new Error('Database is closed')
	return found
}

function all(handle: number, sql: string, params: readonly unknown[]) {
	return db(handle).exec({
		sql,
		bind: params.length ? (params as never) : undefined,
		rowMode: 'object',
		returnValue: 'resultRows',
	})
}

async function handle(request: WorkerRequest): Promise<unknown> {
	switch (request.type) {
		case 'open':
			return open(request.corpus)
		case 'all':
			return all(request.handle, request.sql, request.params)
		case 'userVersion':
			return db(request.handle).selectValue('PRAGMA user_version')
		case 'close':
			handles.get(request.handle)?.close()
			handles.delete(request.handle)
			return null
	}
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
	const request = event.data
	handle(request).then(
		(value) => self.postMessage({ id: request.id, ok: true, value } satisfies WorkerResponse),
		(error: unknown) =>
			self.postMessage({
				id: request.id,
				ok: false,
				message: error instanceof Error ? error.message : String(error),
			} satisfies WorkerResponse),
	)
}
