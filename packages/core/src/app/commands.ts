import { toast } from '@margin/ui/toast'
import type { AppCommandId } from '@margin/contract/ipc/commands'
import type { Platform } from '@margin/contract/ipc/contract'
import { captureLookupSelection, requestWordLookup } from '../canvas/lookup/store'
import { createStudy } from '../study/session'
import {
	captureTextSelection,
	readTextSelection,
	requestTagSelection,
	useTagging,
} from '../canvas/highlights/tagging'
import { caretRequest, useLookup } from '../canvas/lookup/store'
import { duplicateSelection, requestDeleteSelection } from '../canvas/annotations/editorOps'
import { KEYBOARD_ZOOM, fitAll, zoomTo100 } from '../canvas/focus/shortcuts'
import { getActiveEditor } from './editorStore'
import { updatePreferences } from '../lib/preferences'
import { useUiStore } from './uiStore'
import { toggleFluidPopoverMotion } from '@margin/ui'

export type CommandId =
	| AppCommandId
	| 'selection.tag'
	| 'selection.duplicate'
	| 'selection.delete'
	| 'dev.fluidPopoverMotion'

export interface AppCommand {
	id: CommandId
	title: string
	label?: () => string
	group: 'Study' | 'Selection' | 'Workspace' | 'View'
	shortcut?: string
	binding?: { key: string; shift?: boolean; ctrl?: boolean }
	palette?: boolean | ((host: Platform) => boolean)
	paletteWithoutMenuBar?: boolean
	available?: () => boolean
	enabled?: () => boolean
	run: () => void
}

const ui = () => useUiStore.getState()
const withEditor =
	(run: (editor: NonNullable<ReturnType<typeof getActiveEditor>>) => void) => () => {
		const editor = getActiveEditor()
		if (editor) run(editor)
	}
const hasShapeSelection = () => (getActiveEditor()?.getSelectedShapeIds().length ?? 0) > 0
const hasWordSelection = () => {
	const editor = getActiveEditor()
	return (
		!!editor &&
		!!(useTagging.getState().captured ?? useLookup.getState().captured ?? readTextSelection(editor))
	)
}
const isEditingText = () => {
	const active = document.activeElement
	return (
		active instanceof HTMLInputElement ||
		active instanceof HTMLTextAreaElement ||
		(active instanceof HTMLElement && active.isContentEditable)
	)
}

