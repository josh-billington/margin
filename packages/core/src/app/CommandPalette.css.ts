import { style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const commandSearch = style({
	display: 'flex',
	gap: vars.space4,
	alignItems: 'center',
	height: `calc(${vars.rowH} + ${vars.space5})`,
	padding: `0 ${vars.space5}`,
	borderBottom: `1px solid ${vars.hairline}`,
	color: vars.textMuted,
})
