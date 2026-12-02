import {
	Button,
	ColorChoices,
	Icon,
	Popover,
	PopoverContent,
	PopoverTrigger,
	Segmented,
	Select,
	Slider,
} from '@margin/ui'
import { useState } from 'react'
import { useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { notePropsSchema, paletteColorSchema } from '@margin/contract/study/types'
import type { NoteProps } from '@margin/contract/study/types'
import { blockNoun, blockTitle } from '../../../insertion/labels'
import { verseKey } from '@margin/contract/bible/refs'
import { pagePassages } from '../../tags/tagOps'
import type { NoteShape } from '../types'
import type { noteSizes } from './NoteShapeUtil'
import { noteOptionsTrigger } from './NoteOptions.css'
import { colorPopover } from '../../popoverContent.css'

const degrees = (radians: number) => Math.round(((radians * 180) / Math.PI) * 2) / 2
const sizeLabels = {
	S: 'Small',
	M: 'Medium',
	L: 'Large',
	XL: 'Extra large',
} satisfies Record<keyof typeof noteSizes, string>
const sizeOptions = Object.entries(sizeLabels).map(([size, label]) => ({
	value: notePropsSchema.shape.size.parse(size),
	label,
	ariaLabel: `Note size ${label.toLowerCase()}`,
}))
const fontOptions = [
	{ value: 'handwritten', label: 'Handwritten' },
	{ value: 'plain', label: 'System' },
] as const

export function NoteOptions({ editor, shape }: { editor: Editor; shape: NoteShape }) {
	const [rotation, setRotation] = useState(degrees(shape.rotation))
	const passages = useValue('passages', () => pagePassages(editor), [editor])
	const association = shape.props.association
	const linked = passages.find((p) => p.id === association?.passageId)
	const update = (props: Partial<NoteProps>) => {
		editor.markHistoryStoppingPoint('note options')
		editor.updateShape({ id: shape.id, type: shape.type, props })
	}
	const label = (passage: (typeof passages)[number]) => {
		return blockTitle(passage.props.text.ranges, passage.props.text.edition.translationId)
	}
	return (
		<Popover onOpenChange={(open) => open && setRotation(degrees(shape.rotation))}>
			<PopoverTrigger
				aria-label="Note options"
				className={noteOptionsTrigger}
				onPointerDown={(e) => e.stopPropagation()}
			>
				<Icon name="ellipsis" size="lg" aria-hidden="true" />
			</PopoverTrigger>
			<PopoverContent
				className={colorPopover}
				onPointerDown={(e) => e.stopPropagation()}
				aria-label="Note options"
			>
				<div role="group" aria-label="Size">
					<span>Size</span>
					<Segmented
						options={sizeOptions}
						value={shape.props.size}
						onChange={(size) => update({ size })}
					/>
				</div>
				<div role="group" aria-label="Font">
					<span>Font</span>
					<Segmented
						options={fontOptions}
						value={shape.props.font}
						onChange={(font) => update({ font })}
					/>
				</div>
				<div role="group" aria-label="Colour">
					<span>Colour</span>
					<ColorChoices
						colors={paletteColorSchema.options}
						value={shape.props.color === 'ink' ? null : shape.props.color}
						onChange={(color) => update({ color })}
						ink={{ pressed: shape.props.color === 'ink', onClick: () => update({ color: 'ink' }) }}
					/>
				</div>
				<Slider
					label="Rotation"
					value={rotation}
					format={(value) => `${value}°`}
					min={-6}
					max={6}
					step={0.5}
					onChange={setRotation}
					onCommit={(value) => {
						const target = (value * Math.PI) / 180
						editor.markHistoryStoppingPoint('rotate note')
						editor.rotateShapesBy([shape.id], target - shape.rotation)
					}}
				/>
				<label>
					Keep with verses
					<Select
						value={association?.passageId ?? ''}
						onChange={(e) =>
							update({ association: e.target.value ? { passageId: e.target.value } : undefined })
						}
					>
						<option value="">None</option>
						{passages.map((p) => (
							<option key={p.id} value={p.id}>
								{label(p)}
							</option>
						))}
					</Select>
				</label>
				{linked && (
					<label>
						Verse
						<Select
							value={association?.verse ? verseKey(association.verse) : ''}
							onChange={(e) => {
								const verse = linked.props.text.verses.find(
									(v) => verseKey(v.ref) === e.target.value,
								)?.ref
								update({ association: { passageId: linked.id, verse } })
							}}
						>
							<option value="">
								{blockNoun(linked.props.text.ranges, linked.props.text.edition.translationId) ===
								'chapter'
									? 'Whole chapter'
									: 'All verses'}
							</option>
							{linked.props.text.verses.map((v) => (
								<option key={verseKey(v.ref)} value={verseKey(v.ref)}>
									{v.ref.chapter}:{v.ref.verse}
								</option>
							))}
						</Select>
					</label>
				)}
				<Button
					variant="popover-action"
					onClick={() => {
						editor.setEditingShape(shape.id)
						editor.select(shape.id)
					}}
				>
					Edit text
				</Button>
			</PopoverContent>
		</Popover>
	)
}
