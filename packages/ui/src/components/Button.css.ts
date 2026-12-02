import { globalStyle, style } from '@vanilla-extract/css'
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes'
import { vars } from '../styles/theme.css'

const fast = vars.durationFast
const pressScale = (scale: number) => ({ transform: `scale(${scale})` })

/**
 * A pressed fill mixed from two tokens, with a fallback: WebKit before iPadOS 16.2 (the app
 * supports 15) can't mix, and keeps `fallback`.
 */
const pressedMix = (fallback: string, mix: string) => ({
	selectors: { '&:not(:disabled):active': { background: fallback } },
	'@supports': {
		'(color: color-mix(in lab, red, red))': {
			selectors: { '&:not(:disabled):active': { background: mix } },
		},
	},
})

const control = style({
	border: 0,
	color: 'inherit',
	transition: `background-color ${fast} ease, color ${fast} ease, transform ${fast} ${vars.easeOut}`,
})

const icon = style({
	position: 'relative',
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: vars.space2,
	width: vars.controlH,
	height: vars.controlH,
	padding: 0,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: vars.textScripture,
	selectors: {
		'&:not(:disabled):active': pressScale(0.96),
		'&::before': { content: '', position: 'absolute', inset: '-1px' },
		'&[aria-pressed="true"]': { color: vars.accent, background: vars.skyTint },
	},
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			selectors: { '&:not(:disabled):hover': { background: vars.hover, color: vars.ink } },
		},
		'(hover: none)': { selectors: { '&:not(:disabled):active': { background: vars.pressed } } },
	},
})

const push = style({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: vars.space3,
	height: vars.controlH,
	padding: `0 ${vars.space5}`,
	borderRadius: vars.radiusSm,
	background: vars.hover,
	fontWeight: 500,
	whiteSpace: 'nowrap',
	selectors: {
		'&:not(:disabled):active': { ...pressScale(0.96), background: vars.pressed },
	},
})

const primary = style([
	pressedMix(vars.accent, `color-mix(in srgb, ${vars.accent}, ${vars.ink} 15%)`),
	{
		background: vars.accent,
		color: vars.accentInk,
		fontWeight: 600,
		selectors: {
			'&:not(:disabled):active': pressScale(0.97),
			'&:disabled': { opacity: 1, background: vars.hover, color: vars.textMuted },
		},
	},
])

const danger = style([
	pressedMix(vars.coralTint, `color-mix(in srgb, ${vars.coralTint}, ${vars.coral} 12%)`),
	{ background: vars.coralTint, color: vars.coral, fontWeight: 600 },
])

const text = style({
	background: 'none',
	padding: `${vars.space2} 0`,
	borderRadius: vars.radiusXs,
	color: vars.accent,
	fontWeight: 500,
	selectors: { '&:not(:disabled):active': { opacity: 0.6 } },
	'@media': {
		'(pointer: coarse)': {
			position: 'relative',
			selectors: {
				'&::before': {
					content: '',
					position: 'absolute',
					inset: `min(0px, calc(50% - ${vars.touchTarget} / 2))`,
				},
			},
		},
	},
})

const row = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	minHeight: vars.controlH,
	width: '100%',
	minWidth: 0,
	padding: `0 ${vars.space4}`,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	textAlign: 'left',
	fontSize: vars.textMd,
	selectors: {
		'&:not(:disabled, [aria-current="page"]):active': { background: vars.pressed },
		'&[aria-current="page"]': { background: vars.selected, color: vars.ink, fontWeight: 500 },
	},
})

globalStyle('.row-action', { color: vars.textScripture })
globalStyle('.row-action svg', { color: vars.accent })

const rowIcon = style({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: vars.controlHSm,
	height: vars.controlHSm,
	padding: 0,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: vars.textMuted,
	selectors: { '&:not(:disabled):active': pressScale(0.96) },
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			selectors: { '&:not(:disabled):hover': { background: vars.hover } },
		},
		'(hover: none)': { selectors: { '&:not(:disabled):active': { background: vars.pressed } } },
	},
})

const menu = style({
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	textAlign: 'left',
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			selectors: { '&:not(:disabled):hover': { background: vars.hover } },
		},
		'(hover: none)': { selectors: { '&:not(:disabled):active': { background: vars.pressed } } },
	},
})

globalStyle('.menu-button-danger', { color: vars.coral })

const popoverRow = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space4,
	width: '100%',
	minWidth: 0,
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	fontSize: vars.textMd,
	cursor: 'default',
	selectors: {
		'&:not(:disabled):focus-visible': { outline: 'none', background: vars.selected },
		'&:not(:disabled):active': { transform: 'none', background: vars.pressed },
	},
})
globalStyle(`${popoverRow} > svg`, { color: vars.textMuted })
globalStyle(`${popoverRow}[aria-pressed='true'] > svg`, { color: vars.accent })

globalStyle('.popover-row-danger', { color: vars.coral })
globalStyle('.popover-row-danger:not(:disabled, :active):focus-visible', {
	background: vars.coralTint,
})
globalStyle('.popover-row-danger:not(:disabled, :active):hover', {
	'@media': { '(hover: hover) and (pointer: fine)': { background: vars.coralTint } },
})

const popoverAction = style({
	justifyContent: 'center',
	marginTop: vars.space2,
	textAlign: 'center',
	background: vars.hover,
	fontWeight: 500,
})

export const button = recipe({
	variants: {
		variant: {
			plain: [control, push],
			primary: [control, push, primary],
			danger: [control, push, danger],
			text: [control, text],
			row: [control, row],
			'popover-row': popoverRow,
			'popover-action': popoverAction,
			menu: [control, menu],
			bare: {},
			icon: [control, icon],
			'row-icon': [control, rowIcon],
		},
	},
	defaultVariants: { variant: 'plain' },
})

export type ButtonVariant = NonNullable<NonNullable<RecipeVariants<typeof button>>['variant']>
