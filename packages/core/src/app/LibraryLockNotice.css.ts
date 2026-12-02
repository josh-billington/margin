import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { uiClass } from '@margin/ui/classes'

export const libraryLockNotice = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	padding: `${vars.space3} ${vars.space5}`,
	background: vars.amberTint,
	color: vars.ink,
	fontSize: vars.textSm,
})
globalStyle(`${libraryLockNotice} p`, {
	flex: 1,
	margin: 0,
})
globalStyle(`${libraryLockNotice} ${uiClass.button('text')}`, {
	color: vars.amber,
})
