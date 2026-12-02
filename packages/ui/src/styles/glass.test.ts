import { describe, expect, it } from 'vitest'
import { glassSurfaces, type GlassSurface } from './glassSurfaces'
import { backdrops, muted, over, themes, withAlpha, worst } from './glassContrast'
import { contrast, parse } from './wcag'
import { constant, glass, vibrancy } from './tokens'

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
})
