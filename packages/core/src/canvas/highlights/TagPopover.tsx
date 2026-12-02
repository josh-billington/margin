import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ulid } from 'ulid'
import { useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { marginPageMetadataSchema, paletteColorSchema } from '@margin/contract/study/types'
import type { PaletteColor, Tag, WordTarget } from '@margin/contract/study/types'
import type { PassageShape } from '../shapes/types'
import { wordKey } from '@margin/contract/bible/refs'
import type { Paint } from './ranges'
import { paintRange } from './applyHighlight'
import { setHighlightColor } from './highlightColor'
import { NewTagForm } from '../../app/NewTagForm'
import {
	Button,
	ColorChoices,
	cx,
	Icon,
	Popover,
	PopoverAnchor,
	PopoverContent,
	Swatch,
	usePopoverMotion,
} from '@margin/ui'
import { popoverTags, removeRow, tagPopover } from './TagPopover.css'
import { tagName } from '../../app/TagsSection.css'
import { titleBar as titleBarClass } from '../../app/TitleBar.css'
import { canvasToolbar } from '../../app/Toolbar.css'
import { colorPopover } from '../popoverContent.css'
import { uiClass } from '@margin/ui/classes'

export function pageTags(editor: Editor) {
	const result = marginPageMetadataSchema.safeParse(editor.getCurrentPage().meta)
	return result.success ? result.data.tags : []
}
function chromePadding() {
	const gap = 8
	const titleBar = document.querySelector(`.${titleBarClass}`)?.getBoundingClientRect()
	const toolbar = document.querySelector(`.${canvasToolbar}`)?.getBoundingClientRect()
	return {
		top: (titleBar?.bottom ?? 0) + gap,
		bottom: (toolbar ? window.innerHeight - toolbar.top : 0) + gap,
		left: gap,
		right: gap,
	}
}

function stepRows(event: KeyboardEvent<HTMLDivElement>) {
	const down = event.key === 'ArrowDown'
	if ((!down && event.key !== 'ArrowUp') || event.target instanceof HTMLInputElement) return
	const rows = [
		...event.currentTarget.querySelectorAll<HTMLElement>(`.${uiClass.button('popover-row')}`),
	]
	if (!rows.length) return
	event.preventDefault()
	const at = rows.findIndex((row) => row === document.activeElement)
	const next =
		at < 0 ? (down ? 0 : rows.length - 1) : (at + (down ? 1 : -1) + rows.length) % rows.length
	rows[next]?.focus()
}

export function TagPopover({
	editor,
	shape,
	range,
	selectionRect,
	close,
}: {
	editor: Editor
	shape: PassageShape
	range: { start: WordTarget; end: WordTarget; x: number; y: number }
	selectionRect: () => DOMRect | null
	close: () => void
}) {
	const liveTags = useValue('tags', () => pageTags(editor), [editor])
	const liveExisting = shape.props.highlights.find(
		(h) => wordKey(h.start) === wordKey(range.start) && wordKey(h.end) === wordKey(range.end),
	)
	const [frozen, setFrozen] = useState<{
		range: typeof range
		tags: Tag[]
		existing: typeof liveExisting
	} | null>(null)
	const { tags, existing } =
		frozen?.range === range ? frozen : { tags: liveTags, existing: liveExisting }
	const [creating, setCreating] = useState(false)
	const newId = useMemo(() => ulid(), [])
	const focusTagId = tags.some((tag) => tag.id === existing?.tagId) ? existing?.tagId : tags[0]?.id
	const firstRow = useRef<HTMLButtonElement>(null)
	const newTagRow = useRef<HTMLButtonElement>(null)
	const collapsedByKey = useRef(false)
	useEffect(() => {
		if (creating || !collapsedByKey.current) return
		collapsedByKey.current = false
		newTagRow.current?.focus()
	}, [creating])
	const rectOf = useRef(selectionRect)
	rectOf.current = selectionRect
	const anchor = useMemo(
		() => ({
			current: {
				getBoundingClientRect: () => rectOf.current() ?? new DOMRect(range.x, range.y, 0, 0),
			},
		}),
		[range.x, range.y],
	)
	const collisionPadding = useMemo(() => chromePadding(), [])
	const motion = usePopoverMotion({
		request: range,
		target: `${wordKey(range.start)} ${wordKey(range.end)}`,
		origin: () => ({ anchor: rectOf.current(), point: { x: range.x, y: range.y } }),
		close,
		freeze: () => setFrozen({ range, tags, existing }),
	})
	const apply = (paint: Paint | null, newTag?: Tag) => {
		editor.run(() => {
			if (newTag)
				editor.updatePage({
					id: editor.getCurrentPageId(),
					meta: {
						...editor.getCurrentPage().meta,
						schemaVersion: 1,
						tags: [...tags, newTag],
					},
				})
			paintRange(editor, shape, range.start, range.end, paint, 'tag selection')
		})
		motion.requestClose()
	}
	const recolour = (color: PaletteColor) => {
		setHighlightColor(color)
		apply({ color })
	}
	return (
		<Popover
			open
			onOpenChange={(open) => {
				if (!open) motion.requestClose()
			}}
		>
			{/* A virtual anchor: a fixed element inside the transformed shape would be offset by the camera. */}
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				motion={motion}
				className={cx(tagPopover, colorPopover)}
				data-testid="tag-popover"
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={collisionPadding}
				onPointerDown={(e) => e.stopPropagation()}
				onKeyDown={stepRows}
				onOpenAutoFocus={(e) => {
					e.preventDefault()
					;(firstRow.current ?? newTagRow.current)?.focus()
				}}
				onEscapeKeyDown={(e) => {
					if (!creating) return
					e.preventDefault()
					collapsedByKey.current = true
					setCreating(false)
				}}
				aria-label={existing ? 'Highlight' : 'Tag selected words'}
			>
				<ColorChoices
					colors={paletteColorSchema.options}
					label="Highlight colour"
					value={existing?.color ?? null}
					onChange={recolour}
				/>
				<hr />
				{tags.length > 0 && (
					<div className={popoverTags} role="group" aria-label="Tags">
						{tags.map((tag) => (
							<Button
								variant="popover-row"
								key={tag.id}
								ref={tag.id === focusTagId ? firstRow : undefined}
								aria-pressed={tag.id === existing?.tagId}
								onClick={() => apply({ tagId: tag.id })}
							>
								<Swatch color={tag.color} />
								<span className={tagName}>{tag.name}</span>
								{tag.id === existing?.tagId && <Icon name="check" size="sm" aria-hidden="true" />}
							</Button>
						))}
					</div>
				)}
				{creating ? (
					<NewTagForm
						layout="compact"
						submitLabel="Add"
						onCreate={(name, color) => apply({ tagId: newId }, { id: newId, name, color })}
					/>
				) : (
					<Button ref={newTagRow} variant="popover-row" onClick={() => setCreating(true)}>
						<Icon name="plus" size="md" aria-hidden="true" />
						New tag…
					</Button>
				)}
				{existing && (
					<>
						<hr />
						<Button variant="popover-row" className={removeRow} onClick={() => apply(null)}>
							Remove highlight
						</Button>
					</>
				)}
			</PopoverContent>
		</Popover>
	)
}
