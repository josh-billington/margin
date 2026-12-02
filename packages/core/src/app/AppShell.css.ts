import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { sidebar } from './Sidebar.css'
import { titleBar } from './TitleBar.css'
import { canvasToolbar } from './Toolbar.css'
import { lookupPopover } from '../canvas/lookup/LookupPopover.css'
import { onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

globalStyle('*', {
	boxSizing: 'border-box',
})
globalStyle('html, body, #root', {
	width: '100%',
	height: '100%',
	margin: 0,
	overflow: 'hidden',
})
globalStyle('html', {
	font: `400 ${vars.textSm} / 1.4 ${vars.fontUi}`,
	WebkitFontSmoothing: 'antialiased',
	/* No separate font-optical-sizing: `font` already sets it to auto, and a longhand beside a
	   shorthand built from var() makes Chromium read the rule back with an empty font, which
	   recorders such as rrweb copy (the chrome then replays in Times). */
})
globalStyle('body', {
	color: vars.ink,
	background: vars.canvasBg,
})
globalStyle(
	":root[data-glass='native'] body, :root[data-glass='vibrancy'] body, :root[data-glass='native'] #root, :root[data-glass='vibrancy'] #root",
	{
		background: 'transparent',
	},
)
export const appShell = style({
	display: 'flex',
	flexDirection: 'column',
	height: '100%',
})
/* Chrome text is not document text: a drag or double-click over a label selects nothing, as in a
   native window. Fields stay editable (WebKit won't place a caret inside an unselectable
   ancestor), and the dictionary text in a lookup stays selectable to copy from. */
globalStyle(
	`${titleBar}, ${canvasToolbar}, ${sidebar}, ${uiClass.tooltip}, ${uiClass.dialogPanel}, ${uiClass.commandDialog}, ${uiClass.popover}:not(${lookupPopover}), ${uiClass.menu}`,
	{
		userSelect: 'none',
		WebkitUserSelect: 'none',
	},
)
globalStyle(
	`:is(${uiClass.dialogPanel}, ${uiClass.commandDialog}, ${uiClass.popover}) :is(input, textarea)`,
	{
		userSelect: 'text',
		WebkitUserSelect: 'text',
	},
)
export const workspace = style({
	display: 'flex',
	flex: 1,
	minHeight: 0,
})
export const canvasArea = style({
	position: 'relative',
	flex: 1,
	minWidth: 0,
	overflow: 'hidden',
	background: vars.canvasBg,
})
globalStyle(
	`:root[data-glass='native'] ${titleBar}, :root[data-glass='native'] ${sidebar}, :root[data-glass='vibrancy'] ${titleBar}, :root[data-glass='vibrancy'] ${sidebar}`,
	{
		background: vars.glassScrim,
		borderColor: vars.hairline,
	},
)
globalStyle(
	`:root[data-glass='native'] ${titleBar}, :root[data-glass='vibrancy'] ${titleBar}, :root[data-glass='native'] ${sidebar}, :root[data-glass='vibrancy'] ${sidebar}`,
	{
		vars: {
			[vars.textMuted]: vars.textMutedOnGlass,
		},
	},
)
globalStyle(`${sidebar}`, {
	'@media': {
		'(max-width: 950px)': {
			flexBasis: '200px',
		},
	},
})
globalStyle(`${titleBar}`, {
	'@media': {
		'(max-width: 950px)': {
			gap: vars.space2,
		},
	},
})
globalStyle("input[type='checkbox']:focus-visible", {
	borderRadius: vars.radiusXs,
})

// Every control draws its own press; WebKit's grey tap flash would double it.
globalStyle(":root[data-platform='ipad']", { WebkitTapHighlightColor: 'transparent' })
// WebKit sizes a grid dialog's `fit-content` height to its maximum. Here it takes its content's
// height and is centred by `translate`, which composes with the entry scale instead of replacing it.
globalStyle(onTouch(uiClass.dialogPanel), {
	top: '50%',
	bottom: 'auto',
	height: 'auto',
	translate: '0 -50%',
})
// A dialog closes on a tap outside it once that tap clicks, but WebKit only clicks what it takes to
// be clickable, and the overlay sits outside the app's root.
globalStyle(onTouch(uiClass.dialogOverlay), { cursor: 'pointer' })
