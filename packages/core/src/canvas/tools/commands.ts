import { Box, createShapeId, react } from 'tldraw'
import type { Editor, TLShapeId } from 'tldraw'
import type { PassageText } from '@margin/contract/bible/types'
import { shortcutsSuppressed } from '../shortcutContext'
import { moveCamera } from '../focus/actions'
import { fitZoom, minReadableZoom } from '../focus/camera'
import { setArrival } from '../shapes/passage/arrival'
import { passageBlock, wordAnchorPreview } from '../shapes/passage/PassageComponent.css'
import { installShortcuts, shortcutContext } from './shortcuts'
import { noteFromSelection } from './noteFromSelection'
import { chooseDiagramTool, diagramToolForKey, isDiagramShape } from '../diagrams/tools'
import { DrawTool } from '../ink/tools'

const INSERT_W = 720
const INSERT_H = 320
const INSERT_GAP = 48

function clearOf(spot: Box, occupied: readonly Box[]) {
	for (let tries = 0; tries < 50; tries++) {
		const hits = occupied.filter((bounds) => bounds.collides(spot))
		if (!hits.length) break
		spot.y = Math.max(...hits.map((bounds) => bounds.maxY)) + INSERT_GAP
	}
	return spot
}

const pageBounds = (editor: Editor, except: ReadonlySet<TLShapeId> = new Set()) =>
	editor
		.getCurrentPageShapes()
		.filter((shape) => !except.has(shape.id))
		.map((shape) => editor.getShapePageBounds(shape))
		.filter((bounds): bounds is Box => !!bounds)

function insertionPoint(editor: Editor) {
	const center = editor.getViewportPageBounds().center
	const spot = new Box(center.x - INSERT_W / 2, center.y - INSERT_H / 2, INSERT_W, INSERT_H)
	return clearOf(spot, pageBounds(editor))
}

export function insertPassage(editor: Editor, text: PassageText) {
	const id = createShapeId()
	addBlocks(editor, [{ id, text }])
	return id
}

export function insertPassages(editor: Editor, texts: readonly PassageText[]) {
	const blocks = texts.map((text) => ({ id: createShapeId(), text }))
	addBlocks(editor, blocks)
	return blocks.map(({ id }) => id)
}

function addBlocks(editor: Editor, blocks: readonly { id: TLShapeId; text: PassageText }[]) {
	if (!blocks.length) return
	const ids = blocks.map(({ id }) => id)
	const start = insertionPoint(editor)
	const view = editor.getViewportPageBounds()
	editor.markHistoryStoppingPoint('insert passage')
	setArrival(ids, 'pending')
	editor.createShapes(
		blocks.map(({ id, text }) => ({
			id,
			type: 'passage',
			x: start.x,
			y: view.center.y - INSERT_H / 2,
			props: { text },
		})),
	)
	placeWhenMeasured(editor, ids, start)
}

const MEASURE_FRAMES = 12
const ARRIVAL_MS = 400

function measured(editor: Editor, id: TLShapeId) {
	const shape = editor.getShape(id)
	const element = editor
		.getContainer()
		.querySelector<HTMLElement>(`.tl-shape[data-shape-id="${id}"] .${passageBlock}`)
	return (
		shape?.type === 'passage' && !!element?.offsetHeight && element.offsetHeight === shape.props.h
	)
}

function placeWhenMeasured(editor: Editor, ids: readonly TLShapeId[], start: Box) {
	let frames = 0
	const check = () => {
		const live = ids.filter((id) => editor.getShape(id))
		if (!live.length) return setArrival(ids, null)
		if (!live.every((id) => measured(editor, id)) && frames++ < MEASURE_FRAMES)
			return void requestAnimationFrame(check)
		const union = stack(editor, live, start)
		editor.select(...live)
		if (union) frame(editor, union)
		setArrival(live, 'in')
		setTimeout(() => setArrival(ids, null), ARRIVAL_MS)
	}
	requestAnimationFrame(check)
}

function stack(editor: Editor, ids: readonly TLShapeId[], start: Box) {
	const occupied = pageBounds(editor, new Set(ids))
	let y = start.y
	let union: Box | undefined
	const moves = ids.flatMap((id) => {
		const shape = editor.getShape(id)
		if (shape?.type !== 'passage') return []
		const spot = clearOf(new Box(start.x, y, shape.props.width, shape.props.h), occupied)
		y = spot.maxY + INSERT_GAP
		union = union ? union.union(spot) : spot.clone()
		return [{ id, type: 'passage' as const, x: spot.x, y: spot.y }]
	})
	editor.updateShapes(moves)
	return union
}

