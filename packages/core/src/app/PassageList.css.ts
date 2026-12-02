import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { noHover, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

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
globalStyle(`${passageListRow} > ${uiClass.button('row-icon')}`, {
	opacity: 0,
	transition: `opacity ${vars.durationFast} ease`,
})
globalStyle(
	`${passageListRow}:is(:hover, :focus-within) > ${uiClass.button('row-icon')}, ${passageListRow} > ${uiClass.button('row-icon')}[data-state$='open']`,
	{
		opacity: 1,
	},
)
globalStyle(`${passageListRow} ${uiClass.button('row')}`, {
	flex: 1,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
	display: 'block',
	lineHeight: vars.controlH,
})

globalStyle(onTouch(`${passageListRow} > ${uiClass.button('row-icon')}`), {
	'@media': { [noHover]: { opacity: 1 } },
})
