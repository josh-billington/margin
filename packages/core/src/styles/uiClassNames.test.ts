import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '..')
const ui = join(import.meta.dirname, '../../../ui/src')

const files = (dir: string, test: (name: string) => boolean): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) return files(path, test)
		return test(entry.name) ? [path] : []
	})

function balanced(text: string, start: number, open: string, close: string) {
	let depth = 0
	for (let i = start; i < text.length; i++) {
		if (text[i] === open) depth++
		else if (text[i] === close && --depth === 0) return text.slice(start + 1, i)
	}
	return ''
}

function withoutNonClassLiterals(code: string) {
	const literal = String.raw`(['"\x60])(?:\\.|(?!\%d)[^\\])*\%d`
	const compared = new RegExp(
		String.raw`[=!]==\s*${literal.replaceAll('%d', '1')}|${literal.replaceAll('%d', '2')}\s*[=!]==`,
		'g',
	)
	let text = code.replace(compared, ' ')
	for (;;) {
		const call = /\b(?!cx\b|classes\b)[A-Za-z_$][\w$]*\(\s*\{/.exec(text)
		if (!call) return text
		const open = call.index + call[0].indexOf('(')
		const end = open + balanced(text, open, '(', ')').length + 2
		text = text.slice(0, call.index) + ' ' + text.slice(end)
	}
}

function literalWords(code: string) {
	const words: string[] = []
	for (const [, , body] of withoutNonClassLiterals(code).matchAll(
		/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g,
	))
		words.push(...body!.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/))
	return words.filter((word) => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(word))
}

function splitTopLevel(text: string) {
	const parts = ['']
	let depth = 0
	for (const char of text) {
		if ('({['.includes(char)) depth++
		else if (')}]'.includes(char)) depth--
		if (char === ',' && depth === 0) parts.push('')
		else parts[parts.length - 1] += char
	}
	return parts
}

function classExpressions(code: string) {
	const parts: { kind: 'expression' | 'map'; code: string }[] = []
	const expression = (text: string) => parts.push({ kind: 'expression', code: text })
	for (const match of code.matchAll(/className=(?=["{])/g)) {
		const at = match.index + match[0].length
		expression(
			code[at] === '"'
				? code.slice(at, code.indexOf('"', at + 1) + 1)
				: balanced(code, at, '{', '}'),
		)
	}
	for (const match of code.matchAll(/\b(?:cx|classes)\(/g))
		expression(balanced(code, match.index + match[0].length - 1, '(', ')'))
	for (const match of code.matchAll(/\bclassNames:\s*\{/g))
		for (const entry of splitTopLevel(balanced(code, match.index + match[0].length - 1, '{', '}')))
			expression(entry.replace(/^\s*(['"]?)[\w-]+\1\s*:/, ''))
	for (const match of code.matchAll(/\bconst classes\b[^=]*=\s*\{/g)) {
		const body = balanced(code, match.index + match[0].length - 1, '{', '}')
		parts.push({ kind: 'map', code: body.replace(/^\s*(['"]?)[\w-]+\1\s*:/gm, '') })
	}
	return parts
}

function emittedClasses(code: string) {
	return literalWords(
		classExpressions(code)
			.map((part) => part.code)
			.join('\n'),
	)
}

const isComponent = (name: string) => name.endsWith('.tsx') && !/\.(stories|test)\.tsx$/.test(name)
const uiClasses = new Set(
	files(join(ui, 'components'), isComponent).flatMap((file) =>
		emittedClasses(readFileSync(file, 'utf8')),
	),
)

function splitList(list: string) {
	const parts = ['']
	let depth = 0
	for (const char of list) {
		if (char === '(') depth++
		else if (char === ')') depth--
		if (char === ',' && depth === 0) parts.push('')
		else parts[parts.length - 1] += char
	}
	return parts
}

function selectors(css: string) {
	const found: string[] = []
	const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const walk = (block: string) => {
		let i = 0
		while (i < block.length) {
			const open = block.indexOf('{', i)
			if (open < 0) break
			const prelude = block
				.slice(i, open)
				.replace(/^[\s\S]*;/, '')
				.trim()
			const body = balanced(block, open, '{', '}')
			if (prelude.startsWith('@')) {
				if (!/^@(-webkit-)?keyframes\b/.test(prelude)) walk(body)
			} else found.push(...splitList(prelude).map((s) => s.replace(/\s+/g, ' ').trim()))
			i = open + body.length + 2
		}
	}
	walk(text)
	return found
}

function styleSelectors(code: string) {
	return [...code.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)]
		.flatMap(([, , body]) => splitList(body!))
		.map((selector) => selector.replace(/\s+/g, ' ').trim())
}

const classesIn = (selector: string) =>
	[...selector.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(([, name]) => name!)

describe('core and ui class names', () => {
	it('finds the class names ui components emit', () => {
		for (const name of [
			'button',
			'button-primary',
			'icon-button',
			'field',
			'segmented',
			'check-row',
			'dialog-panel',
			'command-dialog',
			'margin-popover',
			'margin-menu',
			'margin-menu-scroll',
		])
			expect(uiClasses).toContain(name)
		for (const name of ['plain', 'bare', 'icon', 'row-icon']) expect(uiClasses).not.toContain(name)
	})

	it('gives every legacy class name in ui a vanilla-extract class beside it', () => {
		const unstyled = files(
			ui,
			(name) => /\.tsx?$/.test(name) && !/\.(css|stories|test)\.tsx?$/.test(name),
		).flatMap((file) => {
			const code = readFileSync(file, 'utf8')
			const hashed = [...code.matchAll(/^import\s+(.+?)\s+from\s+'[^']*\.css'/gms)].flatMap(
				([, clause]) =>
					[...clause!.matchAll(/\*\s+as\s+(\w+)|(?<!type\s)\b(\w+)\s*(?:,|\}|$)/g)].map(
						(m) => m[1] ?? m[2]!,
					),
			)
			const hasHashed = (text: string) => {
				const code = text
					.replace(/(['"])(?:\\.|(?!\1)[^\\])*\1/g, ' ')
					.replace(/`((?:\\.|[^`\\])*)`/g, (_, body: string) =>
						[...body.matchAll(/\$\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/g)].map((m) => m[1]).join(' '),
					)
				return hashed.some((name) => new RegExp(`\\b${name}\\b`).test(code))
			}
			const parts = classExpressions(code)
			const mapUses = parts.filter(
				(part) => part.kind === 'expression' && /\bclasses\[/.test(part.code),
			)
			return parts.flatMap((part) => {
				const names = literalWords(part.code).filter((name) => uiClasses.has(name))
				if (names.length === 0) return []
				const covered =
					part.kind === 'map'
						? mapUses.length > 0 && mapUses.every((use) => hasHashed(use.code))
						: hasHashed(part.code)
				return covered ? [] : [`${relative(ui, file)}: ${names.join(' ')}`]
			})
		})
		expect(unstyled).toEqual([])
	})

	it('puts no ui class name on a core element', () => {
		const misplaced = files(src, (name) => name.endsWith('.tsx')).flatMap((file) =>
			emittedClasses(readFileSync(file, 'utf8'))
				.filter((name) => uiClasses.has(name))
				.map((name) => `${relative(src, file)}: ${name}`),
		)
		expect(misplaced).toEqual([])
	})

	it('loads ui styles before core styles', () => {
		const imports = [...readFileSync(join(src, 'main.tsx'), 'utf8').matchAll(/^import .*$/gm)].map(
			([line]) => line,
		)
		expect(imports.slice(0, 3)).toEqual([
			"import '@margin/ui/styles/theme.css.ts'",
			"import '@margin/ui/styles/components.ts'",
			"import './styles/index.css'",
		])
		const order = readFileSync(join(ui, 'styles/components.ts'), 'utf8')
		const gathered = files(join(ui, 'components'), (name) => name.endsWith('.css.ts'))
			.map((file) => `'../components/${relative(join(ui, 'components'), file).slice(0, -3)}'`)
			.filter((path) => !order.includes(path))
		expect(gathered).toEqual([])
	})
})
