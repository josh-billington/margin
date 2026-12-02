import type { Editor, TLArrowBinding, TLArrowShape, TLShapeId } from 'tldraw'
import { wordBindingMetadataSchema } from '@margin/contract/study/types'
import type { WordTarget } from '@margin/contract/study/types'
import { verseKey, wordKey } from '@margin/contract/bible/refs'
import type { PassageShape } from '../shapes/types'
import type { InkBinding } from '../ink/types'
import { derived } from './derived'
import {
	DEFAULT_BEND,
	HEAD_LENGTH,
	WORD_GAP,
	approach,
	arcMiddle,
	outwardBend,
	wordTerminal,
	inkBox,
} from './terminals'
import type { Box, Point } from './terminals'

/** Reads the word a rendered `[data-word]` element stands for. Passage rendering sets the attributes. */
export function targetFromElement(element: Element): WordTarget {
	return {
		verse: {
			book: element.getAttribute('data-book') as WordTarget['verse']['book'],
			chapter: Number(element.getAttribute('data-chapter')),
			verse: Number(element.getAttribute('data-verse-number')),
		},
		token: Number(element.getAttribute('data-token-index')),
	}
}
export function wordAtScreenPoint(editor: Editor, point: { x: number; y: number }) {
	for (const node of document.elementsFromPoint(point.x, point.y)) {
		const element = node.closest<HTMLElement>('[data-word]')
		if (!element || !editor.getContainer().contains(element)) continue
		const shape = editor.getCurrentPageShapes().find((s) => s.id === element.dataset.passageId)
		if (shape?.type === 'passage') return { element, shape, target: targetFromElement(element) }
	}
	return undefined
}
export function normalizedWordCenter(editor: Editor, shape: PassageShape, element: Element) {
	const box = measureWord(editor, shape, element)
	return normalize(shape, { x: box.x + box.w / 2, y: box.y + box.h / 2 })
}

const round = (value: number) => Math.round(value * 10000) / 10000
function normalize(shape: PassageShape, local: Point) {
	return { x: round(local.x / shape.props.width), y: round(local.y / shape.props.h) }
}

const wordBoxes = new WeakMap<Editor, Map<string, { box: Box; props: PassageShape['props'] }>>()
const boxKey = (shapeId: TLShapeId, target: WordTarget) => `${shapeId}|${wordKey(target)}`
function measureWord(editor: Editor, shape: PassageShape, element: Element): Box {
	const rect = element.getBoundingClientRect()
	const a = editor.getPointInShapeSpace(shape, editor.screenToPage({ x: rect.left, y: rect.top }))
	const b = editor.getPointInShapeSpace(
		shape,
		editor.screenToPage({ x: rect.right, y: rect.bottom }),
	)
	const box = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }
	let boxes = wordBoxes.get(editor)
	if (!boxes) wordBoxes.set(editor, (boxes = new Map()))
	boxes.set(boxKey(shape.id, targetFromElement(element)), { box, props: shape.props })
	return box
}
function wordBox(editor: Editor, binding: TLArrowBinding) {
	const metadata = wordBindingMetadataSchema.safeParse(binding.meta)
	if (!metadata.success) return undefined
	const entry = wordBoxes.get(editor)?.get(boxKey(binding.toId, metadata.data.target))
	const passage = editor.getShape(binding.toId)
	return entry && passage?.type === 'passage' && passage.props === entry.props
		? entry.box
		: undefined
}

function reference(
	editor: Editor,
	arrow: TLArrowShape,
	terminal: 'start' | 'end',
	binding?: TLArrowBinding,
) {
	if (!binding) return editor.getShapePageTransform(arrow).applyToPoint(arrow.props[terminal])
	const target = editor.getShape(binding.toId)
	if (!target) return undefined
	const box = wordBox(editor, binding)
	const bounds = editor.getShapeGeometry(target).bounds
	const local = box
		? { x: box.x + box.w / 2, y: box.y + box.h / 2 }
		: binding.props.isPrecise
			? {
					x: bounds.x + binding.props.normalizedAnchor.x * bounds.w,
					y: bounds.y + binding.props.normalizedAnchor.y * bounds.h,
				}
			: bounds.center
	return editor.getShapePageTransform(target).applyToPoint(local)
}

