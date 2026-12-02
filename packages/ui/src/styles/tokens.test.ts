import { describe, expect, it } from 'vitest'
import { vars } from './theme.css'
import { light as lightOverrides, tokens } from './tokens'
import { contrast } from './wcag'

const dark: Record<string, string> = tokens
const light: Record<string, string> = { ...tokens, ...lightOverrides }

const tags = ['sky', 'violet', 'rose', 'coral', 'amber', 'green']
const themes = { dark, light }

describe.each(Object.entries(themes))('%s tokens', (_name, tokens) => {
	const backgrounds = ['canvasBg', 'chromeBg', 'surface']
	it.each(backgrounds)('tag colors reach 4.5:1 on %s', (bg) => {
		for (const tag of tags)
			expect(contrast(tokens[tag]!, tokens[bg]!), tag).toBeGreaterThanOrEqual(4.5)
	})
	it.each(backgrounds)('text tokens reach 4.5:1 on %s', (bg) => {
		for (const token of ['ink', 'pen', 'textScripture', 'textMuted', 'accent'])
			expect(contrast(tokens[token]!, tokens[bg]!), token).toBeGreaterThanOrEqual(4.5)
	})
	it('text on a solid accent fill reaches 4.5:1', () => {
		expect(contrast(tokens.accentInk!, tokens.accent!)).toBeGreaterThanOrEqual(4.5)
	})
	it('menu highlight text reaches 4.5:1', () => {
		expect(contrast(tokens.onAccent!, tokens.accentFill!)).toBeGreaterThanOrEqual(4.5)
	})
})

describe('custom properties', () => {
	it('keep the names plain CSS reads', () => {
		expect(vars.canvasBg).toBe('var(--canvas-bg)')
		expect(vars.text2xs).toBe('var(--text-2xs)')
		expect(vars.space1).toBe('var(--space-1)')
		expect(vars.controlHSm).toBe('var(--control-h-sm)')
		expect(vars.textMutedOnGlass).toBe('var(--text-muted-on-glass)')
	})
})
