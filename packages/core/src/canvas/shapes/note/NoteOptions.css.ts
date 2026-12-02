import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { coarse, noHover, onTouch } from '../../../styles/scale'

export const noteOptionsTrigger = style({
	position: 'absolute',
	right: `calc(-1 * (${vars.controlHSm} + ${vars.space2}))`,
	top: 0,
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	padding: 0,
	border: 0,
	width: vars.controlHSm,
	height: vars.controlHSm,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: vars.textMuted,
	transition: `background-color ${vars.durationFast} ease, color ${vars.durationFast} ease, transform ${vars.durationFast} ${vars.easeOut}`,
})
globalStyle(`${noteOptionsTrigger}:active`, {
	transform: 'scale(0.96)',
})
/* vanilla-extract emits a file's media rules after its other rules, so the hover no longer gives way
   to the open state by coming first: it steps aside instead, with no change of specificity. */
globalStyle(`${noteOptionsTrigger}:hover:where(:not([data-state='open']))`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			background: vars.hover,
			color: vars.ink,
		},
	},
})
globalStyle(`${noteOptionsTrigger}[data-state='open']`, {
	background: vars.pressed,
	color: vars.ink,
})

globalStyle(onTouch(noteOptionsTrigger), { '@media': { [coarse]: { position: 'relative' } } })
globalStyle(onTouch(`${noteOptionsTrigger}::before`), {
	'@media': {
		[coarse]: {
			content: "''",
			position: 'absolute',
			inset: 'min(0px, calc(50% - var(--touch-target) / 2))',
		},
	},
})
globalStyle(onTouch(`${noteOptionsTrigger}:active`), {
	'@media': { [noHover]: { background: 'var(--pressed)' } },
})
