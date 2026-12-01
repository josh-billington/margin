import { Icon, IconButton } from '@margin/ui'
import './library.css'
import type { Editor } from 'tldraw'
import { TagsSection } from './TagsSection'
import { PassageList } from './PassageList'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useStudySession, deleteStudy, chooseLibrary } from '../study/session'
import { RenameStudy } from './RenameStudy'
import { shortcutFor, titleFor } from './commands'
import { platform } from '../lib/platform'

export function Sidebar({
	onCreateStudy,
	editor,
}: {
	onCreateStudy: () => void
	editor: Editor | null
}) {
	const { studies, currentId, readOnly: libraryReadOnly, closing, setup } = useStudySession()
	const readOnly = libraryReadOnly || closing
	return (
		<aside id="sidebar" className="sidebar" aria-label="Library">
			<section aria-labelledby="studies-heading">
				<div className="section-heading">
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
				{studies.length === 0 && <p className="sidebar-hint">Your studies appear here.</p>}
				<ul className="library-study-list">
					{studies.map((study) => (
						<li key={study.id} className="library-study-row">
							<RenameStudy
								id={study.id}
								title={study.title}
								disabled={readOnly}
								current={currentId === study.id}
							>
								<AlertDialog.Root>
									<AlertDialog.Trigger asChild>
										<IconButton
											row
											disabled={readOnly}
											label={`Delete ${study.title}`}
											tip="Delete"
										>
											<Icon name="x" size="sm" aria-hidden="true" />
										</IconButton>
									</AlertDialog.Trigger>
									<AlertDialog.Portal>
										<AlertDialog.Overlay className="dialog-overlay" />
										<AlertDialog.Content className="dialog-panel">
											<AlertDialog.Title>Delete “{study.title}”?</AlertDialog.Title>
											<AlertDialog.Description>
												Margin will delete the study file and keep a recovery copy.
											</AlertDialog.Description>
											<div className="dialog-actions">
												<AlertDialog.Cancel asChild>
													<button className="button">Cancel</button>
												</AlertDialog.Cancel>
												<AlertDialog.Action asChild>
													<button
														className="button button-danger"
														onClick={() => void deleteStudy(study.id)}
													>
														Delete study
													</button>
												</AlertDialog.Action>
											</div>
										</AlertDialog.Content>
									</AlertDialog.Portal>
								</AlertDialog.Root>
							</RenameStudy>
						</li>
					))}
				</ul>
			</section>
			<PassageList editor={editor} />
			<TagsSection editor={editor} />
			{platform.libraryFolderPicker && (
				<div className="sidebar-library">
					<button className="row-button" onClick={() => void chooseLibrary()}>
						<Icon name="folder" size="md" aria-hidden="true" />
						Library folder…{readOnly && setup === 'done' ? ' (read-only)' : ''}
					</button>
				</div>
			)}
		</aside>
	)
}