export function wordAnchor(
	editor: Editor,
	arrow: TLArrowShape,
	terminal: 'start' | 'end',
	passage: PassageShape,
	box: Box,
	bend = arrow.props.bend,
) {
	const bindings = editor.getBindingsFromShape<TLArrowBinding>(arrow.id, 'arrow')
	const other = terminal === 'start' ? 'end' : 'start'
	const far = reference(
		editor,
		arrow,
		other,
		bindings.find((b) => b.props.terminal === other),
	)
	const page = editor.getShapePageTransform(passage)
	const centre = page.applyToPoint({ x: box.x + box.w / 2, y: box.y + box.h / 2 })
	let direction: Point = { x: 0, y: -1 }
	if (far && Math.hypot(far.x - centre.x, far.y - centre.y) > 1) {
		const [start, end] = terminal === 'start' ? [centre, far] : [far, centre]
		direction = approach(centre, far, arc(arrow, bend) ? arcMiddle(start, end, bend) : undefined)
	}
	const rotation = page.rotation()
	const local = {
		x: direction.x * Math.cos(-rotation) - direction.y * Math.sin(-rotation),
		y: direction.x * Math.sin(-rotation) + direction.y * Math.cos(-rotation),
	}
	return normalize(
		passage,
		wordTerminal(inkBox(box), local, WORD_GAP * arrow.props.scale, HEAD_LENGTH * arrow.props.scale),
	)
}
const arc = (arrow: TLArrowShape, bend: number) =>
	arrow.props.kind !== 'elbow' && Math.abs(bend) >= 8 * arrow.props.scale

export function outwardWordBend(
	editor: Editor,
	arrow: TLArrowShape,
	terminal: 'start' | 'end',
	passage: PassageShape,
	element: Element,
) {
	const box = measureWord(editor, passage, element)
	const page = editor.getShapePageTransform(passage)
	const here = page.applyToPoint({ x: box.x + box.w / 2, y: box.y + box.h / 2 })
	const other = terminal === 'start' ? 'end' : 'start'
	const bindings = editor.getBindingsFromShape<TLArrowBinding>(arrow.id, 'arrow')
	const far = reference(
		editor,
		arrow,
		other,
		bindings.find((b) => b.props.terminal === other),
	)
	const bounds = editor.getShapePageBounds(passage)
	if (!far || !bounds) return arrow.props.bend
	const [start, end] = terminal === 'start' ? [here, far] : [far, here]
	return outwardBend(start, end, bounds.center, Math.abs(arrow.props.bend) || DEFAULT_BEND)
}

export function wordAnchorForElement(
	editor: Editor,
	arrow: TLArrowShape,
	terminal: 'start' | 'end',
	passage: PassageShape,
	element: Element,
	bend?: number,
) {
	return wordAnchor(editor, arrow, terminal, passage, measureWord(editor, passage, element), bend)
}

export function inkWordAnchor({
	editor,
	shape,
	element,
	direction,
	terminal,
}: {
	editor: Editor
	shape: PassageShape
	element: Element
	direction: Point
	terminal: 'start' | 'end'
}) {
	return inkWordPoint({ shape, box: measureWord(editor, shape, element), direction, terminal })
}

export function wordInkBindings({ editor, shapeId }: { editor: Editor; shapeId: TLShapeId }) {
	return editor
		.getBindingsToShape<InkBinding>(shapeId, 'margin-ink')
		.filter((binding) => binding.type === 'margin-ink' && binding.props.anchor.kind === 'word')
}

function inkWordPoint({
	shape,
	box,
	direction,
	terminal,
}: {
	shape: PassageShape
	box: Box
	direction: Point
	terminal: 'start' | 'end'
}) {
	return normalize(
		shape,
		wordTerminal(inkBox(box), direction, WORD_GAP, terminal === 'end' ? HEAD_LENGTH : 0),
	)
}

