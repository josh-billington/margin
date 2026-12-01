import { useCallback, useRef } from 'react'
import { SelectionForegroundOverlayUtil, ShapeIndicatorOverlayUtil, Tldraw } from 'tldraw'
import type { Editor, TLContent, TLStoreWithStatus, TLUiOverrides } from 'tldraw'
import { getAssetUrlsByImport } from '@tldraw/assets/imports.vite'

import { PassageShapeUtil } from './shapes/passage/PassageShapeUtil'
import { NoteShapeUtil } from './shapes/note/NoteShapeUtil'
import { MarginArrowShapeUtil } from './bindings/MarginArrowShapeUtil'
import { installWordTerminals } from './bindings/words'
import { NoteTool, HighlightTool } from './tools/NoteTool'
import { installCanvasCommands, insertPassage } from './tools/commands'
import { amosFixture, psalmFixture } from './fixtures/passages'
import { installSpacePan } from './tools/spacePan'
import { runM0Checks } from './devChecks'
import { installAnnotationBehavior, withReferencedTags } from './annotations/editorOps'
import { validateLoadedAnnotations } from './annotations/recovery'
import { LookupOverlay } from './lookup/LookupPopover'
import { WordMenuOverlay } from './lookup/WordMenu'
import { installLookupContextMenu } from './lookup/store'
import { FocusControls, FocusLayer } from './focus/FocusLayer'
import { installTouchRoutes } from './tools/touch'
import { platform } from '../lib/platform'
import { KEYBOARD_ZOOM, installFocusShortcuts } from './focus/shortcuts'
import { useAppearance } from '../app/glass'
import { InkBindingUtil, InkShapeUtil } from './ink/InkShapeUtil'
import { DrawTool, installInkTools } from './ink/tools'
import { diagramShapeUtils } from './diagrams/shapeUtils'
import { marginCanvas } from './MarginCanvas.css'

/** Margin's shape and binding utils, beside tldraw's defaults; a synced store needs them too. */
export const shapeUtils = [
	PassageShapeUtil,
	NoteShapeUtil,
	MarginArrowShapeUtil,
	InkShapeUtil,
	...diagramShapeUtils,
]
export const bindingUtils = [InkBindingUtil]
const tools = [NoteTool, HighlightTool, ...(platform.freehandInk ? [DrawTool] : [])]
const components = {
	// tldraw's stock menu (Move to page, Export as, Reorder…) survives hideUi and does not fit the
	// app; words get the native lookup menu instead, and editing commands live in the menu bar.
	ContextMenu: null,
	OnTheCanvas: () => (
		<>
			<FocusLayer />
			<LookupOverlay />
			<WordMenuOverlay />
		</>
	),
	InFrontOfTheCanvas: FocusControls,
}
/** Hairline selection: the default 1.5px box plus 1.5px indicator read as a heavy 2px frame on text. */
const overlayUtils = [
	ShapeIndicatorOverlayUtil.configure({ lineWidth: 1, hintedLineWidth: 1.5 }),
	SelectionForegroundOverlayUtil.configure({ lineWidth: 1 }),
]
/**
 * tldraw's canvas paints from its theme, not CSS, so these mirror @margin/ui's tokens.ts
 * (--canvas-bg, --pen, --accent).
 */
