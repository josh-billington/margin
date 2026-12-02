export const LENS_RIM = 10
export const LENS_SHIFT = 9

export function lensField(width: number, height: number, radius: number, scale: number) {
	const columns = Math.max(1, Math.round(width * scale))
	const rows = Math.max(1, Math.round(height * scale))
	const data = new Uint8ClampedArray(columns * rows * 4)
	const halfWidth = width / 2
	const halfHeight = height / 2
	const corner = Math.min(radius, halfWidth, halfHeight)
	const band = Math.min(LENS_RIM, corner || LENS_RIM)
	for (let row = 0; row < rows; row++) {
		const y = (row + 0.5) / scale - halfHeight
		for (let column = 0; column < columns; column++) {
			const x = (column + 0.5) / scale - halfWidth
			const qx = Math.abs(x) - (halfWidth - corner)
			const qy = Math.abs(y) - (halfHeight - corner)
			let depth: number
			let nx = 0
			let ny = 0
			if (qx > 0 && qy > 0) {
				const length = Math.hypot(qx, qy)
				depth = corner - length
				nx = (qx / length) * Math.sign(x)
				ny = (qy / length) * Math.sign(y)
			} else if (qx > qy) {
				depth = halfWidth - Math.abs(x)
				nx = Math.sign(x)
			} else {
				depth = halfHeight - Math.abs(y)
				ny = Math.sign(y)
			}
			const t = depth >= 0 && depth < band ? 1 - depth / band : 0
			const offset = 0.5 * t * t
			const index = (row * columns + column) * 4
			data[index] = Math.round((0.5 - nx * offset) * 255)
			data[index + 1] = Math.round((0.5 - ny * offset) * 255)
			data[index + 2] = 128
			data[index + 3] = 255
		}
	}
	return { columns, rows, data }
}
