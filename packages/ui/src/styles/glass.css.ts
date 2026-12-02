import { style } from '@vanilla-extract/css'
import { glassBackdrop, glassFill, glassMedia, glassStyle } from './glass'
import { vars } from './theme.css'

export const glassToolbar = style({})
/** The media query glass needs (no Reduce Transparency or Increase Contrast), for script to watch. */
export const glassMediaQuery = glassMedia

glassStyle(glassToolbar, {
	background: glassFill('toolbar'),
	borderColor: 'transparent',
	borderRadius: '999px',
	backdropFilter: glassBackdrop(vars.glassBlurToolbar, 'var(--toolbar-lens,) '),
	boxShadow: `${vars.glassRim}, ${vars.shadowToolbar}`,
	vars: { [vars.textMuted]: vars.textMutedOnGlass },
})
glassStyle(`${glassToolbar} .icon-button`, { borderRadius: `calc(${vars.rowH} / 2)` })
glassStyle(`${glassToolbar} .icon-button[aria-pressed='true']`, {
	background: `linear-gradient(${vars.skyTint}, ${vars.skyTint}) ${vars.surface}`,
})
