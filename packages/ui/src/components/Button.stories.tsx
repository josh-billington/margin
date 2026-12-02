import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'
import { Icon } from './Icon'

const meta = {
	title: 'Controls/Button',
	component: Button,
	args: { children: 'Rename', variant: 'plain' },
	argTypes: {
		variant: {
			control: 'inline-radio',
			options: ['plain', 'primary', 'danger', 'text', 'row', 'menu', 'bare', 'icon', 'row-icon'],
		},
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

export const Actions: Story = {
	render: () => (
		<div style={{ display: 'flex', gap: 'var(--space-4)' }}>
			<Button>Cancel</Button>
			<Button variant="primary">Save</Button>
		</div>
	),
}

export const MenuItems: Story = {
	render: () => (
		<div style={{ width: 220, display: 'grid' }}>
			<Button variant="menu">Duplicate</Button>
			<Button variant="menu" className="menu-button-danger">
				Delete tag
			</Button>
		</div>
	),
}

export const Bare: Story = { args: { variant: 'bare', children: 'Genesis' } }

export const Icons: Story = {
	render: () => (
		<div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
			<Button variant="icon" aria-label="Copy definition">
				<Icon name="copy" size="sm" />
			</Button>
			<Button variant="row-icon" aria-label="Next match">
				<Icon name="chevron-right" size="sm" />
			</Button>
		</div>
	),
}
