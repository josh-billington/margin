import { useEffect, useState } from 'react'

export function useLingering(active: boolean, delay = 200): boolean {
	const [lingering, setLingering] = useState(false)
	useEffect(() => {
		if (!active) return setLingering(false)
		const timer = setTimeout(() => setLingering(true), delay)
		return () => clearTimeout(timer)
	}, [active, delay])
	return active && lingering
}
