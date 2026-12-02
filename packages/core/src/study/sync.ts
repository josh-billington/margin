/** Keeping open studies in step with the library: reloads, conflicts and library events. */
import { validateLoadedAnnotations } from '../canvas/annotations/recovery'
import { toast } from '@margin/ui/toast'
import { studyFingerprint } from '@margin/contract/study/fingerprint'
import { loadSnapshot } from 'tldraw'
import { type PersistedStudy } from '@margin/contract/study/migrations'
import type { LibraryEvent } from '@margin/contract/ipc/contract'
import { snapshot, studySnapshot } from './editor'
import {
	useStudySession,
	editors,
	autosaves,
	stagings,
	pendingDocumentChanges,
	update,
	unwrap,
	report,
	install,
	forgetSequence,
	refreshStudies,
} from './state'
import { saveCopy } from './saving'

export function reload(study: PersistedStudy) {
	const existingEditor = editors.get(study.id)
	if (existingEditor) {
		try {
			studySnapshot(study, existingEditor)
		} catch (error) {
			update(study.id, { state: 'error', blocked: true })
			throw error
		}
	}
	autosaves.get(study.id)?.cancel()
	const editor = editors.get(study.id)
	if (editor) {
		const camera = editor.getCamera()
		loadSnapshot(editor.store, studySnapshot(study, editor))
		editor.clearHistory()
		editor.selectNone()
		editor.setCamera(camera)
		validateLoadedAnnotations(editor)
	}
	stagings.get(study.id)?.cancel()
	pendingDocumentChanges.delete(study.id)
	update(study.id, { study, base: studyFingerprint(study), state: 'saved', blocked: false })
}
async function externalReload(study: PersistedStudy) {
	const session = useStudySession.getState().sessions[study.id]
	const editor = editors.get(study.id)
	if (session && (pendingDocumentChanges.has(study.id) || session.state !== 'saved')) {
		editor?.updateInstanceState({ isReadonly: true })
		try {
			const copy = unwrap(
				await window.margin.library.createStudy({
					title: `${session.study.title} (conflict copy)`,
					document: editor ? snapshot(editor) : session.study.document,
				}),
			)
			reload(study)
			install(copy)
			await refreshStudies()
			toast.warning('This study changed outside Margin. Your edits are saved in a conflict copy.')
		} catch (error) {
			update(study.id, { state: 'error', blocked: true })
			throw error
		} finally {
			editor?.updateInstanceState({ isReadonly: useStudySession.getState().readOnly })
		}
	} else reload(study)
}
const conflictTasks = new Map<string, Promise<void>>()
export function conflict(copy: PersistedStudy, originalId: string): Promise<void> {
	const existing = conflictTasks.get(copy.id)
	if (existing) return existing
	const task = applyConflict(copy, originalId).catch((error: unknown) => {
		conflictTasks.delete(copy.id)
		throw error
	})
	conflictTasks.set(copy.id, task)
	return task
}
async function applyConflict(copy: PersistedStudy, originalId: string) {
	autosaves.get(originalId)?.cancel()
	const editor = editors.get(originalId)
	editor?.updateInstanceState({ isReadonly: true })
	try {
		const local = useStudySession.getState().sessions[originalId]
		const latestDocument = editor ? snapshot(editor) : local?.study.document
		let preferredCopy = copy
		if (
			local &&
			latestDocument &&
			JSON.stringify(latestDocument) !== JSON.stringify(copy.document)
		) {
			const latestCopy = unwrap(
				await window.margin.library.createStudy({
					title: `${local.study.title} (conflict copy)`,
					document: latestDocument,
				}),
			)
			preferredCopy = latestCopy
		}

		const original = unwrap(await window.margin.library.openStudy({ studyId: originalId }))
		reload(original)
		if (!useStudySession.getState().sessions[copy.id]) {
			const currentId = useStudySession.getState().currentId
			install(copy)
			if (currentId && currentId !== originalId) useStudySession.setState({ currentId })
		}
		if (preferredCopy.id !== copy.id) install(preferredCopy)
		toast.warning('This study changed outside Margin. Your edits are saved in a conflict copy.')
	} catch (error) {
		update(originalId, { state: 'error', blocked: true })
		throw error
	} finally {
		const { readOnly, closing } = useStudySession.getState()
		editor?.updateInstanceState({ isReadonly: readOnly || closing })
	}
}
export function handleLibraryEvent(event: LibraryEvent) {
	return (async () => {
		switch (event.kind) {
			case 'lock-lost':
				useStudySession.setState({ readOnly: true, lock: null })
				for (const editor of editors.values()) editor.updateInstanceState({ isReadonly: true })
				toast.warning('This library is now read-only. Another copy of Margin may have taken over.')
				break
			case 'keep-open':
				useStudySession.setState({ closing: false })
				for (const editor of editors.values())
					editor.updateInstanceState({ isReadonly: useStudySession.getState().readOnly })
				break
			case 'list':
				await refreshStudies()
				break
			case 'reload':
				await externalReload(event.study)
				toast.info(
					'Margin reloaded this study after a change outside the app. You can no longer undo earlier edits.',
				)
				break
			case 'conflict':
				await conflict(event.study, event.originalId)
				await refreshStudies()
				break
			case 'deleted':
				autosaves.get(event.studyId)?.cancel()
				update(event.studyId, { state: 'error', blocked: true })
				toast.warning(
					'Margin can no longer find this study’s file. Save a copy or close the study.',
					{
						action: {
							label: 'Save a copy',
							onClick: () => {
								useStudySession.setState({ currentId: event.studyId })
								void saveCopy()
							},
						},
						cancel: {
							label: 'Close',
							onClick: () => {
								void closeMissing(event.studyId).catch(report)
							},
						},
					},
				)
				break
			case 'error':
				autosaves.get(event.studyId)?.cancel()
				update(event.studyId, { state: 'error', blocked: true })
				toast.error(event.message)
				break
			case 'recovery':
				toast.info('Margin found a newer recovery copy of this study.', {
					action: {
						label: 'Save the recovery copy',
						onClick: () => {
							void window.margin.library
								.createStudy({
									title: `${event.study.title} (recovered)`,
									document: event.study.document,
								})
								.then((result) => {
									install(unwrap(result))
									return refreshStudies()
								})
								.catch(report)
						},
					},
				})
				break
		}
	})().catch(report)
}
export async function closeMissing(id: string) {
	unwrap(await window.margin.library.closeStudy({ studyId: id }))
	pendingDocumentChanges.delete(id)
	stagings.get(id)?.cancel()
	stagings.delete(id)
	autosaves.get(id)?.cancel()
	autosaves.delete(id)
	editors.delete(id)
	forgetSequence(id)
	useStudySession.setState((state) => {
		const sessions = { ...state.sessions }
		delete sessions[id]
		return { sessions, currentId: state.currentId === id ? null : state.currentId }
	})
}
