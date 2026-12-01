import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon, iconNames } from './Icon'
import type { IconSize } from './Icon'

const meta = {
	title: 'Controls/Icon',
	component: Icon,
	args: { name: 'plus', size: 'lg' },
	argTypes: {
		name: { control: 'select', options: iconNames },
		size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
	},
} satisfies Meta<typeof Icon>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Every glyph the app uses, at the three sizes. */
export const All: Story = {
	render: () => (
		<div style={{ display: 'grid', gap: 'var(--space-5)' }}>
			{(['sm', 'md', 'lg'] satisfies IconSize[]).map((size) => (
				<div key={size} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
					{iconNames.map((name) => (
						<span key={name} title={name} style={{ display: 'inline-flex' }}>
							<Icon name={name} size={size} />
						</span>
					))}
				</div>
			))}
		</div>
	),
}
