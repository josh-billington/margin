import { style } from '@vanilla-extract/css'
import {
	glassBackdrop,
	glassFill,
	glassMedia,
	glassMediaUnknownAttribute,
	glassStyle,
} from './glass'
import { vars } from './theme.css'

/*
 * A floating toolbar's glass (the canvas toolbar in core): a capsule, like the system's glass
 * toolbars, with round buttons concentric inside it and a rim catching light over the usual
 * floating shadow. It frosts less than the panels, so a lens set in --toolbar-lens (core's
 * toolbarGlass.tsx, on the Mac) shows the canvas bending at the rim. The chosen tool's pill stays
 * solid, so its accent icon keeps 3:1 over any backdrop (glass.test.ts). Without glass the toolbar
 * keeps its own solid look.
 */
export const glassToolbar = style({})
/** The media query glass needs (no Reduce Transparency or Increase Contrast), for script to watch. */
export const glassMediaQuery = glassMedia
/** The <html> attribute script sets to 'unknown' where the browser doesn't know that query's transparency feature. */
export const glassMediaUnknown = glassMediaUnknownAttribute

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