export const commands: AppCommand[] = [
	{
		id: 'passage.add',
		title: 'Add verses…',
		group: 'Study',
		palette: true,
		run: () => ui().openInsert(''),
	},
	{
		id: 'bible.search',
		title: 'Search the Bible…',
		group: 'Study',
		shortcut: '⇧⌘F',
		binding: { key: 'f', shift: true },
		palette: true,
		run: () => ui().openInsert(''),
	},
	{
		id: 'study.new',
		title: 'New study',
		group: 'Study',
		shortcut: '⌘N',
		binding: { key: 'n' },
		palette: true,
		run: () => void createStudy(),
	},
	{
		id: 'word.lookup',
		title: 'Look up word',
		group: 'Selection',
		shortcut: '⌃⌘D',
		binding: { key: 'd', ctrl: true },
		palette: true,
		available: () => {
			const editor = getActiveEditor()
			return hasWordSelection() || (!!editor && !!caretRequest(editor))
		},
		run: withEditor(requestWordLookup),
	},
	{
		id: 'selection.tag',
		title: 'Tag selected words',
		group: 'Selection',
		shortcut: '⇧⌘H',
		palette: true,
		available: hasWordSelection,
		run: withEditor(requestTagSelection),
	},
	{
		id: 'selection.duplicate',
		title: 'Duplicate selection',
		group: 'Selection',
		shortcut: '⌘D',
		palette: true,
		available: hasShapeSelection,
		run: withEditor(duplicateSelection),
	},
	{
		id: 'selection.delete',
		title: 'Delete selection',
		group: 'Selection',
		shortcut: '⌫',
		palette: true,
		available: hasShapeSelection,
		run: withEditor(requestDeleteSelection),
	},
	{
		id: 'sidebar.toggle',
		title: 'Hide sidebar',
		label: () => (ui().sidebarOpen ? 'Hide sidebar' : 'Show sidebar'),
		group: 'Workspace',
		shortcut: '⌃⌘S',
		binding: { key: 's', ctrl: true },
		palette: true,
		run: () => ui().toggleSidebar(),
	},
	{
		id: 'palette.toggle',
		title: 'Command palette…',
		group: 'Workspace',
		shortcut: '⌘K',
		binding: { key: 'k' },
		run: () => {
			const editor = getActiveEditor()
			if (editor) {
				captureTextSelection(editor)
				captureLookupSelection(editor)
			}
			ui().togglePalette()
		},
	},
	{
		id: 'settings.open',
		title: 'Settings…',
		group: 'Workspace',
		shortcut: '⌘,',
		binding: { key: ',' },
		palette: true,
		run: () => ui().setSettingsOpen(true),
	},
	{
		id: 'edit.undo',
		title: 'Undo',
		group: 'Workspace',
		shortcut: '⌘Z',
		paletteWithoutMenuBar: true,
		run: () => (isEditingText() ? document.execCommand('undo') : getActiveEditor()?.undo()),
	},
	{
		id: 'edit.redo',
		title: 'Redo',
		group: 'Workspace',
		shortcut: '⇧⌘Z',
		paletteWithoutMenuBar: true,
		run: () => (isEditingText() ? document.execCommand('redo') : getActiveEditor()?.redo()),
	},
	{
		id: 'view.actualSize',
		title: 'Actual size',
		group: 'View',
		shortcut: '⌘0',
		run: withEditor(zoomTo100),
	},
	{
		id: 'view.fit',
		title: 'Zoom to fit',
		group: 'View',
		shortcut: '⌘1',
		paletteWithoutMenuBar: true,
		run: withEditor(fitAll),
	},
	{
		id: 'view.zoomIn',
		title: 'Zoom in',
		group: 'View',
		shortcut: '⌘+',
		run: withEditor((e) => e.zoomIn(undefined, KEYBOARD_ZOOM)),
	},
	{
		id: 'view.zoomOut',
		title: 'Zoom out',
		group: 'View',
		shortcut: '⌘−',
		run: withEditor((e) => e.zoomOut(undefined, KEYBOARD_ZOOM)),
	},
	{
		id: 'appearance.system',
		title: 'Use system appearance',
		group: 'View',
		run: () => void updatePreferences({ appearance: 'system' }),
	},
	{
		id: 'appearance.light',
		title: 'Use light appearance',
		group: 'View',
		run: () => void updatePreferences({ appearance: 'light' }),
	},
	{
		id: 'appearance.dark',
		title: 'Use dark appearance',
		group: 'View',
		run: () => void updatePreferences({ appearance: 'dark' }),
	},
	{
		id: 'dev.fluidPopoverMotion',
		title: 'Toggle fluid popover motion',
		group: 'View',
		palette: import.meta.env.DEV,
		run: () =>
			toast(`Fluid popover motion ${toggleFluidPopoverMotion() ? 'on' : 'off'} for new popovers`),
	},
]

const byId = new Map(commands.map((command) => [command.id, command]))
export const shortcutFor = (id: CommandId) => byId.get(id)?.shortcut
export const labelFor = (command: AppCommand) => command.label?.() ?? command.title
export const titleFor = (id: CommandId) => {
	const command = byId.get(id)
	return command ? labelFor(command).replace(/…$/, '') : id
}

export function runCommand(id: CommandId) {
	const command = byId.get(id)
	if (command && (command.enabled?.() ?? true)) command.run()
}
