import { describe, expect, it } from 'vitest'
import { tokens } from '@margin/ui'
import {
	chromeGlassAlpha,
	GLASS_CHROME_FLOOR,
	GLASS_OPACITY_DEFAULT,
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
