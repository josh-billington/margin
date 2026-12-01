import type { Meta, StoryObj } from '@storybook/react-vite'
import { TextField } from './TextField'

const meta = {
	title: 'Controls/TextField',
	component: TextField,
	args: { 'aria-label': 'Tag name', placeholder: 'Tag name' },
} satisfies Meta<typeof TextField>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { defaultValue: 'Covenant' } }
export const Disabled: Story = { args: { defaultValue: 'Covenant', disabled: true } }

/** Named by a label around it, as a form row does. */
export const Labelled: Story = {
	render: () => (
		<label style={{ display: 'grid', gap: 'var(--space-2)', width: 220 }}>
			<span>Name</span>
			<TextField defaultValue="Psalm study" />
		</label>
	),
}

/** Without the `field` class, for an input styled by its feature (the title bar's, say). */
export const Bare: Story = { args: { bare: true, defaultValue: 'Psalm study' } }
