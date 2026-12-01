import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select } from './Select'

const translations = (
	<>
		<option value="kjv">King James Version</option>
		<option value="web">World English Bible</option>
		<option value="bsb">Berean Standard Bible</option>
	</>
)

const meta = {
	title: 'Controls/Select',
	component: Select,
	args: { 'aria-label': 'Default translation', defaultValue: 'kjv', children: translations },
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }

/** A long value ellipsizes before the chevron. */
export const Narrow: Story = { args: { style: { width: 140 } } }

/** Without the `field` class, for a select styled by its feature. */
export const Bare: Story = { args: { bare: true } }
