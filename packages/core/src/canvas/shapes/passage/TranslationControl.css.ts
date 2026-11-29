import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

/* Translation: the current one as a value, then the same full-width pop-up as Layout, then the action. */
export const translationControl = style({})
globalStyle(`.margin-popover ${translationControl}`, {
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
/* A text link aligned with the label column, not an inset padded button. */
export const translationChange = style({})
globalStyle(`.margin-popover ${translationControl} > ${translationChange}`, {
	justifySelf: 'start',
	height: 'auto',
	padding: `${vars.space1} 0`,
	color: vars.accent,
	fontWeight: 500,
})
