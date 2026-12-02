import { globalStyle, keyframes, style } from '@vanilla-extract/css'
import { fadeIn, reduceMotion, spin, vars } from '@margin/ui'

const swapIn = keyframes({
	from: {
		opacity: 0,
		transform: 'translateY(2px)',
	},
})

export const saveIndicator = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space3,
	whiteSpace: 'nowrap',
	fontSize: vars.textXs,
	color: vars.textMuted,
	marginRight: vars.space2,
})
export const saveIndicatorContent = style({
	display: 'inline-flex',
	alignItems: 'center',
	gap: vars.space2,
	animation: `${swapIn} ${vars.durationBase} ${vars.easeOut}`,
	/* Reduce, don't remove: the message keeps its fade and drops the rise. */
	'@media': { [reduceMotion]: { animationName: fadeIn } },
})
globalStyle(`${saveIndicator}[data-state='error']`, {
	color: vars.coral,
})
globalStyle(`${saveIndicator}[data-state='saving'] svg`, {
	animation: `${spin} 1s linear infinite`,
})
globalStyle(`${saveIndicator}[data-state='saving'] svg`, {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			animation: 'none',
		},
	},
})
