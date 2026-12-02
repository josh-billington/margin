import type { ComponentProps } from 'react'
import { button, type ButtonVariant } from './Button.css'
import { cx } from './cx'

export type { ButtonVariant }

export interface ButtonProps extends ComponentProps<'button'> {
	/** `plain` a filled push button, `primary` the default action, `danger` a destructive one,
	 * `text` an accent-coloured link-like button, `row` a full-width list row, `popover-row` a row
	 * in a popover's list, `popover-action` a popover's footer action, `menu` a full-width menu
	 * item, `icon` and `row-icon` a glyph button of IconButton's two sizes without its tooltip.
	 * `bare` has no look of its own, for a one-off whose look lives with its feature (its
	 * `className`, or the container's rules). */
	variant?: ButtonVariant
}

/**
 * A push button. Heights come from the scale's control tokens. It is `type="button"` unless told
 * otherwise, so a form's submit button must pass `type="submit"` (Enter in a field relies on it).
 */
export function Button({ variant = 'plain', className, type = 'button', ...props }: ButtonProps) {
	return (
		<button
			type={type}
			className={cx(variant !== 'bare' && button({ variant }), className) || undefined}
			{...props}
		/>
	)
}
