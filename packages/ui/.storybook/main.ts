import type { StorybookConfig } from '@storybook/react-vite'
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'

const config: StorybookConfig = {
	framework: '@storybook/react-vite',
	stories: ['../src/**/*.stories.@(ts|tsx)'],
	addons: ['@storybook/addon-a11y', '@storybook/addon-vitest'],
	core: { disableTelemetry: true },
	viteFinal: (config) => ({
		...config,
		plugins: [...(config.plugins ?? []), vanillaExtractPlugin()],
	}),
}
export default config
