import { optimize } from '@tailwindcss/node'
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'
import type { Plugin } from 'vite'

/**
 * vanilla-extract for the app builds (desktop renderer and iPad), whose stylesheets go through
 * Tailwind's Vite plugin. That plugin optimises the CSS it compiles with Lightning CSS in a build
 * (`#00000045` for `rgba(0, 0, 0, 0.27)`, double quotes), but leaves vanilla-extract's output alone,
 * so this gives that output the same pass and every custom property reads the same in a build as
 * the rest. Development serves both unoptimised, as Tailwind does. Storybook and Vitest compile
 * without Tailwind, so they use `vanillaExtractPlugin()` alone.
 */
export function vanillaExtract(): Plugin[] {
	let minify = false
	return [
		...vanillaExtractPlugin(),
		{
			name: 'margin-optimize-vanilla-extract-css',
			apply: 'build',
			// Before Vite's CSS plugin turns the stylesheet into a module, as Tailwind's does.
			enforce: 'pre',
			configResolved(config) {
				minify = config.build.cssMinify !== false
			},
			transform(code, id) {
				if (!id.split('?')[0]!.endsWith('.vanilla.css')) return
				return optimize(code, { file: id, minify })
			},
		},
	]
}
