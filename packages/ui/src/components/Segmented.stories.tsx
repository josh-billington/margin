import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Segmented } from './Segmented'
import type { SegmentedProps } from './Segmented'

function Controlled<V extends string>(props: SegmentedProps<V>) {
	const [value, setValue] = useState(props.value)
	return (
		<div style={{ width: 260 }}>
			<Segmented {...props} value={value} onChange={setValue} />
		</div>
	)
}

const sizes = [
	{ value: 's', label: 'Small', ariaLabel: 'Note size small' },
	{ value: 'm', label: 'Medium', ariaLabel: 'Note size medium' },
	{ value: 'l', label: 'Large', ariaLabel: 'Note size large' },
	{ value: 'xl', label: 'Extra large', ariaLabel: 'Note size extra large' },
]

const meta = {
	title: 'Controls/Segmented',
	component: Segmented,
	render: (args) => <Controlled {...args} />,
	args: { label: 'Note size', options: sizes, value: 'm', onChange: () => {} },
} satisfies Meta<typeof Segmented>
export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {}

export const TwoChoices: Story = {
	args: {
		label: 'Dictionary',
		options: [
			{ value: 'strongs', label: 'Strong’s' },
			{ value: 'bdb', label: 'BDB' },
		],
		value: 'strongs',
	},
}
