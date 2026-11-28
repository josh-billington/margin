import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

/** Custom properties declared in the first block whose selector is `selector`. */
function declarations(css: string, selector: string): Record<string, string> {
	const start = css.indexOf(`${selector} {`)
	expect(start, selector).toBeGreaterThanOrEqual(0)
	const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start))
	return Object.fromEntries(
		[...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]),
	)
}

it('resets canvas shapes on the touch scale to the regular scale sizes', () => {
	const tokens = declarations(
		readFileSync(join(__dirname, '../../../ui/src/styles/tokens.css'), 'utf8'),
		':root',
	)
	const reset = declarations(
		readFileSync(join(__dirname, 'canvas.css'), 'utf8'),
		":root[data-scale='touch'] .tl-shape",
	)
	expect(Object.keys(reset).length).toBeGreaterThan(0)
	for (const [name, value] of Object.entries(reset)) expect(value, name).toBe(tokens[name])
})
