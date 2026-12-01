import type { Corpus } from '@margin/services/ports'

export type CorpusManifest = Record<Corpus, { url: string; bytes: number; encodedBytes: number }>

export type WorkerRequest = { id: number } & (
	| { type: 'open'; corpus: Corpus }
	| { type: 'all'; handle: number; sql: string; params: readonly unknown[] }
	| { type: 'userVersion'; handle: number }
	| { type: 'close'; handle: number }
)

export type WorkerResponse =
	{ id: number; ok: true; value: unknown } | { id: number; ok: false; message: string }

/** What opening a corpus took, for the console and the prototype's measurements. */
export interface OpenReport {
	corpus: Corpus
	storage: 'opfs-sahpool' | 'memory'
	downloaded: boolean
	encodedBytes: number
	bytes: number
	ms: number
}
