export interface GesturePoint {
	pointerId: number
	x: number
	y: number
}

export function createLongPress({
	delay,
	slop,
	onLongPress,
	onPressStart,
	onPressEnd,
}: {
	delay: number
	slop: number
	onLongPress: (point: GesturePoint) => void
	onPressStart?: (point: GesturePoint) => void
	onPressEnd?: () => void
}) {
	let pending: (GesturePoint & { timer: ReturnType<typeof setTimeout> }) | null = null
	let firedFor: number | null = null
	let pressing = false
	const end = () => {
		if (!pressing) return
		pressing = false
		onPressEnd?.()
	}
	const cancel = () => {
		if (pending) clearTimeout(pending.timer)
		pending = null
		end()
	}
	return {
		down(point: GesturePoint) {
			if (pending) return cancel()
			end()
			firedFor = null
			const timer = setTimeout(() => {
				pending = null
				firedFor = point.pointerId
				onLongPress(point)
			}, delay)
			pending = { ...point, timer }
			pressing = true
			onPressStart?.(point)
		},
		move(point: GesturePoint) {
			if (pending?.pointerId !== point.pointerId) return
			if (Math.hypot(point.x - pending.x, point.y - pending.y) > slop) cancel()
		},
		up(pointerId: number) {
			if (pending?.pointerId === pointerId) cancel()
			const fired = firedFor === pointerId
			firedFor = null
			if (fired) end()
			return fired
		},
		cancel,
	}
}

export function createDoubleTap({
	onDoubleTap,
	interval = 450,
	slop = 24,
}: {
	onDoubleTap: () => void
	interval?: number
	slop?: number
}) {
	let last: { time: number; x: number; y: number } | null = null
	return (event: { pointerType: string; timeStamp: number; clientX: number; clientY: number }) => {
		if (event.pointerType === 'mouse') return
		const tap = { time: event.timeStamp, x: event.clientX, y: event.clientY }
		if (
			last &&
			tap.time - last.time <= interval &&
			Math.hypot(tap.x - last.x, tap.y - last.y) <= slop
		) {
			last = null
			onDoubleTap()
		} else last = tap
	}
}
