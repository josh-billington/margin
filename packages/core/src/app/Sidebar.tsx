import { Button, ConfirmDialog, cx, Icon, IconButton } from '@margin/ui'
import type { Editor } from 'tldraw'
import { useShallow } from 'zustand/shallow'
import { TagsSection } from './TagsSection'
import { PassageList } from './PassageList'
import { useStudySession, deleteStudy, chooseLibrary } from '../study/session'
import { RenameStudy } from './RenameStudy'
import { shortcutFor, titleFor } from './commands'
import { platform } from '../lib/platform'
import {
	libraryStudyList,
	libraryStudyRow,
	sectionHeading,
	sidebar,
	sidebarHint,
	sidebarLibrary,
} from './Sidebar.css'

export function Sidebar({
	onCreateStudy,
	editor,
}: {
	onCreateStudy: () => void
	editor: Editor | null
}) {
	const {
		studies,
		currentId,
		readOnly: libraryReadOnly,
		closing,
		setup,
	} = useStudySession(
		useShallow(({ studies, currentId, readOnly, closing, setup }) => ({
			studies,
			currentId,
			readOnly,
			closing,
			setup,
		})),
	)
	const readOnly = libraryReadOnly || closing
	return (
		<aside id="sidebar" className={sidebar} aria-label="Library">
			<section aria-labelledby="studies-heading">
				<div className={sectionHeading}>
					<h2 id="studies-heading">Studies</h2>
					<IconButton
						label={titleFor('study.new')}
						shortcut={shortcutFor('study.new')}
						onClick={onCreateStudy}
						disabled={readOnly}
					>
						<Icon name="plus" size="md" aria-hidden="true" />
					</IconButton>
				</div>
				{studies.length === 0 && <p className={sidebarHint}>Your studies appear here.</p>}
				<ul className={libraryStudyList}>
					{studies.map((study) => (
						<li key={study.id} className={cx(libraryStudyRow, 'library-study-row')}>
							<RenameStudy
								id={study.id}
								title={study.title}
								disabled={readOnly}
								current={currentId === study.id}
							>
								<ConfirmDialog
									trigger={
										<IconButton
											row
											disabled={readOnly}
											label={`Delete ${study.title}`}
											tip="Delete"
										>
											<Icon name="x" size="sm" aria-hidden="true" />
										</IconButton>
									}
									title={<>Delete “{study.title}”?</>}
									description="Margin will delete the study file and keep a recovery copy."
									confirmLabel="Delete study"
									danger
									onConfirm={() => void deleteStudy(study.id)}
								/>
							</RenameStudy>
						</li>
					))}
				</ul>
			</section>
			<PassageList editor={editor} />
			<TagsSection editor={editor} />
			{platform.libraryFolderPicker && (
				<div className={sidebarLibrary}>
					<Button variant="row" onClick={() => void chooseLibrary()}>
						<Icon name="folder" size="md" aria-hidden="true" />
						Library folder…{readOnly && setup === 'done' ? ' (read-only)' : ''}
					</Button>
				</div>
			)}
		</aside>
	)
}
