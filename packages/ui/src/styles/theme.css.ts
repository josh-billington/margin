import { assignVars, createGlobalThemeContract, globalStyle } from '@vanilla-extract/css'
import { cssName, light, tokens, touch, vibrancy, type Token } from './tokens'

/** Every token as `var(--name)`, for `.css.ts` files. */
export const vars = createGlobalThemeContract(tokens, (_value, path) =>
	cssName(path.join('-')).slice(2),
)

const override = (values: Partial<Record<Token, string>>) =>
	Object.fromEntries(Object.entries(values).map(([token, value]) => [vars[token as Token], value]))

globalStyle(':root', { colorScheme: 'dark', vars: assignVars(vars, tokens) })

globalStyle(":root[data-appearance='light']", { colorScheme: 'light', vars: override(light) })

globalStyle(":root[data-scale='touch']", { vars: override(touch) })

globalStyle(":root[data-glass='vibrancy']", { vars: override(vibrancy) })
