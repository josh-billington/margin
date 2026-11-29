import * as RadixPopover from '@radix-ui/react-popover'
import { useCallback } from 'react'
import type { Ref } from 'react'
import type { usePopoverMotion } from '../motion/popoverMotion'
import { cx } from './cx'
import { popover } from './Popover.css'

export const Popover = RadixPopover.Root
export const PopoverTrigger = RadixPopover.Trigger
/** Positions the popover against an element, or a `virtualRef` such as words on the canvas. */
export const PopoverAnchor = RadixPopover.Anchor
export const PopoverClose = RadixPopover.Close

export interface PopoverContentProps extends RadixPopover.PopoverContentProps {
	ref?: Ref<HTMLDivElement>
	/** The springy open and close (usePopoverMotion), for popovers that point at canvas words. */
	motion?: ReturnType<typeof usePopoverMotion>
}

function assign<T>(ref: Ref<T> | undefined, element: T | null) {
	if (typeof ref === 'function') ref(element)
	else if (ref) ref.current = element
}

/** The floating panel, in a portal, with the shared popover surface. Placement is Radix's. */
export function PopoverContent({ motion, className, ref, ...props }: PopoverContentProps) {
	const { ref: motionRef, ...motionProps } = motion?.contentProps ?? {}
	// Both the motion and the caller get the element.
	const merged = useCallback(
		(element: HTMLDivElement | null) => {
			assign(motionRef, element)
			assign(ref, element)
		},
		[motionRef, ref],
	)
	return (
		<RadixPopover.Portal>
			<RadixPopover.Content
				{...motionProps}
				ref={merged}
				className={cx('margin-popover', popover, className)}
				{...props}
			/>
		</RadixPopover.Portal>
	)
}
