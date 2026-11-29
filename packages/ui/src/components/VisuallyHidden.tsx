import type { HTMLAttributes } from 'react'

/** Text for assistive tech only: read out, never drawn. */
export function VisuallyHidden({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
	return (
		<span className={className ? `visually-hidden ${className}` : 'visually-hidden'} {...props} />
	)
}
