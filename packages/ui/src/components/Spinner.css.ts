import { globalKeyframes, globalStyle, style } from '@vanilla-extract/css'
import { vars } from '../styles/theme.css'

/* `spin` keeps its global name: the title bar's save indicator (core's shell.css) turns on it too. */
globalKeyframes('spin', { to: { transform: 'rotate(360deg)' } })

export const spinner = style({ display: 'inline-flex', color: vars.textMuted })
globalStyle(`${spinner} > svg`, { animation: 'spin 0.9s linear infinite' })
