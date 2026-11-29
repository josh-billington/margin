import type { SelectHTMLAttributes } from 'react'

/** A pop-up button over the native `<select>`, with the app's chevron. Children are `<option>`s. */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
	return <select className={className ? `field ${className}` : 'field'} {...props} />
}
