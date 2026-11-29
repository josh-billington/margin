import type { Meta, StoryObj } from '@storybook/react-vite'
import { Spinner } from './Spinner'

const meta = {
	title: 'Controls/Spinner',
	component: Spinner,
	args: { label: 'Looking up word', delay: 0 },
} satisfies Meta<typeof Spinner>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The app's default: nothing for 200 ms, so quick reads never flash it. */
export const Delayed: Story = { args: { delay: 200 } }

/** Unannounced, where the surrounding list already says it's loading more. */
export const Unlabelled: Story = { args: { label: undefined } }
