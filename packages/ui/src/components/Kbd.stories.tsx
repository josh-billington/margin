import type { Meta, StoryObj } from '@storybook/react-vite'
import { Kbd } from './Kbd'

const meta = {
	title: 'Controls/Kbd',
	component: Kbd,
	args: { children: '⌘K' },
} satisfies Meta<typeof Kbd>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** After a menu or palette row's title. */
export const InARow: Story = {
	render: () => (
		<div style={{ display: 'flex', justifyContent: 'space-between', width: 220 }}>
			<span>Add verses</span>
			<Kbd>⌘K</Kbd>
		</div>
	),
}
