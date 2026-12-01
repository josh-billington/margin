import type { ComponentProps } from 'react'

export interface SelectProps extends ComponentProps<'select'> {
	/** Leave off the `field` class, for a select whose look lives with its feature. */
	bare?: boolean
}

/** A pop-up button over the native `<select>`, with the app's chevron. Children are `<option>`s. */
export function Select({ bare = false, className, ...props }: SelectProps) {
	const own = bare ? '' : 'field'
	return (
		<select className={own && className ? `${own} ${className}` : own || className} {...props} />
	)
}
