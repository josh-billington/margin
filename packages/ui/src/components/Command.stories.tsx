import type { Meta, StoryObj } from '@storybook/react-vite'
import { Command } from './Command'
import { commandDialog } from './Dialog.css'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Kbd } from './Kbd'

const groups: { heading: string; items: { title: string; icon: IconName; shortcut?: string }[] }[] =
	[
		{
			heading: 'Study',
			items: [
				{ title: 'Add verses', icon: 'book-open', shortcut: '⌘K' },
				{ title: 'New study', icon: 'plus', shortcut: '⌘N' },
			],
		},
		{
			heading: 'View',
			items: [
				{ title: 'Zoom in', icon: 'zoom-in', shortcut: '⌘+' },
				{ title: 'Zoom out', icon: 'zoom-out', shortcut: '⌘−' },
			],
		},
	]

function Palette() {
	return (
		<div className={commandDialog} style={{ position: 'static', transform: 'none' }}>
			<Command label="Commands">
				<div className="command-search">
					<Icon name="search" size="md" aria-hidden="true" />
					<Command.Input placeholder="Enter a reference or command…" />
					<Kbd aria-hidden="true">Esc</Kbd>
				</div>
				<Command.List>
					<Command.Empty>No matching commands.</Command.Empty>
					{groups.map((group) => (
						<Command.Group key={group.heading} heading={group.heading}>
							{group.items.map((item) => (
								<Command.Item key={item.title} value={item.title}>
									<Icon name={item.icon} size="md" aria-hidden="true" />
									{item.title}
									{item.shortcut && <Kbd>{item.shortcut}</Kbd>}
								</Command.Item>
							))}
						</Command.Group>
					))}
				</Command.List>
			</Command>
		</div>
	)
}

const meta = {
	title: 'Floating/Command',
	component: Command,
} satisfies Meta<typeof Command>
export default meta
type Story = StoryObj<typeof meta>

export const List: Story = {
	render: () => <Palette />,
}

/** With glass off, so axe can measure the text against a solid fill (it can't through glass). */
export const Solid: Story = { render: () => <Palette />, globals: { glass: 'none' } }
export const SolidLight: Story = {
	render: () => <Palette />,
	globals: { glass: 'none', appearance: 'light' },
}
