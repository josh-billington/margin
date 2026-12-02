import type { StyleRule } from '@vanilla-extract/css'
import { fadeIn, fadeOut, popIn, popOut, reduceMotion } from './keyframes.css'
import { vars } from './theme.css'

type Selectors = NonNullable<StyleRule['selectors']>

/**
 * Pops a floating surface in and out from its transform origin. Reduce Motion keeps the fade and
 * drops the scale. `after` (such as `animation: 'none'` for an instant open) overrides both.
 */
export function popMotion(openDuration: string, after: Selectors = {}): StyleRule {
	const open = "&[data-state='open']"
	const closed = "&[data-state='closed']"
	return {
		selectors: {
			[open]: { animation: `${popIn} ${openDuration} ${vars.easeOut}` },
			[closed]: { animation: `${popOut} ${vars.durationFast} ${vars.easeOut} forwards` },
			...after,
		},
		'@media': {
			[reduceMotion]: {
				selectors: {
					[open]: { animationName: fadeIn },
					[closed]: { animationName: fadeOut },
					...after,
				},
			},
		},
	}
}
