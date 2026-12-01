import { globalStyle } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { popoverTags } from './highlights/TagPopover.css'
import { lookupRef } from './lookup/LookupPopover.css'
import { translationChange, translationControl } from './shapes/passage/TranslationControl.css'

/* What the canvas puts inside @margin/ui's popovers (PopoverContent's `.margin-popover`): groups,
   headings, rules and text links shared by the passage, note, tag and lookup popovers. */

/* A labelled control group (Size, Font, Colour): label above, control below, like a field. The
   translation control and the tag popover's two rows (dots, tag list) lay themselves out
   (TagPopover.css), so they are left out here rather than won by cascade order. */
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
/* Text links (Change to, Show more, a Strong's number) take no fill from the popover's bare-button
   base; a press dims them instead, like .text-button. */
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
