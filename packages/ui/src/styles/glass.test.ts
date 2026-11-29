import { describe, expect, it } from 'vitest'
import { glassSurfaces, type GlassSurface } from './glass'
import { constant, dark, glass, light, tokens, vibrancy, type Token } from './tokens'

/*
 * Worst-case contrast on the glass surfaces. axe can't judge text on a translucent, blurred fill,
 * so this does it numerically, the way the browser composites (per channel, in sRGB; Chromium
 * filters a backdrop in sRGB too): the backdrop goes through the surface's saturate() and
 * brightness(), the fill at its floor goes over that, any row wash over the fill, then the text is
 * measured against the result. Blur only averages what's behind, so a uniform backdrop is the
 * worst case. What reaches the text is then one luminance between the fill over black and the fill
 * over white, and a grey backdrop reaches each one, so the greys from black to white (pure white
 * and black among them) cover every backdrop; a mid-luminance colour such as the accent is worst
 * over a grey in between. The palette's brightest colours are checked as well. Each surface's floor
 * is the lowest alpha it can take (at --glass-opacity 0); higher opacities only get closer to solid.
 */

type Rgba = [number, number, number, number]
type Theme = Record<Token, string>
const themes: Record<'dark' | 'light', Theme> = {
	dark: tokens,
	light: { ...tokens, ...light },
}

function parse(color: string): Rgba {
	if (color.startsWith('#')) {
		const digits = color.slice(1)
		const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits
		const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255)
		return [r!, g!, b!, 1]
	}
	const match = /^rgba?\(([^)]+)\)$/.exec(color)
	if (!match) throw new Error(`Not a colour: ${color}`)
	const [r, g, b, a = '1'] = match[1]!.split(',').map((part) => part.trim())
	return [Number(r) / 255, Number(g) / 255, Number(b) / 255, Number(a)]
}
const over = (top: Rgba, bottom: Rgba): Rgba => {
	const a = top[3]
	return [0, 1, 2].map((i) => top[i]! * a + bottom[i]! * (1 - a)).concat(1) as Rgba
}
const withAlpha = ([r, g, b]: Rgba, a: number): Rgba => [r, g, b, a]
const clamp = (v: number) => Math.min(1, Math.max(0, v))
/** CSS saturate() (the feColorMatrix saturate matrix), then brightness(), on an opaque colour. */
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
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const luminance = ([r, g, b]: Rgba) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
/** WCAG 2.x contrast of an opaque colour (text) on an opaque background. */
function contrast(text: Rgba, background: Rgba) {
	const [hi, lo] = [luminance(text), luminance(background)].sort((x, y) => y - x) as [
		number,
		number,
	]
	return (hi + 0.05) / (lo + 0.05)
}

