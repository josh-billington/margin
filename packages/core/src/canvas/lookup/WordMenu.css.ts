import { globalStyle, style } from '@vanilla-extract/css'
import { onTouch } from '../../styles/scale'

export const wordMenuAnchor = style({})
globalStyle(onTouch(wordMenuAnchor), { position: 'fixed', pointerEvents: 'none' })
