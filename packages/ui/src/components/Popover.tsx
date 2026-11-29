import * as RadixPopover from '@radix-ui/react-popover'
import type { usePopoverMotion } from '../motion/popoverMotion'

export const Popover = RadixPopover.Root
export const PopoverTrigger = RadixPopover.Trigger
/** Positions the popover against an element, or a `virtualRef` such as words on the canvas. */
export const PopoverAnchor = RadixPopover.Anchor
export const PopoverClose = RadixPopover.Close

export interface PopoverContentProps extends RadixPopover.PopoverContentProps {
	/** The springy open and close (usePopoverMotion), for popovers that point at canvas words. */
	motion?: ReturnType<typeof usePopoverMotion>
}

/** The floating panel, in a portal, with the shared popover surface. Placement is Radix's. */
export function PopoverContent({ motion, className, ...props }: PopoverContentProps) {
	return (
		<RadixPopover.Portal>
			<RadixPopover.Content
				{...motion?.contentProps}
				className={className ? `margin-popover ${className}` : 'margin-popover'}
				{...props}
			/>
		</RadixPopover.Portal>
	)
}
