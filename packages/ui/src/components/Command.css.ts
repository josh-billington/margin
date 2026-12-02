import { globalStyle } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

globalStyle('.command-search', {
	display: 'flex',
	gap: vars.space4,
	alignItems: 'center',
	height: `calc(${vars.rowH} + ${vars.space5})`,
	padding: `0 ${vars.space5}`,
	borderBottom: `1px solid ${vars.hairline}`,
	color: vars.textMuted,
})
