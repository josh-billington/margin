import '@margin/ui/styles/theme.css.ts'
import '@margin/ui/styles/components.ts'
import './styles/index.css'
import './styles/components'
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
syncAppearance()
syncGlassMode()
trackInputModality()
createRoot(root).render(
	<StrictMode>
		<App />
	</StrictMode>,
)
