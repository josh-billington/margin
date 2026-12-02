import { expect, it } from 'vitest'
import { tokens, vars } from '@margin/ui'
import { shapeResetVars, shapeTouchReset } from './MarginCanvas.css'

it('resets canvas shapes on the touch scale to the regular scale sizes, from an explicit list', () => {
	expect([...shapeTouchReset]).toEqual([
		'text2xs',
		'textXs',
		'textSm',
		'textMd',
		'textLg',
		'controlHSm',
		'controlH',
		'rowH',
	])
	expect(Object.keys(shapeResetVars)).toEqual(shapeTouchReset.map((token) => vars[token]))
	for (const token of shapeTouchReset)
		expect(shapeResetVars[vars[token]], token).toBe(tokens[token])
})
