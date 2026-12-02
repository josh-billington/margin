import { expect, it } from 'vitest'
import { studyFileName, studyIdOf } from './library'

it('names study files after their ID', () => {
	const id = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
	expect(studyFileName(id)).toBe(`${id}.study.json`)
	expect(studyIdOf(studyFileName(id))).toBe(id)
	expect(studyIdOf('library.json')).toBeUndefined()
})
