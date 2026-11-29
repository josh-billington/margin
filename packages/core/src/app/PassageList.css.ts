import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const passageList = style({
	listStyle: 'none',
	margin: 0,
	padding: 0,
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
	gap: vars.space2,
})
export const passageListRow = style({
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'center',
	gap: vars.space2,
})
/* Focus appears on hover or keyboard focus, like the study and tag row actions. */
globalStyle(`${passageListRow} > .row-icon-button`, {
	opacity: 0,
	transition: `opacity ${vars.durationFast} ease`,
})
globalStyle(
	`${passageListRow}:is(:hover, :focus-within) > .row-icon-button, ${passageListRow} > .row-icon-button[data-state$='open']`,
	{
		opacity: 1,
	},
)
globalStyle(`${passageListRow} .row-button`, {
	flex: 1,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
	display: 'block',
	lineHeight: vars.controlH,
})
