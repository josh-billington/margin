import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
	NOTE_DEFAULTS,
	noteFontChoice,
	noteFontPreferences,
	usePreferences,
	usePrefs,
} from '../lib/preferences'
import type { NoteFontChoice } from '../lib/preferences'
import { platform } from '../lib/platform'
import { Button, CheckRow, Dialog, DialogActions, DialogClose, Select, Slider } from '@margin/ui'
import { translationNames, translationOrder, wholeBibleTranslations } from '../insertion/labels'
import { translationIdSchema } from '@shared/bible/types'
import { appearanceSchema } from '@shared/ipc/contract'
import { previewGlassTint, useGlassMode, useSystemGlassTint } from './glass'
import { settingsPanel } from './SettingsDialog.css'

const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)')
const subscribeTransparency = (listener: () => void) => {
	reducedTransparency.addEventListener('change', listener)
	return () => reducedTransparency.removeEventListener('change', listener)
}
/** The Tint slider's commits (a drag's end, each arrow key) are saved once they pause this long. */
export const TINT_SAVE_DELAY_MS = 300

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
	// What shows now, not the saved `liquidGlass` (that applies at the next launch).
	const glassOff = useGlassMode() === 'none' || transparencyReduced
	const systemTint = useSystemGlassTint()
	const tintPreference = prefs?.glassTintAmount ?? 'system'
	/** The custom tint mid-drag or not yet saved, shown before the save lands. */
	const [draftTint, setDraftTint] = useState<number>()
	/** A committed tint waiting for the commits to pause before it is saved. */
	const pendingTint = useRef<{ value: number; timer?: ReturnType<typeof setTimeout> }>(undefined)
	// Dropped once the preference changes (the save shows at once). Not in the commit handler: the
	// slider reports the value after it reports the commit.
	useEffect(
		() => () => {
			setDraftTint(undefined)
			previewGlassTint(undefined)
		},
		[tintPreference],
	)
	// Settings stays mounted while closed, and a drag that ends where it began commits nothing, so
	// closing (or unmounting while open) saves a waiting tint and drops the draft and the preview.
	useEffect(() => {
		if (!open) return
		return () => {
			const pending = pendingTint.current
			clearTimeout(pending?.timer)
			pendingTint.current = undefined
			if (pending) void update({ glassTintAmount: pending.value })
			setDraftTint(undefined)
			previewGlassTint(undefined)
		}
	}, [open, update])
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
			{platform.kind === 'mac' && (
				<label className="select-row">
					<span>Transparency</span>
					<Select
						value={tintPreference === 'system' ? 'system' : 'custom'}
						disabled={!prefs || glassOff}
						// Custom starts where the system is, so the glass doesn't jump.
						onChange={(e) => {
							// A waiting tint is dropped: the new mode replaces it.
							clearTimeout(pendingTint.current?.timer)
							pendingTint.current = undefined
							void update({ glassTintAmount: e.target.value === 'custom' ? systemTint : 'system' })
						}}
					>
						<option value="system">Match system</option>
						<option value="custom">Custom</option>
					</Select>
				</label>
			)}
			{platform.kind === 'mac' && tintPreference !== 'system' && (
				<Slider
					label="Tint"
					value={draftTint ?? tintPreference}
					min={0}
					max={1}
					step={0.05}
					format={(value) => `${Math.round(value * 100)}%`}
					disabled={!prefs || glassOff}
					onChange={(value) => {
						// A drag that starts before the last commit saved would otherwise be cut off by that save.
						// Only the timer stops: the value stays waiting, since a drag that ends back on it commits
						// nothing, and closing still saves it. The slider reports a keyboard step's change after
						// its commit, which keeps its save.
						const pending = pendingTint.current
						if (pending && pending.value !== value) {
							clearTimeout(pending.timer)
							pending.timer = undefined
						}
						setDraftTint(value)
						previewGlassTint(value)
					}}
					// The glass follows the preview at once; the save waits for the commits to pause.
					onCommit={(value) => {
						setDraftTint(value)
						previewGlassTint(value)
						clearTimeout(pendingTint.current?.timer)
						pendingTint.current = {
							value,
							timer: setTimeout(() => {
								pendingTint.current = undefined
								void update({ glassTintAmount: value })
							}, TINT_SAVE_DELAY_MS),
						}
					}}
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
