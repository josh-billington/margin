import type { ComponentProps } from 'react'
import { button, type ButtonVariant } from './Button.css'
import { cx } from './cx'

export type { ButtonVariant }

/** The class names each look has always had, which the app's CSS and the e2e tests select on. */
const classes: Record<ButtonVariant, string> = {
	plain: 'button',
	primary: 'button button-primary',
	danger: 'button button-danger',
	text: 'text-button',
	row: 'row-button',
	'popover-row': 'popover-row',
	'popover-action': 'popover-action',
	menu: 'menu-button',
	bare: '',
	icon: 'icon-button',
	'row-icon': 'row-icon-button',
}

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
			// `bare` stays classless unless given one, as a raw button is.
			className={
				cx(classes[variant], variant !== 'bare' && button({ variant }), className) || undefined
			}
			{...props}
		/>
	)
}
