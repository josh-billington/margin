import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { ComponentProps } from 'react'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { Select } from './Select'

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

/** Choices between the description and the buttons, as when deleting a tag in use. */
export const WithChoices: Story = {
	render: (args) => (
		<Controlled {...args}>
			<label className="select-row">
				<span>Move highlights to</span>
				<Select defaultValue="promise">
					<option value="promise">Promise</option>
					<option value="covenant">Covenant</option>
				</Select>
			</label>
		</Controlled>
	),
	args: {
		title: 'Delete “Grace”?',
		description: '4 highlights use this tag. You can undo this.',
		confirmLabel: 'Delete tag',
	},
}

/** Opened from its own button, with no open state kept outside it. */
export const FromTrigger: Story = {
	render: (args) => (
		<ConfirmDialog
			{...args}
			open={undefined}
			onOpenChange={undefined}
			trigger={<Button variant="danger">Delete study</Button>}
		/>
	),
	args: {
		title: 'Delete “Romans 8”?',
		description: 'Margin will delete the study file and keep a recovery copy.',
		confirmLabel: 'Delete study',
	},
}
