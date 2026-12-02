import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { tagName } from '../../app/TagsSection.css'
import { coarse, onTouch } from '../../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const tagPopover = style({})
globalStyle(`${uiClass.popover}${tagPopover}`, {
	gap: 0,
	width: '232px',
	minWidth: 0,
	borderRadius: vars.radiusLg,
	padding: `calc(${vars.radiusLg} - ${vars.radiusSm} - ${vars.strokeHairline})`,
})
globalStyle(`${uiClass.popover}${tagPopover} > div${uiClass.colorChoices}`, {
	display: 'flex',
	gap: vars.space4,
	padding: `${vars.space3} ${vars.space4}`,
})
export const popoverTags = style({})
globalStyle(`${uiClass.popover}${tagPopover} > div${popoverTags}`, {
	display: 'grid',
	gap: 0,
	maxHeight: '40vh',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
})
globalStyle(`${uiClass.popover}${tagPopover} > hr`, {
	width: 'auto',
	margin: `${vars.space3} ${vars.space4}`,
})
globalStyle(`${tagPopover} ${uiClass.button('popover-row')} ${tagName}`, {
	flex: 1,
})
globalStyle(`${tagPopover} ${uiClass.colorChoices}`, {
	gap: vars.space4,
})

globalStyle(onTouch(`${uiClass.popover}${tagPopover}`), {
	'@media': { [coarse]: { width: '320px' } },
})
globalStyle(onTouch(`${tagPopover} ${uiClass.colorChoices}`), {
	'@media': { [coarse]: { gap: 'calc(var(--touch-target) - 18px)' } },
})
globalStyle(onTouch(`${uiClass.popover}${tagPopover} > div${uiClass.colorChoices}`), {
	'@media': {
		[coarse]: {
			gap: 'calc(var(--touch-target) - 18px)',
			padding: 'calc((var(--touch-target) - 18px) / 2) var(--space-4)',
			marginInline: 0,
		},
	},
})

export const removeRow = style({ color: vars.coral })
globalStyle(`${removeRow}:not(:disabled, :active):focus-visible`, { background: vars.coralTint })
globalStyle(`${removeRow}:not(:disabled, :active):hover`, {
	'@media': { '(hover: hover) and (pointer: fine)': { background: vars.coralTint } },
})
