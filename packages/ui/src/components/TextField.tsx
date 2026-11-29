import type { ComponentProps } from 'react'

/** A single-line text field. Give it a name: a `<label>` around it, `aria-label` or `aria-labelledby`. */
export function TextField({ className, ...props }: ComponentProps<'input'>) {
	return <input className={className ? `field ${className}` : 'field'} {...props} />
}
