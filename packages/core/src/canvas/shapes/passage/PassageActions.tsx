import {
	Icon,
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from '@margin/ui'
import { useRef } from 'react'
import type { Editor } from 'tldraw'
import { captureTextSelection } from '../../highlights/tagging'
import { activeVerse, focusPassage, focusVerse, pullOutVerse } from '../../focus/actions'
import { verseKey } from '../../highlights/ranges'
import { blockNoun, blockTitle } from '../../../insertion/labels'
import type { PassageShape } from '../types'

/**
 * The block's single header menu (SPEC §6.2): focus and pull-out actions, plus the options panel.
 * Verse actions stay reachable when verse numbers are hidden.
 */
export function PassageActions({
	editor,
	shape,
	onOptions,
}: {
	editor: Editor
	shape: PassageShape
	onOptions: () => void
}) {
	const verses = shape.props.text.verses
	const noun = blockNoun(shape.props.text.ranges, shape.props.text.edition.translationId)
	const title = blockTitle(shape.props.text.ranges, shape.props.text.edition.translationId)
	const readOnly = editor.getIsReadonly()
	/** Set by "Options…"; the panel opens once the menu has finished closing and released focus. */
	const openOptions = useRef(false)
	const verseItems = (run: (verse: (typeof verses)[number]['ref']) => void) =>
		verses.map((verse) => (
			<MenuItem key={verseKey(verse.ref)} onSelect={() => run(verse.ref)}>
				Verse {verse.ref.verse}
			</MenuItem>
		))
	return (
		<Menu>
			<MenuTrigger
				className="passage-menu-trigger"
				aria-label={`Actions for ${title}`}
				onPointerDown={(e) => {
					// Keep any word selection so "Tag selected words" in the options panel can use it.
					captureTextSelection(editor)
					e.stopPropagation()
				}}
			>
				<Icon name="ellipsis" size="lg" aria-hidden="true" />
			</MenuTrigger>
			<MenuContent
				aria-label={`Actions for ${title}`}
				align="end"
				onPointerDown={(e) => e.stopPropagation()}
				onCloseAutoFocus={(e) => {
					e.preventDefault()
					if (!openOptions.current) return
					openOptions.current = false
					onOptions()
				}}
			>
				<MenuItem onSelect={() => focusPassage(editor, shape.id)}>
					Focus {noun} <kbd>F</kbd>
				</MenuItem>
				<MenuSub>
					<MenuSubTrigger>
						Focus verse
						<Icon name="chevron-right" size="sm" aria-hidden="true" />
					</MenuSubTrigger>
					<MenuSubContent scroll>
						{verseItems((verse) => focusVerse(editor, shape.id, verse))}
					</MenuSubContent>
				</MenuSub>
				<MenuSub>
					<MenuSubTrigger disabled={readOnly}>
						Pull out verse
						<Icon name="chevron-right" size="sm" aria-hidden="true" />
					</MenuSubTrigger>
					<MenuSubContent scroll>
						{verseItems((verse) => pullOutVerse(editor, shape.id, verse))}
					</MenuSubContent>
				</MenuSub>
				{activeVerse(editor, shape.id) && (
					<MenuItem
						disabled={readOnly}
						onSelect={() => {
							const verse = activeVerse(editor, shape.id)
							if (verse) pullOutVerse(editor, shape.id, verse)
						}}
					>
						Pull out active verse <kbd>⇧F</kbd>
					</MenuItem>
				)}
				<MenuSeparator />
				<MenuItem
					onSelect={() => {
						openOptions.current = true
					}}
				>
					Options…
				</MenuItem>
			</MenuContent>
		</Menu>
	)
}
