import { globalKeyframes, globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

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
	/* Only a real change of message swaps in; ordinary autosave leaves "Saved" as it is. */
	animation: `swap-in ${vars.durationBase} ${vars.easeOut}`,
})
globalKeyframes('swap-in', {
	from: {
		opacity: 0,
		transform: 'translateY(2px)',
	},
})
globalStyle(`${saveIndicator}[data-state='error']`, {
	color: vars.coral,
})
globalStyle(`${saveIndicator}[data-state='saving'] svg`, {
	animation: 'spin 1s linear infinite',
})
/* Reduce, don't remove: keep the opacity fades, drop scale and spin. The reduced `swap-in` is in
   styles/motion.css; the ui-owned keyframes and the transition and press resets live in
   @margin/ui's stylesheets. */
globalStyle(`${saveIndicator}[data-state='saving'] svg`, {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			animation: 'none',
		},
	},
})
