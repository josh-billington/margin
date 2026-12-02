/**
 * Prints, for each theme and glass surface, the lowest fill opacity at which its text and icons
 * still reach their contrast over any backdrop, and what limits it. Use it to choose the
 * `glassFloor*` tokens. Run with `pnpm --filter @margin/ui glass:floors`.
 */
import { glassSurfaces, type GlassSurface } from '../src/styles/glassSurfaces'
import { themes, worst } from '../src/styles/glassContrast'

for (const [name, theme] of Object.entries(themes))
	for (const surface of Object.keys(glassSurfaces) as GlassSurface[]) {
		let alpha = 0
		while (alpha < 1 && worst(theme, surface, alpha).margin < 1) alpha += 0.01
		const at = worst(theme, surface, alpha)
		console.log(name, surface, alpha.toFixed(2), at.what, at.ratio.toFixed(2))
	}
