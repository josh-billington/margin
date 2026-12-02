import { globalStyle, type GlobalStyleRule } from '@vanilla-extract/css'
import { vars } from './theme.css'
import type { Token } from './tokens'

export const glassSurfaces = {
	popover: { fill: 'surface', floor: 'glassFloorPopover' },
	menu: { fill: 'surface', floor: 'glassFloorMenu' },
	toast: { fill: 'dialogBg', floor: 'glassFloorToast' },
	toolbar: { fill: 'surface', floor: 'glassFloorToolbar' },
	dialog: { fill: 'dialogBg', floor: 'glassFloorDialog' },
} as const satisfies Record<string, { fill: Token; floor: Token }>
export type GlassSurface = keyof typeof glassSurfaces

export const glassOn = ":root:not([data-glass='none'])"
export const glassMedia =
	'(prefers-reduced-transparency: no-preference) and (not (prefers-contrast: more))'
const glassSupports =
	'((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and (color: color-mix(in srgb, red calc(50%), blue))'

export function glassFill(surface: GlassSurface) {
	const { fill, floor } = glassSurfaces[surface]
	return `color-mix(in srgb, ${vars[fill]} calc((${vars[floor]} + (1 - ${vars[floor]}) * ${vars.glassOpacity}) * 100%), transparent)`
}

export const glassBackdrop = (blur: string = vars.glassBlur, lens = '') =>
	`${lens}blur(${blur}) saturate(${vars.glassSaturate}) brightness(${vars.glassBrightness})`

export function glassStyle(selector: string, rule: GlobalStyleRule) {
	globalStyle(`${glassOn} ${selector}`, {
		'@media': { [glassMedia]: { '@supports': { [glassSupports]: rule } } },
	})
}

export function glassSurface(selector: string, surface: GlassSurface, rule: GlobalStyleRule = {}) {
	glassStyle(selector, {
		background: glassFill(surface),
		backdropFilter: glassBackdrop(),
		...rule,
		vars: { [vars.textMuted]: vars.textMutedOnGlass, ...rule.vars },
	})
}
