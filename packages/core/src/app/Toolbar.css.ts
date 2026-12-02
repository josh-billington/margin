import { globalStyle, style } from '@vanilla-extract/css'
import { glassToolbar, vars } from '@margin/ui'
import { coarse, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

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
		borderRadius: `calc(${vars.radiusSm} + ${vars.space2} + ${vars.strokeHairline})`,
		boxShadow: vars.shadowToolbar,
	},
])
globalStyle(`${canvasToolbar} ${uiClass.button('icon')}`, {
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
export const toolbarLensDefs = style({
	position: 'absolute',
	width: 0,
	height: 0,
})

export const zoomStep = style({})
globalStyle(onTouch(canvasToolbar), {
	'@media': {
		[coarse]: {
			gap: 0,
			maxWidth: 'calc(100% - 2 * var(--space-4))',
			overflowX: 'auto',
			scrollbarWidth: 'none',
		},
	},
})
globalStyle(onTouch(`${canvasToolbar}::-webkit-scrollbar`), {
	'@media': { [coarse]: { display: 'none' } },
})
globalStyle(onTouch(`${canvasToolbar} ${uiClass.button('icon')}`), {
	'@media': {
		[coarse]: { flex: 'none', width: 'var(--touch-target)', height: 'var(--touch-target)' },
	},
})
globalStyle(onTouch(`${canvasToolbar} ${zoomButton}`), {
	'@media': {
		[coarse]: { width: 'auto', minWidth: 'var(--touch-target)', padding: '0 var(--space-3)' },
	},
})
globalStyle(onTouch(`${canvasToolbar} ${toolbarDivider}`), {
	'@media': { [coarse]: { flex: 'none', margin: '0 var(--space-1)' } },
})
globalStyle(onTouch(`${canvasToolbar} ${zoomStep}`), {
	'@media': { [coarse]: { display: 'none' } },
})
