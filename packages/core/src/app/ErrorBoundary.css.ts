import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const renderError = style({
	maxWidth: '20rem',
	margin: '1rem',
	padding: '1rem',
	alignSelf: 'flex-start',
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusMd,
	background: vars.surface,
	color: vars.ink,
	fontSize: '0.875rem',
	pointerEvents: 'auto',
})
globalStyle(`${renderError} p`, {
	margin: '0 0 0.75rem',
})
export const dialogError = style({})
export const lookupError = style({})
globalStyle(`${dialogError}, ${lookupError}`, {
	position: 'absolute',
	top: '3rem',
	right: '1rem',
	zIndex: 1000,
})