export function syncWordArrows(editor: Editor, arrowIds: Iterable<TLShapeId>) {
	const updates: {
		id: TLArrowBinding['id']
		type: 'arrow'
		props: Partial<TLArrowBinding['props']>
	}[] = []
	for (const id of arrowIds) {
		const arrow = editor.getShape(id)
		if (arrow?.type !== 'arrow') continue
		for (const binding of editor.getBindingsFromShape<TLArrowBinding>(id, 'arrow')) {
			const passage = editor.getShape(binding.toId)
			const box = wordBox(editor, binding)
			if (passage?.type !== 'passage' || !box) continue
			const anchor = wordAnchor(editor, arrow, binding.props.terminal, passage, box)
			if (
				anchor.x !== binding.props.normalizedAnchor.x ||
				anchor.y !== binding.props.normalizedAnchor.y ||
				!binding.props.isExact ||
				!binding.props.isPrecise
			)
				updates.push({
					id: binding.id,
					type: 'arrow',
					props: { normalizedAnchor: anchor, isExact: true, isPrecise: true },
				})
		}
	}
	if (updates.length) derived(editor, () => editor.updateBindings(updates))
}

const wordSelector = ({ verse, token }: WordTarget) =>
	`[data-word][data-verse-ref="${verseKey(verse)}"][data-token-index="${token}"]`

export function reconcileWords(editor: Editor, shape: PassageShape, root: HTMLElement) {
	const arrowBindings = editor.getBindingsToShape<TLArrowBinding>(shape.id, 'arrow')
	const inkBindings = editor.getBindingsToShape<InkBinding>(shape.id, 'margin-ink')
	if (!arrowBindings.length && !inkBindings.length) return
	const find = (target: WordTarget) => root.querySelector(wordSelector(target))
	const arrows = new Set<TLShapeId>()
	for (const binding of arrowBindings) {
		const metadata = wordBindingMetadataSchema.safeParse(binding.meta)
		if (!metadata.success) continue
		const element = find(metadata.data.target)
		if (!element) continue
		measureWord(editor, shape, element)
		arrows.add(binding.fromId)
	}
	syncWordArrows(editor, arrows)
	const inkUpdates = inkBindings.flatMap((binding) => {
		const { anchor, terminal } = binding.props
		if (anchor.kind !== 'word') return []
		const element = find(anchor.target)
		if (!element) return []
		const point = inkWordPoint({
			shape,
			box: measureWord(editor, shape, element),
			direction: anchor.direction,
			terminal,
		})
		if (point.x === anchor.point.x && point.y === anchor.point.y) return []
		return [{ id: binding.id, type: binding.type, props: { anchor: { ...anchor, point } } }]
	})
	if (inkUpdates.length) derived(editor, () => editor.updateBindings(inkUpdates))
}

function wordArrowsTouching(editor: Editor, shapeId: TLShapeId, into: Set<TLShapeId>) {
	const shape = editor.getShape(shapeId)
	if (!shape) return
	const arrowIds =
		shape.type === 'arrow'
			? [shape.id]
			: editor.getBindingsToShape<TLArrowBinding>(shapeId, 'arrow').map((b) => b.fromId)
	for (const id of arrowIds)
		if (
			editor
				.getBindingsFromShape<TLArrowBinding>(id, 'arrow')
				.some((b) => wordBindingMetadataSchema.safeParse(b.meta).success)
		)
			into.add(id)
}

export function installWordTerminals(editor: Editor) {
	const pending = new Set<TLShapeId>()
	let queued = false
	const flush = () => {
		queued = false
		const ids = [...pending]
		pending.clear()
		if (!editor.isDisposed) syncWordArrows(editor, ids)
	}
	const touch = (shapeId: TLShapeId) => {
		wordArrowsTouching(editor, shapeId, pending)
		if (pending.size && !queued) {
			queued = true
			queueMicrotask(flush)
		}
	}
	const cleanups = [
		editor.sideEffects.registerAfterChangeHandler('shape', (before, after) => {
			if (
				before.x !== after.x ||
				before.y !== after.y ||
				before.rotation !== after.rotation ||
				before.props !== after.props
			)
				touch(after.id)
		}),
		editor.sideEffects.registerAfterCreateHandler('binding', (binding) => touch(binding.fromId)),
		editor.sideEffects.registerAfterChangeHandler('binding', (before, after) => {
			if (before.toId !== after.toId || before.props.terminal !== after.props.terminal)
				touch(after.fromId)
		}),
	]
	return () => cleanups.forEach((cleanup) => cleanup())
}
