import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/* A label with its value, and a track with one knob. */
export const field = style({ display: 'grid', gap: vars.space2 })

export const label = style({
	display: 'flex',
	justifyContent: 'space-between',
	gap: vars.space4,
})
globalStyle(`${label} output`, {
	color: vars.textMuted,
	fontVariantNumeric: 'tabular-nums',
})

export const root = style({
	position: 'relative',
	display: 'flex',
	alignItems: 'center',
	height: '20px',
	width: '100%',
	touchAction: 'none',
	// Like a disabled checkbox: the control dims, its label stays readable.
	selectors: { '&[data-disabled]': { opacity: vars.disabledOpacity } },
})

export const track = style({
	position: 'relative',
	flexGrow: 1,
	height: '4px',
	background: vars.border,
	borderRadius: vars.space1,
})

export const range = style({
	position: 'absolute',
	height: '100%',
	background: vars.accent,
	borderRadius: vars.space1,
})

/** The native knob: a light disc with a hairline and a small contact shadow. */
export const thumb = style({
	display: 'block',
	width: '16px',
	height: '16px',
	borderRadius: '50%',
	background: vars.knob,
	border: `${vars.strokeHairline} solid ${vars.border}`,
	boxShadow: vars.shadowSegment,
	'@media': {
		// An invisible 44pt square centred on the knob.
		'(pointer: coarse)': {
			position: 'relative',
			selectors: {
				'&::before': {
					content: '',
					position: 'absolute',
					inset: `min(0px, calc(50% - ${vars.touchTarget} / 2))`,
				},
			},
		},
	},
})
