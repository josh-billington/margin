/**
 * A model of text on the app's glass: a surface's fill at some opacity over a backdrop, through the
 * backdrop filter, checked against WCAG contrast. The glass tests and `pnpm glass:floors` share it.
 */
import { glassSurfaces, type GlassSurface } from './glassSurfaces'
import { light, tokens, type Token } from './tokens'
import { contrast, parse, type Rgba } from './wcag'

export type Theme = Record<Token, string>
export const themes: Record<'dark' | 'light', Theme> = {
	dark: tokens,
	light: { ...tokens, ...light },
}

export const over = (top: Rgba, bottom: Rgba): Rgba => {
	const a = top[3]
	return [0, 1, 2].map((i) => top[i]! * a + bottom[i]! * (1 - a)).concat(1) as Rgba
}
export const withAlpha = ([r, g, b]: Rgba, a: number): Rgba => [r, g, b, a]
const clamp = (v: number) => Math.min(1, Math.max(0, v))
function filter([r, g, b]: Rgba, saturate: number, brightness: number): Rgba {
	const s = saturate
	const m = [
		[0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
		[0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
		[0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
	]
	return m
		.map((row) => clamp(clamp(row[0]! * r + row[1]! * g + row[2]! * b) * brightness))
		.concat(1) as Rgba
}

interface Content {
	color: Token
	on?: Token
	min: 4.5 | 3
}
const text = (color: Token, on?: Token): Content => ({ color, on, min: 4.5 })
const icon = (color: Token, on?: Token): Content => ({ color, on, min: 3 })
export const muted: Token = 'textMutedOnGlass'
const content: Record<GlassSurface, Content[]> = {
	popover: [
		text('ink'),
		text(muted),
		text('accent'),
		text('coral'),
		text('ink', 'selected'),
		text('ink', 'pressed'),
		text('ink', 'hover'),
		text('ink', 'skyTint'),
		icon(muted, 'selected'),
		icon('accent', 'skyTint'),
	],
	menu: [text('ink'), text(muted), icon(muted)],
	toast: [text('ink'), text(muted), text('ink', 'hover'), icon('coral')],
	toolbar: [text('textScripture'), text('ink', 'hover'), icon('textScripture')],
	dialog: [
		text('ink'),
		text(muted),
		text('accent'),
		text('coral'),
		text('ink', 'selected'),
		icon(muted, 'selected'),
	],
}

const tags = ['sky', 'violet', 'rose', 'coral', 'amber', 'green'] as const
const hex2 = (n: number) => n.toString(16).padStart(2, '0')
export const backdrops = (theme: Theme) => [
	...Array.from({ length: 256 }, (_, n) => `#${hex2(n).repeat(3)}`),
	...tags.map((tag) => theme[tag]),
	theme.textScripture,
	theme.ink,
	theme.canvasBg,
]

export function worst(theme: Theme, surface: GlassSurface, alpha: number, solid = false) {
	const { fill } = glassSurfaces[surface]
	const saturate = Number(theme.glassSaturate)
	const brightness = Number(theme.glassBrightness)
	let lowest = { ratio: Infinity, margin: Infinity, what: '' }
	for (const backdrop of backdrops(theme)) {
		const behind = filter(parse(backdrop), saturate, brightness)
		const glassFill = over(withAlpha(parse(theme[fill]), alpha), behind)
		for (const item of content[surface]) {
			const color = solid && item.color === muted ? 'textMuted' : item.color
			const under = item.on ? over(parse(theme[item.on]), glassFill) : glassFill
			const ratio = contrast(parse(theme[color]), under)
			if (ratio / item.min < lowest.margin)
				lowest = {
					ratio,
					margin: ratio / item.min,
					what: `${color}${item.on ? ` on ${item.on}` : ''} over ${backdrop}`,
				}
		}
	}
	return lowest
}
