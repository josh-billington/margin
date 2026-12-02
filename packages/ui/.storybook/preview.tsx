import type { Preview } from '@storybook/react-vite'
import { TooltipProvider } from '../src/components/TooltipProvider'
import '../src/styles/theme.css'
import '../src/styles/components'
import '../src/styles/index.css'
import './preview.css'

const preview: Preview = {
	globalTypes: {
		appearance: {
			description: 'Appearance',
			toolbar: {
				title: 'Appearance',
				icon: 'mirror',
				items: [
					{ value: 'dark', title: 'Dark' },
					{ value: 'light', title: 'Light' },
				],
				dynamicTitle: true,
			},
		},
		scale: {
			description: 'Scale',
			toolbar: {
				title: 'Scale',
				icon: 'grow',
				items: [
					{ value: 'regular', title: 'Regular (Mac)' },
					{ value: 'touch', title: 'Touch (iPad)' },
				],
				dynamicTitle: true,
			},
		},
		glass: {
			description: 'Glass',
			toolbar: {
				title: 'Glass',
				icon: 'contrast',
				items: [
					{ value: 'default', title: 'Glass (default)' },
					{ value: 'clearest', title: 'Glass (clearest)' },
					{ value: 'none', title: 'Solid (glass off)' },
				],
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: { appearance: 'dark', scale: 'regular', glass: 'default' },
	decorators: [
		(Story, { globals }) => {
			const root = document.documentElement.dataset
			root.appearance = globals.appearance === 'light' ? 'light' : 'dark'
			root.scale = globals.scale === 'touch' ? 'touch' : 'regular'
			if (globals.glass === 'none') root.glass = 'none'
			else delete root.glass
			const opacity = document.documentElement.style
			if (globals.glass === 'clearest') opacity.setProperty('--glass-opacity', '0')
			else opacity.removeProperty('--glass-opacity')
			return (
				<TooltipProvider>
					<Story />
				</TooltipProvider>
			)
		},
	],
	parameters: { layout: 'padded', a11y: { test: 'error' } },
}
export default preview
