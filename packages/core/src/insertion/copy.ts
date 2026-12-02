import type { VerseRef } from '@margin/contract/bible/types'
import { formatRange } from './labels'

export interface CopiedWord {
	text: string
	spaceAfter: string
	verse: VerseRef
}

export function formatScriptureCopy(words: readonly CopiedWord[], translationName: string): string {
	if (!words.length) return ''
	const body = words
		.map((word, i) => word.text + (i < words.length - 1 ? word.spaceAfter || ' ' : ''))
		.join('')
		.trim()
	const reference = formatRange({ start: words[0]!.verse, end: words.at(-1)!.verse })
	return `${body}\n${reference}, ${translationName}`
}
