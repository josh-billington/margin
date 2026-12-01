import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { sidebar } from './Sidebar.css'
import { titleBar } from './TitleBar.css'
import { canvasToolbar } from './Toolbar.css'
import { lookupPopover } from '../canvas/lookup/LookupPopover.css'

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
	fontOpticalSizing: 'auto',
})
globalStyle('body', {
	color: vars.ink,
	background: vars.canvasBg,
})
/* With native glass or vibrancy the window is transparent; only the chrome lets it show. */
globalStyle(
	":root[data-glass='native'] body, :root[data-glass='vibrancy'] body, :root[data-glass='native'] #root, :root[data-glass='vibrancy'] #root",
	{
		background: 'transparent',
	},
)
/* App shell. */
export const appShell = style({
	display: 'flex',
	flexDirection: 'column',
	height: '100%',
})
/* Chrome text is not document text: a drag or double-click over a label selects nothing, as in a
   native window. Fields stay editable (WebKit won't place a caret inside an unselectable
   ancestor), and the dictionary text in a lookup stays selectable to copy from. */
globalStyle(
	`${titleBar}, ${canvasToolbar}, ${sidebar}, .tooltip, .dialog-panel, .command-dialog, .margin-popover:not(${lookupPopover}), .margin-menu`,
	{
		userSelect: 'none',
		WebkitUserSelect: 'none',
	},
)
globalStyle(':is(.dialog-panel, .command-dialog, .margin-popover) :is(input, textarea)', {
	userSelect: 'text',
	WebkitUserSelect: 'text',
})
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
	/* The canvas is always opaque so scripture never sits on translucent material. */
	background: vars.canvasBg,
})
/* Liquid Glass / vibrancy: the title bar and sidebar are transparent so the window material shows. */
globalStyle(
	`:root[data-glass='native'] ${titleBar}, :root[data-glass='native'] ${sidebar}, :root[data-glass='vibrancy'] ${titleBar}, :root[data-glass='vibrancy'] ${sidebar}`,
	{
		/* A dark scrim over the material keeps light chrome text legible even over a bright desktop. */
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
