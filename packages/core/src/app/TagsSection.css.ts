import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { noHover, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const tagList = style({
	listStyle: 'none',
	padding: 0,
	margin: 0,
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
	gap: vars.space2,
})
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
globalStyle(`${tagRow} > ${uiClass.button('row-icon')}`, {
	opacity: 0,
	transition: `opacity ${vars.durationFast} ease`,
})
globalStyle(
	`${tagRow}:is(:hover, :focus-within, [aria-current='true']) > ${uiClass.button('row-icon')}, ${tagRow} > ${uiClass.button('row-icon')}[data-state='open']`,
	{
		opacity: 1,
	},
)

globalStyle(onTouch(`${tagRow} > ${uiClass.button('row-icon')}`), {
	'@media': { [noHover]: { opacity: 1 } },
})

/** The "New tag…" row: text in scripture ink, its glyph in accent. */
export const rowAction = style({ color: vars.textScripture })
globalStyle(`${rowAction} svg`, { color: vars.accent })
export const dangerItem = style({ color: vars.coral })
