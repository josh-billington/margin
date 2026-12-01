import {
	Button,
	ColorChoices,
	ConfirmDialog,
	Icon,
	IconButton,
	Popover,
	PopoverContent,
	PopoverTrigger,
	Select,
	TextField,
} from '@margin/ui'
import { paletteColorSchema } from '@shared/study/types'
import './tags.css'
import { useEffect, useState } from 'react'
import { useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { toast } from '@margin/ui/toast'
import type { Tag } from '@shared/study/types'
import { countHighlightRanges } from '@shared/study/tags'
import { pageTags } from '../canvas/highlights/TagPopover'
import {
	addStarterTags,
	createTag,
	deleteTag,
	pagePassages,
	updateTag,
} from '../canvas/tags/tagOps'
import {
	clearTagFocus,
	selectTag,
	stepTagMatch,
	tagMatches,
	useTagFocus,
} from '../canvas/tags/tagFocus'
import { NewTagForm } from './NewTagForm'

function EditTag({
	editor,
	tag,
	count,
	onDelete,
}: {
	editor: Editor
	tag: Tag
	count: number
	onDelete: () => void
}) {
	const [name, setName] = useState(tag.name)
	return (
		<Popover onOpenChange={(open) => open && setName(tag.name)}>
			<PopoverTrigger asChild>
				<IconButton row label={`Edit tag ${tag.name}`} tip="Edit tag">
					<Icon name="pencil" size="sm" aria-hidden="true" />
				</IconButton>
			</PopoverTrigger>
			<PopoverContent aria-label={`Edit tag ${tag.name}`}>
				<form
					onSubmit={(e) => {
						e.preventDefault()
						if (name.trim() && name.trim() !== tag.name) updateTag(editor, tag.id, { name })
					}}
				>
					<label>
						Name
						<TextField
							value={name}
							onChange={(e) => setName(e.target.value)}
							onBlur={() =>
								name.trim() && name.trim() !== tag.name && updateTag(editor, tag.id, { name })
							}
						/>
					</label>
				</form>
				<ColorChoices
					colors={paletteColorSchema.options}
					label="Tag colour"
					value={tag.color}
					onChange={(color) => updateTag(editor, tag.id, { color })}
				/>
				<Button variant="menu" className="menu-button-danger" onClick={onDelete}>
					{count ? 'Delete tag…' : 'Delete tag'}
				</Button>
			</PopoverContent>
		</Popover>
	)
}

function DeleteTagDialog({
	editor,
	tag,
	count,
	others,
	onClose,
}: {
	editor: Editor
	tag: Tag
	count: number
	others: Tag[]
	onClose: () => void
}) {
	const [mode, setMode] = useState<'remove' | 'reassign'>(others.length ? 'reassign' : 'remove')
	const [target, setTarget] = useState(others[0]?.id ?? '')
	return (
		<ConfirmDialog
			open
			onOpenChange={(open) => !open && onClose()}
			title={<>Delete “{tag.name}”?</>}
			description={
				<>
					{count === 1 ? '1 highlight uses' : `${count} highlights use`} this tag. You can undo
					this.
				</>
			}
			confirmLabel="Delete tag"
			danger
			onConfirm={() => {
				deleteTag(editor, tag.id, mode === 'reassign' ? target : null)
				onClose()
			}}
		>
			<label>
				<span>
					<input
						type="radio"
						checked={mode === 'reassign'}
						disabled={!others.length}
						onChange={() => setMode('reassign')}
					/>{' '}
					Move highlights to another tag
				</span>
				<Select
					value={target}
					disabled={mode !== 'reassign'}
					onChange={(e) => setTarget(e.target.value)}
					aria-label="Move highlights to tag"
				>
					{others.map((t) => (
						<option key={t.id} value={t.id}>
							{t.name}
						</option>
					))}
				</Select>
			</label>
			<label>
				<span>
					<input type="radio" checked={mode === 'remove'} onChange={() => setMode('remove')} />{' '}
					Remove the highlights
				</span>
			</label>
		</ConfirmDialog>
	)
}

export function TagsSection({ editor }: { editor: Editor | null }) {
	const tags = useValue('sidebar tags', () => (editor ? pageTags(editor) : []), [editor])
	const counts = useValue(
		'tag counts',
		() => (editor ? countHighlightRanges(pagePassages(editor).map((p) => p.props.highlights)) : {}),
		[editor],
	)
	const selected = useTagFocus((state) => state.tagId)
	const index = useTagFocus((state) => state.index)
	const [pendingDelete, setPendingDelete] = useState<Tag | null>(null)
	const [creating, setCreating] = useState(false)
	const matchCount = useValue(
		'tag matches',
		() => (editor && selected ? tagMatches(editor, selected).length : 0),
		[editor, selected],
	)
	useEffect(() => {
		if (editor && selected && !tags.some((t) => t.id === selected)) clearTagFocus()
	}, [editor, selected, tags])
	// Like the verse list: with no study open there is nothing to list, so no orphan heading.
	if (!editor) return null
	const readOnly = editor.getIsReadonly()
	return (
		<section aria-labelledby="tags-heading">
			<div className="section-heading">
				<h2 id="tags-heading">Tags</h2>
				{!readOnly && (
					<Popover open={creating} onOpenChange={setCreating}>
						<PopoverTrigger asChild>
							<IconButton label="New tag">
								<Icon name="plus" size="md" aria-hidden="true" />
							</IconButton>
						</PopoverTrigger>
						<PopoverContent align="start" aria-label="New tag">
							<NewTagForm
								layout="stacked"
								submitLabel="Create tag"
								onCreate={(name, color) => {
									createTag(editor, name, color)
									setCreating(false)
								}}
							/>
						</PopoverContent>
					</Popover>
				)}
			</div>
			<ul className="tag-list">
				{tags.map((tag) => (
					<li key={tag.id} className="tag-row" aria-current={selected === tag.id}>
						<Button
							variant="row"
							className="tag-pick"
							aria-pressed={selected === tag.id}
							aria-label={`${tag.name}. Show ${counts[tag.id] ?? 0} ${counts[tag.id] === 1 ? 'highlight' : 'highlights'}`}
							onClick={() => {
								selectTag(tag.id)
								if (tag.id !== selected) stepTagMatch(editor, 1)
							}}
						>
							<span
								className="tag-swatch"
								style={{ background: `var(--${tag.color})` }}
								aria-hidden="true"
							/>
							<span className="tag-name">{tag.name}</span>
							{/* A column of zeros is noise; the count appears once the tag is used. */}
							{!!counts[tag.id] && <span className="tag-count">{counts[tag.id]}</span>}
						</Button>
						{!readOnly && (
							<EditTag
								editor={editor}
								tag={tag}
								count={counts[tag.id] ?? 0}
								onDelete={() => {
									if (counts[tag.id]) setPendingDelete(tag)
									else deleteTag(editor, tag.id, null)
								}}
							/>
						)}
					</li>
				))}
			</ul>
			{selected && (
				<div className="tag-nav" role="group" aria-label="Tag matches">
					<Button
						variant="bare"
						className="row-icon-button"
						aria-label="Previous match"
						disabled={!matchCount}
						onClick={() => stepTagMatch(editor, -1)}
					>
						<Icon name="chevron-left" size="sm" />
					</Button>
					<span aria-live="polite">
						{matchCount ? `${index < 0 ? '–' : index + 1} of ${matchCount}` : 'No matches'}
					</span>
					<Button
						variant="bare"
						className="row-icon-button"
						aria-label="Next match"
						disabled={!matchCount}
						onClick={() => stepTagMatch(editor, 1)}
					>
						<Icon name="chevron-right" size="sm" />
					</Button>
				</div>
			)}
			{!readOnly && (
				<>
					{tags.length === 0 && (
						<Button
							variant="row"
							className="row-action"
							onClick={() => {
								const added = addStarterTags(editor)
								toast.info(
									added
										? `Added ${added} starter tags.`
										: 'This study already has the starter tags.',
								)
							}}
						>
							<Icon name="tags" size="md" aria-hidden="true" /> Add starter tags
						</Button>
					)}
				</>
			)}
			{pendingDelete && (
				<DeleteTagDialog
					editor={editor}
					tag={pendingDelete}
					count={counts[pendingDelete.id] ?? 0}
					others={tags.filter((t) => t.id !== pendingDelete.id)}
					onClose={() => setPendingDelete(null)}
				/>
			)}
		</section>
	)
}
