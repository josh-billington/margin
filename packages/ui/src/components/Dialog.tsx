import * as RadixDialog from '@radix-ui/react-dialog'
import type { ReactNode, Ref } from 'react'
import { useDialogMotion } from '../motion/dialogMotion'
import type { DialogMotion } from '../motion/dialogMotion'
import { commandDialog, dialogActions, dialogOverlay, dialogPanel } from './Dialog.css'
import { cx } from './cx'
import { visuallyHidden } from './VisuallyHidden.css'

const surfaces = {
	panel: cx('dialog-panel', dialogPanel),
	command: cx('command-dialog', commandDialog),
} as const

const classes = (...names: (string | false | undefined)[]) =>
	names.filter(Boolean).join(' ') || undefined

export interface DialogProps extends Omit<RadixDialog.DialogContentProps, 'title'> {
	ref?: Ref<HTMLDivElement>
	open: boolean
	onOpenChange: (open: boolean) => void
	/** `panel` the plain sheet, `command` the wider search surface of the command palette. */
	surface?: keyof typeof surfaces
	title: ReactNode
	/** Read out but not drawn, when the panel's own heading says it (the command palette). */
	titleHidden?: boolean
	/** Extra props for the title, such as its `className` or `id`. */
	titleProps?: Omit<RadixDialog.DialogTitleProps, 'children'>
	/** Drawn under the title. To put it elsewhere, leave it out and place a DialogDescription. */
	description?: ReactNode
	descriptionHidden?: boolean
	/** Extra props for the description, such as its `className` or `id`. */
	descriptionProps?: Omit<RadixDialog.DialogDescriptionProps, 'children'>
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
	surface = 'panel',
	title,
	titleHidden = false,
	titleProps,
	description,
	descriptionHidden = false,
	descriptionProps,
	keyboard = 'animated',
	className,
	children,
	...content
}: DialogProps) {
	const motion = useDialogMotion({ open, keyboard })
	return (
		<RadixDialog.Root open={open} onOpenChange={onOpenChange}>
			<RadixDialog.Portal>
				<RadixDialog.Overlay className={cx('dialog-overlay', dialogOverlay)} data-motion={motion} />
				<RadixDialog.Content
					className={classes(surfaces[surface], className)}
					data-motion={motion}
					// A title or description with its own id is still what the panel is named by.
					{...(titleProps?.id ? { 'aria-labelledby': titleProps.id } : {})}
					{...(descriptionProps?.id ? { 'aria-describedby': descriptionProps.id } : {})}
					{...content}
				>
					<RadixDialog.Title
						{...titleProps}
						className={classes(
							titleHidden && `visually-hidden ${visuallyHidden}`,
							titleProps?.className,
						)}
					>
						{title}
					</RadixDialog.Title>
					{description !== undefined && (
						<RadixDialog.Description
							{...descriptionProps}
							className={classes(
								descriptionHidden && `visually-hidden ${visuallyHidden}`,
								descriptionProps?.className,
							)}
						>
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
	return <div className={cx('dialog-actions', dialogActions)}>{children}</div>
}

/** Closes the dialog it sits in; wrap a Button with `asChild`. */
export const DialogClose = RadixDialog.Close

/** A description placed among a Dialog's children, when `description` is left out; Radix links it. */
export const DialogDescription = RadixDialog.Description
