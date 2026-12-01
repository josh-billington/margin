import type { ComponentProps } from 'react'
import { cx } from './cx'
import { field } from './TextField.css'

export interface SelectProps extends ComponentProps<'select'> {
	/** Leave off the `field` class, for a select whose look lives with its feature. */
	bare?: boolean
}

/** A pop-up button over the native `<select>`, with the app's chevron. Children are `<option>`s. */
export function Select({ bare = false, className, ...props }: SelectProps) {
	return <select className={cx(!bare && `field ${field}`, className) || undefined} {...props} />
}
