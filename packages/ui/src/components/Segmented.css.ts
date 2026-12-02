import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

export const segmented = style({
	display: 'flex',
	minWidth: 0,
	height: vars.rowH,
	padding: vars.space1,
	gap: vars.space1,
	background: vars.chromeBg,
	border: `${vars.strokeHairline} solid ${vars.border}`,
	borderRadius: vars.radiusSm,
})

const segment = `${segmented} > button`

globalStyle(segment, {
	flex: '1 0 auto',
	minWidth: 0,
	height: 'auto',
	padding: `0 ${vars.space3}`,
	border: 0,
	borderRadius: `calc(${vars.radiusSm} - ${vars.space1} - ${vars.strokeHairline})`,
	background: 'transparent',
	color: vars.textMuted,
	fontSize: vars.textXs,
	fontWeight: 500,
	fontVariantNumeric: 'tabular-nums',
	textAlign: 'center',
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	transition: `background-color ${vars.durationFast} ease, color ${vars.durationFast} ease`,
	'@media': {
		'(pointer: coarse)': { position: 'relative', overflow: 'visible' },
	},
})
globalStyle(`${segmented} > :is([aria-checked='true'], [data-state='on'])`, {
	color: vars.ink,
	background: vars.segmentSelectedBg,
	boxShadow: vars.shadowSegment,
})
globalStyle(`${segment}:not(:disabled):active`, {
	transform: 'none',
	'@media': { '(hover: none)': { background: vars.pressed } },
})
globalStyle(`${segment}::before`, {
	'@media': {
		'(pointer: coarse)': {
			content: '',
			position: 'absolute',
			inset: `min(0px, calc(50% - ${vars.touchTarget} / 2)) 0`,
		},
	},
})
