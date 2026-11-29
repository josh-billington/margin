import { ColorChoices, Icon, IconButton } from '@margin/ui'
import { paletteColorSchema } from '@shared/study/types'
import type { IconName } from '@margin/ui'
import * as Popover from '@radix-ui/react-popover'
import { useEffect, useRef, useState } from 'react'
import { useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { chooseDiagramTool, currentDiagramTool, isDiagramShape } from '../canvas/diagrams/tools'
import type { DiagramTool } from '../canvas/diagrams/tools'
import { diagramColour, recolourDiagrams } from '../canvas/diagrams/shapeUtils'
import type { DiagramColour } from '../canvas/diagrams/shapeUtils'
import './diagram-tools.css'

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
		<Popover.Root open={open} onOpenChange={setOpen}>
			<Popover.Trigger asChild>
				<IconButton
					label="Shapes"
					tip={`Shapes · ${label}`}
					aria-pressed={!!active}
					disabled={!editor}
				>
					<Icon name={icon} size="sm" />
				</IconButton>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Content
					aria-label="Shapes"
					className="margin-popover diagram-popover"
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
					<div className="diagram-choices" role="group" aria-label="Diagram tools">
						{tools.map((tool) => {
							const { label, shortcut, icon } = choices[tool]
							return (
								<button
									key={tool}
									type="button"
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
								</button>
							)
						})}
					</div>
					{!!selection?.length && (
						<div className="diagram-colour">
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
				</Popover.Content>
			</Popover.Portal>
		</Popover.Root>
	)
}
