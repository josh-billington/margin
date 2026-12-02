import { style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

export const field = style({
	height: vars.controlH,
	minWidth: 0,
	padding: `0 ${vars.space4}`,
	color: vars.ink,
	backgroundColor: vars.chromeBg,
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusSm,
})
