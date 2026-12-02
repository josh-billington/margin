import type { Token } from './tokens'

/** Each glass surface's fill and the lowest opacity its text stays readable at. */
export const glassSurfaces = {
	popover: { fill: 'surface', floor: 'glassFloorPopover' },
	menu: { fill: 'surface', floor: 'glassFloorMenu' },
	toast: { fill: 'dialogBg', floor: 'glassFloorToast' },
	toolbar: { fill: 'surface', floor: 'glassFloorToolbar' },
	dialog: { fill: 'dialogBg', floor: 'glassFloorDialog' },
} as const satisfies Record<string, { fill: Token; floor: Token }>
export type GlassSurface = keyof typeof glassSurfaces
