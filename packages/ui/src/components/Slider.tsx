import { useId } from 'react'
import * as RadixSlider from '@radix-ui/react-slider'
import * as styles from './Slider.css'

export interface SliderProps {
	label: string
	value: number
	format: (value: number) => string
	min: number
	max: number
	step: number
	onChange: (value: number) => void
	onCommit?: (value: number) => void
	disabled?: boolean
}

/** The one slider: a label with its value on the right, and a track below. */
export function Slider({
	label,
	value,
	format,
	min,
	max,
	step,
	onChange,
	onCommit,
	disabled,
}: SliderProps) {
	const id = useId()
	return (
		<div className={styles.field}>
			<div className={styles.label}>
				<span id={id}>{label}</span>
				<output aria-hidden="true">{format(value)}</output>
			</div>
			<RadixSlider.Root
				className={styles.root}
				min={min}
				max={max}
				step={step}
				disabled={disabled}
				value={[value]}
				onValueChange={([next]) => next !== undefined && onChange(next)}
				onValueCommit={([next]) => next !== undefined && onCommit?.(next)}
			>
				<RadixSlider.Track className={styles.track}>
					<RadixSlider.Range className={styles.range} />
				</RadixSlider.Track>
				<RadixSlider.Thumb
					className={styles.thumb}
					aria-labelledby={id}
					aria-valuetext={format(value)}
				/>
			</RadixSlider.Root>
		</div>
	)
}
