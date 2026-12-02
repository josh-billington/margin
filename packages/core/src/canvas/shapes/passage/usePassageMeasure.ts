import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { Editor, TLShapeId } from 'tldraw'
import { passageLayout } from '../../focus/store'
import { derived } from '../../bindings/derived'
import { reconcileWords } from '../../bindings/words'
import { lineBands, wordElements } from '../../highlights/bands'
import type { Band } from '../../highlights/bands'
import type { PassageShape } from '../types'

/** Line bands covering words `lo` to `hi`, remeasured as the text reflows. */
export function useRangeBands(
	text: RefObject<HTMLElement | null>,
	lo: number,
	hi: number,
	content: PassageShape['props']['text'],
) {
	const [bands, setBands] = useState<Band[]>([])
	useLayoutEffect(() => {
		const element = text.current
		if (!element || lo < 0) return setBands([])
		const measure = () => setBands(lineBands(element, wordElements(element, lo, hi)))
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		return () => observer.disconnect()
	}, [lo, hi, content])
	return bands
}

/**
 * Keeps the shape's height equal to its rendered text, and moves the arrows and ink bound to its
 * words, once a frame after the text reflows or fonts load.
 */
export function useMeasuredHeight(
	root: RefObject<HTMLElement | null>,
	editor: Editor,
	shapeId: TLShapeId,
	props: PassageShape['props'],
) {
	useLayoutEffect(() => {
		const element = root.current
		if (!element) return
		let frame = 0
		const measure = () => {
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(() => {
				const current = editor.getShape(shapeId)
				if (current?.type !== 'passage') return
				const h = Math.ceil(element.offsetHeight)
				if (!h) return
				if (h > 0 && h !== current.props.h)
					derived(editor, () => editor.updateShape({ id: shapeId, type: 'passage', props: { h } }))
				const latest = editor.getShape(shapeId)
				if (latest?.type === 'passage') reconcileWords(editor, latest, element)
				passageLayout.update((n) => n + 1)
			})
		}
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		measure()
		void document.fonts.ready.then(measure)
		return () => {
			observer.disconnect()
			cancelAnimationFrame(frame)
		}
	}, [editor, shapeId, props])
}
