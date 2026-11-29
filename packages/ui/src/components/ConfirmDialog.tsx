import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'
import { useDialogMotion } from '../motion/dialogMotion'
import { Button } from './Button'

export interface ConfirmDialogProps {
	open: boolean
	/** Called with false on Cancel, Escape or a click outside. */
	onOpenChange: (open: boolean) => void
	title: ReactNode
	description: ReactNode
	confirmLabel: string
	cancelLabel?: string
	onConfirm: () => void
	/** A destructive action gets the danger button. */
	danger?: boolean
}

/** A question that needs an answer before anything else: Cancel, or the action it names. */
export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	cancelLabel = 'Cancel',
	onConfirm,
	danger = false,
}: ConfirmDialogProps) {
	const motion = useDialogMotion({ open, keyboard: 'animated' })
	return (
		<AlertDialog.Root open={open} onOpenChange={onOpenChange}>
			<AlertDialog.Portal>
				<AlertDialog.Overlay className="dialog-overlay" data-motion={motion} />
				<AlertDialog.Content className="dialog-panel" data-motion={motion}>
					<AlertDialog.Title>{title}</AlertDialog.Title>
					<AlertDialog.Description>{description}</AlertDialog.Description>
					<div className="dialog-actions">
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
