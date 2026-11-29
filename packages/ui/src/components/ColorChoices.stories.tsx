import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ColorChoices } from './ColorChoices'

/** The app's tag palette (core's paletteColorSchema), passed in as the app does. */
const palette = ['sky', 'violet', 'rose', 'coral', 'amber', 'green'] as const
type Color = (typeof palette)[number]

function Controlled({ initial, withInk }: { initial: Color | null; withInk?: boolean }) {
	const [value, setValue] = useState<Color | null>(initial)
	const [ink, setInk] = useState(false)
	return (
		<ColorChoices
			colors={palette}
			value={ink ? null : value}
			onChange={(color) => {
				setInk(false)
				setValue(color)
			}}
			label={withInk ? 'Shape colour' : undefined}
			ink={withInk ? { pressed: ink, onClick: () => setInk(true) } : undefined}
		/>
	)
}

const meta = {
	title: 'Controls/ColorChoices',
	component: ColorChoices,
	args: { colors: palette, value: 'sky', onChange: () => {} },
} satisfies Meta<typeof ColorChoices<Color>>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { render: () => <Controlled initial="sky" /> }

export const NoneChosen: Story = { render: () => <Controlled initial={null} /> }

/** With the ink swatch first, as the shape tools offer it. */
export const WithInk: Story = { render: () => <Controlled initial="violet" withInk /> }