/** What sits on each surface: text (4.5:1) and icons (3:1), each on the fill or on a row's wash. */
interface Content {
	color: Token
	on?: Token
	min: 4.5 | 3
}
const text = (color: Token, on?: Token): Content => ({ color, on, min: 4.5 })
const icon = (color: Token, on?: Token): Content => ({ color, on, min: 3 })
/** Muted text and icons on glass read --text-muted-on-glass (glass.css.ts sets it). */
const muted: Token = 'textMutedOnGlass'
const content: Record<GlassSurface, Content[]> = {
	// The tag, note, passage and lookup popovers: rows, a danger row, Strong's links, focus washes.
	// The diagram tools' chosen row (core DiagramTools.css.ts) on the sky tint: its label and
	// shortcut in ink, only its icon in the accent, since accent or muted text on the tint misses
	// 4.5:1 (accent even solid).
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
	// Menu rows, their shortcuts and icons; the highlighted row is a solid accent fill, which glass
	// can't touch, and no menu has a danger row.
	menu: [text('ink'), text(muted), icon(muted)],
	// Message, description, the cancel button's wash; the error icon.
	toast: [text('ink'), text(muted), text('ink', 'hover'), icon('coral')],
	// The zoom level and the tool icons, at rest and hovered. The chosen tool's pill stays solid on
	// glass (core Toolbar.css.ts), since an accent icon can't keep 3:1 over a mid-grey backdrop
	// through a clear fill; it is checked below.
	toolbar: [text('textScripture'), text('ink', 'hover'), icon('textScripture')],
	// Settings, the palette, add verses, confirms: their text, links, errors and selected rows.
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
/** Every grey from black to white, then the palette's brightest colours. */
const backdrops = (theme: Theme) => [
	...Array.from({ length: 256 }, (_, n) => `#${hex2(n).repeat(3)}`),
	...tags.map((tag) => theme[tag]),
	theme.textScripture,
	theme.ink,
	theme.canvasBg,
]

/**
 * The lowest contrast any of the surface's content reaches, over every backdrop, at `alpha`. Solid
 * (glass off) is alpha 1, where muted text reads the plain --text-muted again.
 */
function worst(theme: Theme, surface: GlassSurface, alpha: number, solid = false) {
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

describe.each(Object.entries(themes))('%s glass', (_name, theme) => {
	it.each(Object.keys(glassSurfaces) as GlassSurface[])(
		'%s keeps its text at 4.5:1 and icons at 3:1 at its floor, over any backdrop',
		(surface) => {
			const floor = Number(theme[glassSurfaces[surface].floor])
			expect(floor).toBeGreaterThan(0)
			expect(floor).toBeLessThanOrEqual(1)
			const lowest = worst(theme, surface, floor)
			expect(lowest.margin, `${lowest.what}: ${lowest.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
				1,
			)
		},
	)
	it.each(Object.keys(glassSurfaces) as GlassSurface[])(
		'%s keeps its text at 4.5:1 and icons at 3:1 solid, with glass off',
		(surface) => {
			const lowest = worst(theme, surface, 1, true)
			expect(lowest.margin, `${lowest.what}: ${lowest.ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
				1,
			)
		},
	)
	it("the toolbar's chosen tool keeps 3:1 on its solid pill", () => {
		const pill = over(parse(theme.skyTint), parse(theme.surface))
		expect(contrast(parse(theme.accent), pill)).toBeGreaterThanOrEqual(3)
	})
	// The title bar and sidebar at their thinnest, counting nothing for the system material itself,
	// in the canvas colour. With Liquid Glass two layers: the native tint (main's glass.ts), never
	// below the clear end's opacity, the default (Match system pins it there, as the native view
	// follows the system slider by itself, and Custom's lowest tint is the clear end); and the CSS
	// scrim, at the chrome floor (--glass-opacity 0, which only the `?glass=` flag reaches). With
	// vibrancy (macOS before 26) there is no tint, so the scrim alone, at its own floor.
	const chromeAlpha = (opacity: number) =>
		Number(constant.glassFloorChrome) + (1 - Number(constant.glassFloorChrome)) * opacity
	it.each([
		['Liquid Glass', [chromeAlpha(Number(glass.glassOpacity)), chromeAlpha(0)]],
		['vibrancy', [Number(vibrancy.glassFloorChrome)]],
	] as const)(
		'the window chrome with %s keeps its text at 4.5:1 over any wallpaper at the minimum',
		(_material, layers) => {
			for (const backdrop of backdrops(theme)) {
				const under = layers.reduce(
					(behind, floor) => over(withAlpha(parse(theme.canvasBg), Number(floor)), behind),
					parse(backdrop),
				)
				for (const color of ['ink', muted] as const)
					expect(
						contrast(parse(theme[color]), under),
						`${color} over ${backdrop}`,
					).toBeGreaterThanOrEqual(4.5)
			}
		},
	)
})

describe('glass layer', () => {
	it('defaults between clearest and solid', () => {
		const opacity = Number(glass.glassOpacity)
		expect(opacity).toBeGreaterThanOrEqual(0)
		expect(opacity).toBeLessThan(1)
	})
	it('gives each theme its own floors and dimming', () => {
		for (const { floor } of Object.values(glassSurfaces)) {
			expect(dark[floor], floor).toBeDefined()
			expect(light[floor as keyof typeof light], floor).toBeDefined()
		}
		expect(light.glassBrightness).toBeDefined()
	})
})

/** Not a check: run with GLASS_FLOORS=1 to print each surface's lowest passing floor. */
describe.runIf(process.env.GLASS_FLOORS)('lowest floors', () => {
	it('prints them', () => {
		for (const [name, theme] of Object.entries(themes))
			for (const surface of Object.keys(glassSurfaces) as GlassSurface[]) {
				let alpha = 0
				while (alpha < 1 && worst(theme, surface, alpha).margin < 1) alpha += 0.01
				const at = worst(theme, surface, alpha)
				console.log(name, surface, alpha.toFixed(2), at.what, at.ratio.toFixed(2))
			}
	})
})
