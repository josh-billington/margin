import { globalStyle, style } from '@vanilla-extract/css'
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes'
import { vars } from '../styles/theme.css'

/*
 * Every button look: Button's variants and IconButton's two sizes. One file, in the order the rules
 * had in controls.css, because rules of equal specificity on the same button resolve by that
 * order (the shared reset, then each look, then the primary and danger fills over the plain one).
 * Each selector keeps its old shape with the class swapped in, so specificity is unchanged.
 */

const fast = vars.durationFast
/** The slight shrink a pressed button gives. */
const pressScale = (scale: number) => ({ transform: `scale(${scale})` })

/**
 * A pressed fill mixed from two tokens, with the fallback Tailwind's build gives `color-mix()` in
 * plain CSS: WebKit before iPadOS 16.2 (the app supports 15) can't mix, and keeps `fallback`.
 */
const pressedMix = (fallback: string, mix: string) => ({
	selectors: { '&:not(:disabled):active': { background: fallback } },
	'@supports': {
		'(color: color-mix(in lab, red, red))': {
			selectors: { '&:not(:disabled):active': { background: mix } },
		},
	},
})

/** The reset every button look starts from. */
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
		// Keep a 28px hit area under the 26px visual.
		'&::before': { content: '', position: 'absolute', inset: '-1px' },
		'&[aria-pressed="true"]': { color: vars.accent, background: vars.skyTint },
	},
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			selectors: { '&:not(:disabled):hover': { background: vars.hover, color: vars.ink } },
		},
		// Without hover (a finger): every control answers the touch itself, on the way down.
		'(hover: none)': { selectors: { '&:not(:disabled):active': { background: vars.pressed } } },
	},
})

/* Push buttons, sidebar rows and links answer the press, not the hover, as macOS controls do. */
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
			/* Unavailable, it loses the accent as a macOS default button does: a plain fill with
			   muted text, rather than a dimmed blue whose dark label sinks into it. */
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
		// A fingertip needs 44pt: an invisible square centred on the link, leaving its layout alone.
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
		// macOS dark sidebar selection: a neutral white-alpha fill, not a tinted wash.
		'&[aria-current="page"]': { background: vars.selected, color: vars.ink, fontWeight: 500 },
	},
})

/* A row that adds something (TagsSection's "Add starter tags"); core passes the class. */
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

/* A destructive menu row (Edit tag's "Delete tag"); core passes the class. */
globalStyle('.menu-button-danger', { color: vars.coral })

/*
 * The two looks a button takes in a popover, over the popover's zero-specificity base for bare
 * buttons (Popover.css.ts), which gives them their reset, hover fill, press and disabled look.
 * That base's hover, `:where(…):not(:disabled):hover`, weighs two pseudo-classes (0,2,0) and
 * loads after this file, so a row's washes add `:not(:disabled)` to a state for a third (0,3,0) and
 * outrank it; a plain `&:focus-visible` would tie and lose. (As core's CSS, scoped to
 * `.tag-popover`, they outranked it by that class.)
 */

/* A row in a popover's list (the tag picker's), with a menu's rhythm. */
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
		// The keyboard row wears the palette's selection wash instead of a ring.
		'&:not(:disabled):focus-visible': { outline: 'none', background: vars.selected },
		// Rows answer a press with their wash, as menu rows do, not by shrinking. After the focus
		// wash, which it replaces.
		'&:not(:disabled):active': { transform: 'none', background: vars.pressed },
	},
})
globalStyle(`${popoverRow} > svg`, { color: vars.textMuted })
globalStyle(`${popoverRow}[aria-pressed='true'] > svg`, { color: vars.accent })

/* A destructive row (Remove highlight); core passes the class. Its wash replaces the row's focus
   wash, and gives way to the press. */
globalStyle('.popover-row-danger', { color: vars.coral })
globalStyle('.popover-row-danger:not(:disabled, :active):focus-visible', {
	background: vars.coralTint,
})
globalStyle('.popover-row-danger:not(:disabled, :active):hover', {
	'@media': { '(hover: hover) and (pointer: fine)': { background: vars.coralTint } },
})

/* The one action in a popover reads as a button, aligned with the controls above it. */
const popoverAction = style({
	justifyContent: 'center',
	marginTop: vars.space2,
	textAlign: 'center',
	background: vars.hover,
	fontWeight: 500,
})

/** The button looks. `bare` carries no rules: its look lives with its feature. */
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
