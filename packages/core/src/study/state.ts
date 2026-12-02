import { create } from 'zustand'
import type { Editor } from 'tldraw'
import { toast } from '@margin/ui/toast'
import { UserFacingError, userMessage } from '@margin/contract/errors'
import type { PersistedStudy } from '@margin/contract/study/migrations'
import { studyFingerprint } from '@margin/contract/study/fingerprint'
import type { LibraryFolder, LockNotice, StudySummary } from '@margin/contract/ipc/contract'
import type { SaveState } from '../app/SaveIndicator'
import type { Autosave } from './autosave'
type Session = {
	base: string
	study: PersistedStudy
	state: SaveState
	blocked: boolean
}
interface StudyState {
	setup: 'pending' | 'done' | null
	libraryPath: string
	libraryFolder: LibraryFolder | null
	currentId: string | null
	studies: StudySummary[]
	sessions: Record<string, Session>
	readOnly: boolean
	lock: LockNotice | null
	ready: boolean
	closing: boolean
}
export const useStudySession = create<StudyState>(() => ({
	setup: null,
	libraryPath: '',
	libraryFolder: null,
	currentId: null,
	studies: [],
	sessions: {},
	readOnly: false,
	lock: null,
	ready: false,
	closing: false,
}))
export const editors = new Map<string, Editor>()
export const pendingDocumentChanges = new Set<string>()
export const stagings = new Map<string, Autosave>()
export const autosaves = new Map<string, Autosave>()
let bootstrap: Editor | null = null
let sequence = 0
// Every edit advances a study's sequence; kept out of the store so edits don't re-render subscribers.
const sequences = new Map<string, number>()
export const sequenceOf = (id: string) => sequences.get(id) ?? 0
export const advanceSequence = (id: string) => {
	sequences.set(id, ++sequence)
	return sequence
}
export const forgetSequence = (id: string) => sequences.delete(id)
export const getBootstrap = () => bootstrap
export const setBootstrap = (editor: Editor | null) => {
	bootstrap = editor
}
export const current = () => {
	const state = useStudySession.getState()
	return state.currentId ? state.sessions[state.currentId] : undefined
}
export function update(id: string, change: Partial<Session>) {
	useStudySession.setState((state) => {
		const session = state.sessions[id]
		return session ? { sessions: { ...state.sessions, [id]: { ...session, ...change } } } : {}
	})
}
export function unwrap<T>(
	result: { ok: true; data: T } | { ok: false; error: { message: string } },
): T {
	if (!result.ok) throw new UserFacingError(result.error.message)
	return result.data
}
export function report(error: unknown) {
	toast.error(userMessage(error, 'Margin couldn’t finish this action. Try again.'))
}
export function install(study: PersistedStudy) {
	advanceSequence(study.id)
	useStudySession.setState((state) => ({
		currentId: study.id,
		sessions: {
			...state.sessions,
			[study.id]: {
				study,
				base: studyFingerprint(study),
				state: 'saved',
				blocked: false,
			},
		},
	}))
}
export async function refreshStudies() {
	useStudySession.setState({ studies: unwrap(await window.margin.library.listStudies()) })
}
