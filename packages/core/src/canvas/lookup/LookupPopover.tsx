import {
	Button,
	cx,
	Icon,
	Popover,
	PopoverAnchor,
	PopoverContent,
	Segmented,
	Spinner,
} from '@margin/ui'
import { ErrorBoundary } from '../../app/ErrorBoundary'
import { useRef, useState } from 'react'
import { useEditor, useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { toast } from '@margin/ui/toast'
import { dictionaryName, entryCitation } from '@margin/contract/lexicon/types'
import { bdbCitation, bdbName } from '@margin/contract/lexicon/bdb'
import { useLookup } from './store'
import { useLexiconLookup } from './useLexiconLookup'
import { useWordAnchor, wordElement } from './useWordAnchor'
import { ManualLookup } from './ManualLookup'
import { addLookupNote } from './addNote'
import { dictionaries, strongsTab } from './dictionaries'
import { StrongsEntry } from './StrongsEntry'
import { BdbDefinition } from './BdbEntry'
import { useBdb } from './useBdb'
import type { TagRequest } from '../highlights/tagging'
import type { PassageShape } from '../shapes/types'
import { lookupError } from '../../app/ErrorBoundary.css'
import {
	lookupActions,
	lookupBack,
	lookupBody,
	lookupChoices,
	lookupDictionaries,
	lookupEnglish,
	lookupHeader,
	lookupHeadword,
	lookupId,
	lookupLoading,
	lookupMuted,
	lookupPopover,
	lookupSource,
	lookupSubtitle,
	lookupSupplied,
	lookupTransliteration,
} from './LookupPopover.css'

export function LookupOverlay() {
	return (
		<ErrorBoundary message="Margin couldn’t display the word lookup." className={lookupError}>
			<LookupContent />
		</ErrorBoundary>
	)
}
function LookupContent() {
	const editor = useEditor()
	const request = useLookup((state) => (state.editor === editor ? state.request : null))
	const shape = useValue(
		'lookup verse',
		() => editor.getCurrentPageShapes().find((shape) => shape.id === request?.passageId),
		[editor, request],
	)
	return request && shape?.type === 'passage' ? (
		<LookupPopover key={JSON.stringify(request)} editor={editor} shape={shape} request={request} />
	) : null
}

function LookupPopover({
	editor,
	shape,
	request,
}: {
	editor: Editor
	shape: PassageShape
	request: TagRequest
}) {
	const { result, entry, selected, error, busy, previous, open, follow, back } = useLexiconLookup(
		shape,
		request,
	)
	const [dictionaryId, setDictionaryId] = useState(strongsTab.id)
	const body = useRef<HTMLDivElement>(null)
	const target = selected ? { verse: selected.ref, token: selected.first } : request.start
	const { anchor, collisionPadding, close } = useWordAnchor({
		editor,
		passageId: shape.id,
		target,
		request,
	})
	const token = shape.props.text.verses.find(
		(verse) =>
			verse.ref.book === request.start.verse.book &&
			verse.ref.chapter === request.start.verse.chapter &&
			verse.ref.verse === request.start.verse.verse,
	)?.tokens[request.start.token]
	const english = selected?.text ?? token?.runs.map((run) => run.text).join('') ?? ''
	const supplied = token?.runs.length && token.runs.every((run) => run.italic)
	const choices = result?.spans.flatMap((span) => span.ids.map((id) => ({ span, id }))) ?? []
	const canGoBack = choices.length > 1 || (!!selected && selected.first !== selected.last)
	const hebrew = entry?.id.startsWith('H')
	const dictionary = hebrew && dictionaryId === 'bdb' ? 'bdb' : 'strongs'
	const { result: bdb, retry } = useBdb(dictionary === 'bdb' ? entry?.id : undefined)
	const entries = bdb?.kind === 'loaded' ? bdb.entries : []
	const canCite = !busy && (dictionary === 'strongs' || entries.length > 0)
	const copy = async ({ id }: { id: string }) => {
		try {
			const response = await window.margin.lexicon.copyEntry({ id, dictionary })
			if (!response.ok) toast.error(response.error.message)
		} catch {
			toast.error('Margin couldn’t copy the definition. Try again.')
		}
	}
	const message =
		result?.status === 'unsupported-translation'
			? 'Margin can look up words in KJV only. Enter a Strong’s number to use the dictionary.'
			: result?.status === 'snapshot-mismatch'
				? 'Margin can’t match this verse to the dictionary. Enter a Strong’s number instead.'
				: supplied
					? 'The translators added this word. It has no Hebrew or Greek source word.'
					: 'Margin can’t link this word to a dictionary entry. Enter a Strong’s number instead.'
	return (
		<Popover
			open
			onOpenChange={(open) => {
				if (!open) close()
			}}
		>
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				className={lookupPopover}
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={collisionPadding}
				updatePositionStrategy="always"
				aria-label="Word lookup"
				onPointerDown={(event) => event.stopPropagation()}
				onOpenAutoFocus={(event) => {
					event.preventDefault()
					if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault()
					close()
				}}
			>
				<header className={lookupHeader}>
					{entry ? (
						<>
							{(previous || canGoBack) && (
								<Button variant="bare" className={lookupBack} onClick={back}>
									<Icon name="chevron-left" size="sm" />
									{previous ? (
										<span lang={previous.id.startsWith('H') ? 'he' : 'grc'} dir="auto">
											{previous.lemma}
										</span>
									) : (
										'Source words'
									)}
								</Button>
							)}
							<div className={lookupHeadword}>
								<span lang={hebrew ? 'he' : 'grc'} dir={hebrew ? 'rtl' : 'ltr'}>
									{entry.lemma}
								</span>
								{busy ? (
									<Spinner label="Looking up word" />
								) : (
									<span className={lookupId}>{entry.id}</span>
								)}
							</div>
							<div className={lookupSubtitle}>
								<span className={lookupTransliteration}>{entry.transliteration}</span>
								{english && !previous && (
									<span className={lookupMuted}>
										{' · translated '}
										<span className={supplied ? cx(lookupEnglish, lookupSupplied) : lookupEnglish}>
											{english}
										</span>
									</span>
								)}
							</div>
						</>
					) : (
						<strong>Look up {english ? `“${english}”` : 'a word'}</strong>
					)}
				</header>
				{hebrew && (
					<Segmented
						className={lookupDictionaries}
						label="Dictionary"
						options={dictionaries.map(({ id, label }) => ({ value: id, label }))}
						value={dictionary}
						onChange={(id) => {
							setDictionaryId(id)
							if (body.current) body.current.scrollTop = 0
						}}
					/>
				)}
				<div ref={body} className={lookupBody} aria-busy={busy || (dictionary === 'bdb' && !bdb)}>
					{busy && !entry && (
						<div className={lookupLoading}>
							<Spinner label="Looking up word" />
						</div>
					)}
					{error && <p role="alert">{error}</p>}
					{entry ? (
						dictionary === 'strongs' ? (
							<StrongsEntry key={entry.id} entry={entry} follow={follow} />
						) : !bdb ? (
							<div className={lookupLoading}>
								<Spinner label="Loading BDB" />
							</div>
						) : bdb.kind === 'error' ? (
							<p role="alert">
								Couldn’t read BDB.{' '}
								<Button variant="text" onClick={retry}>
									Retry
								</Button>
							</p>
						) : bdb.entries.length ? (
							<BdbDefinition entries={bdb.entries} follow={follow} />
						) : (
							<p>No BDB entry for {entry.id}.</p>
						)
					) : (
						!busy && (
							<>
								{choices.length ? (
									<div className={lookupChoices} aria-label="Source words">
										{choices.map(({ span, id }, index) => (
											<Button variant="bare" key={index} onClick={() => open(span, id)}>
												<span>{span.text}</span>
												<span className={lookupMuted}>{id} · Strong’s</span>
											</Button>
										))}
									</div>
								) : (
									<p>{message}</p>
								)}
								<ManualLookup lookup={(id) => open(null, id)} />
							</>
						)
					)}
				</div>
				{entry && (
					<footer className={lookupActions}>
						<span className={lookupSource}>
							{dictionary === 'bdb' ? bdbName : dictionaryName(entry)}
						</span>
						<Button
							variant="icon"
							aria-label="Copy definition"
							title="Copy definition"
							disabled={!canCite}
							onClick={() => void copy({ id: entry.id })}
						>
							<Icon name="copy" size="sm" />
						</Button>
						<Button
							disabled={!canCite}
							onClick={() => {
								const element = wordElement(editor, shape.id, target)
								if (element) {
									const citation =
										dictionary === 'bdb'
											? bdbCitation({ id: entry.id, entries })
											: entryCitation(entry)
									addLookupNote(editor, shape, target, element, citation)
									close()
								}
							}}
						>
							Add note
						</Button>
					</footer>
				)}
			</PopoverContent>
		</Popover>
	)
}
