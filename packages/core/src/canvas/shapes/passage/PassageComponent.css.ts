import { globalStyle, keyframes, style } from '@vanilla-extract/css'
import { fadeIn, vars } from '@margin/ui'
import { coarse, noHover, onTouch } from '../../../styles/scale'

export const passageBlock = style({
	/* tldraw rewrites --tl-zoom on its container every camera frame, and derives --tl-scale and the
	   text-outline variables from it. They inherit, so each zoom step restyled every word span (13k
	   elements on a heavy study, ~22ms a frame). Passage text uses none of them: pin them here so a
	   zoom change stops at this block's root instead of walking the word DOM. */
	vars: {
		'--tl-zoom': '1',
		'--tl-scale': '1',
		'--tl-text-outline-a': '0px',
		'--tl-text-outline-b': '0px',
		'--tl-text-outline': 'none',
		'--tl-text-outline-reference': 'none',
	},
	color: vars.textScripture,
	padding: `${vars.space5} 18px ${vars.space6}`,
})
globalStyle(`${passageBlock}[data-arrival='pending']`, {
	opacity: 0,
})
globalStyle(`${passageBlock}[data-arrival='in']`, {
	animation: `${fadeIn} 200ms ${vars.easeOut}`,
})
export const passageHeader = style({
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'center',
	gap: vars.space4,
	minHeight: vars.controlHSm,
	font: `600 ${vars.textMd} / 1.3 ${vars.fontUi}`,
	color: vars.textMuted,
	marginBottom: vars.space4,
	cursor: 'grab',
	userSelect: 'none',
})
globalStyle(`${passageHeader} > span:first-child`, {
	minWidth: 0,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
})
export const passageHeaderActions = style({
	display: 'inline-flex',
	marginRight: '-6px',
})
globalStyle(`${passageHeader} button`, {
	pointerEvents: 'all',
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: vars.controlHSm,
	padding: 0,
	height: vars.controlHSm,
	border: 0,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: 'inherit',
	transition: `background-color ${vars.durationFast} ease, color ${vars.durationFast} ease, transform ${vars.durationFast} ${vars.easeOut}`,
})
globalStyle(`${passageHeader} button:active`, {
	transform: 'scale(0.96)',
})
/* vanilla-extract emits a file's media rules after its other rules, so the hover no longer gives way
   to the open state by coming first: it steps aside instead, with no change of specificity. */
