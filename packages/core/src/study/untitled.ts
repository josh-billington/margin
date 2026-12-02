const UNTITLED = 'Untitled study'

export function untitledTitle(existing: readonly string[]) {
	const taken = new Set(existing.map((title) => title.trim().toLocaleLowerCase()))
	if (!taken.has(UNTITLED.toLocaleLowerCase())) return UNTITLED
	for (let n = 2; ; n++) {
		const title = `${UNTITLED} ${n}`
		if (!taken.has(title.toLocaleLowerCase())) return title
	}
}
