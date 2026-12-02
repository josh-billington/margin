import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { uiClass } from '@margin/ui/classes'

export const settingsPanel = style({})

/** A label with its text on the left and a pop-up button on the right, as in macOS settings. */
export const selectRow = style({})
globalStyle(`${uiClass.dialogPanel} label${selectRow}`, {
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: vars.space5,
})
globalStyle(`${selectRow} select`, { flex: 'none', width: '168px' })
globalStyle(`${selectRow} small`, {
	display: 'block',
	color: vars.textMuted,
	fontSize: vars.textXs,
})
