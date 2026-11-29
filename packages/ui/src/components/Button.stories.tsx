import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'
import { Icon } from './Icon'

const meta = {
	title: 'Controls/Button',
	component: Button,
	args: { children: 'Rename', variant: 'plain' },
	argTypes: {
		variant: { control: 'inline-radio', options: ['plain', 'primary', 'danger', 'text', 'row'] },
	},
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Plain: Story = {}
export const Primary: Story = { args: { variant: 'primary', children: 'Done' } }
export const PrimaryDisabled: Story = {
	args: { variant: 'primary', children: 'Add', disabled: true },
}
export const Danger: Story = { args: { variant: 'danger', children: 'Delete tag' } }
export const Text: Story = { args: { variant: 'text', children: 'Change translation' } }

/** A full-width list row, as in the sidebar; `aria-current="page"` marks the open one. */
export const Rows: Story = {
	render: () => (
		<div style={{ width: 220, display: 'grid', gap: 'var(--space-1)' }}>
			<Button variant="row" aria-current="page">
				<Icon name="book-open" size="md" />
				Amos 5
			</Button>
			<Button variant="row">
				<Icon name="book-open" size="md" />
				Psalm 23
			</Button>
		</div>
	),
}

/** The dialog footer: a plain and a primary button side by side. */
export const Actions: Story = {
	render: () => (
		<div style={{ display: 'flex', gap: 'var(--space-4)' }}>
			<Button>Cancel</Button>
			<Button variant="primary">Save</Button>
		</div>
	),
}
