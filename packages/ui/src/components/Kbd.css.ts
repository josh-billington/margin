import { globalStyle } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/* An element default: Kbd renders a plain <kbd>, and so do the app's inline shortcuts (the empty
   hint, the passage menu), so every one reads the same. */
globalStyle('kbd', {
	fontFamily: 'inherit',
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
	color: vars.textMuted,
})
