import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/*
 * Core's CSS against @margin/ui's class names (docs/plans/design-system.md, "Before 2b").
 *
 * ui's components style themselves with vanilla-extract classes, and still emit their old class
 * names (`button button-primary`, `field`, `segmented`…), which core's CSS and the e2e tests select
 * on. Two things keep that safe, and this checks both:
 *
 * - Core's rules on those names win ties with ui's rules by coming later. ui's styles load first
 *   (main.tsx imports them before core's stylesheet, and components.ts gathers every component's
 *   styles so none arrives later in a lazy chunk). The list of core selectors that reach a ui class
 *   name is kept below, so a new one is a reviewed change, not a silent one.
 * - Only ui puts its class names on elements. A core element wearing one (`className="tag-swatch"`)
 *   gets none of ui's styles, which live on the hashed class the component adds.
 */

const src = join(import.meta.dirname, '..')
const ui = join(import.meta.dirname, '../../../ui/src')

const files = (dir: string, test: (name: string) => boolean): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) return files(path, test)
		return test(entry.name) ? [path] : []
	})

/** The text between `open` at `start` and its matching close. */
function balanced(text: string, start: number, open: string, close: string) {
	let depth = 0
	for (let i = start; i < text.length; i++) {
		if (text[i] === open) depth++
		else if (text[i] === close && --depth === 0) return text.slice(start + 1, i)
	}
	return ''
}

/** Class-name-like words in the string literals of `code`, template holes left out. */
function literalWords(code: string) {
	const words: string[] = []
	for (const [, , body] of code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g))
		words.push(...body!.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/))
	return words.filter((word) => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(word))
}

/** The class names a component file puts on elements: `className` values, `cx(…)` arguments and
 * the values of a `classes` map. */
