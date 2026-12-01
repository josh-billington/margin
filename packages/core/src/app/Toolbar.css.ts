import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

export const canvasToolbar = style({
	position: 'absolute',
	bottom: vars.toolbarBottom,
	left: '50%',
	transform: 'translateX(-50%)',
	display: 'flex',
	alignItems: 'center',
	gap: vars.space1,
	padding: vars.space2,
	background: vars.surface,
	border: `1px solid ${vars.border}`,
	/* Concentric with the buttons: outer radius = inner radius + padding + border. */
	borderRadius: `calc(${vars.radiusSm} + ${vars.space2} + ${vars.strokeHairline})`,
	boxShadow: vars.shadowToolbar,
})
globalStyle(`${canvasToolbar} .icon-button`, {
	width: vars.rowH,
	height: vars.rowH,
})
export const toolbarDivider = style({
	width: '1px',
	height: '16px',
	background: vars.border,
	margin: `0 ${vars.space2}`,
})
export const zoomButton = style({})
globalStyle(`${canvasToolbar} ${zoomButton}`, {
	width: '44px',
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
})
/* Experiment, off by default (app/toolbarGlass.tsx): the toolbar as refractive glass. The lens
   bends the canvas at the rim, then frost and a tint keep the buttons readable over text.
   Reduce Transparency and Increase Contrast keep the solid toolbar. */
const lens = '(prefers-reduced-transparency: no-preference) and (not (prefers-contrast: more))'
export const toolbarLensDefs = style({
	position: 'absolute',
	width: 0,
	height: 0,
})
globalStyle(`${canvasToolbar}[data-lens]`, {
	'@media': {
		[lens]: {
			background: 'rgba(38, 34, 40, 0.6)',
			borderColor: 'transparent',
			/* A capsule, like the system's glass toolbars, with round buttons concentric inside it. */
			borderRadius: '999px',
			backdropFilter: 'var(--toolbar-lens,) blur(2px) saturate(1.6) brightness(0.85)',
			/* A thin rim catching light from above, over the usual floating shadow. */
			boxShadow: `inset 0 0 0 0.5px rgba(255, 255, 255, 0.16), inset 0 1px 0.5px rgba(255, 255, 255, 0.22), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.1), ${vars.shadowToolbar}`,
		},
	},
})
globalStyle(`:root[data-appearance='light'] ${canvasToolbar}[data-lens]`, {
	'@media': {
		[lens]: {
			background: 'rgba(255, 253, 250, 0.64)',
			backdropFilter: 'var(--toolbar-lens,) blur(2px) saturate(1.6) brightness(1.05)',
			boxShadow: `inset 0 0 0 0.5px rgba(40, 30, 20, 0.12), inset 0 1px 0.5px rgba(255, 255, 255, 0.9), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.6), ${vars.shadowToolbar}`,
		},
	},
})
globalStyle(`${canvasToolbar}[data-lens] .icon-button`, {
	'@media': {
		[lens]: {
			borderRadius: `calc(${vars.rowH} / 2)`,
		},
	},
})
