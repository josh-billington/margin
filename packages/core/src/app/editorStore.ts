import { create } from 'zustand'
import type { Editor } from 'tldraw'

export const useEditorStore = create<{ editor: Editor | null }>(() => ({ editor: null }))
export const setActiveEditor = (editor: Editor | null) => useEditorStore.setState({ editor })
export const getActiveEditor = () => useEditorStore.getState().editor
