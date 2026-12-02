import { globalStyle, style } from '@vanilla-extract/css'
import { glassSurface } from '../styles/glass'
import { popMotion } from '../styles/popMotion'
import { vars } from '../styles/theme.css'

export const popover = style({
	display: 'grid',
	gap: vars.space5,
	minWidth: '240px',
	maxWidth: '300px',
	maxHeight: '70vh',
	overflow: 'auto',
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
	...popMotion(vars.durationBase, { '&[data-fluid]': { animation: 'none' } }),
})

glassSurface(popover, 'popover')

globalStyle(`${popover} form, ${popover} label`, { display: 'grid', gap: vars.space4 })

const input = `${popover} input:not([type='checkbox'], [type='radio'])`
globalStyle(input, {
	color: vars.ink,
	background: vars.chromeBg,
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusSm,
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
})
globalStyle(`${input}:focus-visible`, { borderColor: vars.border })

/* Defaults for a button in a popover, and its hover and press, all without specificity: any class
   a button brings (a Button variant, core's) overrides them. */
const bare = (state = '') => `:where(${popover} button${state})`
globalStyle(bare(), {
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	border: 0,
	background: 'transparent',
	color: 'inherit',
	textAlign: 'left',
	borderRadius: vars.radiusSm,
	transition: `background-color ${vars.durationFast} ease, transform ${vars.durationFast} ${vars.easeOut}`,
})
globalStyle(bare(':not(:disabled):active'), { transform: 'scale(0.97)' })
globalStyle(bare(':not(:disabled):hover'), {
	'@media': { '(hover: hover) and (pointer: fine)': { background: vars.hover } },
})
globalStyle(`${popover} label:has(input[type='checkbox'])`, {
	display: 'flex',
	alignItems: 'center',
	gap: vars.space3,
})
globalStyle(`${bare()}:disabled`, { opacity: vars.disabledOpacity })
