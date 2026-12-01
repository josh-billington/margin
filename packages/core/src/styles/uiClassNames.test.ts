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

/** `code` without the string literals that are not class names: operands of `===`/`!==` and values
 * in a recipe call's object (`button({ variant: 'icon' })`, `cx` and `classes` aside). */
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

/** Class-name-like words in the string literals of `code`, template holes left out. */
function literalWords(code: string) {
	const words: string[] = []
	for (const [, , body] of withoutNonClassLiterals(code).matchAll(
		/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g,
	))
		words.push(...body!.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/))
	return words.filter((word) => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(word))
}

/** `text` split at its top-level commas. */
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

/** The expressions of a file that build class names: `className` values, `cx(…)` and `classes(…)`
 * arguments, the values of a `classes` map, and the values of a Sonner `classNames` object. */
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

/** The class names a component file puts on elements. */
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

/** The selectors of a `.css.ts` file: its string literals (`${…}` holes kept), split at commas. Only
 * those naming a ui class are kept, so values and import paths drop out. */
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
		// Variant names, not class names: compared against, or passed to a recipe.
		for (const name of ['plain', 'bare', 'icon', 'row-icon']) expect(uiClasses).not.toContain(name)
	})

	it('gives every legacy class name in ui a vanilla-extract class beside it', () => {
		const unstyled = files(
			ui,
			(name) => /\.tsx?$/.test(name) && !/\.(css|stories|test)\.tsx?$/.test(name),
		).flatMap((file) => {
			const code = readFileSync(file, 'utf8')
			// Identifiers imported from `.css` modules: named imports, or a namespace (`styles.field`).
			const hashed = [...code.matchAll(/^import\s+(.+?)\s+from\s+'[^']*\.css'/gms)].flatMap(
				([, clause]) =>
					[...clause!.matchAll(/\*\s+as\s+(\w+)|(?<!type\s)\b(\w+)\s*(?:,|\}|$)/g)].map(
						(m) => m[1] ?? m[2]!,
					),
			)
			// Looked for in code, not in the words of a string: `'button'` is not the `button` recipe.
			const hasHashed = (text: string) => {
				const code = text
					.replace(/(['"])(?:\\.|(?!\1)[^\\])*\1/g, ' ')
					.replace(/`((?:\\.|[^`\\])*)`/g, (_, body: string) =>
						[...body.matchAll(/\$\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/g)].map((m) => m[1]).join(' '),
					)
				return hashed.some((name) => new RegExp(`\\b${name}\\b`).test(code))
			}
			const parts = classExpressions(code)
			// A `classes` map is joined with the hashed class where it is used: `cx(classes[variant], …)`.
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

	it('lists every core selector that reaches a ui class name', () => {
		const reaching = files(src, (name) => /\.css(\.ts)?$/.test(name)).flatMap((file) => {
			const code = readFileSync(file, 'utf8')
			return (file.endsWith('.ts') ? styleSelectors(code) : selectors(code))
				.filter((selector) => classesIn(selector).some((name) => uiClasses.has(name)))
				.map((selector) => `${relative(src, file)}: ${selector}`)
		})
		// Each wins against ui's rules by specificity, or by loading after them on a tie.
		expect(reaching).toMatchInlineSnapshot(`
			[
			  "app/AppShell.css.ts: .tooltip",
			  "app/AppShell.css.ts: .dialog-panel",
			  "app/AppShell.css.ts: .command-dialog",
			  "app/AppShell.css.ts: .margin-popover:not(\${lookupPopover})",
			  "app/AppShell.css.ts: .margin-menu",
			  "app/AppShell.css.ts: :is(.dialog-panel, .command-dialog, .margin-popover) :is(input, textarea)",
			  "app/DiagramTools.css.ts: .margin-popover\${diagramPopover}",
			  "app/LibraryLockNotice.css.ts: \${libraryLockNotice} .text-button",
			  "app/NewTagForm.css.ts: \${newTagName} .field",
			  "app/PassageList.css.ts: \${passageListRow} > .row-icon-button",
			  "app/PassageList.css.ts: \${passageListRow}:is(:hover, :focus-within) > .row-icon-button",
			  "app/PassageList.css.ts: \${passageListRow} > .row-icon-button[data-state$='open']",
			  "app/PassageList.css.ts: \${passageListRow} .row-button",
			  "app/SetupDialog.css.ts: \${setupFolderControl} > .button",
			  "app/SetupDialog.css.ts: \${setupPanel} > .dialog-actions",
			  "app/Sidebar.css.ts: \${libraryStudyRow} .row-button",
			  "app/Sidebar.css.ts: \${libraryStudyRow}:is(:hover, :focus-within) .row-button",
			  "app/TagsSection.css.ts: \${tagRow} > .row-icon-button",
			  "app/TagsSection.css.ts: \${tagRow}:is(:hover, :focus-within, [aria-current='true']) > .row-icon-button",
			  "app/TagsSection.css.ts: \${tagRow} > .row-icon-button[data-state='open']",
			  "app/TitleBar.css.ts: \${titleBar} .icon-button",
			  "app/Toolbar.css.ts: \${canvasToolbar} .icon-button",
			  "canvas/highlights/TagPopover.css.ts: .margin-popover\${tagPopover}",
			  "canvas/highlights/TagPopover.css.ts: .margin-popover\${tagPopover} > div.color-choices",
			  "canvas/highlights/TagPopover.css.ts: .margin-popover\${tagPopover} > div\${popoverTags}",
			  "canvas/highlights/TagPopover.css.ts: .margin-popover\${tagPopover} > hr",
			  "canvas/highlights/TagPopover.css.ts: \${tagPopover} .popover-row \${tagName}",
			  "canvas/highlights/TagPopover.css.ts: \${tagPopover} .color-choices",
			  "canvas/lookup/LookupPopover.css.ts: .margin-popover\${lookupPopover}",
			  "canvas/lookup/LookupPopover.css.ts: \${lookupFacts} .text-button",
			  "canvas/lookup/LookupPopover.css.ts: .margin-popover \${lookupRef}",
			  "canvas/lookup/LookupPopover.css.ts: .margin-popover \${lookupActions} .icon-button",
			  "canvas/lookup/LookupPopover.css.ts: .margin-popover \${lookupActions} .icon-button:hover",
			  "canvas/lookup/LookupPopover.css.ts: \${lookupManual} .popover-action",
			  "canvas/lookup/LookupPopover.css.ts: \${lookupHeadword} > .spinner",
			  "canvas/popoverContent.css.ts: .margin-popover > div[role='group']:not(\${translationControl}, .color-choices, \${popoverTags})",
			  "canvas/popoverContent.css.ts: .margin-popover strong",
			  "canvas/popoverContent.css.ts: .margin-popover hr",
			  "canvas/popoverContent.css.ts: .margin-popover :is(\${translationChange}, .text-button, \${lookupRef}):not(:disabled):is(:hover, :active)",
			  "canvas/popoverContent.css.ts: .margin-popover :is(\${translationChange}, \${lookupRef}):not(:disabled):active",
			  "canvas/popoverContent.css.ts: .margin-popover:focus",
			  "canvas/shapes/passage/TranslationControl.css.ts: .margin-popover \${translationControl}",
			  "canvas/shapes/passage/TranslationControl.css.ts: .margin-popover \${translationControl} > \${translationChange}",
			  "insertion/InsertPassageDialog.css.ts: \${searchEnd} .text-button",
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
		// boot.tsx holds the stylesheet imports every host's entry (main.tsx, the web app) goes through.
		const imports = [...readFileSync(join(src, 'boot.tsx'), 'utf8').matchAll(/^import .*$/gm)].map(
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
