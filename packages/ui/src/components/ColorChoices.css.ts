import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/* A row of colour swatches. */
export const colorChoices = style({
	display: 'flex',
	gap: vars.space3,
	'@media': {
		/* The 18px dots keep their look; the spacing makes room for a 44pt target around each, and the
		   first dot still lines up with the label above. */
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
	// An invisible 44pt square centred on each dot, leaving its layout alone.
	'@media': { '(pointer: coarse)': { position: 'relative' } },
})
globalStyle(`${dot}:active`, { transform: 'scale(0.95)' })
/* A ring with a gap reads on every swatch colour, including ink. */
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
