import { cx, Icon, IconButton } from '@margin/ui'
import { EASINGS, useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { runCommand, shortcutFor, titleFor } from './commands'
import { requestTagSelection } from '../canvas/highlights/tagging'
import { noteFromSelection } from '../canvas/tools/noteFromSelection'
import { prefersReducedMotion } from '../canvas/focus/camera'
import { platform } from '../lib/platform'
import { DrawTool } from '../canvas/ink/tools'
import { DiagramTools } from './DiagramTools'
import { useToolbarGlass } from './toolbarGlass'
import { canvasToolbar, toolbarDivider, zoomButton } from './Toolbar.css'

// Clicks animate so the reader keeps their place; ⌘+ / ⌘− stay instant.
const zoomMotion = () =>
	prefersReducedMotion()
		? undefined
		: { animation: { duration: 200, easing: EASINGS.easeOutCubic } }

interface ToolbarProps {
	editor: Editor | null
}

export function Toolbar({ editor }: ToolbarProps) {
	const tool = useValue('active tool', () => editor?.getCurrentToolId() ?? 'select', [editor])
	const zoom = useValue('zoom', () => Math.round((editor?.getZoomLevel() ?? 1) * 100), [editor])
	// A host without a menu bar has no other pointer route to undo, redo and fit.
	const menuCommands = !platform.nativeMenu
	const glass = useToolbarGlass()
	return (
		<div
			ref={glass.ref}
			className={cx(canvasToolbar, 'canvas-toolbar')}
			role="toolbar"
			aria-label="Canvas tools"
			{...glass.props}
		>
			{glass.defs}
			<IconButton
				label="Select"
				shortcut="V"
				aria-pressed={tool === 'select'}
				onClick={() => editor?.setCurrentTool('select')}
			>
				<Icon name="mouse-pointer-2" size="lg" />
			</IconButton>
			<IconButton
				label="Hand"
				shortcut="Space"
				aria-pressed={tool === 'hand'}
				onClick={() => editor?.setCurrentTool('hand')}
			>
				<Icon name="hand" size="lg" />
			</IconButton>
			<IconButton
				label="Note"
				shortcut="T"
				aria-pressed={tool === 'margin-note'}
				onClick={() =>
					editor && (noteFromSelection(editor) || editor.setCurrentTool('margin-note'))
				}
			>
				<Icon name="sticky-note" size="lg" />
			</IconButton>
			{platform.freehandInk && (
				<IconButton
					label="Draw"
					shortcut="D"
					aria-pressed={tool === DrawTool.id}
					onClick={() => editor?.setEditingShape(null).setCurrentTool(DrawTool.id)}
				>
					<Icon name="pencil-line" size="lg" />
				</IconButton>
			)}
			{platform.kind !== 'ipad' && (
				<IconButton
					label="Arrow"
					shortcut="A"
					aria-pressed={tool === 'arrow'}
					onClick={() => editor?.setCurrentTool('arrow')}
				>
					<Icon name="move-up-right" size="lg" />
				</IconButton>
			)}
			<DiagramTools editor={editor} />
			<IconButton
				label="Highlight"
				shortcut="H"
				aria-pressed={tool === 'highlight'}
				onClick={() => editor?.setCurrentTool('highlight')}
			>
				<Icon name="highlighter" size="lg" />
			</IconButton>
			<IconButton
				label="Tag selected words"
				shortcut={shortcutFor('selection.tag')}
				onClick={() => editor && requestTagSelection(editor)}
			>
				<Icon name="tag" size="lg" />
			</IconButton>
			<span className={cx(toolbarDivider, 'toolbar-divider')} aria-hidden="true" />
			<IconButton label={titleFor('passage.add')} onClick={() => runCommand('passage.add')}>
				<Icon name="book-open" size="lg" />
			</IconButton>
			<span className={cx(toolbarDivider, 'toolbar-divider')} aria-hidden="true" />
			{menuCommands && (
				<>
					<IconButton
						label={titleFor('edit.undo')}
						shortcut={shortcutFor('edit.undo')}
						onClick={() => runCommand('edit.undo')}
					>
						<Icon name="undo-2" size="lg" />
					</IconButton>
					<IconButton
						label={titleFor('edit.redo')}
						shortcut={shortcutFor('edit.redo')}
						onClick={() => runCommand('edit.redo')}
					>
						<Icon name="redo-2" size="lg" />
					</IconButton>
					<span className={cx(toolbarDivider, 'toolbar-divider')} aria-hidden="true" />
				</>
			)}
			<IconButton
				label={titleFor('view.zoomOut')}
				shortcut={shortcutFor('view.zoomOut')}
				className="zoom-step"
				onClick={() => editor?.zoomOut(undefined, zoomMotion())}
			>
				<Icon name="minus" size="lg" />
			</IconButton>
			<IconButton
				label={titleFor('view.actualSize')}
				shortcut={shortcutFor('view.actualSize')}
				className={cx(zoomButton, 'zoom-button')}
				onClick={() => editor?.resetZoom(undefined, zoomMotion())}
			>
				{zoom}%
			</IconButton>
			<IconButton
				label={titleFor('view.zoomIn')}
				shortcut={shortcutFor('view.zoomIn')}
				className="zoom-step"
				onClick={() => editor?.zoomIn(undefined, zoomMotion())}
			>
				<Icon name="plus" size="lg" />
			</IconButton>
			{menuCommands && (
				<IconButton
					label={titleFor('view.fit')}
					shortcut={shortcutFor('view.fit')}
					onClick={() => runCommand('view.fit')}
				>
					<Icon name="maximize" size="lg" />
				</IconButton>
			)}
		</div>
	)
}
