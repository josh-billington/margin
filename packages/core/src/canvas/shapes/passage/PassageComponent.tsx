import { useEffect, useRef, useState } from 'react'
import { copySelectedScripture } from '../../../insertion/selection'
import { blockTitle } from '../../../insertion/labels'
import { PassageOptions } from './PassageOptions'
import { PassageActions } from './PassageActions'
import { Verse } from './Verse'
import { nearestWord, useKeyboardWordSelection, usePassageWords } from './passageWords'
import { useMeasuredHeight, useRangeBands } from './usePassageMeasure'
import { focusPassage } from '../../focus/actions'
import { useFocus } from '../../focus/store'
import { arrivals } from './arrival'
import { HTMLContainer, useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import type { WordTarget } from '@margin/contract/study/types'
import { verseKey, wordKey } from '@margin/contract/bible/refs'
import { highlightAt } from '../../highlights/ranges'
import { applyPlainHighlight } from '../../highlights/applyHighlight'
import { pageTags, TagPopover } from '../../highlights/TagPopover'
import { requestTagSelection, useTagging } from '../../highlights/tagging'
import { useTagFocus } from '../../tags/tagFocus'
import { targetFromElement } from '../../bindings/words'
import { unionRect, wordElements } from '../../highlights/bands'
import type { PassageShape } from '../types'
import { cx } from '@margin/ui'
import {
	passageBlock,
	passageHeader,
	passageResize,
	passageResizeLeft,
	passageResizeRight,
	passageText,
	rangePreview,
} from './PassageComponent.css'
import { scriptureFontPx } from './scripture'

type Range = { start: WordTarget; end: WordTarget; x: number; y: number }
export function PassageComponent({ shape, editor }: { shape: PassageShape; editor: Editor }) {
	const root = useRef<HTMLDivElement>(null)
	const textRoot = useRef<HTMLDivElement>(null)
	const drag = useRef<{ start: WordTarget; end: WordTarget; x: number; y: number } | null>(null)
	const [range, setRange] = useState<Range | null>(null)
	const [optionsOpen, setOptionsOpen] = useState(false)
	const [preview, setPreview] = useState<{ start: WordTarget; end: WordTarget } | null>(null)
	const tool = useValue('tool', () => editor.getCurrentToolId(), [editor])
	const selectedShape = useValue(
		'selected passage',
		() => editor.getSelectedShapeIds().includes(shape.id),
		[editor, shape.id],
	)
	const resize = useRef<{
		clientX: number
		width: number
		x: number
		edge: 'left' | 'right'
	} | null>(null)
	const tags = useValue('page tags', () => pageTags(editor), [editor])
	const arrival = useValue('arrival', () => arrivals.get().get(shape.id), [shape.id])
	const request = useTagging((state) =>
		state.request?.passageId === shape.id ? state.request : null,
	)
	const inFocus = useFocus(
		(state) => state.editor === editor && state.target?.passageId === shape.id,
	)
	const focusedTag = useTagFocus((state) => state.tagId)
	const pulse = useTagFocus((state) => state.pulse)
	const currentMatch = useTagFocus((state) => state.currentHighlightId)
	const keyboard = useKeyboardWordSelection(root)
	useEffect(() => {
		if (!request) return
		setRange(request)
		useTagging.setState({ request: null })
	}, [request])
	const { props } = shape
	const { highlighted, position } = usePassageWords(props.text, props.highlights)
	const marked = preview ?? range
	const previewStart = marked ? position(marked.start) : -1
	const previewEnd = marked ? position(marked.end) : -1
	const markedLo = Math.min(previewStart, previewEnd),
		markedHi = Math.max(previewStart, previewEnd)
	const bands = useRangeBands(textRoot, markedLo, markedHi, props.text)
	useMeasuredHeight(root, editor, shape.id, props)
	const update = (patch: Partial<PassageShape['props']>) => {
		editor.markHistoryStoppingPoint('passage options')
		editor.updateShape({ id: shape.id, type: 'passage', props: patch })
	}
	const tagSelection = () => {
		requestTagSelection(editor)
	}
	return (
		<HTMLContainer style={{ width: props.width, height: props.h, pointerEvents: 'all' }}>
			<div
				ref={root}
				className={passageBlock}
				data-testid="passage-block"
				data-arrival={arrival}
				style={{ width: props.width }}
			>
				{selectedShape &&
					(['left', 'right'] as const).map((edge) => (
						<div
							key={edge}
							className={cx(
								passageResize,
								edge === 'left' ? passageResizeLeft : passageResizeRight,
							)}
							role="separator"
							aria-label={`Resize ${edge} edge`}
							aria-orientation="vertical"
							tabIndex={0}
							onKeyDown={(e) => {
								if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
									e.preventDefault()
									e.stopPropagation()
									update({
										width: Math.max(240, props.width + (e.key === 'ArrowRight' ? 20 : -20)),
									})
								}
							}}
							onPointerDown={(e) => {
								e.stopPropagation()
								e.preventDefault()
								editor.markHistoryStoppingPoint('resize passage')
								resize.current = { clientX: e.clientX, width: props.width, x: shape.x, edge }
								e.currentTarget.setPointerCapture(e.pointerId)
							}}
							onPointerMove={(e) => {
								const initial = resize.current
								if (!initial) return
								const delta = (e.clientX - initial.clientX) / editor.getZoomLevel()
								const width = Math.max(
									240,
									initial.width + (initial.edge === 'right' ? delta : -delta),
								)
								editor.updateShape({
									id: shape.id,
									type: 'passage',
									x: initial.edge === 'left' ? initial.x + initial.width - width : initial.x,
									props: { width },
								})
							}}
							onPointerUp={() => {
								resize.current = null
							}}
							onPointerCancel={() => {
								resize.current = null
							}}
						/>
					))}
				<header
					className={passageHeader}
					data-testid="passage-header"
					onDoubleClick={() => focusPassage(editor, shape.id)}
				>
					<span>{blockTitle(props.text.ranges, props.text.edition.translationId)}</span>
					<PassageOptions
						editor={editor}
						shape={shape}
						update={update}
						tagSelection={tagSelection}
						open={optionsOpen}
						onOpenChange={setOptionsOpen}
					>
						<PassageActions editor={editor} shape={shape} onOptions={() => setOptionsOpen(true)} />
					</PassageOptions>
				</header>
				<div
					ref={textRoot}
					className={passageText}
					data-testid="passage-text"
					tabIndex={0}
					aria-label="Bible verses. Use the arrow keys to select words. Hold Shift to extend the selection."
					aria-description={
						tags.length && props.highlights.some((h) => h.tagId)
							? `Tags in this text: ${[...new Set(props.highlights.map((h) => tags.find((t) => t.id === h.tagId)?.name).filter(Boolean))].join(', ')}`
							: undefined
					}
					style={{ fontSize: scriptureFontPx(props.fontScale) }}
					onCopy={(e) => {
						const copied = copySelectedScripture(root.current, props.text.edition.translationId)
						if (!copied) return
						e.preventDefault()
						e.stopPropagation()
						e.clipboardData.setData('text/plain', copied)
					}}
					onKeyDown={(e) => {
						e.stopPropagation()
						if (e.nativeEvent.isComposing) return
						keyboard.onKeyDown(e)
					}}
					onPointerDown={(e) => {
						keyboard.reset()
						if (tool !== 'select' && tool !== 'highlight') return
						if (e.button !== 0 || editor.inputs.getIsPanning()) return
						e.stopPropagation()
						const element = e.target instanceof Element ? e.target.closest('[data-word]') : null
						if (!element) return
						const target = targetFromElement(element)
						drag.current = { start: target, end: target, x: e.clientX, y: e.clientY }
						if (tool === 'highlight') {
							e.preventDefault()
							e.currentTarget.setPointerCapture(e.pointerId)
							setPreview({ start: target, end: target })
						}
					}}
					onPointerMove={(e) => {
						if (!drag.current) return
						e.stopPropagation()
						if (tool !== 'highlight') return
						const element = nearestWord(root.current, e.clientX, e.clientY)
						if (!element) return
						const end = targetFromElement(element)
						if (wordKey(end) === wordKey(drag.current.end)) return
						drag.current.end = end
						setPreview({ start: drag.current.start, end })
					}}
					onPointerCancel={() => {
						drag.current = null
						setPreview(null)
					}}
					onPointerUp={(e) => {
						const current = drag.current
						drag.current = null
						setPreview(null)
						if (!current) return
						e.stopPropagation()
						const highlight = highlightAt(props.text, props.highlights, current.start)
						const moved = Math.hypot(e.clientX - current.x, e.clientY - current.y) >= 4
						if (tool === 'select' && e.altKey && moved)
							requestAnimationFrame(() => requestTagSelection(editor))
						if (tool === 'highlight') {
							e.stopPropagation()
							if (moved || !highlight)
								applyPlainHighlight(editor, shape, current.start, current.end)
							else
								setRange({ start: highlight.start, end: highlight.end, x: e.clientX, y: e.clientY })
						} else if (
							highlight &&
							Math.hypot(e.clientX - current.x, e.clientY - current.y) < 4 &&
							window.getSelection()?.isCollapsed
						)
							setRange({ start: highlight.start, end: highlight.end, x: e.clientX, y: e.clientY })
					}}
				>
					{bands.map((band, i) => (
						<span
							key={i}
							className={rangePreview}
							aria-hidden="true"
							style={{ left: band.x, top: band.y, width: band.w, height: band.h }}
						/>
					))}
					{props.text.verses.map((verse) => (
						<Verse
							key={verseKey(verse.ref)}
							editor={editor}
							shapeId={shape.id}
							verse={verse}
							layout={props.layout}
							showVerseNumbers={props.showVerseNumbers}
							showSuppliedWordItalics={props.showSuppliedWordItalics}
							inFocus={inFocus}
							highlighted={highlighted}
							tags={tags}
							focusedTag={focusedTag}
							pulse={pulse}
							currentMatch={currentMatch}
							openRange={setRange}
						/>
					))}
				</div>
			</div>
			{range && (
				<TagPopover
					editor={editor}
					shape={shape}
					range={range}
					selectionRect={() => {
						const text = textRoot.current
						const lo = position(range.start),
							hi = position(range.end)
						return text && lo >= 0 && hi >= 0
							? unionRect(wordElements(text, Math.min(lo, hi), Math.max(lo, hi)))
							: null
					}}
					close={() => setRange(null)}
				/>
			)}
		</HTMLContainer>
	)
}
