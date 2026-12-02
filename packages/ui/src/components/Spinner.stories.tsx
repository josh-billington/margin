import type { Meta, StoryObj } from '@storybook/react-vite'
import { Spinner } from './Spinner'

const meta = {
	title: 'Controls/Spinner',
	component: Spinner,
	args: { delay: 0 },
} satisfies Meta<typeof Spinner>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CustomLabel: Story = { args: { label: 'Looking up word' } }

export const Delayed: Story = { args: { delay: 200 } }

export const Unlabelled: Story = { args: { label: null } }
