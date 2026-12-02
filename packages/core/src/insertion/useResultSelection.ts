import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import type { SearchPick } from './BibleSearchResults'

type Step = 'select' | 'range' | 'move'

/**
 * The active row and chosen rows of a result list, with the keyboard model of a macOS list:
 * arrows move, Shift extends, Space toggles a mark, Enter adds. Moving past the last loaded row
 * loads the next page and follows into it.
 */
export function useResultSelection({
	count,
	more,
	loadMore,
	resetKey,
	busy,
	input,
	onAdd,
	onPick,
}: {
	count: number
	more: boolean
	loadMore: () => void
	resetKey: unknown
	busy: boolean
	input: RefObject<HTMLInputElement | null>
	onAdd: (only?: number[]) => void
	onPick: () => void
}) {
	const [active, setActive] = useState(0)
	const [selected, setSelected] = useState<ReadonlySet<number>>(new Set([0]))
	const [marking, setMarking] = useState(false)
	const [reveal, setReveal] = useState(0)
	const anchor = useRef(0)
	const follow = useRef<{ to: 'end' | 'next'; from: number; kind: Step }>(null)
	useEffect(() => {
		setActive(0)
		setSelected(new Set([0]))
		setMarking(false)
		anchor.current = 0
		follow.current = null
	}, [resetKey])

	function moveTo(index: number) {
		setActive(index)
		setReveal((count) => count + 1)
	}

	function step(index: number, kind: Step) {
		if (kind === 'move') moveTo(index)
		else pick({ index, kind })
	}
	useEffect(() => {
		const pending = follow.current
		if (!pending || busy) return
		const last = count - 1
		if (pending.to === 'next') {
			if (last <= pending.from) return
			follow.current = null
			return step(pending.from + 1, pending.kind)
		}
		if (last > pending.from) step(last, pending.kind)
		pending.from = last
		if (more) loadMore()
		else follow.current = null
	}, [count])

	function pick({ index, kind }: SearchPick) {
		if (busy || index >= count) return
		onPick()
		moveTo(index)
		if (kind === 'add') return onAdd([index])
		if (kind === 'range') {
			const [first, last] = [Math.min(anchor.current, index), Math.max(anchor.current, index)]
			setMarking(true)
			return setSelected(new Set(Array.from({ length: last - first + 1 }, (_, i) => first + i)))
		}
		anchor.current = index
		if (kind === 'select') {
			setMarking(false)
			return setSelected(new Set([index]))
		}
		const next = new Set(selected)
		if (!marking) next.add(index)
		else if (!next.delete(index)) next.add(index)
		setMarking(true)
		setSelected(next)
	}

	function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (busy || !count) return
		const last = count - 1
		const move: Record<string, number> = {
			ArrowDown: Math.min(last, active + 1),
			ArrowUp: active - 1,
			Home: 0,
			End: last,
		}
		const to = move[event.key]
		follow.current = null
		if (to !== undefined) {
			event.preventDefault()
			if (to < 0) return input.current?.focus()
			const kind = marking && !event.shiftKey ? 'move' : event.shiftKey ? 'range' : 'select'
			const ahead =
				event.key === 'End' ? 'end' : event.key === 'ArrowDown' && active === last ? 'next' : null
			if (ahead && more) {
				follow.current = { to: ahead, from: last, kind }
				loadMore()
			}
			step(to, kind)
		} else if (event.key === ' ') {
			event.preventDefault()
			pick({ index: active, kind: 'toggle' })
		} else if (event.key === 'Enter') {
			event.preventDefault()
			onAdd()
		} else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
			input.current?.focus()
		}
	}

	return {
		active,
		selected,
		reveal,
		onKeyDown,
		onPick: (value: SearchPick) => {
			follow.current = null
			pick(value)
		},
	}
}
