import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useDialogMotion } from '../motion/dialogMotion'
import { Button } from './Button'
import { cx } from './cx'
import { dialogActions, dialogOverlay, dialogPanel } from './Dialog.css'

export interface ConfirmDialogProps {
	/** Leave out, with a `trigger`, to let the dialog keep its own open state. */
	open?: boolean
	/**
	 * Called with false on Cancel, Escape, or after the confirm button runs (it closes the dialog
	 * too). Clicks outside are ignored.
	 */
	onOpenChange?: (open: boolean) => void
	/** The control that opens it, such as a delete button; wrapped with `asChild`. */
	trigger?: ReactNode
	title: ReactNode
	description: ReactNode
	/** Choices drawn between the description and the buttons. */
	children?: ReactNode
	confirmLabel: string
	cancelLabel?: string
	onConfirm: () => void
	/** A destructive action gets the danger button. */
	danger?: boolean
}

/** A question that needs an answer before anything else: Cancel, or the action it names. */
export function ConfirmDialog({
	open: openProp,
	onOpenChange,
	trigger,
	title,
	description,
	children,
	confirmLabel,
	cancelLabel = 'Cancel',
	onConfirm,
	danger = false,
}: ConfirmDialogProps) {
	const [openState, setOpenState] = useState(false)
	const open = openProp ?? openState
	const changeOpen = (next: boolean) => {
		if (openProp === undefined) setOpenState(next)
		onOpenChange?.(next)
	}
	const motion = useDialogMotion({ open, keyboard: 'animated' })
	return (
		<AlertDialog.Root open={open} onOpenChange={changeOpen}>
			{trigger !== undefined && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
			<AlertDialog.Portal>
				<AlertDialog.Overlay className={cx('dialog-overlay', dialogOverlay)} data-motion={motion} />
				<AlertDialog.Content className={cx('dialog-panel', dialogPanel)} data-motion={motion}>
					<AlertDialog.Title>{title}</AlertDialog.Title>
					<AlertDialog.Description>{description}</AlertDialog.Description>
					{children}
					<div className={cx('dialog-actions', dialogActions)}>
						<AlertDialog.Cancel asChild>
							<Button>{cancelLabel}</Button>
						</AlertDialog.Cancel>
						<AlertDialog.Action asChild>
							<Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
								{confirmLabel}
							</Button>
						</AlertDialog.Action>
					</div>
				</AlertDialog.Content>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	)
}
