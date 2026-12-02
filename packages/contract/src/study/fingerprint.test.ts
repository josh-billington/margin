import { expect, it } from 'vitest'
import { fingerprint, studyFingerprint } from './fingerprint'

it('fingerprints text deterministically', () => {
	expect(fingerprint('margin')).toBe(fingerprint('margin'))
	expect(fingerprint('margin')).toMatch(/^[0-9a-f]{16}$/)
	expect(fingerprint('margin')).not.toBe(fingerprint('margiN'))
	expect(fingerprint('')).not.toBe(fingerprint(' '))
})

it('fingerprints a study as its serialized form', () => {
	const study = { id: 'a', revision: 2 }
	expect(studyFingerprint(study)).toBe(fingerprint(JSON.stringify(study)))
})
