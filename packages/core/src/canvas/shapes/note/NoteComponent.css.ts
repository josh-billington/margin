import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const marginNote = style({
	whiteSpace: 'pre-wrap',
	overflowWrap: 'break-word',
	padding: vars.space2,
	lineHeight: 1.35,
	cursor: 'text',
})
globalStyle(`${marginNote} textarea`, {
	display: 'block',
	resize: 'none',
	border: 0,
	outline: 0,
	background: 'transparent',
	color: 'inherit',
	font: 'inherit',
	lineHeight: 'inherit',
	width: '100%',
	height: '100%',
	padding: 0,
	overflow: 'hidden',
	userSelect: 'text',
})
globalStyle(`${marginNote} em`, {
	fontStyle: 'italic',
	textDecoration: 'underline',
	textUnderlineOffset: '3px',
})
