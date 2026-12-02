import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	plugins: [storybookTest({ configDir: '.storybook' })],
	// vanilla-extract adds this import when it compiles `recipe()` calls, so Vite's pre-bundle scan
	// of the source never sees it; found mid-run, it re-optimizes and reloads the browser tests.
	optimizeDeps: { include: ['@vanilla-extract/recipes/createRuntimeFn'] },
	test: {
		name: 'storybook',
		browser: {
			enabled: true,
			headless: true,
			provider: playwright(),
			instances: [{ browser: 'chromium' }],
		},
	},
})