const canvasColors = {
	dark: {
		background: '#141115',
		ink: '#FAFAFA',
		accent: '#00A2FF',
		selectionFill: 'rgba(0, 162, 255, 0.12)',
	},
	light: {
		background: '#F7F4F0',
		ink: '#3A3540',
		accent: '#0067C8',
		selectionFill: 'rgba(0, 103, 200, 0.1)',
	},
}
const canvasOptions = {
	createTextOnCanvasDoubleClick: false,
	...(platform.kind === 'mac' && { debouncedZoomThreshold: 100 }),
	onBeforeCopyToClipboard: ({ editor, content }: { editor: Editor; content: TLContent }) =>
		withReferencedTags(editor, content),
}
/** tldraw binds its own ⌘= / ⌘− (and = / −) zoom keys; keep them immediate, like the menu's. */
const overrides: TLUiOverrides = {
	actions(editor, actions) {
		const zoom = (id: string, run: () => void) => {
			const action = actions[id]
			if (action) actions[id] = { ...action, onSelect: run }
		}
		const cursor = () => editor.inputs.getCurrentScreenPoint()
		zoom('zoom-in', () => editor.zoomIn(undefined, KEYBOARD_ZOOM))
		zoom('zoom-out', () => editor.zoomOut(undefined, KEYBOARD_ZOOM))
		zoom('zoom-in-on-cursor', () => editor.zoomIn(cursor(), KEYBOARD_ZOOM))
		zoom('zoom-out-on-cursor', () => editor.zoomOut(cursor(), KEYBOARD_ZOOM))
		return actions
	},
}
const assetUrls = getAssetUrlsByImport((url) => new URL(url, document.baseURI).href)

export function MarginCanvas({
	onMount,
	store,
}: {
	onMount: (editor: Editor) => void
	/** A store from elsewhere (a live room); without one, tldraw makes a local store. */
	store?: TLStoreWithStatus
}) {
	// Tldraw remounts its editor when the onMount identity changes, so keep it stable.
	const latest = useRef(onMount)
	latest.current = onMount
	const handleMount = useCallback((editor: Editor) => {
		return mountEditor(editor, (mounted) => latest.current(mounted))
	}, [])
	const appearance = useAppearance()
	return (
		<div className={marginCanvas}>
			<Tldraw
				hideUi
				components={components}
				overlayUtils={overlayUtils}
				options={canvasOptions}
				shapeUtils={shapeUtils}
				bindingUtils={bindingUtils}
				tools={tools}
				overrides={overrides}
				colorScheme={appearance}
				assetUrls={assetUrls}
				{...(store && { store })}
				licenseKey={import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined}
				onMount={handleMount}
			/>
		</div>
	)
}

function mountEditor(editor: Editor, onMount: (editor: Editor) => void) {
	editor.setCameraOptions({ zoomSteps: [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4] })
	editor.updateThemes((themes) => {
		const paint = (scheme: 'light' | 'dark') => {
			const base = themes.default.colors[scheme]
			const palette = canvasColors[scheme]
			return {
				...base,
				background: palette.background,
				...(scheme === 'light' && { negativeSpace: palette.background }),
				selectionStroke: palette.accent,
				selectionFill: palette.selectionFill,
				// Margin's "ink": arrows, arrowheads and the connector use tldraw's white slot.
				white: { ...base.white, solid: palette.ink, fill: palette.ink },
			}
		}
		return {
			...themes,
			default: {
				...themes.default,
				colors: { ...themes.default.colors, light: paint('light'), dark: paint('dark') },
			},
		}
	})
	if (import.meta.env.DEV)
		window.marginCanvasDev = {
			editor,
			runM0Checks: () => runM0Checks(editor),
			insertFixture: (name) =>
				void insertPassage(editor, name === 'psalm' ? psalmFixture : amosFixture),
		}
	onMount(editor)
	validateLoadedAnnotations(editor)
	const removeTerminals = installWordTerminals(editor)
	const removeBehavior = installAnnotationBehavior(editor)
	const removeCommands = installCanvasCommands(editor)
	const removeFocus = installFocusShortcuts(editor)
	const removeSpacePan = installSpacePan(editor)
	const removeLookup = installLookupContextMenu(editor, {
		nativeContextMenu: platform.nativeContextMenu,
	})
	const removeTouchRoutes = installTouchRoutes(editor)
	const removeInkTools = platform.freehandInk ? installInkTools(editor) : undefined
	return () => {
		removeTerminals()
		removeBehavior()
		removeCommands()
		removeFocus()
		removeSpacePan()
		removeLookup()
		removeTouchRoutes()
		removeInkTools?.()
	}
}
