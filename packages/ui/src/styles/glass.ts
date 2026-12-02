import { globalStyle, type GlobalStyleRule } from '@vanilla-extract/css'
import { vars } from './theme.css'
import type { Token } from './tokens'

/*
 * Glass helpers, called from each surface's .css.ts: the floating surfaces as translucent material
 * over a heavy backdrop blur, the way macOS's Liquid Glass frosts what's behind. One value, --glass-opacity, sets how solid they all are; each
 * surface has its own floor (tokens.ts), so its text keeps 4.5:1 over any backdrop (glass.test.ts).
 * The canvas and reading surfaces stay opaque.
 *
 * Glass is off, and every surface keeps its solid look, with `data-glass='none'` on <html> (glass
 * turned off, Reduce Transparency in the app, any host without a window material), with Reduce
 * Transparency or Increase Contrast in the browser, and in a browser that can't blur a backdrop or
 * mix a colour (WebKit before iPadOS 16.2).
 */

/** Each glass surface: the token its solid fill is, and the token holding its floor. */
export const glassSurfaces = {
	popover: { fill: 'surface', floor: 'glassFloorPopover' },
	menu: { fill: 'surface', floor: 'glassFloorMenu' },
	toast: { fill: 'dialogBg', floor: 'glassFloorToast' },
	toolbar: { fill: 'surface', floor: 'glassFloorToolbar' },
	dialog: { fill: 'dialogBg', floor: 'glassFloorDialog' },
} as const satisfies Record<string, { fill: Token; floor: Token }>
export type GlassSurface = keyof typeof glassSurfaces

/** Where glass applies: not turned off on <html>. Prefix a surface's selector with it. */
export const glassOn = ":root:not([data-glass='none'])"
/** The system settings that ask for solid surfaces leave glass off. */
export const glassMedia =
	'(prefers-reduced-transparency: no-preference) and (not (prefers-contrast: more))'
const glassSupports =
	'((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and (color: color-mix(in srgb, red calc(50%), blue))'

/** A surface's fill at the current opacity: its solid colour at floor + (1 − floor) × opacity. */
export function glassFill(surface: GlassSurface) {
	const { fill, floor } = glassSurfaces[surface]
	return `color-mix(in srgb, ${vars[fill]} calc((${vars[floor]} + (1 - ${vars[floor]}) * ${vars.glassOpacity}) * 100%), transparent)`
}

/** The backdrop every glass surface frosts. `lens` goes first, for the toolbar's refraction. */
export const glassBackdrop = (blur: string = vars.glassBlur, lens = '') =>
	`${lens}blur(${blur}) saturate(${vars.glassSaturate}) brightness(${vars.glassBrightness})`

/**
 * Set on <html> by script in a browser that doesn't know `prefers-reduced-transparency` (Safari,
 * Firefox): there `glassMedia` never matches, so glass follows only the contrast setting.
 */
export const glassMediaUnknownAttribute = 'data-glass-media'
const glassOnMediaUnknown = `:root[${glassMediaUnknownAttribute}='unknown']:not([data-glass='none'])`
const glassMediaContrastOnly = '(not (prefers-contrast: more))'

/** Declarations for `selector` that apply only where glass is on. */
export function glassStyle(selector: string, rule: GlobalStyleRule) {
	globalStyle(`${glassOn} ${selector}`, {
		'@media': { [glassMedia]: { '@supports': { [glassSupports]: rule } } },
	})
	globalStyle(`${glassOnMediaUnknown} ${selector}`, {
		'@media': { [glassMediaContrastOnly]: { '@supports': { [glassSupports]: rule } } },
	})
}

/** Makes `selector` a glass surface: its fill, the frosted backdrop and muted text for glass. */
export function glassSurface(selector: string, surface: GlassSurface, rule: GlobalStyleRule = {}) {
	glassStyle(selector, {
		background: glassFill(surface),
		backdropFilter: glassBackdrop(),
		...rule,
		vars: { [vars.textMuted]: vars.textMutedOnGlass, ...rule.vars },
	})
}
