import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from './Button'
import { ColorChoices } from './ColorChoices'
import { Icon } from './Icon'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Swatch } from './Swatch'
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

/** The tag picker's rows (`popover-row`), the applied tag pressed, then a destructive row and an
 * action (`popover-action`). The picker's own layout (width, inset) is the app's. */
function Rows() {
	return (
		<Popover defaultOpen>
			<PopoverTrigger asChild>
				<Button>Highlight</Button>
			</PopoverTrigger>
			<PopoverContent align="start" aria-label="Highlight">
				<div role="group" aria-label="Tags">
					<Button variant="popover-row" aria-pressed="true">
						<Swatch color="sky" />
						<span>Promise</span>
						<Icon name="check" size="sm" aria-hidden="true" />
					</Button>
					<Button variant="popover-row" aria-pressed="false">
						<Swatch color="rose" />
						<span>Covenant</span>
					</Button>
					<Button variant="popover-row">
						<Icon name="plus" size="md" aria-hidden="true" />
						New tag…
					</Button>
				</div>
				<Button variant="popover-row" className="popover-row-danger">
					Remove highlight
				</Button>
				<Button variant="popover-action">Tag selection</Button>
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

/** Rows in a popover's list, and its footer action. */
export const ListRows: Story = { render: () => <Rows /> }
