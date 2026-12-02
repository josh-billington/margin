import { useMemo, useRef } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import type { WordTarget } from '@margin/contract/study/types'
import { wordKey } from '@margin/contract/bible/refs'
import { words } from '../../highlights/ranges'
import { wordFor } from '../../highlights/tagging'
import type { PassageShape } from '../types'

type Props = PassageShape['props']

/** The passage's words in reading order, each word's position, and the highlight on each word. */
export function usePassageWords(text: Props['text'], highlights: Props['highlights']) {
	const indexedWords = useMemo(() => words(text), [text])
	const indices = useMemo(
		() => new Map(indexedWords.map((word, i) => [wordKey(word), i])),
		[indexedWords],
	)
	const highlighted = useMemo(() => {
		const result = new Map<string, Props['highlights'][number]>()
		for (const highlight of highlights) {
			const start = indices.get(wordKey(highlight.start)),
				end = indices.get(wordKey(highlight.end))
			if (start === undefined || end === undefined) continue
			for (const word of indexedWords.slice(start, end + 1)) result.set(wordKey(word), highlight)
		}
		return result
	}, [highlights, indexedWords, indices])
	const position = (target: WordTarget) => indices.get(wordKey(target)) ?? -1
	return { highlighted, position }
}

/** The word element under a point, or the closest one in `root`. */
export function nearestWord(root: Element | null, x: number, y: number) {
	const hit = document.elementFromPoint(x, y)?.closest('[data-word]')
	if (hit && root?.contains(hit)) return hit
	let best: Element | undefined,
		distance = Infinity
	for (const element of root?.querySelectorAll('[data-word]') ?? []) {
		const rect = element.getBoundingClientRect()
		const d = Math.hypot(
			Math.max(rect.left - x, 0, x - rect.right),
			Math.max(rect.top - y, 0, y - rect.bottom),
		)
		if (d < distance) {
			best = element
			distance = d
		}
	}
	return best
}

/**
 * Selects whole words with the arrow keys, extending with Shift, as text selection does but a word
 * at a time. Escape clears a selection made this way.
 */
export function useKeyboardWordSelection(root: RefObject<HTMLElement | null>) {
	const state = useRef<{ anchor: number; focus: number } | null>(null)
	const select = (e: KeyboardEvent) => {
		if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight'))
			return false
		const elements = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-word]') ?? [])
		const selection = window.getSelection()
		if (!elements.length || !selection) return false
		const delta = e.key === 'ArrowRight' ? 1 : -1
		let current = state.current
		if (!current) {
			const a = elements.indexOf(wordFor(selection.anchorNode) as HTMLElement),
				f = elements.indexOf(wordFor(selection.focusNode) as HTMLElement)
			current = a >= 0 && f >= 0 && !selection.isCollapsed ? { anchor: a, focus: f } : null
		}
		const next = current
			? Math.min(elements.length - 1, Math.max(0, current.focus + delta))
			: delta > 0
				? 0
				: elements.length - 1
		const anchor = e.shiftKey && current ? current.anchor : next
		state.current = { anchor, focus: next }
		const a = elements[anchor],
			f = elements[next]
		if (!a || !f) return false
		if (anchor <= next) selection.setBaseAndExtent(a, 0, f, f.childNodes.length)
		else selection.setBaseAndExtent(a, a.childNodes.length, f, 0)
		f.scrollIntoView({ block: 'nearest' })
		return true
	}
	return {
		onKeyDown: (e: KeyboardEvent) => {
			if (e.key === 'Escape' && state.current) {
				state.current = null
				window.getSelection()?.removeAllRanges()
			} else if (select(e)) e.preventDefault()
		},
		reset: () => {
			state.current = null
		},
	}
}