globalStyle(`${passageHeader} button:hover:where(:not([data-state='open']))`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			background: vars.hover,
			color: vars.ink,
		},
	},
})
/* `text !important`, typed as plain `text`: csstype has no `!important` values. */
const selectable = 'text !important' as 'text'
export const passageText = style({
	position: 'relative',
	isolation: 'isolate',
	fontFamily: vars.fontUi,
	fontWeight: 400,
	lineHeight: 1.55,
	whiteSpace: 'pre-wrap',
	overflowWrap: 'break-word',
	cursor: 'text',
	userSelect: selectable,
	WebkitUserSelect: selectable,
})
globalStyle(`${passageText} *`, {
	userSelect: selectable,
	WebkitUserSelect: selectable,
})
globalStyle(`${passageText}:focus-visible`, {
	outline: `1px solid ${vars.accent}`,
	outlineOffset: '8px',
})
export const verseNumber = style({
	color: vars.textMuted,
	fontSize: '0.55em',
	fontWeight: 500,
	fontVariantNumeric: 'tabular-nums',
	marginRight: '0.4em',
	lineHeight: 0,
})
export const verseLine = style({
	display: 'block',
	marginBottom: '0.4em',
})
export const rangePreview = style({
	position: 'absolute',
	zIndex: -1,
	background: vars.textSelection,
	borderRadius: vars.radiusXs,
	pointerEvents: 'none',
})
export const wordAnchorPreview = style({
	textDecoration: 'underline',
	textDecorationColor: vars.accent,
	textUnderlineOffset: '5px',
})
export const passageResize = style({
	position: 'absolute',
	top: 0,
	bottom: 0,
	width: '14px',
	cursor: 'ew-resize',
	zIndex: 2,
	pointerEvents: 'all',
})
export const passageResizeLeft = style({
	left: '-10px',
})
export const passageResizeRight = style({
	right: '-10px',
})
globalStyle(`${passageResize}:focus-visible`, {
	outline: `1px solid ${vars.accent}`,
})
export const word = style({})
globalStyle(`${word}[data-tag-name]:focus-visible::after`, {
	content: 'attr(data-tag-name)',
	position: 'absolute',
	marginLeft: vars.space4,
	padding: `${vars.space1} ${vars.space4}`,
	border: `1px solid ${vars.border}`,
	borderRadius: vars.radiusXs,
	background: vars.surface,
	color: vars.ink,
	font: `400 ${vars.textSm} / 1.4 ${vars.fontUi}`,
	zIndex: 3,
	pointerEvents: 'none',
})
export const tagEmphasis = style({})
globalStyle(`${word}${tagEmphasis}`, {
	textDecoration: 'underline',
	textDecorationThickness: '2px',
	textUnderlineOffset: '4px',
	background: vars.inkWash,
	borderRadius: '3px',
})
export const tagCurrent = style({})
globalStyle(`${word}${tagCurrent}`, {
	background: vars.inkWashStrong,
	outline: `1px solid ${vars.ink}`,
})
/* Two identical pulses, so switching between them restarts the animation. */
const tagPulseA = keyframes({ from: { background: vars.inkWashFlash } })
const tagPulseB = keyframes({ from: { background: vars.inkWashFlash } })
export const pulse0 = style({})
globalStyle(`${word}${tagEmphasis}${pulse0}`, {
	animation: `${tagPulseA} 600ms ${vars.easeOut}`,
})
export const pulse1 = style({})
globalStyle(`${word}${tagEmphasis}${pulse1}`, {
	animation: `${tagPulseB} 600ms ${vars.easeOut}`,
})
globalStyle(`${word}${tagEmphasis}${pulse0}, ${word}${tagEmphasis}${pulse1}`, {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			animation: 'none',
		},
	},
})
export const verseNumberFocusable = style({
	cursor: 'pointer',
})
globalStyle(`${verseNumberFocusable}:hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			color: vars.ink,
		},
	},
})
globalStyle(`${passageHeader} button[data-state='open']`, {
	background: vars.pressed,
	color: vars.ink,
})

globalStyle(onTouch(`${passageHeader} button`), {
	'@media': { [coarse]: { position: 'relative' } },
})
globalStyle(onTouch(`${passageHeader} button::before`), {
	'@media': { [coarse]: { content: "''", position: 'absolute', inset: '-14px -11px -8px' } },
})
globalStyle(onTouch(`${passageHeader} button:active`), {
	'@media': { [noHover]: { background: 'var(--pressed)' } },
})
globalStyle(onTouch(passageResize), {
	'@media': {
		[coarse]: {
			top: 'calc(var(--space-5) + var(--control-h-sm) + var(--space-4))',
			width: 'var(--touch-target)',
		},
	},
})
globalStyle(onTouch(passageResizeLeft), { '@media': { [coarse]: { left: '-30px' } } })
globalStyle(onTouch(passageResizeRight), { '@media': { [coarse]: { right: '-30px' } } })
// The long-press word menu is the callout here; the system's would sit on top of it.
globalStyle(onTouch(passageText), { WebkitTouchCallout: 'none' })
globalStyle(onTouch(`${passageText} [data-word][data-pressed]`), {
	backgroundImage: 'linear-gradient(var(--ink-wash), var(--ink-wash))',
	boxShadow: '0 0 0 2px var(--ink-wash)',
	borderRadius: '3px',
})
