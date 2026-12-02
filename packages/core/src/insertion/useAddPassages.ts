import { useEffect, useRef, useState } from 'react'
import { toast } from '@margin/ui/toast'
import type { Editor } from 'tldraw'
import type { PassageRange, PassageText, TranslationId } from '@margin/contract/bible/types'
import { insertPassages } from '../canvas/tools/commands'

const PASSAGE_FETCH_BATCH = 8

export type PassageRequest = { translationId: TranslationId; ranges: PassageRange[] }

/**
 * Fetches passages and places them on the canvas, one request at a time. Closing the dialog or
 * changing editor abandons a request still in flight.
 */
export function useAddPassages({
	editor,
	open,
	onOpenChange,
}: {
	editor: Editor | null
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const [busy, setBusy] = useState(false)
	const [capacityError, setCapacityError] = useState<string | null>(null)
	const generation = useRef(0)
	const inFlight = useRef(false)
	useEffect(() => {
		inFlight.current = false
		setBusy(false)
		setCapacityError(null)
		return () => {
			generation.current++
			inFlight.current = false
		}
	}, [open, editor])

	function changeOpen(next: boolean) {
		if (!next) {
			generation.current++
			inFlight.current = false
			setBusy(false)
		}
		onOpenChange(next)
	}

	async function add(requests: readonly PassageRequest[]) {
		if (!requests.length || !editor || busy || inFlight.current) return
		const fits = () => {
			const remaining = editor.options.maxShapesPerPage - editor.getCurrentPageShapeIds().size
			if (requests.length <= remaining) return true
			setCapacityError(
				remaining <= 0
					? 'This canvas is full. Remove something from it or open another study, then try again.'
					: 'These verses won’t fit on this canvas. Select fewer verses or open another study.',
			)
			return false
		}
		if (!fits()) return
		setCapacityError(null)
		setBusy(true)
		inFlight.current = true
		const request = ++generation.current
		try {
			const passages: PassageText[] = []
			for (let offset = 0; offset < requests.length; offset += PASSAGE_FETCH_BATCH) {
				const batch = requests.slice(offset, offset + PASSAGE_FETCH_BATCH)
				const results = await Promise.all(
					batch.map((entry) => window.margin.bible.getPassage(entry)),
				)
				if (request !== generation.current) return
				for (const result of results) {
					if (!result.ok) return void toast.error(result.error.message)
					passages.push(result.data)
				}
			}
			if (!fits()) return
			insertPassages(editor, passages)
			changeOpen(false)
		} catch {
			if (request === generation.current) toast.error('Margin couldn’t load the verses. Try again.')
		} finally {
			if (request === generation.current) {
				inFlight.current = false
				setBusy(false)
			}
		}
	}

	return { busy, capacityError, setCapacityError, changeOpen, add }
}
