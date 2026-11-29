import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'
import { Features } from 'lightningcss'
import type { UserConfig } from 'vite'

/** vanilla-extract for the app builds (desktop renderer and iPad), Storybook and Vitest alike. */
export function vanillaExtract() {
	return vanillaExtractPlugin()
}

/**
 * The browsers the app's CSS is compiled for: Electron's Chromium and the iPad's WebKit (Firefox
 * stays only because it was in Tailwind's list, which these match, so the output is unchanged).
 * One list in Vite's own format, because Vite's minify step reads `build.cssTarget` rather than
 * the Lightning CSS targets.
 */
const browsers = { chrome: [111, 0], firefox: [128, 0], safari: [16, 4], ios: [16, 4] } as const
const version = ([major, minor]: readonly [number, number]) => (major << 16) | (minor << 8)

/**
 * CSS for the app builds: every stylesheet, plain or vanilla-extract, goes through one Lightning
 * CSS pass (prefixes, nesting flattened, `#00000045` for `rgba(0, 0, 0, 0.27)`), and a build that
 * minifies (the iPad's) minifies with Lightning CSS too. The options are the ones Tailwind's Vite
 * plugin used, so the output, and the custom-property text the style capture reads, stayed the
 * same when Tailwind left.
 */
export const appCss = {
	css: {
		transformer: 'lightningcss',
		lightningcss: {
			targets: {
				chrome: version(browsers.chrome),
				firefox: version(browsers.firefox),
				safari: version(browsers.safari),
				ios_saf: version(browsers.ios),
			},
			drafts: { customMedia: true },
			include: Features.Nesting | Features.MediaQueries,
			exclude: Features.LogicalProperties | Features.DirSelector | Features.LightDark,
			errorRecovery: true,
		},
	},
	build: {
		cssTarget: Object.entries(browsers).map(([name, [major, minor]]) => `${name}${major}.${minor}`),
		cssMinify: 'lightningcss',
	},
} satisfies UserConfig
