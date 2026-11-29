import { useRef, useSyncExternalStore } from 'react'
import {
	NOTE_DEFAULTS,
	noteFontChoice,
	noteFontPreferences,
	usePreferences,
	usePrefs,
} from '../lib/preferences'
import type { NoteFontChoice } from '../lib/preferences'
import { platform } from '../lib/platform'
import { Button, CheckRow, Dialog, DialogActions, DialogClose, Select } from '@margin/ui'
import { translationNames, translationOrder, wholeBibleTranslations } from '../insertion/labels'
import { translationIdSchema } from '@shared/bible/types'
import { appearanceSchema } from '@shared/ipc/contract'
import { settingsPanel } from './SettingsDialog.css'

const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)')
const subscribeTransparency = (listener: () => void) => {
	reducedTransparency.addEventListener('change', listener)
	return () => reducedTransparency.removeEventListener('change', listener)
}

export function SettingsDialog({
	open,
	onOpenChange,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const noteFont = usePreferences((state) => noteFontChoice(state.prefs ?? NOTE_DEFAULTS))
	const { prefs, update } = usePrefs()
	const panel = useRef<HTMLDivElement>(null)
	// With Reduce Transparency on, macOS shows solid chrome whatever this setting says.
	const transparencyReduced = useSyncExternalStore(
		subscribeTransparency,
		() => reducedTransparency.matches,
	)
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			ref={panel}
			tabIndex={-1}
			className={settingsPanel}
			title="Settings"
			description="Choose a translation, note font and appearance."
			descriptionHidden
			descriptionProps={{ id: 'settings-description' }}
			// Focus the sheet, not the first pop-up, so nothing wears a ring the user didn't ask for.
			onOpenAutoFocus={(event) => {
				event.preventDefault()
				panel.current?.focus()
			}}
		>
			<label className="select-row">
				<span>Default translation</span>
				<Select
					value={prefs?.defaultTranslation ?? 'kjv'}
					disabled={!prefs}
					onChange={(e) =>
						void update({ defaultTranslation: translationIdSchema.parse(e.target.value) })
					}
				>
					{wholeBibleTranslations.map((id) => (
						<option key={id} value={id}>
							{translationNames[id].short}
						</option>
					))}
				</Select>
			</label>
			<label className="select-row">
				<span>Old Testament translation</span>
				<Select
					value={prefs?.oldTestamentTranslation ?? 'kjv'}
					disabled={!prefs}
					onChange={(e) =>
						void update({ oldTestamentTranslation: translationIdSchema.parse(e.target.value) })
					}
				>
					{translationOrder.map((id) => (
						<option key={id} value={id}>
							{translationNames[id].short}
						</option>
					))}
				</Select>
			</label>
			<label className="select-row">
				<span>Appearance</span>
				<Select
					value={prefs?.appearance ?? 'system'}
					disabled={!prefs}
					onChange={(e) => void update({ appearance: appearanceSchema.parse(e.target.value) })}
				>
					<option value="system">System</option>
					<option value="light">Light</option>
					<option value="dark">Dark</option>
				</Select>
			</label>
			<label className="select-row">
				<span>Note font</span>
				<Select
					value={noteFont}
					disabled={!prefs}
					onChange={(e) => void update(noteFontPreferences(e.target.value as NoteFontChoice))}
				>
					<option value="handwritten">Handwritten</option>
					<option value="system-new">System for new notes</option>
					<option value="system-all">System for all notes</option>
				</Select>
			</label>
			{platform.kind === 'mac' && (
				<CheckRow
					checked={prefs?.liquidGlass !== false && !transparencyReduced}
					disabled={!prefs || transparencyReduced}
					onChange={(e) => void update({ liquidGlass: e.target.checked })}
					label="Translucent title bar and sidebar"
					description={
						transparencyReduced
							? 'Off while Reduce Transparency is on in System Settings.'
							: undefined
					}
				/>
			)}
			<DialogActions>
				<DialogClose asChild>
					<Button variant="primary">Done</Button>
				</DialogClose>
			</DialogActions>
		</Dialog>
	)
}
