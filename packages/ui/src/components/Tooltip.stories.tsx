import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'
import { Tooltip } from './Tooltip'

const meta = {
	title: 'Floating/Tooltip',
	component: Tooltip,
	args: { content: 'Add verses', shortcut: '⌘K', children: <Button>Hover me</Button> },
} satisfies Meta<typeof Tooltip>
export default meta
type Story = StoryObj<typeof meta>

export const WithShortcut: Story = {}
export const Plain: Story = { args: { shortcut: undefined, content: 'Rename' } }
