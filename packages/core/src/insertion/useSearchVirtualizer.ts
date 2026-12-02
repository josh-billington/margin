import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual'
import type { Range } from '@tanstack/react-virtual'
import type { SearchList } from './useBibleSearch'
import type { Row } from './BibleSearchResults'
import { searchGroupHeading, searchHit, searchHitText, searchRow } from './InsertPassageDialog.css'

const OVERSCAN = 8

interface Metrics {
	charWidth: number
	lineHeight: number
	padding: number
	minHeight: number
	lineWidth: number
	heading: number
}
const fallbackMetrics: Metrics = {
	charWidth: 6.4,
	lineHeight: 19,
	padding: 8,
	minHeight: 0,
	lineWidth: 360,
	heading: 30,
}
const SAMPLE =
	'And God said, Let there be light: and there was light. For God so loved the world, that he gave'

let measuringCanvas: HTMLCanvasElement | undefined
function readMetrics(scroller: HTMLElement): Metrics | undefined {
	const row = scroller.querySelector<HTMLElement>(`.${searchHit}`)
	const text = row?.querySelector<HTMLElement>(`.${searchHitText}`)
	if (!row || !text) return
	const style = getComputedStyle(row)
	const textStyle = getComputedStyle(text)
	const fontSize = parseFloat(textStyle.fontSize)
	measuringCanvas ??= document.createElement('canvas')
	const context = measuringCanvas.getContext('2d')
	if (context)
		context.font = `${textStyle.fontWeight} ${textStyle.fontSize} ${textStyle.fontFamily}`
	const heading = scroller.querySelector<HTMLElement>(`.${searchRow}.${searchGroupHeading}`)
	const lineHeight = parseFloat(style.lineHeight)
	return {
		charWidth: context ? context.measureText(SAMPLE).width / SAMPLE.length : fontSize * 0.5,
		lineHeight: Number.isFinite(lineHeight) ? lineHeight : fontSize * 1.45,
		padding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
		minHeight: parseFloat(style.minHeight) || 0,
		lineWidth:
			(row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) * 0.94,
		heading: heading?.offsetHeight || fallbackMetrics.heading,
	}
}

/**
 * Virtualizes the result rows. Row heights are estimated from text metrics read off a rendered
 * row, and re-estimated when the list's width or zoom changes, keeping the row at the top in place.
 * The active row is always rendered and is scrolled into view each time `reveal` changes.
 */
export function useSearchVirtualizer({
	rows,
	hits,
	scroller,
	activeRow,
	reveal,
}: {
	rows: readonly Row[]
	hits: SearchList['hits']
	scroller: RefObject<HTMLDivElement | null>
	activeRow: number
	reveal: number
}) {
	const metrics = useRef(fallbackMetrics)
	// The active option is always rendered, so aria-activedescendant names an element that exists.
	const rangeExtractor = useCallback(
		(range: Range) => {
			const indexes = defaultRangeExtractor(range)
			if (activeRow < 0 || activeRow >= range.count || indexes.includes(activeRow)) return indexes
			return [...indexes, activeRow].sort((left, right) => left - right)
		},
		[activeRow],
	)
	const estimateSize = useCallback(
		(index: number) => {
			const row = rows[index]
			const { charWidth, lineHeight, padding, minHeight, lineWidth, heading } = metrics.current
			if (row?.kind === 'heading') return heading
			if (row?.kind !== 'hit') return Math.max(minHeight, lineHeight + padding)
			const hit = hits[row.hit]
			const chars = (hit?.text.length ?? 0) + 14
			const lines = Math.max(1, Math.ceil((chars * charWidth) / Math.max(lineWidth, 1)))
			return Math.max(minHeight, Math.round(lines * lineHeight + padding))
		},
		[rows, hits],
	)
	const getItemKey = useCallback(
		(index: number) => {
			const row = rows[index]
			return row?.kind === 'heading' ? `book:${row.book}` : row?.kind === 'hit' ? row.hit : 'end'
		},
		[rows],
	)
	const virtualizer = useVirtualizer({
		count: rows.length,
		getScrollElement: () => scroller.current,
		estimateSize,
		overscan: OVERSCAN,
		rangeExtractor,
		initialOffset: 0,
		scrollPaddingStart: metrics.current.heading,
		getItemKey,
	})

	const recalibrate = useCallback(() => {
		const element = scroller.current
		const next = element && readMetrics(element)
		if (!element || !next) return
		const previous = metrics.current
		metrics.current = next
		if (
			Math.abs(next.lineWidth - previous.lineWidth) < 1 &&
			Math.abs(next.charWidth - previous.charWidth) < 0.05 &&
			next.lineHeight === previous.lineHeight
		)
			return
		const offset = element.scrollTop
		const anchor = virtualizer.getVirtualItemForOffset(offset)
		virtualizer.measure()
		virtualizer.getVirtualItems()
		// Written directly: measureElement skips rows while the list counts as scrolling, which a
		// zoom's scroll event makes it, and those rows would settle a frame later, unanchored.
		virtualizer.elementsCache.forEach((node) => {
			if (node.isConnected)
				virtualizer.resizeItem(
					virtualizer.indexFromElement(node),
					node.getBoundingClientRect().height,
				)
		})
		if (!anchor || offset === 0) return
		virtualizer.getVirtualItems()
		const moved = virtualizer.measurementsCache[anchor.index]
		if (moved) virtualizer.scrollToOffset(moved.start + Math.min(offset - anchor.start, moved.size))
	}, [scroller, virtualizer])

	const hasItems = virtualizer.getVirtualItems().length > 0
	useLayoutEffect(() => {
		if (hasItems) recalibrate()
	}, [hasItems, recalibrate])
	useEffect(() => {
		const element = scroller.current
		if (!element) return
		let width = element.clientWidth
		let timer: ReturnType<typeof setTimeout> | undefined
		const observer = new ResizeObserver(() => {
			if (Math.abs(element.clientWidth - width) < 1) return
			width = element.clientWidth
			clearTimeout(timer)
			timer = setTimeout(recalibrate, 120)
		})
		observer.observe(element)
		return () => {
			observer.disconnect()
			clearTimeout(timer)
		}
	}, [scroller, recalibrate])

	const revealed = useRef(reveal)
	useEffect(() => {
		if (reveal === revealed.current) return
		revealed.current = reveal
		if (activeRow >= 0) virtualizer.scrollToIndex(activeRow, { align: 'auto' })
	}, [reveal, activeRow, virtualizer])
	return virtualizer
}
