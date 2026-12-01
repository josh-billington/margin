import type { InputHTMLAttributes, ReactNode } from 'react'
import { checkRow } from './CheckRow.css'
import { cx } from './cx'

export interface CheckRowProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
	label: ReactNode
	/** A muted line under the label, such as why the box is unavailable. */
	description?: ReactNode
}

/** A checkbox with its label (and an optional note) beside it; the whole row toggles it. */
export function CheckRow({ label, description, className, ...props }: CheckRowProps) {
	return (
		<label className={cx('check-row', checkRow, className)}>
			<input type="checkbox" {...props} />
			<span>
				{label}
				{description && <small>{description}</small>}
			</span>
		</label>
	)
}
