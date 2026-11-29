import * as RadixDialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { useDialogMotion } from '../motion/dialogMotion'
import type { DialogMotion } from '../motion/dialogMotion'

export interface DialogProps extends Omit<RadixDialog.DialogContentProps, 'title'> {
	open: boolean
	onOpenChange: (open: boolean) => void
	title: ReactNode
	/** Read out but not drawn, when the panel's own heading says it (the command palette). */
	titleHidden?: boolean
	description?: ReactNode
	descriptionHidden?: boolean
	/** The motion when the keyboard opens or closes it: `instant` for panels used constantly. */
	keyboard?: DialogMotion
}

/**
 * A modal panel over a dimmed canvas: overlay, panel, title and description, with the app's open
 * and close motion. Other props go to the panel (Radix Dialog.Content).
 */
export function Dialog({
	open,
	onOpenChange,
	title,
	titleHidden = false,
	description,
	descriptionHidden = false,
	keyboard = 'animated',
	className,
	children,
	...content
}: DialogProps) {
	const motion = useDialogMotion({ open, keyboard })
	return (
		<RadixDialog.Root open={open} onOpenChange={onOpenChange}>
			<RadixDialog.Portal>
				<RadixDialog.Overlay className="dialog-overlay" data-motion={motion} />
				<RadixDialog.Content
					className={className ? `dialog-panel ${className}` : 'dialog-panel'}
					data-motion={motion}
					// Without a description Radix warns unless told there is none.
					{...(description === undefined ? { 'aria-describedby': undefined } : {})}
					{...content}
				>
					<RadixDialog.Title className={titleHidden ? 'visually-hidden' : undefined}>
						{title}
					</RadixDialog.Title>
					{description !== undefined && (
						<RadixDialog.Description className={descriptionHidden ? 'visually-hidden' : undefined}>
							{description}
						</RadixDialog.Description>
					)}
					{children}
				</RadixDialog.Content>
			</RadixDialog.Portal>
		</RadixDialog.Root>
	)
}

/** The row of buttons at the foot of a dialog, the default action last. */
export function DialogActions({ children }: { children: ReactNode }) {
	return <div className="dialog-actions">{children}</div>
}

/** Closes the dialog it sits in; wrap a Button with `asChild`. */
export const DialogClose = RadixDialog.Close
