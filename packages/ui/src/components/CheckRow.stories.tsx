import type { Meta, StoryObj } from '@storybook/react-vite'
import { CheckRow } from './CheckRow'

const meta = {
	title: 'Controls/CheckRow',
	component: CheckRow,
	args: { label: 'Translucent title bar and sidebar', defaultChecked: true },
} satisfies Meta<typeof CheckRow>
export default meta
type Story = StoryObj<typeof meta>

export const Checked: Story = {}
export const Unchecked: Story = { args: { defaultChecked: false } }

/** Unavailable, with the reason under the label. */
export const DisabledWithNote: Story = {
	args: {
		defaultChecked: false,
		disabled: true,
		description: 'Off while Reduce Transparency is on in System Settings.',
	},
}
