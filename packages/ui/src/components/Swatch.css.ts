import { style } from '@vanilla-extract/css'

export const swatch = style({
	width: '8px',
	height: '8px',
	// Centred in the 14px icon column so tag names line up with "New tag" below.
	margin: '0 3px',
	borderRadius: '50%',
	flex: 'none',
})
