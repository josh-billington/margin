import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { spinner } from './Spinner.css'

export interface SpinnerProps {
	/** Announced to assistive tech as a status. Pass `null` for a silent spinner, where the
	 * surrounding list already says it's loading. */
	label?: string | null
	/** Milliseconds before it shows, so fast local reads never flash it. */
	delay?: number
}

/** An indeterminate spinner that appears only once work has taken longer than `delay`. */
export function Spinner({ label = 'Loading', delay = 200 }: SpinnerProps) {
	const [shown, setShown] = useState(delay <= 0)
	useEffect(() => {
		if (delay <= 0) return
		const timer = setTimeout(() => setShown(true), delay)
		return () => clearTimeout(timer)
	}, [delay])
	return (
		<span
			className={`spinner ${spinner}`}
			{...(label !== null ? { role: 'status', 'aria-label': label } : {})}
		>
			{shown && <Icon name="loader-circle" size="md" aria-hidden />}
		</span>
	)
}
