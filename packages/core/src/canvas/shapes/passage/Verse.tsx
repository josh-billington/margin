import { memo } from 'react'
import type { Editor, TLShapeId } from 'tldraw'
import type { Verse as VerseText } from '@margin/contract/bible/types'
import type { Highlight, Tag } from '@margin/contract/study/types'
import { shownLeading } from '@margin/contract/bible/tokenizer'
import { cx } from '@margin/ui'
import { focusVerse } from '../../focus/actions'
import { verseKey, wordKey } from '@margin/contract/bible/refs'
import { removeHighlight } from '../../tags/tagOps'
import type { PassageShape } from '../types'
import {
	pulse0,
	pulse1,
	tagCurrent,
	tagEmphasis,
	verseLine,
	verseNumber,
	verseNumberFocusable,
	word as wordClass,
} from './PassageComponent.css'

type OpenRange = (range: {
	start: Highlight['start']
	end: Highlight['end']
	x: number
	y: number
}) => void

export const Verse = memo(function Verse({
	editor,
	shapeId,
	verse,
	layout,
	showVerseNumbers,
	showSuppliedWordItalics,
	inFocus,
	highlighted,
	tags,
	focusedTag,
	pulse,
	currentMatch,
	openRange,
}: {
	editor: Editor
	shapeId: TLShapeId
	verse: VerseText
	layout: PassageShape['props']['layout']
	showVerseNumbers: boolean
	showSuppliedWordItalics: boolean
	inFocus: boolean
	highlighted: ReadonlyMap<string, Highlight>
	tags: readonly Tag[]
	focusedTag: string | null
	pulse: number
	currentMatch: string | null
	openRange: OpenRange
}) {
	return (
		<span
			className={layout === 'verse-per-line' ? cx('scripture-verse', verseLine) : 'scripture-verse'}
			aria-label={verseKey(verse.ref)}
			data-passage-id={shapeId}
			data-verse-key={verseKey(verse.ref)}
		>
			{showVerseNumbers && (
				<sup
					className={inFocus ? cx(verseNumber, verseNumberFocusable) : verseNumber}
					contentEditable={false}
					onClick={() => inFocus && focusVerse(editor, shapeId, verse.ref)}
				>
					{verse.ref.verse}
				</sup>
			)}
			{verse.tokens.map((token, index) => {
				const target = { verse: verse.ref, token: token.i }
				const highlight = highlighted.get(wordKey(target)),
					tag = tags.find((tag) => tag.id === highlight?.tagId)
				const label = highlight ? (tag?.name ?? 'Highlight') : undefined
				const colour = tag?.color ?? highlight?.color
				return (
					<span key={token.i}>
						<span
							data-word=""
							data-passage-id={shapeId}
							data-verse-ref={verseKey(verse.ref)}
							data-book={verse.ref.book}
							data-chapter={verse.ref.chapter}
							data-verse-number={verse.ref.verse}
							data-token-index={token.i}
							className={cx(
								wordClass,
								focusedTag &&
									highlight?.tagId === focusedTag &&
									cx(tagEmphasis, pulse % 2 ? pulse1 : pulse0),
								highlight && highlight.id === currentMatch && tagCurrent,
							)}
							style={colour ? { fontWeight: 600, color: `var(--${colour})` } : undefined}
							title={label}
							data-tag-name={label}
							aria-label={
								label
									? `${token.runs.map((r) => r.text).join('')}; ${tag ? `tag: ${tag.name}` : 'highlight'}`
									: undefined
							}
							aria-keyshortcuts={highlight ? 'Enter Delete' : undefined}
							tabIndex={highlight ? 0 : undefined}
							onKeyDown={(e) => {
								const shape = editor.getShape(shapeId)
								if (
									highlight &&
									shape?.type === 'passage' &&
									(e.key === 'Delete' || e.key === 'Backspace')
								) {
									e.preventDefault()
									removeHighlight(editor, shape as PassageShape, highlight)
								} else if (highlight && e.key === 'Enter') {
									const rect = e.currentTarget.getBoundingClientRect()
									openRange({
										start: highlight.start,
										end: highlight.end,
										x: rect.x,
										y: rect.bottom,
									})
								}
							}}
						>
							{shownLeading(token, index === 0)}
							{token.runs.map((run, i) => (
								<span
									key={i}
									style={{
										fontStyle: run.italic && showSuppliedWordItalics ? 'italic' : 'normal',
									}}
								>
									{run.text}
								</span>
							))}
							{token.trailing}
						</span>
						{token.spaceAfter}
					</span>
				)
			})}{' '}
		</span>
	)
})
