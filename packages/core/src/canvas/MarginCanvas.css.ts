import { globalStyle, style } from '@vanilla-extract/css'
import { tokens, touch, vars } from '@margin/ui'

export const marginCanvas = style({
	position: 'absolute',
	inset: 0,
})
globalStyle(`${marginCanvas} .tl-container`, {
	vars: {
		'--tl-color-background': vars.canvasBg,
		'--tl-color-selected': vars.accent,
		'--tl-color-text': vars.ink,
		'--tl-font-sans': vars.fontUi,
	},
})
/* Shapes are laid out in canvas units with the regular scale's sizes, whatever the scale and text-size
   setting, so a study lays out the same on every device; their controls grow by hit area instead
   (touch.css). So every size the touch scale changes is set back to its default here. */
const touchSizes = Object.keys(touch) as (keyof typeof touch)[]
globalStyle(":root[data-scale='touch'] .tl-shape", {
	vars: Object.fromEntries(touchSizes.map((token) => [vars[token], tokens[token]])),
})
/*
 * installShortcuts holds a synthetic tldraw menu open while a popover owns the keyboard. tldraw
 * answers an open menu with a full-viewport click-capture layer, which would swallow the click
 * on any sidebar control (opening Edit tag with New tag still open) and block the canvas.
 */
globalStyle('.tlui-menu-click-capture', {
	pointerEvents: 'none',
})
