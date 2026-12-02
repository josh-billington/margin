import { z } from 'zod'
import type {
	FlushReport,
	LibraryEvent,
	LibraryFolder,
	Preferences,
} from '@margin/contract/ipc/contract'

export interface Database {
	get(sql: string, params?: readonly unknown[]): Promise<unknown>
	all(sql: string, params?: readonly unknown[]): Promise<readonly unknown[]>
	userVersion(): Promise<number>
	close(): Promise<void>
}
export type Corpus = 'bible' | 'lexicon'
export type OpenDatabase = (corpus: Corpus) => Promise<Database>
export type FileErrorKind = 'missing' | 'exists' | 'denied' | 'readOnly' | 'full'
const ERRNO_KINDS = new Map<string, FileErrorKind>([
	['ENOENT', 'missing'],
	['EEXIST', 'exists'],
	['EACCES', 'denied'],
	['EPERM', 'denied'],
	['EROFS', 'readOnly'],
	['ENOSPC', 'full'],
])
/** The FileError kind a POSIX error code stands for, or null for codes Margin doesn't name. */
export const fileErrorKind = (code: string | undefined): FileErrorKind | null =>
	(code !== undefined && ERRNO_KINDS.get(code)) || null
export class FileError extends Error {
	constructor(
		readonly kind: FileErrorKind,
		readonly path: string,
		options?: ErrorOptions,
	) {
		super(options?.cause instanceof Error ? options.cause.message : `${kind}: ${path}`, options)
	}
}
/** Paths are posix-style and relative to the store's host-chosen root. */
export interface FileStore {
	read(path: string): Promise<string>
	list(dir: string): Promise<readonly string[]>
	writeAtomic(args: {
		path: string
		content: string
		beforeReplace?: () => Promise<void>
	}): Promise<void>
	createExclusive(args: { path: string; content: string }): Promise<boolean>
	remove(path: string): Promise<void>
	makeDir(path: string): Promise<void>
	modifiedAt(path: string): Promise<number>
	move(args: { from: string; to: string }): Promise<void>
}
export interface FileWatch {
	watch(args: {
		dir: string
		onChange: (name: string) => void
		onError: (error: unknown) => void
	}): {
		close(): Promise<void>
		/** Settles once the initial scan is done and changes will be reported. */
		ready?: Promise<void>
	}
}
export const lockOwnerSchema = z.object({
	pid: z.number().int().positive().optional(),
	hostname: z.string(),
	acquiredAt: z.string().optional(),
})
export type LibraryLockOwner = z.infer<typeof lockOwnerSchema>
export interface HostIdentity {
	current(): LibraryLockOwner
	isAlive(owner: LibraryLockOwner): boolean
}
export interface Clock {
	now(): number
}
export interface Hasher {
	sha256Hex(data: string | Uint8Array): string
}
export interface Codec {
	inflateRaw(data: Uint8Array): Uint8Array
}
export interface HostUi {
	pickFolder(current: string): Promise<string | null>
	confirmDiscard(args: {
		message: string
		detail: string
		quit: boolean
		loseChanges: boolean
	}): Promise<'keep' | 'discard'>
	requestRendererFlush(): Promise<FlushReport>
	emit(event: LibraryEvent): void
	describeFolder(path: string): LibraryFolder
	/** After a save, with the preferences it changed. */
	preferencesChanged(preferences: Preferences, changed: (keyof Preferences)[]): void
	copyText(text: string): void | Promise<void>
	showLookupMenu(args: { word: string; multiple: boolean }): Promise<void>
}
export interface Ports {
	openDatabase: OpenDatabase
	library(path: string): { files: FileStore; watch: FileWatch }
	appData: FileStore
	host: HostIdentity
	clock: Clock
	hasher: Hasher
	codec: Codec
	ui: HostUi
	diagnostics: Diagnostics
	configuration: {
		defaultLibraryPath: string
		libraryPathOverride?: string
		setupComplete: boolean
	}
}

export interface Diagnostics {
	event(name: string, details?: Record<string, string | number>): void
	failure(name: string, error: unknown): void
}
export const silentDiagnostics: Diagnostics = { event: () => {}, failure: () => {} }
