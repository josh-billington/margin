import { globalStyle, style } from '@vanilla-extract/css'
import { glassSurface } from '../styles/glass'
import { popIn, popOut } from '../styles/keyframes.css'
import { vars } from '../styles/theme.css'

/* The floating surface every anchored panel shares (PopoverContent). */
export const popover = style({
	display: 'grid',
	gap: vars.space5,
	minWidth: '240px',
	maxWidth: '300px',
	maxHeight: '70vh',
	overflow: 'auto',
	// Scrolling past either end stays in the popover instead of bouncing the app on iPad.
	overscrollBehavior: 'contain',
	zIndex: 1000,
	background: vars.surface,
	color: vars.ink,
	border: `1px solid ${vars.hairline}`,
	borderRadius: vars.radiusFloat,
	padding: vars.space6,
	font: `400 ${vars.textSm} / 1.4 ${vars.fontUi}`,
	boxShadow: `${vars.shadowPopover}, ${vars.edgeHighlight}`,
	transformOrigin: 'var(--radix-popover-content-transform-origin)',
	selectors: {
		"&[data-state='open']": { animation: `${popIn} ${vars.durationBase} ${vars.easeOut}` },
		"&[data-state='closed']": {
			animation: `${popOut} ${vars.durationFast} ${vars.easeOut} forwards`,
		},
		// Prototype fluid motion (motion/popoverMotion.ts) runs through the Web Animations API instead.
		'&[data-fluid]': { animation: 'none' },
	},
})

glassSurface(popover, 'popover')

globalStyle(`${popover} form, ${popover} label`, { display: 'grid', gap: vars.space4 })

/* Bare text inputs in popovers read as fields; selects already share the global field look. */
const input = `${popover} input:not([type='checkbox'], [type='radio'])`
globalStyle(input, {
	color: vars.ink,
	background: vars.chromeBg,
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusSm,
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
})
/* Focused, they keep that border. As plain CSS this rule followed base.css and won its tie with
   the focus tint (`input:not(…):focus-visible`, the same specificity); it now comes first, so it
   says so itself. */
globalStyle(`${input}:focus-visible`, { borderColor: vars.border })

/* Zero specificity: a base for bare buttons that never overrides a component class (swatches,
   the primary button). */
const bare = `:where(${popover} button)`
globalStyle(bare, {
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	border: 0,
	background: 'transparent',
	color: 'inherit',
	textAlign: 'left',
	borderRadius: vars.radiusSm,
	transition: `background-color ${vars.durationFast} ease, transform ${vars.durationFast} ${vars.easeOut}`,
})
globalStyle(`${bare}:not(:disabled):active`, { transform: 'scale(0.97)' })
globalStyle(`${bare}:not(:disabled):hover`, {
	'@media': { '(hover: hover) and (pointer: fine)': { background: vars.hover } },
})
globalStyle(`${popover} label:has(input[type='checkbox'])`, {
	display: 'flex',
	alignItems: 'center',
	gap: vars.space3,
})
globalStyle(`${bare}:disabled`, { opacity: vars.disabledOpacity })
