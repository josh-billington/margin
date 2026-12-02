import { FileError } from '@margin/services/ports'
import type { FileStore } from '@margin/services/ports'

/**
 * A FileStore over one IndexedDB object store. Keys are `root/path`; a directory is an entry of
 * its own so an empty one lists. Each operation is one IndexedDB transaction, which gives the
 * atomic replace and exclusive create the Library relies on.
 */
type Entry = { kind: 'file'; content: string; mtime: number } | { kind: 'dir'; mtime: number }

const DB_NAME = 'margin-web'
const STORE = 'files'

let opened: Promise<IDBDatabase> | undefined
function database() {
	return (opened ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1)
		request.onupgradeneeded = () => request.result.createObjectStore(STORE)
		request.onsuccess = () => resolve(request.result)
		request.onerror = () => reject(request.error)
	}))
}

/*
 * Safari keeps a page it navigates away from suspended in its back/forward cache, connection and
 * all, and the next page's `indexedDB.open` then never answers (the shared study opened from a
 * study, in the same tab). So a page that is being hidden lets go of its connection, and of any
 * it opens for a late save; a page that comes back opens a new one on its next read or write.
 */
let leaving = false
function release() {
	const closing = opened
	opened = undefined
	void closing?.then(
		(db) => db.close(),
		() => {},
	)
}
addEventListener('pagehide', () => {
	leaving = true
	release()
})
addEventListener('pageshow', () => {
	leaving = false
})

function done<T>(request: IDBRequest<T>) {
	return new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result)
		request.onerror = () => reject(request.error)
	})
}

async function transact<T>(
	mode: IDBTransactionMode,
	action: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
	const transaction = (await database()).transaction(STORE, mode, { durability: 'strict' })
	const finished = new Promise<void>((resolve, reject) => {
		transaction.oncomplete = () => resolve()
		transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'))
		transaction.onerror = () => reject(transaction.error)
	})
	// An aborted transaction rejects `finished` too; the action's own error is the one reported.
	finished.catch(() => {})
	try {
		const result = await action(transaction.objectStore(STORE))
		await finished
		if (leaving) release()
		return result
	} catch (error) {
		try {
			transaction.abort()
		} catch {
			// Already finished.
		}
		throw error
	}
}

const parentOf = (key: string) => key.slice(0, Math.max(0, key.lastIndexOf('/')))

export function createFileStore({ root }: { root: string }): FileStore {
	const key = (path: string) => [root, path].filter(Boolean).join('/')
	const get = (store: IDBObjectStore, path: string) =>
		done(store.get(key(path))) as Promise<Entry | undefined>
	const file = async (store: IDBObjectStore, path: string) => {
		const entry = await get(store, path)
		if (entry?.kind !== 'file') throw new FileError('missing', path)
		return entry
	}
	/** Creates `dir` and its ancestors as needed, as `mkdir -p` (and the iPad's recursive write) do. */
	const ensureDirs = async (store: IDBObjectStore, dir: string, path: string) => {
		const parts = dir.split('/').filter(Boolean)
		for (let index = 1; index <= parts.length; index++) {
			const ancestor = parts.slice(0, index).join('/')
			const entry = (await done(store.get(ancestor))) as Entry | undefined
			if (entry?.kind === 'file') throw new FileError('exists', path)
			if (!entry)
				await done(store.put({ kind: 'dir', mtime: Date.now() } satisfies Entry, ancestor))
		}
	}
	const ensureParent = (store: IDBObjectStore, path: string) =>
		ensureDirs(store, parentOf(key(path)), path)
	const put = (store: IDBObjectStore, path: string, content: string) =>
		done(store.put({ kind: 'file', content, mtime: Date.now() } satisfies Entry, key(path)))
	const quota = (error: unknown, path: string) =>
		error instanceof DOMException && error.name === 'QuotaExceededError'
			? new FileError('full', path, { cause: error })
			: error
	return {
		read: (path) => transact('readonly', async (store) => (await file(store, path)).content),
		list: (dir) =>
			transact('readonly', async (store) => {
				const prefix = `${key(dir)}/`
				if (dir) {
					const entry = await get(store, dir)
					if (entry?.kind !== 'dir') throw new FileError('missing', dir)
				}
				const keys = (await done(
					store.getAllKeys(IDBKeyRange.bound(prefix, `${prefix}\uffff`)),
				)) as string[]
				return keys
					.map((candidate) => candidate.slice(prefix.length))
					.filter((name) => name && !name.includes('/'))
			}),
		writeAtomic: async ({ path, content, beforeReplace }) => {
			await beforeReplace?.()
			try {
				await transact('readwrite', async (store) => {
					await ensureParent(store, path)
					await put(store, path, content)
				})
			} catch (error) {
				throw quota(error, path)
			}
		},
		createExclusive: ({ path, content }) =>
			transact('readwrite', async (store) => {
				if (await get(store, path)) return false
				await ensureParent(store, path)
				await put(store, path, content)
				return true
			}),
		remove: (path) =>
			transact('readwrite', async (store) => {
				await file(store, path)
				await done(store.delete(key(path)))
			}),
		makeDir: (path) =>
			transact('readwrite', async (store) => {
				await ensureDirs(store, key(path), path)
			}),
		modifiedAt: (path) =>
			transact('readonly', async (store) => {
				const entry = await get(store, path)
				if (!entry) throw new FileError('missing', path)
				return entry.mtime
			}),
		move: ({ from, to }) =>
			transact('readwrite', async (store) => {
				const entry = await file(store, from)
				await ensureParent(store, to)
				await done(store.put({ ...entry, mtime: Date.now() } satisfies Entry, key(to)))
				await done(store.delete(key(from)))
			}),
	}
}
