// The tokens (a vanilla-extract theme) before every stylesheet that reads them, then the control
// styles, which core's CSS overrides by coming after them: the plain stylesheets (the reset,
// tldraw's, @margin/ui's element defaults), then core's own `.css.ts` files.
import '@margin/ui/styles/theme.css.ts'
import '@margin/ui/styles/components.ts'
import './styles/index.css'
import './styles/components'
import touchStyles from './styles/touch.css?inline'
import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { trackInputModality } from '@margin/ui'
import { syncAppearance, syncGlassMode } from './app/glass'
import { platform } from './lib/platform'

/** Mount `content` in #root with the app's styles, scale, appearance and glass in place. */
export function boot(content: ReactNode) {
	const root = document.getElementById('root')
	if (!root) throw new Error('Margin root element is missing')
	document.documentElement.dataset.platform = platform.kind
	// The touch scale (@margin/ui's theme.css.ts) sizes the chrome for a finger and the iPad's text
	// size. A browser with a mouse keeps the regular scale.
	const touch =
		platform.kind === 'ipad' || matchMedia('(pointer: coarse), (hover: none)').matches
	document.documentElement.dataset.scale = touch ? 'touch' : 'regular'
	// Touch styles load only on touch hosts. Their `:has()` rules, even unmatched, make Chromium
	// recalculate styles across a heavy study on every zoom frame on the Mac.
	if (touch) {
		const style = document.createElement('style')
		style.textContent = touchStyles
		document.head.append(style)
	}
	syncAppearance()
	syncGlassMode()
	trackInputModality()
	createRoot(root).render(<StrictMode>{content}</StrictMode>)
}
