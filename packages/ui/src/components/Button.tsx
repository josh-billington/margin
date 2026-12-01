import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'plain' | 'primary' | 'danger' | 'text' | 'row'

const classes: Record<ButtonVariant, string> = {
	plain: 'button',
	primary: 'button button-primary',
	danger: 'button button-danger',
	text: 'text-button',
	row: 'row-button',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	/** `plain` a filled push button, `primary` the default action, `danger` a destructive one,
	 * `text` an accent-coloured link-like button, `row` a full-width list row. */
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
			className={className ? `${classes[variant]} ${className}` : classes[variant]}
			{...props}
		/>
	)
}
