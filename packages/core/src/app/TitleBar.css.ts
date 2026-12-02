import { globalStyle, style } from '@vanilla-extract/css'
import type { GlobalStyleRule } from '@vanilla-extract/css'
import { vars } from '@margin/ui'

/** Electron's `-webkit-app-region` (a window drag area or not), which csstype doesn't know. */
const appRegion = (region: 'drag' | 'no-drag') => ({ WebkitAppRegion: region }) as GlobalStyleRule

export const titleBar = style({
	height: vars.titlebarH,
	minHeight: vars.titlebarH,
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, 420px) 1fr',
	alignItems: 'center',
	gap: vars.space4,
	padding: `0 ${vars.space5}`,
	background: vars.chromeBg,
	borderBottom: `1px solid ${vars.border}`,
})
/* On the web the title bar meets the canvas with no rule: the change of colour is the edge. */
globalStyle(`:root[data-platform='web'] ${titleBar}`, { borderBottomColor: 'transparent' })
globalStyle(`:root[data-platform='mac'] ${titleBar}`, {
	/* Traffic lights end at ~70px (x 18 + 3×12 + 2×8); leave ~18px before the first control. */
	paddingLeft: '88px',
	...appRegion('drag'),
})
globalStyle(
	`:root[data-platform='mac'] ${titleBar} button, :root[data-platform='mac'] ${titleBar} input`,
	appRegion('no-drag'),
)
globalStyle(`:root[data-platform='ipad'] ${titleBar}`, {
	height: `calc(${vars.titlebarH} + env(safe-area-inset-top))`,
	minHeight: `calc(${vars.titlebarH} + env(safe-area-inset-top))`,
	paddingTop: 'env(safe-area-inset-top)',
	paddingRight: `calc(${vars.space5} + env(safe-area-inset-right))`,
	paddingLeft: `calc(${vars.space5} + env(safe-area-inset-left))`,
})
export const titleLeading = style({
	display: 'flex',
	alignItems: 'center',
})
globalStyle(`${titleBar} h1`, {
	margin: 0,
	minWidth: 0,
	fontSize: vars.textMd,
	fontWeight: 600,
	lineHeight: 1.3,
})
export const titleInput = style({
	width: '100%',
	height: vars.controlH,
	padding: `0 ${vars.space4}`,
	border: 0,
	borderRadius: vars.radiusSm,
	background: 'transparent',
	color: 'inherit',
	font: 'inherit',
	textAlign: 'center',
	textOverflow: 'ellipsis',
	userSelect: 'text',
	WebkitUserSelect: 'text',
	transition: `background-color ${vars.durationFast} ease`,
})
globalStyle(`${titleInput}:not(:disabled):hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			background: vars.hover,
		},
	},
})
globalStyle(`${titleInput}:focus`, {
	background: vars.hover,
	outline: 'none',
	boxShadow: `inset 0 0 0 1px ${vars.accent}`,
	textAlign: 'left',
})
globalStyle(`${titleInput}:disabled`, {
	opacity: 1,
})
export const titleActions = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'flex-end',
	gap: vars.space2,
})
/* Title-bar glyphs sit a step back from the title, like native toolbar items. */
globalStyle(`${titleBar} .icon-button`, {
	color: vars.textMuted,
})
