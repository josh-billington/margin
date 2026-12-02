import '@margin/ui/styles/theme.css.ts'
import '@margin/ui/styles/components.ts'
import './styles/index.css'
import './styles/components'
import touchStyles from './styles/touch.css?inline'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { trackInputModality } from '@margin/ui'
import { syncAppearance, syncGlassMode } from './app/glass'
import { platform } from './lib/platform'

const root = document.getElementById('root')
if (!root) throw new Error('Margin root element is missing')
document.documentElement.dataset.platform = platform.kind
const touch = !platform.nativeMenu || matchMedia('(pointer: coarse), (hover: none)').matches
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
createRoot(root).render(
	<StrictMode>
		<App />
	</StrictMode>,
)
