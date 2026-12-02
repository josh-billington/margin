import { style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const shareAnchor = style({
	position: 'fixed',
	top: `calc(${vars.titlebarH} + ${vars.space3})`,
	right: vars.space4,
	zIndex: 300,
})
export const sharePanel = style({
	display: 'grid',
	gap: vars.space3,
	width: 320,
	padding: vars.space4,
})
export const shareActions = style({
	display: 'flex',
	gap: vars.space2,
	justifyContent: 'flex-end',
})
export const muted = style({ color: vars.textMuted, margin: 0 })
export const roomStatus = style({
	position: 'absolute',
	inset: 0,
	display: 'grid',
	placeItems: 'center',
	color: vars.textMuted,
})
export const people = style({
	color: vars.textMuted,
	fontSize: vars.textXs,
	whiteSpace: 'nowrap',
})

/* People in the room: overlapping initials on each person's cursor colour. */
export const peopleRow = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	marginRight: vars.space2,
})
export const avatars = style({
	display: 'flex',
	alignItems: 'center',
	margin: 0,
	padding: 0,
	listStyle: 'none',
})
export const avatar = style({
	display: 'grid',
	placeItems: 'center',
	width: vars.controlHSm,
	height: vars.controlHSm,
	padding: 0,
	border: 0,
	borderRadius: '50%',
	// A ring in the title bar's colour separates the overlapping circles.
	boxShadow: `0 0 0 2px ${vars.chromeBg}`,
	font: `600 ${vars.textXs} / 1 ${vars.fontUi}`,
	userSelect: 'none',
	selectors: {
		'li + li > &': { marginLeft: `calc(-1 * ${vars.space3})` },
	},
})
export const avatarButton = style({
	cursor: 'pointer',
	transition: `transform ${vars.durationFast} ${vars.easeOut}`,
	selectors: {
		'&:active': { transform: 'scale(0.94)' },
	},
})
export const avatarMore = style({
	background: vars.surface,
	color: vars.ink,
	fontWeight: 500,
	boxShadow: `0 0 0 2px ${vars.chromeBg}, inset 0 0 0 1px ${vars.border}`,
})
export const namePanel = style({
	minWidth: 220,
	padding: vars.space5,
})
