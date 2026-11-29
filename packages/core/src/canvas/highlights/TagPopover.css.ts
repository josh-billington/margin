import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { tagName } from '../../app/TagsSection.css'

/* Highlight and tag popover (TagPopover.tsx): a menu's rhythm, with a tight inset, full-width rows
   and hairline separators. */
export const tagPopover = style({})
globalStyle(`.margin-popover${tagPopover}`, {
	gap: 0,
	width: '232px',
	minWidth: 0,
	borderRadius: vars.radiusLg,
	padding: `calc(${vars.radiusLg} - ${vars.radiusSm} - ${vars.strokeHairline})`,
})
/* Not the labelled-group grid (popoverContent.css leaves these two out): one row of dots, and tag
   rows that meet like menu rows. */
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
/* Both rows of dots (highlight, and a new tag's) share one spacing. */
globalStyle(`${tagPopover} .color-choices`, {
	gap: vars.space4,
})
