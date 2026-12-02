/** tldraw's cursor colours (it doesn't export them), in its order: neighbours are close in hue. */
const cursorColors = [
	'#FF802B',
	'#EC5E41',
	'#F2555A',
	'#F04F88',
	'#E34BA9',
	'#BD54C6',
	'#9D5BD2',
	'#7B66DC',
	'#02B1CC',
	'#11B3A3',
	'#39B178',
	'#55B467',
]

/**
 * A cursor colour for someone joining a room where `taken` are in use: the one furthest along the
 * list from every colour there, so people differ by more than a shade. Ties fall to chance.
 */
export function pickColor(taken: Iterable<string>) {
	const used = new Set<number>()
	for (const color of taken) {
		const index = cursorColors.indexOf(color.toUpperCase())
		if (index >= 0) used.add(index)
	}
	const count = cursorColors.length
	const distance = (index: number) =>
		Math.min(
			count,
			...[...used].map((other) =>
				Math.min(Math.abs(index - other), count - Math.abs(index - other)),
			),
		)
	const best = Math.max(...cursorColors.map((_, index) => distance(index)))
	const choices = cursorColors.filter((_, index) => distance(index) === best)
	return choices[Math.floor(Math.random() * choices.length)]
}
