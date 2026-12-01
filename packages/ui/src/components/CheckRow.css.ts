import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

export const checkRow = style({
	display: 'flex',
	alignItems: 'flex-start',
	gap: vars.space4,
	// A fingertip needs 44pt.
	'@media': { '(pointer: coarse)': { minHeight: vars.touchTarget } },
})
globalStyle(`${checkRow} input`, { margin: '2px 0 0' })
globalStyle(`${checkRow} small`, {
	display: 'block',
	color: vars.textMuted,
	fontSize: vars.textXs,
})
