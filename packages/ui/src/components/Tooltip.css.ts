import { globalKeyframes, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

globalKeyframes('tooltip-in', { from: { opacity: 0, transform: 'scale(0.97)' } })
/* Reduced motion keeps the fade and drops the scale. (Plain CSS redefined `tooltip-in` inside the
   media query; vanilla-extract can't, so the query picks this one instead.) */
globalKeyframes('tooltip-fade-in', { from: { opacity: 0 } })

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
			animation: `tooltip-in ${vars.durationFast} ${vars.easeOut}`,
		},
	},
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			selectors: { "&[data-state='delayed-open']": { animationName: 'tooltip-fade-in' } },
		},
	},
})
