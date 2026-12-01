import { Button, cx, Dialog, DialogActions, DialogDescription, Select } from '@margin/ui'
import { useRef, useState } from 'react'
import { translationIdSchema } from '@shared/bible/types'
import { translationNames, wholeBibleTranslations } from '../insertion/labels'
import { usePrefs } from '../lib/preferences'
import { chooseLibrary, completeSetup, useStudySession } from '../study/session'
import { report } from '../study/state'
import {
	setupFolder,
	setupFolderControl,
	setupFolderName,
	setupFolderText,
	setupFootnote,
	setupGroup,
	setupLocation,
	setupPanel,
	setupRow,
} from './SetupDialog.css'

export function SetupDialog() {
	const path = useStudySession((state) => state.libraryPath)
	const folder = useStudySession((state) => state.libraryFolder)
	const { prefs, update: updatePrefs } = usePrefs()
	const [busy, setBusy] = useState(false)
	const panel = useRef<HTMLDivElement>(null)
	async function run(action: () => Promise<unknown>) {
		setBusy(true)
		try {
			await action()
		} catch (error) {
			report(error)
		} finally {
			setBusy(false)
		}
	}
	const finish = () => {
		if (!busy) void run(completeSetup)
	}
	return (
		<Dialog
			open
			onOpenChange={(open) => !open && finish()}
			ref={panel}
			tabIndex={-1}
			className={setupPanel}
			aria-describedby="setup-description"
			title="Set up Margin"
			onOpenAutoFocus={(event) => {
				event.preventDefault()
				panel.current?.focus()
			}}
			onKeyDown={(event) => {
				if (
					event.key === 'Enter' &&
					!event.nativeEvent.isComposing &&
					!(event.target instanceof HTMLSelectElement)
				) {
					event.preventDefault()
					finish()
				}
			}}
		>
			<div className={setupGroup}>
				<div className={setupRow}>
					<span id="setup-folder-label">Library folder</span>
					<div className={setupFolderControl}>
						<div
							className={cx(setupFolder, 'setup-folder')}
							title={path}
							aria-labelledby="setup-folder-label"
						>
							<FolderGlyph />
							<div className={setupFolderText}>
								<span className={setupFolderName}>{folder?.name}</span>
								{folder?.location && (
									<span className={setupLocation}>
										<bdi dir="ltr">{folder.location}</bdi>
									</span>
								)}
							</div>
						</div>
						<Button disabled={busy} onClick={() => void run(chooseLibrary)}>
							Choose a folder…
						</Button>
					</div>
				</div>
				<div className={setupRow}>
					<label htmlFor="setup-translation">Default translation</label>
					<Select
						id="setup-translation"
						value={prefs?.defaultTranslation ?? 'kjv'}
						disabled={!prefs || busy}
						onChange={(event) => {
							const defaultTranslation = translationIdSchema.parse(event.target.value)
							// One choice at setup covers both testaments; Settings can split them later.
							void run(() =>
								updatePrefs({
									defaultTranslation,
									oldTestamentTranslation: defaultTranslation,
								}),
							)
						}}
					>
						{wholeBibleTranslations.map((id) => (
							<option key={id} value={id}>
								{translationNames[id].long}
							</option>
						))}
					</Select>
				</div>
			</div>
			<DialogDescription id="setup-description" className={setupFootnote}>
				Margin saves each study as a file in this folder. To use your studies on more than one Mac,
				choose a folder in iCloud Drive.
			</DialogDescription>
			<DialogActions>
				<Button variant="primary" disabled={busy} onClick={finish}>
					Start studying
				</Button>
			</DialogActions>
		</Dialog>
	)
}

function FolderGlyph() {
	return (
		<svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true">
			<path fill="var(--folder-back)" d="M1 3a2 2 0 0 1 2-2h6l2 2h10a2 2 0 0 1 2 2v6H1Z" />
			<rect fill="var(--folder-front)" x="1" y="5" width="22" height="14" rx="2" />
		</svg>
	)
}
