import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

/*
 * Runs every story as a test in headless Chromium: it must render, and the accessibility add-on
 * checks it with axe (`a11y: { test: 'error' }` in .storybook/preview.tsx), so a violation fails.
 * The package's plain unit tests (*.test.ts) run with the rest of the workspace's, under Node.
 */
export default defineConfig({
	plugins: [storybookTest({ configDir: '.storybook' })],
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