function frame(editor: Editor, union: Box) {
	const zoom = editor.getZoomLevel()
	const view = editor.getViewportPageBounds()
	if (
		union.minX >= view.minX &&
		union.maxX <= view.maxX &&
		union.minY >= view.minY &&
		union.maxY <= view.maxY - TOOLBAR_CLEARANCE / zoom
	)
		return
	const { w, h } = editor.getViewportScreenBounds()
	const area = { w, h: h - TOOLBAR_CLEARANCE }
	const fit = fitZoom(area, union, INSERT_GAP)
	const readable = minReadableZoom(1)
	const z =
		fit >= zoom ? zoom : fit >= readable ? Math.max(readable, Math.floor(fit * 20) / 20) : zoom
	moveCamera(editor, {
		x: w / 2 / z - union.midX,
		y: z === zoom && fit < zoom ? INSERT_GAP / z - union.minY : area.h / 2 / z - union.midY,
		z,
	})
}

const TOOLBAR_CLEARANCE = 72

export function installCanvasCommands(editor: Editor) {
	let preview: HTMLElement | undefined
	const clearPreview = () => {
		preview?.classList.remove(wordAnchorPreview)
		delete preview?.dataset.wordAnchorPreview
		preview = undefined
	}
	const onPointerMove = (event: PointerEvent) => {
		clearPreview()
		if (editor.getCurrentToolId() === 'arrow' || editor.isIn('select.dragging_handle')) {
			const word = document
				.elementsFromPoint(event.clientX, event.clientY)
				.map((e) => e.closest<HTMLElement>('[data-word]'))
				.find((e) => e && editor.getContainer().contains(e))
			if (word) {
				preview = word
				preview.classList.add(wordAnchorPreview)
				preview.dataset.wordAnchorPreview = ''
			}
		}
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (getComputedStyle(editor.getContainer()).visibility === 'hidden') return
		if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
		const key = event.key.toLowerCase()
		const context = shortcutContext(editor, event)
		if (
			key === 'escape' &&
			!context.isComposing &&
			context.keyCode !== 229 &&
			!context.popoverOpen &&
			isDiagramShape(editor.getEditingShape() ?? undefined)
		) {
			event.preventDefault()
			event.stopImmediatePropagation()
			editor.complete()
			return
		}
		if (
			key === 't' &&
			shortcutsSuppressed({ ...context, textSelected: false }) === false &&
			noteFromSelection(editor)
		) {
			event.preventDefault()
			event.stopImmediatePropagation()
			return
		}
		if (shortcutsSuppressed(context)) return
		const diagram = diagramToolForKey(key)
		if (diagram) {
			event.preventDefault()
			event.stopImmediatePropagation()
			chooseDiagramTool({ editor, tool: diagram })
			return
		}
		const tool = {
			v: 'select',
			t: 'margin-note',
			a: 'arrow',
			d: DrawTool.id,
			h: 'highlight',
		}[key]
		if (tool) {
			event.preventDefault()
			event.stopImmediatePropagation()
			editor.setCurrentTool(tool)
		}
		if (key === 'x') {
			const arrows = editor.getSelectedShapes().filter((s) => s.type === 'arrow')
			if (arrows.length) {
				event.preventDefault()
				editor.markHistoryStoppingPoint('reverse bend')
				editor.updateShapes(
					arrows.map((s) => ({ id: s.id, type: s.type, props: { bend: -s.props.bend || -28 } })),
				)
			}
		}
	}
	const removeShortcuts = installShortcuts(editor)
	document.addEventListener('keydown', onKeyDown, true)
	editor.getContainer().addEventListener('pointermove', onPointerMove)
	window.addEventListener('pointerup', clearPreview, true)
	window.addEventListener('pointercancel', clearPreview, true)
	const stopToolWatch = react('margin word anchor preview', () => {
		if (editor.getCurrentToolId() !== 'arrow' && !editor.isIn('select.dragging_handle'))
			clearPreview()
	})
	return () => {
		removeShortcuts()
		document.removeEventListener('keydown', onKeyDown, true)
		editor.getContainer().removeEventListener('pointermove', onPointerMove)
		window.removeEventListener('pointerup', clearPreview, true)
		window.removeEventListener('pointercancel', clearPreview, true)
		stopToolWatch()
		preview?.classList.remove(wordAnchorPreview)
		delete preview?.dataset.wordAnchorPreview
	}
}
