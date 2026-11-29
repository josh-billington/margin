import { colorChoices } from './ColorChoices.css'

const colorName = (color: string) => color.charAt(0).toUpperCase() + color.slice(1)

export interface ColorChoicesProps<C extends string> {
	/** The colours on offer, in order; each is drawn from the token of the same name (`--sky`). */
	colors: readonly C[]
	value: C | null
	onChange: (color: C) => void
	/** The group's name, unless a surrounding labelled group names it. */
	label?: string
	/** An ink swatch before the colours, for shapes that can be drawn in the pen colour. */
	ink?: { pressed: boolean; onClick: () => void }
}

/** A row of colour swatches, one pressed. */
export function ColorChoices<C extends string>({
	colors,
	value,
	onChange,
	label,
	ink,
}: ColorChoicesProps<C>) {
	return (
		<div
			className={`color-choices ${colorChoices}`}
			{...(label !== undefined ? { role: 'group', 'aria-label': label } : {})}
		>
			{ink && (
				<button
					type="button"
					aria-label="Ink"
					aria-pressed={ink.pressed}
					style={{ background: 'var(--pen)' }}
					onClick={ink.onClick}
				/>
			)}
			{colors.map((color) => (
				<button
					key={color}
					type="button"
					aria-label={colorName(color)}
					aria-pressed={value === color}
					style={{ background: `var(--${color})` }}
					onClick={() => onChange(color)}
				/>
			))}
		</div>
	)
}
