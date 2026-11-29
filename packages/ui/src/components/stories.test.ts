import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Components with no story of their own. TooltipProvider renders nothing visible: every story
 * already runs inside it (.storybook/preview.tsx), and IconButton's and Tooltip's stories show it
 * at work.
 */
const exempt = new Set(['TooltipProvider'])

describe('stories', () => {
	it('every component has a matching story', () => {
		const files = readdirSync(import.meta.dirname)
		const components = files
			.filter((file) => file.endsWith('.tsx') && !/\.(stories|test)\.tsx$/.test(file))
			.map((file) => file.slice(0, -'.tsx'.length))
		const missing = components.filter(
			(name) => !exempt.has(name) && !files.includes(`${name}.stories.tsx`),
		)
		expect(components.length).toBeGreaterThan(0)
		expect(missing).toEqual([])
	})
})
