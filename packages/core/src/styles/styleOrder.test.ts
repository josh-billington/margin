import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, it } from 'vitest'

const src = join(import.meta.dirname, '..')
const components = join(import.meta.dirname, '../../../ui/src/components')

// Core styles adjust ui components at equal specificity, so ui's stylesheets must load first.
it('loads ui styles before core styles', () => {
	const imports = [...readFileSync(join(src, 'main.tsx'), 'utf8').matchAll(/^import .*$/gm)].map(
		([line]) => line,
	)
	expect(imports.slice(0, 3)).toEqual([
		"import '@margin/ui/styles/theme.css.ts'",
		"import '@margin/ui/styles/components.ts'",
		"import './styles/index.css'",
	])
	const order = readFileSync(join(components, '../styles/components.ts'), 'utf8')
	const missing = readdirSync(components, { recursive: true, encoding: 'utf8' })
		.filter((name) => name.endsWith('.css.ts'))
		.map((name) => `'../components/${relative('.', name).slice(0, -3)}'`)
		.filter((path) => !order.includes(path))
	expect(missing).toEqual([])
})
