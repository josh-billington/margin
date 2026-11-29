import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'

function Controlled(props: ComponentProps<typeof ConfirmDialog>) {
	const [open, setOpen] = useState(props.open)
	return (
		<>
			<Button onClick={() => setOpen(true)}>Ask again</Button>
			<ConfirmDialog
				{...props}
				open={open}
				onOpenChange={setOpen}
				onConfirm={() => setOpen(false)}
			/>
		</>
	)
}

const meta = {
	title: 'Floating/ConfirmDialog',
	component: ConfirmDialog,
	parameters: { layout: 'fullscreen' },
	render: (args) => <Controlled {...args} />,
	args: {
		open: true,
		onOpenChange: () => {},
		onConfirm: () => {},
		title: 'Delete this chapter?',
		description: 'Its 3 notes and 12 highlights go with it. You can undo this.',
		confirmLabel: 'Delete',
		danger: true,
	},
} satisfies Meta<typeof ConfirmDialog>
export default meta
type Story = StoryObj<typeof meta>

export const Destructive: Story = {}
export const Plain: Story = {
	args: {
		title: 'Replace the translation?',
		description: 'Notes stay attached to their verses.',
		confirmLabel: 'Replace',
		danger: false,
	},
}