function emittedClasses(code: string) {
	const parts: string[] = []
	for (const match of code.matchAll(/className=(?=["{])/g)) {
		const at = match.index + match[0].length
		parts.push(
			code[at] === '"'
				? code.slice(at, code.indexOf('"', at + 1) + 1)
				: balanced(code, at, '{', '}'),
		)
	}
	for (const match of code.matchAll(/\bcx\(/g))
		parts.push(balanced(code, match.index + match[0].length - 1, '(', ')'))
	for (const match of code.matchAll(/\bconst classes\b[^=]*=\s*\{/g)) {
		const body = balanced(code, match.index + match[0].length - 1, '{', '}')
		parts.push(body.replace(/^\s*(['"]?)[\w-]+\1\s*:/gm, ''))
	}
	return literalWords(parts.join('\n'))
}

const isComponent = (name: string) => name.endsWith('.tsx') && !/\.(stories|test)\.tsx$/.test(name)
const uiClasses = new Set(
	files(join(ui, 'components'), isComponent).flatMap((file) =>
		emittedClasses(readFileSync(file, 'utf8')),
	),
)

/** A selector list's selectors, split at its own commas, not those inside `:is(…)`. */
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

/** Every style rule's selectors, at-rule blocks entered, keyframes and comments skipped. */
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
		])
			expect(uiClasses).toContain(name)
		expect(uiClasses).not.toContain('plain')
	})

	it('lists every core selector that reaches a ui class name', () => {
		const reaching = files(src, (name) => name.endsWith('.css')).flatMap((file) =>
			selectors(readFileSync(file, 'utf8'))
				.filter((selector) => classesIn(selector).some((name) => uiClasses.has(name)))
				.map((selector) => `${relative(src, file)}: ${selector}`),
		)
		// Each wins against ui's rules by specificity, or by loading after them on a tie.
		expect(reaching).toMatchInlineSnapshot(`
			[
			  "app/diagram-tools.css: .margin-popover.diagram-popover",
			  "app/library.css: .library-study-row .row-button",
			  "app/library.css: .library-study-row:is(:hover, :focus-within) .row-button",
			  "app/library.css: .library-lock-notice .text-button",
			  "app/library.css: .passage-list-row > .row-icon-button",
			  "app/library.css: .passage-list-row:is(:hover, :focus-within) > .row-icon-button",
			  "app/library.css: .passage-list-row > .row-icon-button[data-state$='open']",
			  "app/library.css: .passage-list-row .row-button",
			  "app/tags.css: .tag-row > .row-icon-button",
			  "app/tags.css: .tag-row:is(:hover, :focus-within, [aria-current='true']) > .row-icon-button",
			  "app/tags.css: .tag-row > .row-icon-button[data-state='open']",
			  "canvas/canvas.css: .margin-popover > div[role='group']:not(.translation-control)",
			  "canvas/canvas.css: .margin-popover strong",
			  "canvas/canvas.css: .margin-popover.tag-popover",
			  "canvas/canvas.css: .margin-popover.tag-popover > div.color-choices",
			  "canvas/canvas.css: .margin-popover.tag-popover > div.popover-tags",
			  "canvas/canvas.css: .margin-popover.tag-popover > hr",
			  "canvas/canvas.css: .tag-popover .popover-row",
			  "canvas/canvas.css: .tag-popover .popover-row .tag-name",
			  "canvas/canvas.css: .tag-popover .popover-row > svg",
			  "canvas/canvas.css: .tag-popover .popover-row[aria-pressed='true'] > svg",
			  "canvas/canvas.css: .tag-popover .popover-row:not(:disabled):active",
			  "canvas/canvas.css: .tag-popover .popover-row:focus-visible",
			  "canvas/canvas.css: .tag-popover .color-choices",
			  "canvas/canvas.css: .new-tag-name .field",
			  "canvas/canvas.css: .margin-popover hr",
			  "canvas/canvas.css: .margin-popover .translation-control",
			  "canvas/canvas.css: .margin-popover .translation-control > .translation-change",
			  "canvas/canvas.css: .margin-popover :is(.translation-change, .text-button, .lookup-ref):not(:disabled):is(:hover, :active)",
			  "canvas/canvas.css: .margin-popover :is(.translation-change, .lookup-ref):not(:disabled):active",
			  "canvas/canvas.css: .margin-popover .popover-action",
			  "canvas/canvas.css: .margin-popover:focus",
			  "canvas/canvas.css: .margin-popover.lookup-popover",
			  "canvas/canvas.css: .lookup-facts .text-button",
			  "canvas/canvas.css: .margin-popover .lookup-ref",
			  "canvas/canvas.css: .margin-popover .lookup-actions .icon-button",
			  "canvas/canvas.css: .margin-popover .lookup-actions .icon-button:hover",
			  "canvas/canvas.css: .lookup-manual .popover-action",
			  "canvas/canvas.css: .lookup-headword > .spinner",
			  "insertion/insert.css: .search-end .text-button",
			  "styles/shell.css: .tooltip",
			  "styles/shell.css: .dialog-panel",
			  "styles/shell.css: .margin-popover:not(.lookup-popover)",
			  "styles/shell.css: :is(.dialog-panel, .command-dialog, .margin-popover) :is(input, textarea)",
			  "styles/shell.css: .title-bar .icon-button",
			  "styles/shell.css: .canvas-toolbar .icon-button",
			  "styles/shell.css: .canvas-toolbar[data-lens] .icon-button",
			  "styles/shell.css: .setup-folder-control > .button",
			  "styles/shell.css: .setup-panel > .dialog-actions",
			  "styles/touch.css: .margin-popover .lookup-ref",
			  "styles/touch.css: .margin-popover .lookup-ref::before",
			  "styles/touch.css: .margin-popover .translation-control > .translation-change",
			  "styles/touch.css: .margin-popover:has(.color-choices)",
			  "styles/touch.css: .margin-popover.tag-popover",
			  "styles/touch.css: .tag-popover .color-choices",
			  "styles/touch.css: .margin-popover.tag-popover > div.color-choices",
			  "styles/touch.css: .margin-popover label:has(input[type='checkbox'])",
			  "styles/touch.css: .canvas-toolbar .icon-button",
			  "styles/touch.css: .passage-list-row > .row-icon-button",
			  "styles/touch.css: .tag-row > .row-icon-button",
			  "styles/touch.css: .library-study-row .row-button",
			  "styles/touch.css: :where(.margin-popover button):not(:disabled):active",
			  "styles/touch.css: .margin-menu-item:not([data-disabled]):active",
			  "styles/touch.css: .dialog-panel",
			  "styles/touch.css: .dialog-overlay",
			  "styles/touch.css: .focus-controls .icon-button",
			  "styles/touch.css: .focus-controls .icon-button",
			]
		`)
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
