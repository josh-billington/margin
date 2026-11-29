import { describe, expect, it } from 'vitest'
import { tokens } from '@margin/ui'
import {
	chromeGlassAlpha,
	effectiveGlassTint,
	GLASS_CHROME_FLOOR,
	GLASS_OPACITY_DEFAULT,
	GLASS_OPACITY_TINTED,
	glassOpacityForTint,
	glassTintAmountSchema,
	parseGlassOpacity,
} from '@shared/ipc/contract'

// The glass value crosses three places: main (the native tint), the contract (the launch value)
// and @margin/ui's tokens (the CSS). Core uses all three, so it checks they agree.
describe('glass opacity', () => {
	it('has one default and one chrome floor in the contract and the tokens', () => {
		expect(Number(tokens.glassOpacity)).toBe(GLASS_OPACITY_DEFAULT)
		expect(Number(tokens.glassFloorChrome)).toBe(GLASS_CHROME_FLOOR)
	})
	it('parses a value from 0 to 1, clamped, or nothing', () => {
		expect(parseGlassOpacity('0.3')).toBe(0.3)
		expect(parseGlassOpacity('0')).toBe(0)
		expect(parseGlassOpacity('2')).toBe(1)
		expect(parseGlassOpacity('-1')).toBe(0)
		for (const text of [undefined, null, '', ' ', 'clear', 'NaN'])
			expect(parseGlassOpacity(text)).toBeUndefined()
	})
	it('runs each chrome layer from its floor to solid', () => {
		expect(chromeGlassAlpha(0)).toBe(GLASS_CHROME_FLOOR)
		expect(chromeGlassAlpha(1)).toBe(1)
	})
})

describe('glass tint', () => {
	it('maps macOS clear to the default look and tinted to frosted glass, in a straight line', () => {
		expect(glassOpacityForTint(0)).toBe(GLASS_OPACITY_DEFAULT)
		expect(glassOpacityForTint(1)).toBe(GLASS_OPACITY_TINTED)
		expect(glassOpacityForTint(0.5)).toBe(0.45)
		// Never solid: opacity 1 is glass off, which only a relaunch can switch.
		expect(GLASS_OPACITY_TINTED).toBeLessThan(1)
		expect(glassOpacityForTint(-1)).toBe(GLASS_OPACITY_DEFAULT)
		expect(glassOpacityForTint(2)).toBe(GLASS_OPACITY_TINTED)
		expect(glassOpacityForTint(Number.NaN)).toBe(GLASS_OPACITY_DEFAULT)
	})
	it('follows the system unless the preference is a number', () => {
		expect(effectiveGlassTint(undefined, 0.3)).toBe(0.3)
		expect(effectiveGlassTint('system', 0.3)).toBe(0.3)
		expect(effectiveGlassTint(0, 0.3)).toBe(0)
		expect(effectiveGlassTint(0.8, 0.3)).toBe(0.8)
	})
	it('accepts system or a tint from 0 to 1', () => {
		for (const value of ['system', 0, 0.5, 1])
			expect(glassTintAmountSchema.parse(value)).toBe(value)
		for (const value of [-0.1, 1.1, 'custom', null])
			expect(glassTintAmountSchema.safeParse(value).success).toBe(false)
	})
})
