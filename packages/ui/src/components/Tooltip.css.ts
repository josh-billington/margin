import { keyframes, style } from '@vanilla-extract/css'
import { fadeIn, reduceMotion } from '../styles/keyframes.css'
import { vars } from '../styles/theme.css'

const tooltipIn = keyframes({ from: { opacity: 0, transform: 'scale(0.97)' } })

export const tooltip = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	background: vars.surface,
	color: vars.ink,
	border: `1px solid ${vars.border}`,
	padding: `${vars.space2} ${vars.space4}`,
	borderRadius: vars.radiusSm,
	fontSize: vars.textXs,
	zIndex: 1000,
	transformOrigin: 'var(--radix-tooltip-content-transform-origin)',
	selectors: {
		"&[data-state='delayed-open']": {
			animation: `${tooltipIn} ${vars.durationFast} ${vars.easeOut}`,
		},
	},
	/* Reduce Motion keeps the fade and drops the scale. */
	'@media': {
		[reduceMotion]: {
			selectors: { "&[data-state='delayed-open']": { animationName: fadeIn } },
		},
	},
})
