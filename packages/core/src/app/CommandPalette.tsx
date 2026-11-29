import { useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Command } from 'cmdk'
import { commands, labelFor, runCommand } from './commands'
import type { CommandId } from './commands'
import { useUiStore } from './uiStore'
import { handOff, Icon, useDialogMotion } from '@margin/ui'
import type { IconName } from '@margin/ui'
import { platform } from '../lib/platform'

interface CommandPaletteProps {
	open: boolean
	onOpenChange: (open: boolean) => void
}

/** Every listed command has a glyph, so titles line up in one column. */
const icons: Record<Exclude<CommandId, 'palette.toggle'>, IconName> = {
	'passage.add': 'book-open',
	'bible.search': 'search',
	'word.lookup': 'book-a',
	'study.new': 'plus',
	'selection.tag': 'tag',
	'selection.duplicate': 'copy',
	'selection.delete': 'trash-2',
	'sidebar.toggle': 'panel-left',
	'settings.open': 'settings',
	'edit.undo': 'undo-2',
	'edit.redo': 'redo-2',
	'view.fit': 'maximize',
	'view.actualSize': 'scan',
	'view.zoomIn': 'zoom-in',
	'view.zoomOut': 'zoom-out',
	'appearance.system': 'sun-moon',
	'appearance.light': 'sun',
	'appearance.dark': 'moon',
	'dev.fluidPopoverMotion': 'spline',
	'dev.toolbarGlass': 'droplet',
}
const paletteCommands = commands.filter(
	(command) =>
		(typeof command.palette === 'function' ? command.palette(platform) : command.palette) ||
		(command.paletteWithoutMenuBar && !platform.nativeMenu),
)
const groups = (['Study', 'Selection', 'Workspace', 'View'] as const).filter((group) =>
	paletteCommands.some((command) => command.group === group),
)
/** Undo and redo act on what has focus, so they wait for the palette to hand it back. */
const runsAfterClose = new Set<CommandId>(['word.lookup', 'edit.undo', 'edit.redo'])

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
	const [search, setSearch] = useState('')
	const afterClose = useRef<(() => void) | null>(null)
	const typed = search.trim()
	const motion = useDialogMotion({ open, keyboard: 'instant' })
	function run(action: () => void, waitForClose = false) {
		if (!waitForClose)
			return handOff(() => {
				onOpenChange(false)
				action()
			})
		afterClose.current = action
		onOpenChange(false)
	}
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="dialog-overlay" data-motion={motion} />
				<Dialog.Content
					className="command-dialog"
					data-motion={motion}
					aria-describedby="command-description"
					onCloseAutoFocus={(event) => {
						const action = afterClose.current
						if (!action) return
						event.preventDefault()
						afterClose.current = null
						requestAnimationFrame(action)
					}}
				>
					<Dialog.Title className="sr-only">Commands</Dialog.Title>
					<Dialog.Description id="command-description" className="sr-only">
						Enter a Bible reference or search for a command.
					</Dialog.Description>
					<Command label="Commands">
						<div className="command-search">
							<Icon name="search" size="md" aria-hidden="true" />
							<Command.Input
								value={search}
								onValueChange={setSearch}
								placeholder="Enter a reference or command…"
							/>
							<kbd aria-hidden="true">Esc</kbd>
						</div>
						<Command.List>
							{/* A typed query always offers "Add verses ‹query›", so it is never empty then. */}
							{!typed && <Command.Empty>No matching commands.</Command.Empty>}
							{/* Outside the groups: cmdk hides a group with no matching items (forced ones too), and
							    forcing the group would force every command in it. */}
							{typed && (
								<Command.Item
									forceMount
									value={`add verses ${typed}`}
									onSelect={() => run(() => useUiStore.getState().openInsert(typed))}
								>
									<Icon name="book-open" size="md" aria-hidden="true" />
									Add verses<span>{typed}</span>
								</Command.Item>
							)}
							{groups.map((group) => (
								<Command.Group key={group} heading={group}>
									{paletteCommands
										.filter((command) => command.group === group)
										.map((command) => {
											const icon = command.id === 'palette.toggle' ? undefined : icons[command.id]
											const title = labelFor(command)
											return (
												<Command.Item
													key={command.id}
													value={title}
													disabled={!(command.available?.() ?? true)}
													onSelect={() =>
														run(() => runCommand(command.id), runsAfterClose.has(command.id))
													}
												>
													{icon && <Icon name={icon} size="md" aria-hidden="true" />}
													{title}
													{command.shortcut && <kbd>{command.shortcut}</kbd>}
												</Command.Item>
											)
										})}
								</Command.Group>
							))}
						</Command.List>
					</Command>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
