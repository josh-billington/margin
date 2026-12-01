import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from './Icon'
import { IconButton } from './IconButton'
import { Kbd } from './Kbd'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from './Menu'

function PassageMenu() {
	return (
		<Menu defaultOpen>
			<MenuTrigger asChild>
				<IconButton label="Passage actions">
					<Icon name="ellipsis" size="lg" />
				</IconButton>
			</MenuTrigger>
			<MenuContent align="start">
				<MenuItem>
					Duplicate <Kbd>⌘D</Kbd>
				</MenuItem>
				<MenuSub>
					<MenuSubTrigger>
						Translation <Icon name="chevron-right" size="sm" />
					</MenuSubTrigger>
					<MenuSubContent scroll>
						<MenuItem>King James Version</MenuItem>
						<MenuItem>World English Bible</MenuItem>
					</MenuSubContent>
				</MenuSub>
				<MenuItem disabled>Pull out verse</MenuItem>
				<MenuSeparator />
				<MenuItem>
					Delete <Kbd>⌫</Kbd>
				</MenuItem>
			</MenuContent>
		</Menu>
	)
}

const meta = {
	title: 'Floating/Menu',
	component: MenuContent,
} satisfies Meta<typeof MenuContent>
export default meta
type Story = StoryObj<typeof meta>

/** A passage's actions: shortcuts, a submenu, a disabled row and a separator. */
export const Actions: Story = {
	render: () => <PassageMenu />,
	parameters: {
		// Radix hides the rest of the page while the menu is open, and the trigger sits in that
		// hidden region. Focus stays inside the menu, so nothing hidden is reachable.
		a11y: { config: { rules: [{ id: 'aria-hidden-focus', enabled: false }] } },
	},
}
