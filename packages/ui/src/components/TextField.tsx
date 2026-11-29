import type { InputHTMLAttributes } from 'react'

/** A single-line text field. Give it a name: a `<label>` around it, `aria-label` or `aria-labelledby`. */
export function TextField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
	return <input className={className ? `field ${className}` : 'field'} {...props} />
}
