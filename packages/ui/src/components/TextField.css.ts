import { style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/** Text fields and every pop-up button share one look: a filled, bordered control. TextField and
 * Select both wear it; a raw `<select>` gets the same from the element rules in base.css, along
 * with the chevron every select draws. */
export const field = style({
	height: vars.controlH,
	minWidth: 0,
	padding: `0 ${vars.space4}`,
	color: vars.ink,
	backgroundColor: vars.chromeBg,
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusSm,
})
