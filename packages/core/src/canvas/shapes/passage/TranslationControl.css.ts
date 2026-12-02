import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { coarse, onTouch } from '../../../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const translationControl = style({})
globalStyle(`${uiClass.popover} ${translationControl}`, {
	display: 'grid',
	gap: vars.space4,
})
export const translationCurrent = style({
	display: 'flex',
	justifyContent: 'space-between',
	gap: vars.space4,
})
export const translationValue = style({
	color: vars.textMuted,
})
export const translationChange = style({})
globalStyle(`${uiClass.popover} ${translationControl} > ${translationChange}`, {
	justifySelf: 'start',
	height: 'auto',
	padding: `${vars.space1} 0`,
	color: vars.accent,
	fontWeight: 500,
})

globalStyle(onTouch(`${uiClass.popover} ${translationControl} > ${translationChange}`), {
	'@media': { [coarse]: { minHeight: 'var(--touch-target)' } },
})
