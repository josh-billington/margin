/** WCAG 2 relative luminance and contrast, for the colour tests. Channels run 0–1. */
export type Rgba = [number, number, number, number]

/** A `#rgb`, `#rrggbb`, `rgb()` or `rgba()` colour. */
export function parse(color: string): Rgba {
	if (color.startsWith('#')) {
		const digits = color.slice(1)
		const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits
		const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255)
		return [r!, g!, b!, 1]
	}
	const match = /^rgba?\(([^)]+)\)$/.exec(color)
	if (!match) throw new Error(`Not a colour: ${color}`)
	const [r, g, b, a = '1'] = match[1]!.split(',').map((part) => part.trim())
	return [Number(r) / 255, Number(g) / 255, Number(b) / 255, Number(a)]
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
export const luminance = ([r, g, b]: Rgba) =>
	0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
export function contrast(text: Rgba | string, background: Rgba | string) {
	const [hi, lo] = [luminance(rgba(text)), luminance(rgba(background))].sort((x, y) => y - x) as [
		number,
		number,
	]
	return (hi + 0.05) / (lo + 0.05)
}

const rgba = (color: Rgba | string) => (typeof color === 'string' ? parse(color) : color)
