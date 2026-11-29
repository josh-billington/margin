import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { cx } from './cx'
import { segmented } from './Segmented.css'

export interface SegmentedOption<V extends string> {
	value: V
	label: string
	/** A fuller name than the visible label ("Note size small" for "Small"). */
	ariaLabel?: string
}

export interface SegmentedProps<V extends string> {
	options: readonly SegmentedOption<V>[]
	value: V
	onChange: (value: V) => void
	/** The group's name, unless a surrounding labelled group names it. */
	label?: string
	className?: string
}

/** A segmented control: one choice of a few, like NSSegmentedControl. Arrow keys move the choice. */
export function Segmented<V extends string>({
	options,
	value,
	onChange,
	label,
	className,
}: SegmentedProps<V>) {
	return (
		<ToggleGroup.Root
			type="single"
			className={cx('segmented', segmented, className)}
			aria-label={label}
			value={value}
			// Radix reports '' when the chosen segment is pressed again; a segmented control keeps it.
			onValueChange={(next) => {
				const option = options.find((o) => o.value === next)
				if (option) onChange(option.value)
			}}
		>
			{options.map((option) => (
				<ToggleGroup.Item key={option.value} value={option.value} aria-label={option.ariaLabel}>
					{option.label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	)
}
