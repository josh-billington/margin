import type { Meta, StoryObj } from '@storybook/react-vite'
import { Swatch } from './Swatch'

const meta = {
	title: 'Controls/Swatch',
	component: Swatch,
	args: { color: 'sky' },
	argTypes: {
		color: { control: 'select', options: ['sky', 'violet', 'rose', 'coral', 'amber', 'green'] },
	},
} satisfies Meta<typeof Swatch>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Beside tag names, as in the sidebar's tag list. */
export const InARow: Story = {
	render: () => (
		<ul
			style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 'var(--space-3)' }}
		>
			{['sky', 'violet', 'rose', 'coral', 'amber', 'green'].map((color) => (
				<li key={color} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
					<Swatch color={color} />
					{color.charAt(0).toUpperCase() + color.slice(1)}
				</li>
			))}
		</ul>
	),
}
