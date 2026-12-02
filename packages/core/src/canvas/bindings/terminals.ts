export interface Point {
	x: number
	y: number
}
export interface Box extends Point {
	w: number
	h: number
}

export const WORD_GAP = 5
export const HEAD_LENGTH = 14
const HEAD_HALF_ANGLE = Math.PI / 6
const WING_MARGIN = 2
export const EMPTY_ABOVE_CAPS = 0.2

export function inkBox(box: Box): Box {
	const inset = box.h * EMPTY_ABOVE_CAPS
	return { ...box, y: box.y + inset, h: box.h - inset }
}

/** tldraw's default bend; the sign is chosen at creation, the magnitude kept. */
export const DEFAULT_BEND = 28

/** tldraw's arc middle: chord midpoint pushed along `per(u)` by `-bend` (curved-arrow.mjs). */
export function arcMiddle(start: Point, end: Point, bend: number): Point | undefined {
	const dx = end.x - start.x,
		dy = end.y - start.y,
		length = Math.hypot(dx, dy)
	if (!length || !bend) return undefined
	const per = { x: dy / length, y: -dx / length }
	return { x: (start.x + end.x) / 2 - per.x * bend, y: (start.y + end.y) / 2 - per.y * bend }
}

export function approach(at: Point, other: Point, middle?: Point): Point {
	const a = { x: other.x - at.x, y: other.y - at.y }
	if (!middle) return a
	const m = { x: middle.x - at.x, y: middle.y - at.y },
		length = Math.hypot(m.x, m.y)
	if (!length) return a
	const ux = m.x / length,
		uy = m.y / length,
		d = a.x * ux + a.y * uy
	return { x: 2 * d * ux - a.x, y: 2 * d * uy - a.y }
}

export function clearance(direction: Point, above: boolean, gap: number, headLength: number) {
	const length = Math.hypot(direction.x, direction.y)
	if (!headLength || !length) return gap
	const toward = (above ? direction.y : -direction.y) / length
	const wing =
		headLength *
		(toward * Math.cos(HEAD_HALF_ANGLE) +
			Math.abs(direction.x / length) * Math.sin(HEAD_HALF_ANGLE))
	return Math.max(gap, wing + WING_MARGIN)
}

export function wordTerminal(box: Box, direction: Point, gap: number, headLength = 0): Point {
	const above = direction.y <= 0,
		out = clearance(direction, above, gap, headLength),
		reach = box.h / 2 + out,
		cx = box.x + box.w / 2,
		slope = direction.y ? direction.x / Math.abs(direction.y) : Math.sign(direction.x) * Infinity,
		dx = Math.max(-box.w / 2, Math.min(box.w / 2, slope * reach))
	return { x: cx + (Number.isFinite(dx) ? dx : 0), y: above ? box.y - out : box.y + box.h + out }
}

export function outwardBend(start: Point, end: Point, centre: Point, magnitude: number) {
	const dx = end.x - start.x,
		dy = end.y - start.y
	const ox = (start.x + end.x) / 2 - centre.x,
		oy = (start.y + end.y) / 2 - centre.y || (ox ? 0 : -1)
	const side = dy * ox - dx * oy
	return side > 0 ? -magnitude : magnitude
}
