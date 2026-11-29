import type { ComponentProps } from 'react'

export interface TextFieldProps extends ComponentProps<'input'> {
	/** Leave off the `field` class, for an input whose look lives with its feature. */
	bare?: boolean
}

/** A single-line text field. Give it a name: a `<label>` around it, `aria-label` or `aria-labelledby`. */
export function TextField({ bare = false, className, ...props }: TextFieldProps) {
	const own = bare ? '' : 'field'
	return (
		<input className={own && className ? `${own} ${className}` : own || className} {...props} />
	)
}
