import { globalStyle, style } from '@vanilla-extract/css'
import { glassToolbar, vars } from '@margin/ui'

export const canvasToolbar = style([
	glassToolbar,
	{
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
	},
])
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
/* The SVG lens's holder (toolbarGlass.tsx); the toolbar's glass is @margin/ui's glassToolbar. */
export const toolbarLensDefs = style({
	position: 'absolute',
	width: 0,
	height: 0,
})
