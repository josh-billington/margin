import type { Meta, StoryObj } from '@storybook/react-vite'
import { VisuallyHidden } from './VisuallyHidden'

const meta = {
	title: 'Controls/VisuallyHidden',
	component: VisuallyHidden,
} satisfies Meta<typeof VisuallyHidden>
export default meta
type Story = StoryObj<typeof meta>

/** Only "Psalm 23" shows; a screen reader also hears "(pulled-out verse)". */
export const AfterVisibleText: Story = {
	render: () => (
		<span>
			Psalm 23
			<VisuallyHidden> (pulled-out verse)</VisuallyHidden>
		</span>
	),
}
