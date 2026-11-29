import { useId } from 'react'
import * as RadixSlider from '@radix-ui/react-slider'

export interface SliderProps {
	label: string
	value: number
	format: (value: number) => string
	min: number
	max: number
	step: number
	onChange: (value: number) => void
	onCommit?: (value: number) => void
}

/** The one slider: a label with its value on the right, and a track below. */
export function Slider({ label, value, format, min, max, step, onChange, onCommit }: SliderProps) {
	const id = useId()
	return (
		<div className="slider-field">
			<div className="slider-label">
				<span id={id}>{label}</span>
				<output aria-hidden="true">{format(value)}</output>
			</div>
			<RadixSlider.Root
				className="slider-root"
				min={min}
				max={max}
				step={step}
				value={[value]}
				onValueChange={([next]) => next !== undefined && onChange(next)}
				onValueCommit={([next]) => next !== undefined && onCommit?.(next)}
			>
				<RadixSlider.Track className="slider-track">
					<RadixSlider.Range className="slider-range" />
				</RadixSlider.Track>
				<RadixSlider.Thumb
					className="slider-thumb"
					aria-labelledby={id}
					aria-valuetext={format(value)}
				/>
			</RadixSlider.Root>
		</div>
	)
}
