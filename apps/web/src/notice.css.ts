import { style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

/* Just under the title bar, centred, clear of the canvas toolbar at the bottom. */
export const notice = style({
	position: 'fixed',
	top: `calc(${vars.titlebarH} + ${vars.space3})`,
	left: '50%',
	transform: 'translateX(-50%)',
	zIndex: 300,
	display: 'flex',
	alignItems: 'center',
	gap: vars.space2,
	width: 'max-content',
	maxWidth: `calc(100vw - 2 * ${vars.space7} - 120px)`,
	padding: `${vars.space1} ${vars.space2} ${vars.space1} ${vars.space4}`,
	borderRadius: vars.radiusSm,
	border: `1px solid ${vars.hairline}`,
	background: vars.chromeBg,
	color: vars.textMuted,
	font: `${vars.textXs} / 1.4 ${vars.fontUi}`,
})
export const text = style({ margin: 0 })
