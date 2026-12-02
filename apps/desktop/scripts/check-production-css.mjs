import { readFile, readdir } from 'node:fs/promises'
import process from 'node:process'
import { URL } from 'node:url'
import { parse } from 'postcss'

// Includes the touch rules (scoped to data-scale='touch'), which load with everything else.
const maxStyleRules = 1000

const assets = new URL('../out/renderer/assets/', import.meta.url)
const files = (await readdir(assets)).filter((name) => name.endsWith('.css'))
const generic = new Set([
	'absolute',
	'block',
	'blur',
	'collapse',
	'container',
	'ease-out',
	'fixed',
	'flex',
	'grid',
	'grow',
	'hidden',
	'inline',
	'italic',
	'outline',
	'relative',
	'resize',
	'ring',
	'sr-only',
	'static',
	'sticky',
	'transform',
	'transition',
	'visible',
])
const unexpected = new Set()
let styleRules = 0

for (const file of files) {
	const stylesheet = parse(await readFile(new URL(file, assets), 'utf8'), { from: file })
	stylesheet.walkRules((rule) => {
		if (rule.parent?.type === 'atrule' && rule.parent.name.endsWith('keyframes')) return
		styleRules++
		for (const [, name] of rule.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g))
			if (generic.has(name)) unexpected.add(`.${name}`)
	})
}

const minStyleRules = 100
if (!files.length || styleRules < minStyleRules) {
	throw new Error(
		`No production CSS to check: ${files.length} stylesheet(s), ${styleRules} style rules (at least ${minStyleRules} expected). Did the renderer's CSS output move?`,
	)
}

if (unexpected.size || styleRules > maxStyleRules) {
	throw new Error(
		`Unexpected production CSS. Generic utilities: ${[...unexpected].sort().join(', ') || 'none'}. Style rules: ${styleRules} (at most ${maxStyleRules}).`,
	)
}

process.stdout.write(
	`Checked ${files.length} production stylesheet(s): ${styleRules} style rules, no generic utilities.\n`,
)
