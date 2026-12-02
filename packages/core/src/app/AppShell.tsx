import { ErrorBoundary } from './ErrorBoundary'
import { useValue } from 'tldraw'
import { useShallow } from 'zustand/shallow'
import { StudyWorkspace } from '../study/StudyWorkspace'
import { useStudySession, renameStudy, retrySave, saveCopy, createStudy } from '../study/session'
import { TitleBar } from './TitleBar'
import { LibraryLockNotice } from './LibraryLockNotice'
import { Sidebar } from './Sidebar'
import { Toolbar } from './Toolbar'
import { EmptyHint } from './EmptyHint'
import { setActiveEditor, useEditorStore } from './editorStore'
import { useUiStore } from './uiStore'
import { cx } from '@margin/ui'
import { appShell, canvasArea, workspace } from './AppShell.css'

export function AppShell() {
	const { hasSession, title, saveState, readOnly, closing, lock } = useStudySession(
		useShallow((state) => {
			const session = state.currentId ? state.sessions[state.currentId] : undefined
			return {
				hasSession: !!session,
				title: session?.study.title,
				saveState: session?.state,
				readOnly: state.readOnly,
				closing: state.closing,
				lock: state.lock,
			}
		}),
	)
	const editor = useEditorStore((state) => state.editor)
	const sidebarOpen = useUiStore((state) => state.sidebarOpen)
	const isEmpty = useValue(
		'empty study',
		() => !editor || editor.getCurrentPageShapeIds().size === 0,
		[editor],
	)
	return (
		<div className={appShell}>
			<TitleBar
				title={title ?? 'Margin'}
				onRename={hasSession && !readOnly && !closing ? renameStudy : undefined}
				onRetry={retrySave}
				onSaveCopy={() => void saveCopy()}
				saveState={saveState}
			/>
			{lock && <LibraryLockNotice lock={lock} />}
			<div className={workspace}>
				{sidebarOpen && (
					<ErrorBoundary message="Margin couldn’t display the sidebar.">
						<Sidebar onCreateStudy={() => void createStudy()} editor={editor} />
					</ErrorBoundary>
				)}
				<main className={cx(canvasArea, 'canvas-area')} aria-label="Study canvas">
					<StudyWorkspace onEditor={setActiveEditor} />
					{hasSession && isEmpty && <EmptyHint />}
					{hasSession && <Toolbar editor={editor} />}
				</main>
			</div>
		</div>
	)
}
