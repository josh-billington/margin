import { Icon, IconButton } from '@margin/ui'
import { useEffect, useId } from 'react'
import { useEditor, useValue } from 'tldraw'
import { verseKey } from '@margin/contract/bible/refs'
import { platform, useCoarsePointer } from '../../lib/platform'
import { exitFocusLevel, laidOutVerseBounds, stepVerse } from './actions'
import { computeBrightSet } from './dimming'
import { dimModel } from './model'
import { focusFor, passageLayout, resetFocus, useFocus } from './store'
import { toolbarDivider } from '../../app/Toolbar.css'
import { focusControls } from './FocusLayer.css'
import { passageHeaderActions } from '../shapes/passage/PassageComponent.css'

const DIM = 'var(--focus-dim-opacity, 0.22)'
const OTHER_VERSE = 0.25

export function FocusLayer() {
	const editor = useEditor()
	const scope = useId()
	const target = useFocus((state) => (state.editor === editor ? state.target : null))
	useEffect(() => {
		const container = editor.getContainer()
		container.setAttribute('data-focus-scope', scope)
		const interrupt = () => editor.stopCameraAnimation()
		container.addEventListener('wheel', interrupt, { capture: true, passive: true })
		container.addEventListener('pointerdown', interrupt, true)
		return () => {
			container.removeAttribute('data-focus-scope')
			container.removeEventListener('wheel', interrupt, true)
			container.removeEventListener('pointerdown', interrupt, true)
		}
	}, [editor, scope])
	const gone = useValue(
		'focused passage gone',
		() => !!target && editor.getShape(target.passageId as never)?.type !== 'passage',
		[editor, target],
	)
	useEffect(() => {
		if (gone && focusFor(editor)) resetFocus()
	}, [gone, editor])

	const rules = useValue(
		'focus rules',
		() => {
			const prefix = `[data-focus-scope="${scope}"]`
			if (!target || gone)
				return `${prefix} .tl-shape,${prefix} [data-verse-key]{transition:opacity 150ms ease-out !important}`
			const bright = computeBrightSet(dimModel(editor), target)
			const out = [`${prefix} .tl-shape{transition:opacity 200ms ease-out !important}`]
			const selected = editor.getSelectedShapeIds()
			if (selected.length === 1 && selected[0] === target.passageId)
				out.push(
					`${prefix} .tl-canvas-overlays{visibility:hidden}`,
					`${prefix} [data-shape-id="${target.passageId}"] .${passageHeaderActions}{visibility:hidden}`,
				)
			for (const shape of editor.getCurrentPageShapes())
				if (!bright.has(shape.id))
					out.push(`${prefix} [data-shape-id="${shape.id}"]{opacity:${DIM} !important}`)
			if (target.level === 'verse')
				out.push(
					`${prefix} [data-shape-id="${target.passageId}"] [data-verse-key]:not([data-verse-key="${verseKey(target.verse)}"]){opacity:${OTHER_VERSE}}`,
				)
			return out.join('\n')
		},
		[editor, target, gone, scope],
	)
	const connectors = useValue(
		'pull-out connectors',
		() => {
			passageLayout.get()
			const bright = target && !gone ? computeBrightSet(dimModel(editor), target) : null
			return editor.getCurrentPageShapes().flatMap((shape) => {
				if (shape.type !== 'passage' || !shape.props.pulledFrom) return []
				const source = editor.getShape(shape.props.pulledFrom.passageId as never)
				if (source?.type !== 'passage') return []
				const from = laidOutVerseBounds(editor, source, shape.props.pulledFrom.verse)
				const x1 = source.x + source.props.width,
					y1 = from.y + from.h / 2,
					x2 = shape.x,
					y2 = shape.y + 28
				const dx = Math.max(24, Math.abs(x2 - x1) / 2)
				return [
					{
						id: shape.id as string,
						d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
						dim: !!bright && !bright.has(shape.id) && !bright.has(source.id),
					},
				]
			})
		},
		[editor, target, gone],
	)
	return (
		<>
			<style>{rules}</style>
			{connectors.length > 0 && (
				<svg
					aria-hidden="true"
					style={{
						position: 'absolute',
						left: 0,
						top: 0,
						width: 1,
						height: 1,
						overflow: 'visible',
						pointerEvents: 'none',
					}}
				>
					{connectors.map((c) => (
						<path
							key={c.id}
							d={c.d}
							fill="none"
							stroke="var(--pen)"
							strokeWidth={1.5}
							strokeDasharray="4 6"
							strokeLinecap="round"
							opacity={c.dim ? 0.08 : 0.3}
						/>
					))}
				</svg>
			)}
		</>
	)
}

export function FocusControls() {
	const editor = useEditor()
	const coarse = useCoarsePointer()
	const target = useFocus((state) => (state.editor === editor ? state.target : null))
	const position = useValue(
		'focused verse position',
		() => {
			if (!target) return null
			const shape = editor.getCurrentPageShapes().find((shape) => shape.id === target.passageId)
			if (shape?.type !== 'passage') return null
			const verses = shape.props.text.verses
			const index =
				target.level === 'verse'
					? verses.findIndex((verse) => verseKey(verse.ref) === verseKey(target.verse))
					: -1
			return { index, count: verses.length }
		},
		[editor, target],
	)
	if (!target || !position || !(coarse || !platform.nativeMenu)) return null
	const inVerse = target.level === 'verse'
	return (
		<div className={focusControls} role="toolbar" aria-label="Reading focus">
			<IconButton
				label="Previous verse"
				disabled={inVerse && position.index <= 0}
				onClick={() => stepVerse(editor, -1)}
			>
				<Icon name="chevron-up" size="lg" />
			</IconButton>
			<IconButton
				label="Next verse"
				disabled={inVerse && position.index >= position.count - 1}
				onClick={() => stepVerse(editor, 1)}
			>
				<Icon name="chevron-down" size="lg" />
			</IconButton>
			<span className={toolbarDivider} aria-hidden="true" />
			<IconButton
				label={inVerse ? 'Show all verses' : 'Leave focus'}
				onClick={() => exitFocusLevel(editor)}
			>
				<Icon name="x" size="lg" />
			</IconButton>
		</div>
	)
}
