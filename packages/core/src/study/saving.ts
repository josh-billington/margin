/** Staging edits to the main process and saving them to the study file. */
import { UserFacingError } from '@margin/contract/errors'
import { STUDY_SCHEMA_VERSION } from '@margin/contract/study/types'
import { studyFingerprint } from '@margin/contract/study/fingerprint'
import { Autosave } from './autosave'
import type { Editor } from 'tldraw'
import { documentVersion, type PersistedStudy } from '@margin/contract/study/migrations'
import { attachEditor, snapshot } from './editor'
import {
	useStudySession,
	editors,
	autosaves,
	stagings,
	pendingDocumentChanges,
	current,
	update,
	unwrap,
	report,
	install,
	sequenceOf,
	advanceSequence,
	refreshStudies,
} from './state'
import { conflict, closeMissing } from './sync'

const STAGING_MS = 250
export async function flushStudies() {
	try {
		const staged = await Promise.allSettled([
			...[...pendingDocumentChanges].map(stage),
			...[...stagings.values()].map((staging) => staging.flush()),
		])
		for (const result of staged) if (result.status === 'rejected') throw result.reason
		for (const [id, session] of Object.entries(useStudySession.getState().sessions)) {
			if (session.state === 'error')
				throw new UserFacingError(
					'Margin couldn’t save your changes. Try again or save a copy before closing or switching studies.',
				)
			await autosaves.get(id)?.flush()
			if (useStudySession.getState().sessions[id]?.state === 'unsaved') await save(id)
		}
		for (const [studyId, editor] of editors) {
			const { x, y, z } = editor.getCamera()
			unwrap(await window.margin.camera.set({ studyId, camera: { x, y, z } }))
		}
		unwrap(await window.margin.library.flush())
		return true
	} catch (error) {
		report(error)
		return false
	}
}
export async function flushBeforeClose(reason: 'checkpoint' | 'close' = 'close') {
	if (reason === 'checkpoint') return flushStudies()
	useStudySession.setState({ closing: true })
	for (const editor of editors.values()) editor.updateInstanceState({ isReadonly: true })
	const ok = await flushStudies()
	if (pendingDocumentChanges.size) return false
	const dirty = Object.values(useStudySession.getState().sessions)
		.filter((session) => session.state !== 'saved')
		.map(({ study }) => ({ studyId: study.id, sequence: sequenceOf(study.id) }))
	return ok && !dirty.length ? true : { dirty }
}
export async function save(id: string) {
	await stage(id)
	await stagings.get(id)?.flush()
	const session = useStudySession.getState().sessions[id]
	if (!session || session.state === 'saved') return
	if (session.blocked)
		throw new UserFacingError(
			'This study changed outside Margin or its file is missing. Save a copy or close the study.',
		)
	update(id, { state: 'saving' })
	const sequence = sequenceOf(id)
	try {
		const result = unwrap(
			await window.margin.library.saveStudy({
				study: session.study,
				sequence,
				base: session.base,
			}),
		)
		if (result.conflict) {
			await conflict(result.study, id)
		} else {
			const latest = useStudySession.getState().sessions[id]
			if (latest)
				update(id, {
					base: studyFingerprint(result.study),
					study: {
						...latest.study,
						revision: result.study.revision,
						updatedAt: result.study.updatedAt,
					},
					state: sequenceOf(id) === sequence ? 'saved' : 'unsaved',
				})
		}
	} catch (error) {
		update(id, { state: 'error' })
		report(error)
		throw error
	}
}
export async function stage(id: string) {
	if (!pendingDocumentChanges.has(id)) return
	const session = useStudySession.getState().sessions[id]
	const editor = editors.get(id)
	if (!session || !editor) return
	const study = withCurrentDocument(session.study, editor)
	pendingDocumentChanges.delete(id)
	update(id, { study })
	try {
		unwrap(await window.margin.library.stageStudy({ study, sequence: sequenceOf(id) }))
	} catch (error) {
		pendingDocumentChanges.add(id)
		update(id, { state: 'error' })
		report(error)
		throw error
	}
}
export function withCurrentDocument(study: PersistedStudy, editor: Editor) {
	const document = snapshot(editor)
	const required =
		study.schemaVersion === STUDY_SCHEMA_VERSION ? STUDY_SCHEMA_VERSION : documentVersion(document)
	const schemaVersion = required > study.schemaVersion ? required : study.schemaVersion
	return { ...study, schemaVersion, document }
}
export function changed(id: string) {
	const session = useStudySession.getState().sessions[id]
	if (!session || useStudySession.getState().readOnly) return
	pendingDocumentChanges.add(id)
	advanceSequence(id)
	const state = session.blocked ? 'error' : 'unsaved'
	if (session.state !== state) update(id, { state })
	stagings.get(id)?.schedule()
	if (!session.blocked) autosaves.get(id)?.schedule()
}
export function attachStudyEditor(id: string | null, editor: Editor) {
	if (id) {
		stagings.get(id)?.cancel()
		const staging = new Autosave(() => stage(id), STAGING_MS, STAGING_MS)
		stagings.set(id, staging)
		editor.disposables.add(() => {
			staging.cancel()
			if (stagings.get(id) === staging) stagings.delete(id)
		})
	}
	attachEditor(
		id,
		editor,
		() => {
			if (id) return save(id)
			return Promise.resolve()
		},
		() => {
			if (id) changed(id)
		},
	)
}
export async function saveCopy() {
	const session = current()
	if (!session) return
	const editor = editors.get(session.study.id)
	editor?.updateInstanceState({ isReadonly: true })
	try {
		await stage(session.study.id)
		await stagings.get(session.study.id)?.flush()
		const copy = unwrap(
			await window.margin.library.createStudy({
				title: `${session.study.title} (copy)`,
				document: editor ? snapshot(editor) : session.study.document,
			}),
		)
		autosaves.get(session.study.id)?.cancel()
		await closeMissing(session.study.id)
		install(copy)
		await refreshStudies()
	} catch (error) {
		report(error)
	} finally {
		editor?.updateInstanceState({ isReadonly: useStudySession.getState().readOnly })
	}
}
