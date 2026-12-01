import { globalStyle, style } from '@vanilla-extract/css'
import { glassSurface } from '../styles/glass'
import { popIn, popOut } from '../styles/keyframes.css'
import { vars } from '../styles/theme.css'

/* The dropdown surface (MenuContent, MenuSubContent), its rows and separators. */
export const menu = style({
	display: 'grid',
	gap: vars.space1,
	minWidth: '180px',
	zIndex: 1000,
	background: vars.surface,
	color: vars.ink,
	border: `1px solid ${vars.hairline}`,
	// Rows nest in the corners as in the palette: radius = row radius + inset + border.
	borderRadius: vars.radiusLg,
	padding: `calc(${vars.radiusLg} - ${vars.radiusSm} - ${vars.strokeHairline})`,
	// Menu text matches the palette's rows and native menus.
	font: `400 ${vars.textMd} / 1.4 ${vars.fontUi}`,
	boxShadow: `${vars.shadowPopover}, ${vars.edgeHighlight}`,
	transformOrigin: 'var(--radix-dropdown-menu-content-transform-origin)',
	selectors: {
		"&[data-state='open']": { animation: `${popIn} ${vars.durationBase} ${vars.easeOut}` },
		"&[data-state='closed']": {
			animation: `${popOut} ${vars.durationFast} ${vars.easeOut} forwards`,
		},
	},
})

glassSurface(menu, 'menu')

/** A long list (translations) scrolls within half the window. */
export const menuScroll = style({
	maxHeight: '50vh',
	overflow: 'auto',
	overscrollBehavior: 'contain',
})

const open = "&[data-highlighted], &[data-state='open']"

export const menuItem = style({
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'center',
	gap: vars.space6,
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	borderRadius: vars.radiusSm,
	cursor: 'default',
	outline: 'none',
	selectors: {
		// The accent highlight is the keyboard indicator; no ring on top of it.
		'&:focus-visible': { outline: 'none' },
		// Native menu highlight: solid accent with white text.
		[open]: { background: vars.accentFill, color: vars.onAccent },
	},
})

/* The fallback is for WebKit before iPadOS 16.2, which can't mix (as base.css's focus ring). */
globalStyle(`${menuItem}[data-highlighted] kbd`, {
	color: vars.onAccent,
	'@supports': {
		'(color: color-mix(in lab, red, red))': {
			color: `color-mix(in srgb, ${vars.onAccent} 80%, transparent)`,
		},
	},
})
globalStyle(`${menuItem}[data-disabled]`, { opacity: vars.disabledOpacity })
globalStyle(`${menuItem} > svg`, { color: vars.textMuted })
globalStyle(`${menuItem}[data-highlighted] > svg, ${menuItem}[data-state='open'] > svg`, {
	color: vars.onAccent,
})
globalStyle(`${menuItem} kbd`, { color: vars.textMuted, font: 'inherit' })

/* Separators inside floating surfaces are one hairline, as in the lookup and shapes popovers. */
export const menuSeparator = style({
	height: '1px',
	margin: `${vars.space2} ${vars.space3}`,
	background: vars.hairline,
})
