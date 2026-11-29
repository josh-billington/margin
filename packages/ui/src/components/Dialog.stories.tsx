import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from './Button'
import { Command } from './Command'
import { Dialog, DialogActions, DialogClose, DialogDescription } from './Dialog'
import { Icon } from './Icon'
import { Select } from './Select'

function Example({ titleHidden }: { titleHidden?: boolean }) {
	const [open, setOpen] = useState(true)
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open settings</Button>
			<Dialog
				open={open}
				onOpenChange={setOpen}
				title="Settings"
				titleHidden={titleHidden}
				description="Choose a translation, note font and appearance."
				descriptionHidden
			>
				<label className="select-row">
					<span>Default translation</span>
					<Select defaultValue="kjv">
						<option value="kjv">King James Version</option>
						<option value="web">World English Bible</option>
					</Select>
				</label>
				<DialogActions>
					<DialogClose asChild>
						<Button variant="primary">Done</Button>
					</DialogClose>
				</DialogActions>
			</Dialog>
		</>
	)
}

/** The command palette's surface: a hidden title and description, and a search list. */
function Palette() {
	const [open, setOpen] = useState(true)
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open commands</Button>
			<Dialog
				open={open}
				onOpenChange={setOpen}
				surface="command"
				keyboard="instant"
				title="Commands"
				titleHidden
				description="Enter a Bible reference or search for a command."
				descriptionHidden
			>
				<Command label="Commands">
					<div className="command-search">
						<Icon name="search" size="md" aria-hidden="true" />
						<Command.Input placeholder="Enter a reference or command…" />
					</div>
					<Command.List>
						<Command.Empty>No matching commands.</Command.Empty>
						<Command.Item value="Add verses">Add verses</Command.Item>
						<Command.Item value="New study">New study</Command.Item>
					</Command.List>
				</Command>
			</Dialog>
		</>
	)
}

/** Setup's layout: the description is a footnote under the controls, not under the title. */
function Footnote() {
	const [open, setOpen] = useState(true)
	return (
		<>
			<Button onClick={() => setOpen(true)}>Open setup</Button>
			<Dialog open={open} onOpenChange={setOpen} title="Set up Margin">
				<label className="select-row">
					<span>Default translation</span>
					<Select defaultValue="kjv">
						<option value="kjv">King James Version</option>
						<option value="web">World English Bible</option>
					</Select>
				</label>
				<DialogDescription className="setup-footnote">
					Margin saves each study as a file in this folder.
				</DialogDescription>
				<DialogActions>
					<DialogClose asChild>
						<Button variant="primary">Start studying</Button>
					</DialogClose>
				</DialogActions>
			</Dialog>
		</>
	)
}

const meta = {
	title: 'Floating/Dialog',
	component: Dialog,
	parameters: { layout: 'fullscreen' },
	args: { open: true, onOpenChange: () => {}, title: 'Settings' },
} satisfies Meta<typeof Dialog>
export default meta
type Story = StoryObj<typeof meta>

/** A sheet with a hidden description, a labelled pop-up and a Done button. */
export const Settings: Story = { render: () => <Example /> }

/** `surface="command"`: the command palette's wider panel, opened and closed instantly by keyboard. */
export const CommandSurface: Story = { render: () => <Palette /> }

/** No `description` prop: a DialogDescription placed after the controls instead. */
export const DescriptionLast: Story = { render: () => <Footnote /> }
