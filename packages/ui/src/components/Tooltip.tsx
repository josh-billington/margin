import * as RadixTooltip from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'
import { Kbd } from './Kbd'
import { tooltip } from './Tooltip.css'

export interface TooltipProps {
	/** What it says; the trigger still needs its own accessible name. */
	content: ReactNode
	shortcut?: string
	/** One element that takes a ref (a button). */
	children: ReactNode
	side?: RadixTooltip.TooltipContentProps['side']
}

/** A short label on hover or focus, with the shortcut after it. Needs a TooltipProvider above it. */
export function Tooltip({ content, shortcut, children, side }: TooltipProps) {
	return (
		<RadixTooltip.Root>
			<RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
			<RadixTooltip.Portal>
				<RadixTooltip.Content className={`tooltip ${tooltip}`} side={side} sideOffset={6}>
					{content}
					{shortcut && <Kbd>{shortcut}</Kbd>}
				</RadixTooltip.Content>
			</RadixTooltip.Portal>
		</RadixTooltip.Root>
	)
}
