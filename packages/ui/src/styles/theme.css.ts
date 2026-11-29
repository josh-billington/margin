import { assignVars, createGlobalThemeContract, globalStyle } from '@vanilla-extract/css'
import { cssName, light, tokens, touch, vibrancy, type Token } from './tokens'

/*
 * The tokens as global CSS custom properties: `:root` holds every default, and the light theme and
 * the touch scale each override their own layer, so they combine either way round. The names are
 * today's `--canvas-bg` and so on, not hashed, so plain CSS and the tldraw overrides read them too.
 * main.tsx imports this first, so these rules lead the built stylesheet.
 */

/** Every token as `var(--name)`, for `.css.ts` files. */
export const vars = createGlobalThemeContract(tokens, (_value, path) =>
	cssName(path.join('-')).slice(2),
)

/** Custom property declarations for the tokens in `values`, for a layer that overrides some. */
const override = (values: Partial<Record<Token, string>>) =>
	Object.fromEntries(Object.entries(values).map(([token, value]) => [vars[token as Token], value]))

globalStyle(':root', { colorScheme: 'dark', vars: assignVars(vars, tokens) })

globalStyle(":root[data-appearance='light']", { colorScheme: 'light', vars: override(light) })

globalStyle(":root[data-scale='touch']", { vars: override(touch) })

globalStyle(":root[data-glass='vibrancy']", { vars: override(vibrancy) })
