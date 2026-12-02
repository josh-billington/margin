// Node-backed services for adapter tests: the app itself builds these through createServices.
import { join } from 'node:path'
import { AppDataStore as SharedAppDataStore } from '@margin/services/appData/store'
import { Library as SharedLibrary } from '@margin/services/library/library'
import { acquireLibraryLock as acquire } from '@margin/services/library/lock'
import { STUDIES_FOLDER, studyFileName } from '@margin/contract/library'
import { createFileStore, createFileWatch } from './files'
import { host, clock, diagnostics, hasher } from './host'
import { atomicWrite } from './atomic'
export type { LibraryEvent } from '@margin/services/library/library'
export type { LibraryLock, LibraryLockOwner } from '@margin/services/library/lock'

export class Library extends SharedLibrary {
	/** Settles once every folder watcher has finished its initial scan. */
	readonly watching: () => Promise<unknown>
	constructor(path: string, appData: string, write = atomicWrite) {
		const files = createFileWatch(path)
		const ready: Promise<void>[] = []
		super({
			path,
			files: createFileStore({ root: path, write }),
			appData: createFileStore({ root: appData, write }),
			watch: {
				watch: (args) => {
					const watcher = files.watch(args)
					if (watcher.ready) ready.push(watcher.ready)
					return watcher
				},
			},
			host,
			clock,
			hasher,
			diagnostics,
		})
		this.watching = () => Promise.all(ready)
	}
	file(id: string) {
		return join(this.path, STUDIES_FOLDER, studyFileName(id))
	}
}

export class AppDataStore extends SharedAppDataStore {
	constructor(readonly path: string) {
		super({
			files: createFileStore({ root: path }),
			clock,
			setupComplete: process.env.MARGIN_LIBRARY_DIR !== undefined,
		})
	}
}

export const acquireLibraryLock = (path: string) =>
	acquire({ files: createFileStore({ root: path }), host, clock, scope: path })
