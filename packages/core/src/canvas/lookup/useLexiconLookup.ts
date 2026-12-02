import { useEffect, useRef, useState } from 'react'
import type { LexiconEntry, LookupResult, SourceSpan } from '@margin/contract/lexicon/types'
import { wordKey } from '@margin/contract/bible/refs'
import type { TagRequest } from '../highlights/tagging'
import type { PassageShape } from '../shapes/types'

/**
 * Looks up the source words under a selection, then the dictionary entry the reader picks. Entries
 * reached by following a cross-reference stack up so Back can return to them. A newer request
 * supersedes an older one still in flight.
 */
export function useLexiconLookup(shape: PassageShape, request: TagRequest) {
	const [result, setResult] = useState<LookupResult | null>(null)
	const [entry, setEntry] = useState<LexiconEntry | null>(null)
	const [selected, setSelected] = useState<SourceSpan | null>(null)
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(true)
	const [trail, setTrail] = useState<LexiconEntry[]>([])
	const sequence = useRef(0)

	const lookup = async (id: string, from?: LexiconEntry) => {
		const ticket = ++sequence.current
		setBusy(true)
		setError('')
		try {
			const response = await window.margin.lexicon.getEntry({ id })
			if (ticket !== sequence.current) return
			if (!response.ok) setError(response.error.message)
			else if (!response.data)
				setError(`This dictionary has no entry for ${id}. Try another Strong’s number.`)
			else {
				if (from) setTrail((trail) => [...trail, from])
				setEntry(response.data)
			}
		} catch {
			if (ticket === sequence.current) setError('Margin couldn’t read the dictionary. Try again.')
		} finally {
			if (ticket === sequence.current) setBusy(false)
		}
	}
	useEffect(() => {
		let active = true
		void window.margin.lexicon
			.lookupSelection({ text: shape.props.text, start: request.start, end: request.end })
			.then((response) => {
				if (!active) return
				setBusy(false)
				if (!response.ok) return setError(response.error.message)
				setResult(response.data)
				const span = response.data.spans[0]
				if (
					wordKey(request.start) === wordKey(request.end) &&
					span &&
					span.first === span.last &&
					span.ids.length === 1
				) {
					setSelected(span)
					void lookup(span.ids[0] ?? '')
				}
			})
			.catch(() => {
				if (active) {
					setBusy(false)
					setError('Margin couldn’t read the dictionary. Try again.')
				}
			})
		return () => {
			active = false
			sequence.current++
		}
	}, [])

	const previous = trail.at(-1)
	return {
		result,
		entry,
		selected,
		error,
		busy,
		previous,
		/** Opens entry `id`, for source word `span` or, with null, for a typed Strong’s number. */
		open: (span: SourceSpan | null, id: string) => {
			setSelected(span)
			void lookup(id)
		},
		follow: (id: string) => {
			if (!entry || id === entry.id) return
			void lookup(id, entry)
		},
		back: () => {
			sequence.current++
			setBusy(false)
			setError('')
			if (previous) {
				setTrail(trail.slice(0, -1))
				setEntry(previous)
				return
			}
			setEntry(null)
			setSelected(null)
		},
	}
}
