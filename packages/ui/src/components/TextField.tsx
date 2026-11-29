import type { ComponentProps } from 'react'
import { cx } from './cx'
import { field } from './TextField.css'

export interface TextFieldProps extends ComponentProps<'input'> {
	/** Leave off the `field` class, for an input whose look lives with its feature. */
	bare?: boolean
}

/** A single-line text field. Give it a name: a `<label>` around it, `aria-label` or `aria-labelledby`. */
export function TextField({ bare = false, className, ...props }: TextFieldProps) {
	return <input className={cx(!bare && `field ${field}`, className) || undefined} {...props} />
}
