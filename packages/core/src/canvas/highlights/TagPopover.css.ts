import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { tagName } from '../../app/TagsSection.css'

export const tagPopover = style({})
globalStyle(`.margin-popover${tagPopover}`, {
	gap: 0,
	width: '232px',
	minWidth: 0,
	borderRadius: vars.radiusLg,
	padding: `calc(${vars.radiusLg} - ${vars.radiusSm} - ${vars.strokeHairline})`,
})
globalStyle(`.margin-popover${tagPopover} > div.color-choices`, {
	display: 'flex',
	gap: vars.space4,
	padding: `${vars.space3} ${vars.space4}`,
})
export const popoverTags = style({})
globalStyle(`.margin-popover${tagPopover} > div${popoverTags}`, {
	display: 'grid',
	gap: 0,
	maxHeight: '40vh',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
})
globalStyle(`.margin-popover${tagPopover} > hr`, {
	width: 'auto',
	margin: `${vars.space3} ${vars.space4}`,
})
globalStyle(`${tagPopover} .popover-row ${tagName}`, {
	flex: 1,
})
globalStyle(`${tagPopover} .color-choices`, {
	gap: vars.space4,
})
