import { globalStyle, style } from '@vanilla-extract/css'
import { tokens, type touch, vars } from '@margin/ui'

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
/* Listed explicitly: a new touch token must not be added here blindly. Only sizes that lay a shape out
   belong; a hit-area token (touchTarget, say) should keep its touch value inside shapes. */
export const shapeTouchReset = [
	'text2xs',
	'textXs',
	'textSm',
	'textMd',
	'textLg',
	'controlHSm',
	'controlH',
	'rowH',
] as const satisfies readonly (keyof typeof touch)[]
export const shapeResetVars = Object.fromEntries(
	shapeTouchReset.map((token) => [vars[token], tokens[token]]),
)
globalStyle(":root[data-scale='touch'] .tl-shape", { vars: shapeResetVars })
/*
 * installShortcuts holds a synthetic tldraw menu open while a popover owns the keyboard. tldraw
 * answers an open menu with a full-viewport click-capture layer, which would swallow the click
 * on any sidebar control (opening Edit tag with New tag still open) and block the canvas.
 */
globalStyle('.tlui-menu-click-capture', {
	pointerEvents: 'none',
})
