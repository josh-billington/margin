import { style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const shareAnchor = style({
	position: 'fixed',
	top: `calc(${vars.titlebarH} + ${vars.space3})`,
	right: vars.space4,
	zIndex: 300,
})
export const sharePanel = style({
	display: 'grid',
	gap: vars.space3,
	width: 320,
	padding: vars.space4,
})
export const shareLink = style({
	fontFamily: 'ui-monospace, Menlo, monospace',
	fontSize: vars.textXs,
	wordBreak: 'break-all',
	userSelect: 'all',
})
export const shareActions = style({
	display: 'flex',
	gap: vars.space2,
	justifyContent: 'flex-end',
})
export const muted = style({ color: vars.textMuted, margin: 0 })
export const roomStatus = style({
	position: 'absolute',
	inset: 0,
	display: 'grid',
	placeItems: 'center',
	color: vars.textMuted,
})
export const people = style({
	color: vars.textMuted,
	fontSize: vars.textXs,
	whiteSpace: 'nowrap',
})
