import { globalStyle } from '@vanilla-extract/css'
import { glassSurface } from './glass'
import { vars } from './theme.css'

/*
 * Third-party DOM restyled: Sonner's toasts and cmdk's command list, which carry their own
 * attributes rather than our classes. (tldraw's overrides live with the canvas in core.)
 */

/* Sonner: toasts are app surfaces like dialogs (glass, like the popovers), not its black and white
   defaults. The selectors out-rank Sonner's per-theme rules ([data-sonner-theme=…] …
   [data-styled=true]). */

globalStyle('[data-sonner-toaster]', { fontFamily: vars.fontUi })

const toaster = ':root [data-sonner-toaster][data-sonner-theme]'
const toast = `${toaster} [data-sonner-toast]`
const styled = `${toast}[data-styled]`

globalStyle(`${toaster}, :root [data-sonner-toaster] [data-sonner-toast]`, {
	vars: {
		'--normal-bg': vars.dialogBg,
		'--normal-bg-hover': vars.dialogBg,
		// The popovers' edge: a hairline under the shadow, with the faint top highlight.
		'--normal-border': vars.hairline,
		'--normal-border-hover': vars.hairline,
		'--normal-text': vars.ink,
		'--border-radius': vars.radiusFloat,
		'--width': '440px',
	},
})
globalStyle(styled, {
	fontSize: vars.textMd,
	lineHeight: 1.4,
	padding: `${vars.space5} ${vars.space6}`,
	gap: vars.space5,
	boxShadow: `${vars.shadowPopover}, ${vars.edgeHighlight}`,
})
glassSurface('[data-sonner-toaster][data-sonner-theme] [data-sonner-toast][data-styled]', 'toast')
globalStyle(`${toast}[data-type='error'] [data-icon]`, { color: vars.coral })
globalStyle(`${styled} [data-description]`, { color: vars.textMuted })
globalStyle(`${styled} :is([data-button], [data-cancel])`, {
	height: vars.controlH,
	padding: `0 ${vars.space5}`,
	borderRadius: vars.radiusSm,
	fontSize: vars.textMd,
	fontWeight: 500,
})
globalStyle(`${styled} [data-button]`, {
	background: vars.accent,
	color: vars.accentInk,
	fontWeight: 600,
})
globalStyle(`${styled} [data-cancel]`, { background: vars.hover, color: vars.ink })

/* cmdk: the palette's field, list, groups and rows (Command). */

globalStyle('[cmdk-input]', {
	flex: 1,
	minWidth: 0,
	background: 'transparent',
	border: 0,
	color: vars.ink,
	fontSize: vars.textLg,
	outline: 'none',
	// The search field fills its bar, not just its line of text.
	'@media': { '(pointer: coarse)': { alignSelf: 'stretch' } },
})
globalStyle('[cmdk-input]:focus-visible', { outline: 0 })
/* Inset so the rows' corners nest in the panel's: panel radius = row radius + inset + border. */
globalStyle('[cmdk-list]', {
	padding: `calc(${vars.radiusLg} - ${vars.radiusSm} - ${vars.strokeHairline})`,
	maxHeight: '360px',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
})
globalStyle('[cmdk-group-heading]', {
	color: vars.textMuted,
	padding: `${vars.space4} ${vars.space4} ${vars.space2}`,
	fontSize: vars.textXs,
	fontWeight: 500,
})
globalStyle('[cmdk-item]', {
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	height: vars.rowH,
	padding: `0 ${vars.space4}`,
	borderRadius: vars.radiusSm,
	fontSize: vars.textMd,
	cursor: 'default',
})
globalStyle('[cmdk-item] > svg', { color: vars.textMuted })
/* A neutral wash like the sidebar selection, so the palette reads as the same material as the
   chrome. */
globalStyle("[cmdk-item][data-selected='true']", { background: vars.selected, color: vars.ink })
globalStyle("[cmdk-item][data-selected='true'] > svg", { color: vars.ink })
globalStyle('[cmdk-item] span, [cmdk-item] kbd', {
	marginLeft: 'auto',
	minWidth: 0,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
	color: vars.textMuted,
	fontSize: vars.textXs,
})
globalStyle('[cmdk-item] span + kbd', { marginLeft: vars.space4 })
globalStyle("[cmdk-item][data-disabled='true']", { opacity: vars.disabledOpacity })
globalStyle('[cmdk-empty]', {
	padding: `${vars.space7} ${vars.space4}`,
	color: vars.textMuted,
	textAlign: 'center',
})
globalStyle('[cmdk-item]:active', { '@media': { '(hover: none)': { background: vars.pressed } } })
