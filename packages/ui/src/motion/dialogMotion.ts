import { useState } from 'react'

/** How a dialog appears or leaves: `instant` skips its scale and its overlay's fade. */
export type DialogMotion = 'instant' | 'animated'

let handingOff = false
let lastInput: 'keyboard' | 'pointer' = 'pointer'

export function noteInput(input: 'keyboard' | 'pointer') {
	lastInput = input
}

export function handOff(run: () => void) {
	handingOff = true
	requestAnimationFrame(() => {
		handingOff = false
	})
	run()
}

/** How something opening or closing now should move; `keyboard` is the motion when the keyboard did it. */
export const motionNow = (keyboard: DialogMotion): DialogMotion =>
	handingOff || (keyboard === 'instant' && lastInput === 'keyboard') ? 'instant' : 'animated'

export function useDialogMotion({
	open,
	keyboard,
}: {
	open: boolean
	keyboard: DialogMotion
}): DialogMotion {
	const [latched, setLatched] = useState(() => ({ open, motion: motionNow(keyboard) }))
	if (latched.open === open) return latched.motion
	const next = { open, motion: motionNow(keyboard) }
	setLatched(next)
	return next.motion
}
