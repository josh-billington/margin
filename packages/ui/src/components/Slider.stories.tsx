import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Slider } from './Slider'
import type { SliderProps } from './Slider'

function Controlled(props: SliderProps) {
	const [value, setValue] = useState(props.value)
	return (
		<div style={{ width: 220 }}>
			<Slider {...props} value={value} onChange={setValue} />
		</div>
	)
}

const meta = {
	title: 'Controls/Slider',
	component: Slider,
	render: (args) => <Controlled {...args} />,
	args: {
		label: 'Text size',
		value: 16,
		min: 12,
		max: 28,
		step: 1,
		format: (value: number) => `${value} pt`,
		onChange: () => {},
	},
} satisfies Meta<typeof Slider>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Percent: Story = {
	args: {
		label: 'Opacity',
		value: 0.6,
		min: 0,
		max: 1,
		step: 0.05,
		format: (v: number) => `${Math.round(v * 100)}%`,
	},
}

export const Disabled: Story = {
	args: {
		label: 'Tint',
		value: 0.4,
		min: 0,
		max: 1,
		step: 0.05,
		format: (v: number) => `${Math.round(v * 100)}%`,
		disabled: true,
	},
}
