import type { HTMLAttributes } from 'react'
import { cx } from './cx'
import { visuallyHidden } from './VisuallyHidden.css'

/** Text for assistive tech only: read out, never drawn. */
export function VisuallyHidden({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
	return <span className={cx('visually-hidden', visuallyHidden, className)} {...props} />
}
