import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from './theme.css'

export const grid = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(4, max-content)',
	alignItems: 'start',
	gap: vars.space6,
	padding: vars.space6,
})

export const white = style({ background: '#fff' })
export const black = style({ background: '#000' })
export const busy = style({
	background: `repeating-linear-gradient(45deg, #fff 0 14px, #000 14px 28px, ${vars.sky} 28px 42px, ${vars.amber} 42px 56px, ${vars.rose} 56px 70px)`,
})
export const backdropLabel = style({
	gridColumn: '1 / -1',
	margin: 0,
	padding: `${vars.space2} ${vars.space4}`,
	justifySelf: 'start',
	borderRadius: vars.radiusSm,
	background: vars.canvasBg,
	color: vars.ink,
	font: `600 ${vars.textSm} / 1.3 ${vars.fontUi}`,
})

export const toaster = style({ listStyle: 'none', margin: 0, padding: 0 })
export const toast = style({
	display: 'flex',
	alignItems: 'center',
	width: '320px',
	border: '1px solid var(--normal-border)',
	borderRadius: 'var(--border-radius)',
	color: 'var(--normal-text)',
})
globalStyle(`${toaster} ${toast}`, { background: 'var(--normal-bg)' })
export const toastContent = style({ display: 'grid', gap: vars.space1, flex: 1 })

export const toolbar = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space1,
	padding: vars.space2,
	background: vars.surface,
	border: `1px solid ${vars.border}`,
	borderRadius: `calc(${vars.radiusSm} + ${vars.space2} + ${vars.strokeHairline})`,
	boxShadow: vars.shadowToolbar,
})
