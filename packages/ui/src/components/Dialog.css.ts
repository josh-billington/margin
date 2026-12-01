import { globalStyle, style } from '@vanilla-extract/css'
import { glassSurface } from '../styles/glass'
import { fadeIn, fadeOut, popIn, popOut } from '../styles/keyframes.css'
import { vars } from '../styles/theme.css'

/* Dialogs (Dialog and ConfirmDialog): panels centred and scaled in from the middle, glass with a
   high floor, so they barely let the dimmed canvas through. */

/* The palette and insert dialog are used constantly: no motion from the keyboard, and none when
   the palette hands over to a dialog (dialogMotion.ts). Each surface lists it after its open and
   close, which it overrides. */
const instant = "&[data-motion='instant']"

export const dialogOverlay = style({
	position: 'fixed',
	inset: 0,
	background: vars.focusDim,
	zIndex: 1000,
	selectors: {
		"&[data-state='open']": { animation: `${fadeIn} ${vars.durationBase} ${vars.easeOut}` },
		"&[data-state='closed']": {
			animation: `${fadeOut} ${vars.durationFast} ${vars.easeOut} forwards`,
		},
		[instant]: { animation: 'none' },
	},
})

/** What the settings sheet and the palette share. */
const surface = style({
	position: 'fixed',
	inset: 0,
	margin: 'auto',
	height: 'fit-content',
	maxHeight: 'calc(100% - 40px)',
	zIndex: 1001,
	background: vars.dialogBg,
	color: vars.ink,
	// Glass-style edge: a hairline plus a faint top highlight, like the native chrome.
	border: `1px solid ${vars.hairline}`,
	boxShadow: `${vars.shadowDialog}, ${vars.edgeHighlight}`,
	transformOrigin: 'center',
	selectors: {
		"&[data-state='open']": { animation: `${popIn} ${vars.durationSlow} ${vars.easeOut}` },
		"&[data-state='closed']": {
			animation: `${popOut} ${vars.durationFast} ${vars.easeOut} forwards`,
		},
		[instant]: { animation: 'none' },
	},
})

glassSurface(surface, 'dialog')

export const dialogPanel = style([
	surface,
	{
		width: 'min(380px, calc(100% - 40px))',
		padding: vars.space6,
		borderRadius: vars.radiusLg,
		display: 'grid',
		gap: vars.space5,
		fontSize: vars.textMd,
	},
])

globalStyle(`${dialogPanel} h2`, {
	margin: 0,
	fontSize: vars.textLg,
	fontWeight: 600,
	lineHeight: 1.3,
	overflowWrap: 'anywhere',
})
globalStyle(`${dialogPanel} p`, { margin: 0, color: vars.textMuted })
globalStyle(`${dialogPanel} label`, { display: 'grid', gap: vars.space3 })
globalStyle(`${dialogPanel} label.check-row`, { display: 'flex' })
/* A setting with its pop-up on the right (Settings); core passes the class. */
globalStyle(`${dialogPanel} label.select-row`, {
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: vars.space5,
})
/* One width for every pop-up in a settings column, so the values and chevrons line up. Wide enough
   for the longest choice, "System for all notes". */
globalStyle('.select-row select', { flex: 'none', width: '168px' })
globalStyle('.select-row small', { display: 'block', color: vars.textMuted, fontSize: vars.textXs })

export const dialogActions = style({
	display: 'flex',
	gap: vars.space4,
	justifyContent: 'flex-end',
})

/** The command palette's wider search surface. */
export const commandDialog = style([
	surface,
	{
		inset: '20% 0 auto',
		width: 'min(520px, calc(100% - 40px))',
		borderRadius: vars.radiusLg,
		overflow: 'hidden',
	},
])
