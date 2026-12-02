import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { coarse, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const diagramPopover = style({})
globalStyle(`${uiClass.popover}${diagramPopover}`, {
	width: 'max-content',
	maxWidth: `calc(100vw - 2 * ${vars.space6})`,
})
export const diagramChoices = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
	gap: vars.space2,
})
globalStyle(`${diagramChoices} button`, {
	display: 'flex',
	alignItems: 'center',
	gap: vars.space3,
	minHeight: vars.rowH,
	padding: `${vars.space2} ${vars.space3}`,
	border: 0,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: 'inherit',
	fontSize: vars.textMd,
	whiteSpace: 'nowrap',
})
/* Menu rows: a wash on hover and press, the selection wash for the keyboard row instead of a ring,
   and the current tool on the sky tint, its icon in the accent as the toolbar marks it. Its label
   and shortcut stay ink: accent text on the tint misses 4.5:1, even solid (glass.test.ts).
   vanilla-extract emits a file's media rules after its other rules, so the hover steps aside for
   those states itself rather than by coming first, with no change of specificity. */
globalStyle(
	`${diagramChoices} button:hover:where(:not(:focus-visible, :active, [aria-pressed='true']))`,
	{
		'@media': {
			'(hover: hover) and (pointer: fine)': {
				background: vars.hover,
			},
		},
	},
)
globalStyle(`${diagramChoices} button:focus-visible`, {
	outline: 'none',
	background: vars.selected,
})
globalStyle(`${diagramChoices} button:active`, {
	transform: 'none',
	background: vars.pressed,
})
globalStyle(`${diagramChoices} button[aria-pressed='true']`, {
	color: vars.ink,
	background: vars.skyTint,
})
globalStyle(`${diagramChoices} button[aria-pressed='true'] svg`, { color: vars.accent })
globalStyle(`${diagramChoices} kbd`, {
	marginInlineStart: 'auto',
	color: vars.textMuted,
})
globalStyle(`${diagramChoices} button[aria-pressed='true'] kbd`, { color: 'inherit' })
export const diagramColour = style({
	display: 'grid',
	justifyItems: 'start',
	gap: vars.space3,
	borderTop: `1px solid ${vars.hairline}`,
	paddingTop: vars.space4,
	color: vars.textMuted,
})

globalStyle(onTouch(`${diagramChoices} button`), {
	'@media': { [coarse]: { minHeight: 'var(--touch-target)' } },
})
