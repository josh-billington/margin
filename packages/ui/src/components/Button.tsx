import type { ComponentProps } from 'react'

export type ButtonVariant =
	| 'plain'
	| 'primary'
	| 'danger'
	| 'text'
	| 'row'
	| 'popover-row'
	| 'popover-action'
	| 'menu'
	| 'bare'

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
}

export interface ButtonProps extends ComponentProps<'button'> {
	/** `plain` a filled push button, `primary` the default action, `danger` a destructive one,
	 * `text` an accent-coloured link-like button, `row` a full-width list row, `popover-row` a row
	 * in a popover's list, `popover-action` a popover's footer action, `menu` a full-width menu
	 * item. `bare` adds no class of its own, for a one-off whose look lives with its feature
	 * (its `className`, or the container's rules). */
	variant?: ButtonVariant
}

/**
 * A push button. Heights come from the scale's control tokens. It is `type="button"` unless told
 * otherwise, so a form's submit button must pass `type="submit"` (Enter in a field relies on it).
 */
export function Button({ variant = 'plain', className, type = 'button', ...props }: ButtonProps) {
	const own = classes[variant]
	return (
		<button
			type={type}
			className={own && className ? `${own} ${className}` : own || className}
			{...props}
		/>
	)
}
