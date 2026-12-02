import { create } from 'zustand'
import { atom } from 'tldraw'
import type { Editor } from 'tldraw'
import type { Camera } from './camera'
import type { FocusTarget } from './dimming'

export const passageLayout = atom('passage layout', 0)

export interface FocusState {
	editor: Editor | null
	target: FocusTarget | null
	canvasCamera: Camera | null
	passageCamera: Camera | null
}
export const useFocus = create<FocusState>(() => ({
	editor: null,
	target: null,
	canvasCamera: null,
	passageCamera: null,
}))
export const resetFocus = () =>
	useFocus.setState({ editor: null, target: null, canvasCamera: null, passageCamera: null })
export const focusFor = (editor: Editor) => {
	const state = useFocus.getState()
	return state.editor === editor ? state : null
}
