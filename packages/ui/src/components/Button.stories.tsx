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
			options: [
				'plain',
				'primary',
				'danger',
				'text',
				'row',
				'popover-row',
				'popover-action',
				'menu',
				'bare',
				'icon',
				'row-icon',
			],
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

/** Rows in a popover's list, as in the tag picker; a destructive one adds `popover-row-danger`. */
export const PopoverRows: Story = {
	render: () => (
		<div style={{ width: 220, display: 'grid' }}>
			<Button variant="popover-row">
				<Icon name="plus" size="sm" />
				New tag…
			</Button>
			<Button variant="popover-row" className="popover-row-danger">
				Remove tag
			</Button>
		</div>
	),
}

/** A popover's footer action. */
export const PopoverAction: Story = { args: { variant: 'popover-action', children: 'Look up' } }

/** A full-width menu item; a destructive one adds `menu-button-danger`. */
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

/** No class of its own: the look comes from `className` or the surrounding feature's rules. */
export const Bare: Story = { args: { variant: 'bare', children: 'Genesis' } }

/** IconButton's two sizes without its tooltip, for a glyph button named by `aria-label` alone. */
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
