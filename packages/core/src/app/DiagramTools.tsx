import {
	Button,
	ColorChoices,
	cx,
	Icon,
	IconButton,
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@margin/ui'
import { paletteColorSchema } from '@margin/contract/study/types'
import type { IconName } from '@margin/ui'
import { useEffect, useRef, useState } from 'react'
import { useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { chooseDiagramTool, currentDiagramTool, isDiagramShape } from '../canvas/diagrams/tools'
import type { DiagramTool } from '../canvas/diagrams/tools'
import { diagramColour, recolourDiagrams } from '../canvas/diagrams/shapeUtils'
import type { DiagramColour } from '../canvas/diagrams/shapeUtils'
import {
	diagramChoices,
	diagramColour as diagramColourClass,
	diagramPopover,
} from './DiagramTools.css'
import { colorPopover } from '../canvas/popoverContent.css'

const choices = {
	rectangle: { label: 'Rectangle', shortcut: 'R', icon: 'square' },
	ellipse: { label: 'Ellipse', shortcut: 'O', icon: 'circle' },
	line: { label: 'Line', shortcut: 'L', icon: 'slash' },
	text: { label: 'Text label', shortcut: 'Y', icon: 'type' },
} satisfies Record<DiagramTool, { label: string; shortcut: string; icon: IconName }>
const tools: DiagramTool[] = ['rectangle', 'ellipse', 'line', 'text']

export function DiagramTools({ editor }: { editor: Editor | null }) {
	const [open, setOpen] = useState(false)
	const [last, setLast] = useState<DiagramTool>('rectangle')
	const returnToCanvas = useRef(false)
	const active = useValue('active diagram tool', () => editor && currentDiagramTool(editor), [
		editor,
	])
	useEffect(() => {
		if (active) setLast(active)
	}, [active])
	const selection = useValue(
		'diagram colours',
		() =>
			open
				? editor
						?.getSelectedShapes()
						.filter(isDiagramShape)
						.filter((shape) => !shape.isLocked)
				: undefined,
		[editor, open],
	)
	const current = selection?.[0] && diagramColour(selection[0])
	const colour =
		current && selection.every((shape) => diagramColour(shape) === current) ? current : null
	const recolour = (next: DiagramColour) => {
		if (!editor || !selection) return
		recolourDiagrams({ editor, shapes: selection, colour: next })
		returnToCanvas.current = true
	}
	const { icon, label } = choices[active ?? last]
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<IconButton
					label="Shapes"
					tip={`Shapes · ${label}`}
					aria-pressed={!!active}
					disabled={!editor}
				>
					<Icon name={icon} size="sm" />
				</IconButton>
			</PopoverTrigger>
			<PopoverContent
				aria-label="Shapes"
				className={cx(diagramPopover, colorPopover)}
				side="top"
				sideOffset={14}
				onInteractOutside={() => {
					returnToCanvas.current = false
				}}
				onCloseAutoFocus={(event) => {
					if (!returnToCanvas.current) return
					returnToCanvas.current = false
					event.preventDefault()
					editor?.focus()
				}}
			>
				<div className={diagramChoices} role="group" aria-label="Diagram tools">
					{tools.map((tool) => {
						const { label, shortcut, icon } = choices[tool]
						return (
							<Button
								variant="bare"
								key={tool}
								aria-pressed={tool === (active ?? last)}
								aria-keyshortcuts={shortcut}
								onClick={() => {
									if (!editor) return
									chooseDiagramTool({ editor, tool })
									setLast(tool)
									returnToCanvas.current = true
									setOpen(false)
								}}
							>
								<Icon name={icon} size="sm" />
								{label}
								<kbd aria-hidden="true">{shortcut}</kbd>
							</Button>
						)
					})}
				</div>
				{!!selection?.length && (
					<div className={diagramColourClass}>
						<span>Colour</span>
						<ColorChoices
							colors={paletteColorSchema.options}
							label="Shape colour"
							value={colour === 'ink' ? null : colour}
							onChange={recolour}
							ink={{ pressed: colour === 'ink', onClick: () => recolour('ink') }}
						/>
					</div>
				)}
			</PopoverContent>
		</Popover>
	)
}
