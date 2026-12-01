import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../components/Button'
import { cx } from '../components/cx'
import { Icon } from '../components/Icon'
import { IconButton } from '../components/IconButton'
import { Kbd } from '../components/Kbd'
import { menu, menuItem, menuSeparator } from '../components/Menu.css'
import { popover } from '../components/Popover.css'
import { Swatch } from '../components/Swatch'
import { glassToolbar } from './glass.css'
import * as css from './Glass.stories.css'

/*
 * Contrast stories: every glass surface at its clearest (--glass-opacity 0) over a white page, a
 * black page and hard stripes, in dark and light. axe can't judge text on a translucent, blurred
 * fill, so it skips colour contrast here; glass.test.ts checks every surface's floor numerically
 * against the worst backdrop. These are for looking at.
 */

function Surfaces({ on }: { on: string }) {
	return (
		<>
			<div
				className={cx(popover, 'margin-popover')}
				role="group"
				aria-label={`Highlight, over ${on}`}
			>
				<div role="group" aria-label={`Tags, over ${on}`}>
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
				<p style={{ margin: 0, color: 'var(--text-muted)' }}>Two words selected</p>
				<Button variant="popover-row" className="popover-row-danger">
					Remove highlight
				</Button>
			</div>
			<div
				className={cx(menu, 'margin-menu')}
				role="menu"
				aria-label={`Passage actions, over ${on}`}
			>
				<div className={menuItem} role="menuitem" tabIndex={-1}>
					Duplicate <Kbd>⌘D</Kbd>
				</div>
				<div className={menuItem} role="menuitem" tabIndex={-1} data-highlighted="">
					Focus verses <Kbd>F</Kbd>
				</div>
				<div className={menuItem} role="menuitem" tabIndex={-1}>
					Translation <Icon name="chevron-right" size="sm" />
				</div>
				<div className={menuSeparator} role="separator" />
				<div className={menuItem} role="menuitem" tabIndex={-1}>
					Delete <Kbd>⌫</Kbd>
				</div>
			</div>
			<section aria-label={`Notifications, over ${on}`}>
				<ol className={css.toaster} data-sonner-toaster="" data-sonner-theme="dark">
					<li className={css.toast} data-sonner-toast="" data-styled="true" data-type="error">
						<span data-icon="">
							<Icon name="x" size="md" aria-hidden="true" />
						</span>
						<div className={css.toastContent}>
							<div data-title="">Couldn’t save the study</div>
							<div data-description="">It will try again in a moment.</div>
						</div>
						<button type="button" data-cancel="">
							Dismiss
						</button>
					</li>
				</ol>
			</section>
			<div
				className={cx(css.toolbar, glassToolbar, 'canvas-toolbar')}
				role="toolbar"
				aria-label={`Canvas tools, over ${on}`}
			>
				<IconButton label="Select" aria-pressed="true">
					<Icon name="mouse-pointer-2" size="lg" />
				</IconButton>
				<IconButton label="Hand" aria-pressed="false">
					<Icon name="hand" size="lg" />
				</IconButton>
				<IconButton label="Note" aria-pressed="false">
					<Icon name="sticky-note" size="lg" />
				</IconButton>
				<span style={{ padding: '0 var(--space-3)', fontSize: 'var(--text-xs)' }}>100%</span>
			</div>
		</>
	)
}

function Backdrops() {
	return (
		<>
			{(
				[
					['White page', css.white],
					['Black page', css.black],
					['Stripes', css.busy],
				] as const
			).map(([name, backdrop]) => (
				<div key={name} className={cx(css.grid, backdrop)}>
					<p className={css.backdropLabel}>{name}</p>
					<Surfaces on={name} />
				</div>
			))}
		</>
	)
}

const meta = {
	title: 'Glass/Contrast',
	component: Backdrops,
	parameters: {
		layout: 'fullscreen',
		a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } },
	},
} satisfies Meta<typeof Backdrops>
export default meta
type Story = StoryObj<typeof meta>

/** Dark, every surface at its clearest. */
export const Dark: Story = { globals: { appearance: 'dark', glass: 'clearest' } }

/** Light, every surface at its clearest. */
export const Light: Story = { globals: { appearance: 'light', glass: 'clearest' } }
