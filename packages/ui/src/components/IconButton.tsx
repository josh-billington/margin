import type { ComponentProps } from 'react'
import { button } from './Button.css'
import { cx } from './cx'
import { Tooltip } from './Tooltip'

export interface IconButtonProps extends ComponentProps<'button'> {
	/** Accessible name; also the tooltip unless `tip` is given. */
	label: string
	/** A shorter tooltip when the name carries context ("Rename" for "Rename Psalm study"). */
	tip?: string
	shortcut?: string
	/** The small sidebar-row size instead of the 26px toolbar size. */
	row?: boolean
}

/** A glyph button with a tooltip naming it (and its shortcut). Needs a Tooltip.Provider above it. */
export function IconButton({
	label,
	tip,
	shortcut,
	row = false,
	children,
	className,
	...props
}: IconButtonProps) {
	return (
		<Tooltip content={tip ?? label} shortcut={shortcut}>
			<button
				type="button"
				className={cx(
					row ? 'row-icon-button' : 'icon-button',
					button({ variant: row ? 'row-icon' : 'icon' }),
					className,
				)}
				aria-label={label}
				// Keep keyboard focus on the canvas so Space-to-pan and tool keys keep working.
				onMouseDown={(e) => e.preventDefault()}
				{...props}
			>
				{children}
			</button>
		</Tooltip>
	)
}
