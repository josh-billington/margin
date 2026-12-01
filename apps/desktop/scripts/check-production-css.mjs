import { readFile, readdir } from 'node:fs/promises'
import process from 'node:process'
import { URL } from 'node:url'
import { parse } from 'postcss'

/*
 * Guards the size and shape of the renderer's built CSS. A jump in the rule count means something
 * pulled in a stylesheet wholesale (a utility framework, a library's full theme) rather than the
 * app growing a few rules.
 */

// 922 style rules on 2026-11-29, after Tailwind left. Raise this, with the new count, when the app
// gains rules on purpose.
const maxStyleRules = 950

const assets = new URL('../out/renderer/assets/', import.meta.url)
const files = (await readdir(assets)).filter((name) => name.endsWith('.css'))
// Utility-framework class names. Matched against whole class names only, so vanilla-extract's
// names never trip it: hashed in a build (`_13iwvg60`), readable in development (`Button_icon__13iwvg6a`).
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
		// Keyframe steps (`from`, `50%`) are not style rules.
		if (rule.parent?.type === 'atrule' && rule.parent.name.endsWith('keyframes')) return
		styleRules++
		for (const [, name] of rule.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g))
			if (generic.has(name)) unexpected.add(`.${name}`)
	})
}

// A moved or inlined stylesheet would otherwise leave nothing to check, and pass.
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
