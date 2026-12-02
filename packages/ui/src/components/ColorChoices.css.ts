import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

export const colorChoices = style({
	display: 'flex',
	gap: vars.space3,
	'@media': {
		'(pointer: coarse)': {
			flexWrap: 'wrap',
			gap: `calc(${vars.touchTarget} - 18px)`,
			padding: `calc((${vars.touchTarget} - 18px) / 2)`,
			marginInline: `calc((18px - ${vars.touchTarget}) / 2)`,
		},
	},
})

const dot = `${colorChoices} button`

globalStyle(dot, {
	width: '18px',
	height: '18px',
	borderRadius: '50%',
	border: '2px solid transparent',
	padding: 0,
	transition: `transform ${vars.durationFast} ${vars.easeOut}`,
	'@media': { '(pointer: coarse)': { position: 'relative' } },
})
globalStyle(`${dot}:active`, { transform: 'scale(0.95)' })
globalStyle(`${dot}[aria-pressed='true']`, {
	boxShadow: `0 0 0 2px ${vars.surface}, 0 0 0 3px ${vars.ink}`,
})
globalStyle(`${dot}::before`, {
	'@media': {
		'(pointer: coarse)': {
			content: '',
			position: 'absolute',
			inset: `min(0px, calc(50% - ${vars.touchTarget} / 2))`,
		},
	},
})
