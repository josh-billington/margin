import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'
import { Features } from 'lightningcss'
import type { UserConfig } from 'vite'

export function vanillaExtract() {
	return vanillaExtractPlugin()
}

const browsers = { chrome: [111, 0], firefox: [128, 0], safari: [16, 4], ios: [16, 4] } as const
const version = ([major, minor]: readonly [number, number]) => (major << 16) | (minor << 8)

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
