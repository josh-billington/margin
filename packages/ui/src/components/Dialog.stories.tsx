import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from './Button'
import { Dialog, DialogActions, DialogClose } from './Dialog'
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
