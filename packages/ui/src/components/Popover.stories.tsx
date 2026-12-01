import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from './Button'
import { ColorChoices } from './ColorChoices'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { TextField } from './TextField'

const palette = ['sky', 'violet', 'rose', 'coral', 'amber', 'green'] as const

function NewTag() {
	const [color, setColor] = useState<(typeof palette)[number]>('sky')
	return (
		<Popover defaultOpen>
			<PopoverTrigger asChild>
				<Button>New tag</Button>
			</PopoverTrigger>
			<PopoverContent align="start" aria-label="New tag">
				<form onSubmit={(e) => e.preventDefault()}>
					<label>
						Name
						<TextField autoFocus />
					</label>
					<ColorChoices colors={palette} value={color} onChange={setColor} label="Tag colour" />
					<Button variant="primary" type="submit">
						Add tag
					</Button>
				</form>
			</PopoverContent>
		</Popover>
	)
}

const meta = {
	title: 'Floating/Popover',
	component: PopoverContent,
	parameters: { layout: 'padded' },
} satisfies Meta<typeof PopoverContent>
export default meta
type Story = StoryObj<typeof meta>

/** The sidebar's New tag popover: a field, the swatches and a primary button. */
export const Form: Story = { render: () => <NewTag /> }
