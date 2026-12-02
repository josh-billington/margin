import { globalStyle } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { popoverTags } from './highlights/TagPopover.css'
import { lookupRef } from './lookup/LookupPopover.css'
import { translationChange, translationControl } from './shapes/passage/TranslationControl.css'
import { coarse, noHover, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'
import { style } from '@vanilla-extract/css'

globalStyle(
	`${uiClass.popover} > div[role='group']:not(${translationControl}, ${uiClass.colorChoices}, ${popoverTags})`,
	{
		display: 'grid',
		gap: vars.space4,
	},
)
globalStyle(`${uiClass.popover} strong`, {
	fontSize: vars.textMd,
	fontWeight: 600,
	overflowWrap: 'anywhere',
})
globalStyle(`${uiClass.popover} hr`, {
	width: '100%',
	height: '1px',
	margin: 0,
	border: 0,
	background: vars.hairline,
})
globalStyle(
	`${uiClass.popover} :is(${translationChange}, ${uiClass.button('text')}, ${lookupRef}):not(:disabled):is(:hover, :active)`,
	{
		background: 'none',
		transform: 'none',
	},
)
globalStyle(`${uiClass.popover} :is(${translationChange}, ${lookupRef}):not(:disabled):active`, {
	opacity: 0.6,
})
globalStyle(`${uiClass.popover}:focus`, {
	outline: 'none',
})

/** A popover holding colour choices, which needs room for touch-sized swatches. */
export const colorPopover = style({})
/** A checkbox row in a popover. */
export const checkLabel = style({})
globalStyle(onTouch(colorPopover), {
	'@media': {
		[coarse]: { width: '320px', maxWidth: 'calc(100vw - 2 * var(--space-6))' },
	},
})
globalStyle(onTouch(`${uiClass.popover} ${checkLabel}`), {
	'@media': { [coarse]: { minHeight: 'var(--touch-target)' } },
})
globalStyle(onTouch(`:where(${uiClass.popover} button):not(:disabled):active`), {
	'@media': { [noHover]: { background: 'var(--pressed)' } },
})
globalStyle(onTouch(`${uiClass.menuItem}:not([data-disabled]):active`), {
	'@media': { [noHover]: { background: 'var(--pressed)' } },
})
