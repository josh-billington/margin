import { toast } from '@margin/ui/toast'
import { untitledTitle } from './untitled'
import { type PersistedStudy } from '@margin/contract/study/migrations'
import { snapshot } from './editor'
import {
	useStudySession,
	editors,
	autosaves,
	stagings,
	pendingDocumentChanges,
	getBootstrap,
	current,
	update,
	unwrap,
	report,
	install,
	advanceSequence,
	forgetSequence,
	refreshStudies,
} from './state'
import { flushStudies, save, withCurrentDocument } from './saving'
export { useStudySession, refreshStudies } from './state'
export { flushStudies, flushBeforeClose, attachStudyEditor, saveCopy } from './saving'
export { handleLibraryEvent } from './sync'

export async function initializeStudies() {
	try {
		const library = unwrap(await window.margin.library.getLibrary())
		useStudySession.setState({
			setup: library?.setup ?? 'done',
			libraryPath: library?.path ?? '',
			libraryFolder: library?.folder ?? null,
			readOnly: library?.readOnly ?? true,
			lock: library?.lock ?? null,
			ready: true,
		})
		if (library?.error) toast.error(library.error, { id: 'library-startup', duration: Infinity })
		else toast.dismiss('library-startup')
		if (library?.setup === 'done' && library.readOnly && !library.lock)
			toast.info('Another copy of Margin has this library open. Close it to save changes here.')
		await refreshStudies()
		await ensureStudyOpen()
	} catch (error) {
		report(error)
	}
}
let opening: Promise<void> | null = null
export function ensureStudyOpen() {
	opening ??= openInitialStudy().finally(() => {
		opening = null
	})
	return opening
}
async function openInitialStudy() {
	const state = useStudySession.getState()
	if (state.setup !== 'done' || state.currentId || state.closing) return
	const last = await window.margin.prefs.get().catch((error: unknown) => {
		report(error)
		return null
	})
	const lastId = last?.ok ? last.data.lastOpenedStudyId : undefined
	const recent = [...state.studies].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
	const pick = state.studies.find((study) => study.id === lastId) ?? recent
	if (pick) return openStudy(pick.id)
	if (state.readOnly) return
	for (let waited = 0; !getBootstrap() && editors.size === 0 && waited < 5000; waited += 50)
		await new Promise((resolve) => setTimeout(resolve, 50))
	await createStudy()
}
export async function completeSetup() {
	unwrap(await window.margin.library.completeSetup())
	await initializeStudies()
}
let navigation = 0
const openTasks = new Map<string, Promise<PersistedStudy>>()
export async function openStudy(id: string) {
	const request = ++navigation
	if (useStudySession.getState().closing || id === useStudySession.getState().currentId) return
	if (!(await flushStudies())) return
	try {
		if (!useStudySession.getState().sessions[id]) {
			let task = openTasks.get(id)
			if (!task) {
				task = window.margin.library.openStudy({ studyId: id }).then(unwrap)
				openTasks.set(id, task)
			}
			let study: PersistedStudy
			try {
				study = await task
			} finally {
				if (openTasks.get(id) === task) openTasks.delete(id)
			}
			if (request !== navigation || useStudySession.getState().closing) return
			if (!useStudySession.getState().sessions[id]) install(study)
		}
		if (request === navigation && !useStudySession.getState().closing)
			useStudySession.setState({ currentId: id })
	} catch (error) {
		report(error)
	}
}
let creating = false
export async function createStudy() {
	if (creating) return
	creating = true
	try {
		await createStudyNow()
	} finally {
		creating = false
	}
}
async function createStudyNow() {
	if (useStudySession.getState().closing || useStudySession.getState().readOnly) return
	if (!(await flushStudies())) return
	const editor = getBootstrap() ?? editors.values().next().value
	if (!editor) return
	try {
		const document = snapshot(editor)
		document.store = Object.fromEntries(
			Object.entries(document.store).flatMap(([key, record]) => {
				if (!record || typeof record !== 'object' || Array.isArray(record)) return []
				if (record.typeName === 'page')
					return [[key, { ...record, meta: { schemaVersion: 1, tags: [] } }]]
				return record.typeName === 'document' || record.typeName === 'user' ? [[key, record]] : []
			}),
		)
		const title = untitledTitle(useStudySession.getState().studies.map((study) => study.title))
		install(unwrap(await window.margin.library.createStudy({ title, document })))
		await refreshStudies()
	} catch (error) {
		report(error)
	}
}
export function renameStudy(title: string) {
	const session = current()
	if (
		!session ||
		!title.trim() ||
		title.trim() === session.study.title ||
		useStudySession.getState().readOnly ||
		useStudySession.getState().closing
	)
		return
	const id = session.study.id
	const editor = editors.get(id)
	update(id, {
		study: {
			...(editor ? withCurrentDocument(session.study, editor) : session.study),
			title: title.trim(),
		},
		state: 'unsaved',
	})
	const sequence = advanceSequence(id)
	const updated = useStudySession.getState().sessions[id]
	if (updated)
		void window.margin.library.stageStudy({ study: updated.study, sequence }).catch(report)
	autosaves.get(id)?.schedule()
}
export function retrySave() {
	const session = current()
	if (session) {
		if (session.blocked) {
			report('This study changed outside Margin. Save a copy to keep your edits.')
			return
		}
		update(session.study.id, { state: 'unsaved' })
		void save(session.study.id).catch(() => {})
	}
}
export async function deleteStudy(id: string) {
	if (!(await flushStudies())) return
	try {
		unwrap(await window.margin.library.deleteStudy({ studyId: id }))
		autosaves.get(id)?.cancel()
		autosaves.delete(id)
		stagings.get(id)?.cancel()
		stagings.delete(id)
		pendingDocumentChanges.delete(id)
		editors.delete(id)
		forgetSequence(id)
		useStudySession.setState((state) => {
			const sessions = { ...state.sessions }
			delete sessions[id]
			return { sessions, currentId: state.currentId === id ? null : state.currentId }
		})
		await refreshStudies()
		await ensureStudyOpen()
	} catch (error) {
		report(error)
	}
}
export async function chooseLibrary() {
	if (!(await flushStudies())) return
	try {
		const result = unwrap(await window.margin.library.chooseLibraryFolder())
		if (result) {
			navigation++
			openTasks.clear()
			for (const autosave of autosaves.values()) autosave.cancel()
			autosaves.clear()
			for (const staging of stagings.values()) staging.cancel()
			stagings.clear()
			pendingDocumentChanges.clear()
			editors.clear()
			useStudySession.setState({
				sessions: {},
				currentId: null,
				setup: result.setup,
				libraryPath: result.path,
				libraryFolder: result.folder,
				readOnly: result.readOnly,
				lock: result.lock,
			})
			await refreshStudies()
			await ensureStudyOpen()
		}
	} catch (error) {
		report(error)
	}
}
export async function takeOverLibrary() {
	try {
		const library = unwrap(await window.margin.library.takeOver())
		useStudySession.setState({ readOnly: library.readOnly, lock: library.lock })
		for (const editor of editors.values())
			editor.updateInstanceState({ isReadonly: library.readOnly })
		if (!(await flushStudies())) return
		await refreshStudies()
		toast.success('Margin can now save changes to this library.')
	} catch (error) {
		report(error)
	}
}
