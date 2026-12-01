import { globalStyle } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/* The palette's search bar, around Command.Input; core passes the class. cmdk's own parts are styled
   by their attributes, with the other third-party overrides (styles/overrides.css.ts). */
globalStyle('.command-search', {
	display: 'flex',
	gap: vars.space4,
	alignItems: 'center',
	height: `calc(${vars.rowH} + ${vars.space5})`,
	padding: `0 ${vars.space5}`,
	borderBottom: `1px solid ${vars.hairline}`,
	color: vars.textMuted,
})
