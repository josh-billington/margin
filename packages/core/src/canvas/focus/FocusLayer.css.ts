import { globalStyle, style } from '@vanilla-extract/css'
import { fadeIn, popIn, reduceMotion } from '@margin/ui'
import { uiClass } from '@margin/ui/classes'
import { toolbarDivider } from '../../app/Toolbar.css'
import { coarse, onTouch } from '../../styles/scale'

export const focusControls = style({})
globalStyle(onTouch(focusControls), {
	position: 'absolute',
	top: 0,
	bottom: 0,
	right: 'var(--space-6)',
	height: 'fit-content',
	marginBlock: 'auto',
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: 'var(--space-1)',
	padding: 'var(--space-2)',
	background: 'var(--surface)',
	border: '1px solid var(--border)',
	borderRadius: 'calc(var(--radius-sm) + var(--space-2) + var(--stroke-hairline))',
	boxShadow: 'var(--shadow-toolbar)',
	pointerEvents: 'all',
	userSelect: 'none',
	WebkitUserSelect: 'none',
	transformOrigin: 'right center',
	animation: `${popIn} var(--duration-base) var(--ease-out)`,
	'@media': { [reduceMotion]: { animationName: fadeIn } },
})
globalStyle(onTouch(`${focusControls} ${uiClass.button('icon')}`), {
	width: 'var(--row-h)',
	height: 'var(--row-h)',
	'@media': { [coarse]: { width: 'var(--touch-target)', height: 'var(--touch-target)' } },
})
globalStyle(onTouch(`${focusControls} ${toolbarDivider}`), {
	width: '16px',
	height: '1px',
	margin: 'var(--space-2) 0',
})
