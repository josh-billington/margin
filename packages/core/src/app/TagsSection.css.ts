import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const tagList = style({
	listStyle: 'none',
	padding: 0,
	margin: 0,
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
	gap: vars.space2,
})
/* Same rhythm between the last tag and the actions below as between tags. */
globalStyle(`${tagList}:not(:empty)`, {
	marginBottom: vars.space2,
})
export const tagRow = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr) auto',
	alignItems: 'center',
	gap: vars.space1,
	borderRadius: vars.radiusSm,
})
globalStyle(`${tagRow}[aria-current='true']`, {
	background: vars.selected,
})
export const tagPick = style({
	minWidth: 0,
})
export const tagName = style({
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
})
export const tagCount = style({
	color: vars.textMuted,
	marginLeft: 'auto',
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
})
export const tagNav = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	padding: `${vars.space1} ${vars.space4}`,
	color: vars.textMuted,
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
})
/* Edit appears on hover or focus, like study row actions, so the tag list stays quiet. */
globalStyle(`${tagRow} > .row-icon-button`, {
	opacity: 0,
	transition: `opacity ${vars.durationFast} ease`,
})
globalStyle(
	`${tagRow}:is(:hover, :focus-within, [aria-current='true']) > .row-icon-button, ${tagRow} > .row-icon-button[data-state='open']`,
	{
		opacity: 1,
	},
)
