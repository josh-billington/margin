import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ColorChoices } from './ColorChoices'
import type { ColorChoicesProps } from './ColorChoices'

/** The app's tag palette: mirrors core's paletteColorSchema, passed in as the app does. */
const palette = ['sky', 'violet', 'rose', 'coral', 'amber', 'green'] as const
type Color = (typeof palette)[number]

function Controlled({ ink, ...props }: ColorChoicesProps<Color>) {
	const [value, setValue] = useState(props.value)
	const [inkPressed, setInkPressed] = useState(ink?.pressed ?? false)
	return (
		<ColorChoices
			{...props}
			value={inkPressed ? null : value}
			onChange={(color) => {
				setInkPressed(false)
				setValue(color)
			}}
			ink={ink && { pressed: inkPressed, onClick: () => setInkPressed(true) }}
		/>
	)
}

const meta = {
	title: 'Controls/ColorChoices',
	component: ColorChoices<Color>,
	render: (args) => <Controlled {...args} />,
	args: { colors: palette, label: 'Tag colour', value: 'sky', onChange: () => {} },
} satisfies Meta<typeof ColorChoices<Color>>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NoneChosen: Story = { args: { value: null } }

/** With the ink swatch first, as the shape tools offer it. */
export const WithInk: Story = {
	args: { label: 'Shape colour', value: 'violet', ink: { pressed: false, onClick: () => {} } },
}
