import { globalStyle } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { popoverTags } from './highlights/TagPopover.css'
import { lookupRef } from './lookup/LookupPopover.css'
import { translationChange, translationControl } from './shapes/passage/TranslationControl.css'

globalStyle(
	`.margin-popover > div[role='group']:not(${translationControl}, .color-choices, ${popoverTags})`,
	{
		display: 'grid',
		gap: vars.space4,
	},
)
globalStyle('.margin-popover strong', {
	fontSize: vars.textMd,
	fontWeight: 600,
	overflowWrap: 'anywhere',
})
globalStyle('.margin-popover hr', {
	width: '100%',
	height: '1px',
	margin: 0,
	border: 0,
	background: vars.hairline,
})
globalStyle(
	`.margin-popover :is(${translationChange}, .text-button, ${lookupRef}):not(:disabled):is(:hover, :active)`,
	{
		background: 'none',
		transform: 'none',
	},
)
globalStyle(`.margin-popover :is(${translationChange}, ${lookupRef}):not(:disabled):active`, {
	opacity: 0.6,
})
globalStyle('.margin-popover:focus', {
	outline: 'none',
})
