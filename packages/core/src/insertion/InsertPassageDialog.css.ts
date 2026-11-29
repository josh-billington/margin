import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const insertDialog = style({
	width: `min(${vars.insertDialogW}, calc(100% - ${vars.sheetInset} * 2))`,
	padding: vars.space6,
	fontSize: vars.textMd,
})
/* On the Mac, results read better wide: verses wrap to two lines instead of four. The width eases
   out alongside the list's height. iPad sheets keep their size. */
globalStyle(`:root:not([data-platform='ipad']) ${insertDialog}`, {
	transition: `width ${vars.durationSlow} ${vars.easeOut}`,
})
globalStyle(`:root:not([data-platform='ipad']) ${insertDialog}[data-wide='true']`, {
	width: `min(680px, calc(100% - ${vars.sheetInset} * 2))`,
})
globalStyle(`:root:not([data-platform='ipad']) ${insertDialog}`, {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			transition: 'none',
		},
	},
})
globalStyle(`${insertDialog} form`, {
	display: 'grid',
	gap: vars.space5,
})
export const insertTitle = style({
	margin: `0 0 ${vars.space5}`,
	fontSize: vars.textLg,
	fontWeight: 600,
	lineHeight: 1.3,
})
/* The field takes the width; the translation pop-up sits at its end, on the field's baseline. */
export const insertRow = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr) auto',
	alignItems: 'baseline',
	minWidth: 0,
	gap: vars.space3,
})
globalStyle(`${insertRow} input`, {
	width: '100%',
	minWidth: 0,
	height: vars.rowH,
	padding: `0 ${vars.space4}`,
	color: vars.ink,
	background: vars.chromeBg,
	border: `${vars.strokeHairline} solid ${vars.border}`,
	borderRadius: vars.radiusSm,
})
export const insertCandidates = style({})
globalStyle(`${insertCandidates} button:hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			color: vars.ink,
			background: vars.hover,
		},
	},
})
export const insertFeedback = style({
	minWidth: 0,
	minHeight: `calc(${vars.rowH} + ${vars.space5})`,
	overflowWrap: 'anywhere',
})
export const insertPreview = style({
	display: 'grid',
	gap: vars.space2,
})
export const insertLoading = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	minHeight: vars.rowH,
})
export const insertHint = style({})
export const insertEquivalent = style({})
globalStyle(`${insertPreview} span, ${insertHint}, ${insertEquivalent}`, {
	color: vars.textMuted,
	fontSize: vars.textSm,
})
export const insertError = style({})
globalStyle(`${insertHint}, ${insertError}`, {
	margin: 0,
})
globalStyle(`${insertError}`, {
	color: vars.coral,
})
globalStyle(`${insertPreview} strong`, {
	overflowWrap: 'anywhere',
})
export const insertNotice = style({
	margin: `${vars.space2} 0 0`,
	color: vars.accent,
})
globalStyle(`${insertCandidates}`, {
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space3,
	margin: `${vars.space4} 0 0`,
	padding: 0,
	listStyle: 'none',
})
globalStyle(`${insertCandidates} button`, {
	minHeight: vars.controlHSm,
	maxWidth: '100%',
	padding: `${vars.space1} ${vars.space4}`,
	border: `${vars.strokeHairline} solid ${vars.border}`,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: 'inherit',
	transition: `background-color ${vars.durationFast} ease`,
})
export const insertActions = style({
	display: 'flex',
	flexWrap: 'wrap',
	justifyContent: 'flex-end',
	gap: vars.space4,
})
/* Search: the same field searches when its text isn't a reference. */
export const searchStatus = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: vars.space4,
	minHeight: vars.rowH,
	color: vars.textMuted,
	fontSize: vars.textSm,
})
globalStyle(`${searchStatus} p`, {
	margin: 0,
	minWidth: 0,
})
/* A borderless pop-up (search scope, translation) drawn with its own down chevron. */
export const plainPopup = style({
	position: 'relative',
	display: 'inline-flex',
	alignItems: 'center',
	flex: 'none',
	color: vars.textMuted,
	fontSize: vars.textSm,
})
globalStyle(`${plainPopup} select`, {
	appearance: 'none',
	maxWidth: '180px',
	minHeight: vars.controlHSm,
	padding: `0 calc(${vars.space4} + 12px) 0 ${vars.space4}`,
	color: 'inherit',
	font: 'inherit',
	textOverflow: 'ellipsis',
	background: 'transparent',
	border: 'none',
	borderRadius: vars.radiusSm,
	transition: `background-color ${vars.durationFast} ease, color ${vars.durationFast} ease`,
})
/* Its own chevron replaces the one every pop-up draws, which the light appearance re-applies with
   a more specific rule. */
globalStyle(`:root[data-appearance] ${plainPopup} select`, {
	backgroundImage: 'none',
})
globalStyle(`${plainPopup} svg`, {
	position: 'absolute',
	right: vars.space3,
	pointerEvents: 'none',
})
/* It answers the press, not the hover, like the other menus. */
globalStyle(`${plainPopup} select:active`, {
	color: vars.ink,
	background: vars.pressed,
})
/* Beside the field, the translation pop-up takes the field's height. */
export const insertTranslation = style({})
globalStyle(`${insertTranslation} select`, {
	height: vars.rowH,
})
/* Grows only while results are shown; the dialog keeps the Add verses size otherwise. It opens
   with the widening and closes faster, as exits do. */
export const searchResults = style({
	maxHeight: 0,
	margin: `calc(-1 * ${vars.space5}) calc(-1 * ${vars.space6}) 0`,
	padding: `0 ${vars.space4}`,
	overflow: 'hidden auto',
	overscrollBehavior: 'contain',
	transition: `max-height ${vars.durationFast} ${vars.easeOut}`,
})
globalStyle(`${searchResults}[data-open='true']`, {
	transitionDuration: vars.durationSlow,
	maxHeight: 'min(320px, max(140px, calc(80dvh - 340px)))',
	marginBlockEnd: `calc(-1 * ${vars.space2})`,
	paddingBlockEnd: vars.space3,
	borderBlock: `${vars.strokeHairline} solid ${vars.hairline}`,
})
globalStyle(`${searchResults}:focus-visible`, {
	/* Like a macOS list, the keyboard row's wash shows focus; the list itself takes no ring. */
	outline: 'none',
})
globalStyle(`${searchResults}`, {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			transition: 'none',
		},
	},
})
export const searchRows = style({
	position: 'relative',
	width: '100%',
})
/* Rows are virtualized: each is placed by the list and measured as it renders. */
export const searchRow = style({
	position: 'absolute',
	top: 0,
	left: 0,
	width: '100%',
})
export const searchGroupHeading = style({
	display: 'flex',
	justifyContent: 'space-between',
	padding: `${vars.space4} ${vars.space3} ${vars.space2}`,
	color: vars.textMuted,
	fontSize: vars.textSm,
	fontWeight: 600,
	background: vars.dialogBg,
})
globalStyle(`${searchGroupHeading} span`, {
	fontWeight: 400,
	fontVariantNumeric: 'tabular-nums',
})
/* The row keeps the heading's place; the visible heading is the sticky one in its book's box,
   which spans the book's rows so the next heading pushes it off the top. */
globalStyle(`${searchRow}${searchGroupHeading}`, {
	visibility: 'hidden',
})
export const searchSection = style({
	position: 'absolute',
	left: 0,
	width: '100%',
	pointerEvents: 'none',
})
globalStyle(`${searchSection} ${searchGroupHeading}`, {
	position: 'sticky',
	top: 0,
	pointerEvents: 'auto',
})
export const searchEnd = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	minHeight: vars.rowH,
	color: vars.textMuted,
	fontSize: vars.textSm,
})
globalStyle(`${searchEnd} p`, {
	margin: 0,
})
globalStyle(`${searchEnd} .text-button`, {
	padding: 0,
	font: 'inherit',
})
export const searchHit = style({
	padding: `${vars.space2} ${vars.space3}`,
	borderRadius: vars.radiusSm,
	lineHeight: 1.45,
	overflowWrap: 'anywhere',
	cursor: 'default',
})
globalStyle(`${searchHit}[aria-selected='true']`, {
	background: vars.selected,
})
/* The keyboard row takes a menu-style wash rather than a ring, over the selection when it's
   one of the selected rows. */
globalStyle(`${searchResults}:focus-visible ${searchHit}[data-active='true']`, {
	background: vars.hover,
})
globalStyle(
	`${searchResults}:focus-visible ${searchHit}[data-active='true'][aria-selected='true']`,
	{
		background: `linear-gradient(${vars.hover}, ${vars.hover}), ${vars.selected}`,
	},
)
globalStyle(`${searchHit}[aria-selected='false']:hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			background: vars.hover,
		},
	},
})
export const searchHitRef = style({
	fontWeight: 600,
	fontVariantNumeric: 'tabular-nums',
})
globalStyle(`${searchHitRef} span`, {
	color: vars.textMuted,
	fontWeight: 400,
})
export const searchHitText = style({
	color: vars.textScripture,
})
/* Matched words get the canvas's ink wash; a phrase is one continuous wash. */
globalStyle(`${searchHit} mark`, {
	color: 'inherit',
	background: vars.inkWashStrong,
	borderRadius: vars.radiusXs,
	boxDecorationBreak: 'clone',
	WebkitBoxDecorationBreak: 'clone',
})
