import * as Tooltip from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

/**
 * The tooltip timing for the whole app. It lives here so the provider and IconButton's tooltips
 * share one copy of Radix, whatever version core would otherwise pin.
 */
export function TooltipProvider({ children }: { children: ReactNode }) {
	return (
		<Tooltip.Provider delayDuration={350} skipDelayDuration={300}>
			{children}
		</Tooltip.Provider>
	)
}
