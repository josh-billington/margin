import type { Editor } from 'tldraw'
import { CAMERA_MS } from './camera'
import type { Camera } from './camera'

export const SPRING_RESPONSE = 0.4
const OMEGA = (2 * Math.PI) / SPRING_RESPONSE

export type Viewport = readonly number[]
export interface Axis {
	at: number
	velocity: number
}
export type Motion =
	| { kind: 'ease'; from: Viewport; to: Viewport; elapsed: number; duration: number }
	| { kind: 'spring'; axes: readonly Axis[]; to: Viewport }

export const easeMotion = (from: Viewport, to: Viewport, duration = CAMERA_MS): Motion => ({
	kind: 'ease',
	from,
	to,
	elapsed: 0,
	duration,
})

export function axesOf(motion: Motion): Axis[] {
	if (motion.kind === 'spring') return [...motion.axes]
	const p = Math.min(1, motion.elapsed / motion.duration)
	return motion.from.map((from, i) => {
		const distance = (motion.to[i] ?? from) - from
		return {
			at: from + distance * (1 - (1 - p) ** 3),
			velocity: (distance * 3 * (1 - p) ** 2) / (motion.duration / 1000),
		}
	})
}

export const retarget = (motion: Motion, to: Viewport): Motion => ({
	kind: 'spring',
	axes: axesOf(motion),
	to,
})

export function advance(motion: Motion, ms: number): Motion {
	if (motion.kind === 'ease')
		return { ...motion, elapsed: Math.min(motion.duration, motion.elapsed + ms) }
	const t = ms / 1000,
		decay = Math.exp(-OMEGA * t)
	return {
		...motion,
		axes: motion.axes.map(({ at, velocity }, i) => {
			const to = motion.to[i] ?? at
			const d = at - to,
				b = velocity + OMEGA * d
			return { at: to + (d + b * t) * decay, velocity: (velocity - OMEGA * b * t) * decay }
		}),
	}
}

export function settled(motion: Motion, screenPerPage: number) {
	if (motion.kind === 'ease') return motion.elapsed >= motion.duration
	return motion.axes.every(
		({ at, velocity }, i) =>
			Math.abs(at - (motion.to[i] ?? at)) * screenPerPage < 0.25 &&
			Math.abs(velocity) * screenPerPage < 10,
	)
}

const running = new WeakMap<Editor, { motion: Motion; stop: () => void }>()

const viewportWidth = (editor: Editor) => editor.getViewportScreenBounds().w
function currentViewport(editor: Editor): Viewport {
	const bounds = editor.getViewportPageBounds()
	return [bounds.minX, bounds.minY, bounds.w]
}

export function animateCamera(editor: Editor, camera: Camera) {
	const to: Viewport = [-camera.x, -camera.y, viewportWidth(editor) / camera.z]
	const live = running.get(editor)
	live?.stop()
	const entry = {
		motion: live ? retarget(live.motion, to) : easeMotion(currentViewport(editor), to),
		stop: () => {},
	}
	let applying = false
	const apply = (viewport: Viewport) => {
		const [left = 0, top = 0, width = 1] = viewport
		applying = true
		try {
			editor.setCamera({ x: -left, y: -top, z: viewportWidth(editor) / width }, { immediate: true })
		} finally {
			applying = false
		}
	}
	const tick = (ms: number) => {
		entry.motion = advance(entry.motion, ms)
		if (settled(entry.motion, editor.getZoomLevel())) {
			entry.stop()
			apply(to)
		} else apply(axesOf(entry.motion).map((axis) => axis.at))
	}
	const interrupted = () => {
		if (!applying) entry.stop()
	}
	entry.stop = () => {
		editor.off('tick', tick)
		editor.off('stop-camera-animation', interrupted)
		if (running.get(editor) === entry) running.delete(editor)
	}
	editor.stopCameraAnimation()
	editor.on('tick', tick)
	editor.on('stop-camera-animation', interrupted)
	running.set(editor, entry)
}

export function stopCamera(editor: Editor) {
	running.get(editor)?.stop()
}
