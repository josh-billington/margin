import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { tagPopover } from '../canvas/highlights/TagPopover.css'
import { uiClass } from '@margin/ui/classes'

export const newTagCompact = style({})
globalStyle(`${tagPopover} ${newTagCompact}`, {
	gap: vars.space4,
	padding: `${vars.space2} ${vars.space4} ${vars.space3}`,
})
export const newTagName = style({
	display: 'flex',
	gap: vars.space3,
})
globalStyle(`${newTagName} ${uiClass.field}`, {
	flex: 1,
	minWidth: 0,
})
