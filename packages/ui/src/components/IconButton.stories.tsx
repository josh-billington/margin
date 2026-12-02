import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from './Icon'
import { IconButton } from './IconButton'

const meta = {
	title: 'Controls/IconButton',
	component: IconButton,
	args: { label: 'Add verses', shortcut: '⌘K', children: <Icon name="book-open" size="lg" /> },
} satisfies Meta<typeof IconButton>
export default meta
type Story = StoryObj<typeof meta>

export const Toolbar: Story = {}

export const Pressed: Story = {
	args: {
		label: 'Highlight',
		shortcut: 'H',
		'aria-pressed': true,
		children: <Icon name="highlighter" size="lg" />,
	},
}

export const Disabled: Story = { args: { disabled: true } }

export const Row: Story = {
	args: {
		row: true,
		label: 'Rename Psalm study',
		tip: 'Rename',
		shortcut: undefined,
		children: <Icon name="pencil" size="sm" />,
	},
}
