import { globalStyle, style } from '@vanilla-extract/css'
import { spin } from '../styles/keyframes.css'
import { vars } from '../styles/theme.css'

export const spinner = style({ display: 'inline-flex', color: vars.textMuted })
globalStyle(`${spinner} > svg`, { animation: `${spin} 0.9s linear infinite` })
