import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { canvasArea } from './AppShell.css'
import { canvasToolbar } from './Toolbar.css'

export const emptyHint = style({
	position: 'absolute',
	left: '50%',
	/* Sits just above the toolbar: toolbar offset + its height + one step. */
	bottom: `calc(${vars.toolbarBottom} + ${vars.rowH} + 2 * ${vars.space2} + ${vars.space5})`,
	transform: 'translateX(-50%)',
	margin: 0,
	fontSize: vars.textXs,
	color: vars.textMuted,
	pointerEvents: 'none',
	userSelect: 'none',
	transition: `opacity ${vars.durationFast} ease`,
})
/* A toolbar tooltip opens in the same spot; let it have the line rather than overlap. */
globalStyle(`${canvasArea}:has(${canvasToolbar} [data-state$='open']) ${emptyHint}`, {
	opacity: 0,
})
globalStyle(`${emptyHint} kbd`, {
	margin: `0 ${vars.space1}`,
})
