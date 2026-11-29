import { noteInput } from './dialogMotion'

/** Tracks the last input device on <html data-input> so keyboard-driven surfaces can skip motion. */
export function trackInputModality() {
	const set = (value: 'keyboard' | 'pointer') => () => {
		document.documentElement.dataset.input = value
		noteInput(value)
	}
	const onKey = set('keyboard'),
		onPointer = set('pointer')
	window.addEventListener('keydown', onKey, true)
	window.addEventListener('pointerdown', onPointer, true)
	return () => {
		window.removeEventListener('keydown', onKey, true)
		window.removeEventListener('pointerdown', onPointer, true)
	}
}
