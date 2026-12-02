import { create } from 'zustand'
import { toast } from '@margin/ui/toast'
import type { Editor, TLShapeId } from 'tldraw'
import type { WordTarget } from '@margin/contract/study/types'
import { targetFromElement } from '../bindings/words'

export interface TagRequest {
	passageId: string
	start: WordTarget
	end: WordTarget
	x: number
	y: number
}
interface TaggingState {
	request: TagRequest | null
	captured: TagRequest | null
}
export const useTagging = create<TaggingState>(() => ({ request: null, captured: null }))

export const wordFor = (node: Node | null) =>
	(node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('[data-word]') ??
	null

export function readTextSelection(editor: Editor): TagRequest | null {
	const selection = window.getSelection()
	if (!selection || selection.isCollapsed) return null
	const start = wordFor(selection.anchorNode),
		end = wordFor(selection.focusNode)
	const passageId = start?.dataset.passageId
	if (
		!start ||
		!end ||
		!passageId ||
		passageId !== end.dataset.passageId ||
		!editor.getContainer().contains(start)
	)
		return null
	const rect = end.getBoundingClientRect()
	return {
		passageId,
		start: targetFromElement(start),
		end: targetFromElement(end),
		x: rect.x,
		y: rect.bottom,
	}
}
export const captureTextSelection = (editor: Editor) =>
	useTagging.setState({ captured: readTextSelection(editor) })

export function requestTagSelection(editor: Editor) {
	const request = readTextSelection(editor) ?? useTagging.getState().captured
	useTagging.setState({ captured: null })
	if (!request || !editor.getShape(request.passageId as TLShapeId)) {
		toast.info('Select words in a verse, then choose Tag selected words.')
		return false
	}
	useTagging.setState({ request })
	return true
}
