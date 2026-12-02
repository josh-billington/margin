import { globalStyle } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

globalStyle('kbd', {
	fontFamily: 'inherit',
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
	color: vars.textMuted,
})
