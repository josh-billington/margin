/** A fast 64-bit (cyrb53-style) fingerprint of a string. For change detection, not security. */
export function fingerprint(text: string) {
	let h1 = 0xdeadbeef,
		h2 = 0x41c6ce57
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i)
		h1 = Math.imul(h1 ^ code, 2654435761)
		h2 = Math.imul(h2 ^ code, 1597334677)
	}
	h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
	h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
	return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}

/** Fingerprint of a study as the library writes it: the base a save is made against. */
export const studyFingerprint = (study: unknown) => fingerprint(JSON.stringify(study))
