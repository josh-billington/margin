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
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor, useValue } from 'tldraw'
import type { Editor } from 'tldraw'
import { toast } from '@margin/ui/toast'
import type { LexiconEntry, LookupResult, SourceSpan } from '@margin/contract/lexicon/types'
import { dictionaryName, entryCitation } from '@margin/contract/lexicon/types'
import { bdbCitation, bdbName } from '@margin/contract/lexicon/bdb'
import type { WordTarget } from '@margin/contract/study/types'
import { useLookup } from './store'
import { ManualLookup } from './ManualLookup'
import { addLookupNote } from './addNote'
import { dictionaries, strongsTab } from './dictionaries'
import { StrongsEntry } from './StrongsEntry'
import { BdbDefinition } from './BdbEntry'
import { useBdb } from './useBdb'
import type { TagRequest } from '../highlights/tagging'
import type { PassageShape } from '../shapes/types'
import { verseKey, wordKey } from '@margin/contract/bible/refs'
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
	lookupTarget,
	lookupTransliteration,
} from './LookupPopover.css'
import { passageText } from '../shapes/passage/PassageComponent.css'
import { titleBar } from '../../app/TitleBar.css'

function wordElement(editor: Editor, passageId: string, target: WordTarget) {
	return [...editor.getContainer().querySelectorAll<HTMLElement>('[data-word]')].find(
		(element) =>
			element.dataset.passageId === passageId &&
			element.dataset.verseRef === verseKey(target.verse) &&
			element.dataset.tokenIndex === String(target.token),
	)
}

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
	const [result, setResult] = useState<LookupResult | null>(null)
	const [entry, setEntry] = useState<LexiconEntry | null>(null)
	const [selected, setSelected] = useState<SourceSpan | null>(null)
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(true)
	const [dictionaryId, setDictionaryId] = useState(strongsTab.id)
	const body = useRef<HTMLDivElement>(null)
	const [trail, setTrail] = useState<LexiconEntry[]>([])
	const sequence = useRef(0)
	const target = selected ? { verse: selected.ref, token: selected.first } : request.start
	const currentTarget = useRef(target)
	currentTarget.current = target
	const close = () => {
		if (useLookup.getState().request !== request) return
		useLookup.setState({ request: null })
		wordElement(editor, shape.id, currentTarget.current)
			?.closest<HTMLElement>(`.${passageText}`)
			?.focus({ preventScroll: true })
	}
	const closeRef = useRef(close)
	closeRef.current = close
	const anchor = useMemo(
		() => ({
			current: {
				getBoundingClientRect: () =>
					wordElement(editor, shape.id, currentTarget.current)?.getBoundingClientRect() ??
					new DOMRect(request.x, request.y, 0, 0),
			},
		}),
		[editor, shape.id, request.x, request.y],
	)
	const collisionPadding = useMemo(
		() => ({
			top: (document.querySelector(`.${titleBar}`)?.getBoundingClientRect().bottom ?? 0) + 8,
			bottom: 76,
			left: 8,
			right: 8,
		}),
		[],
	)
	useEffect(() => {
		let frame = 0
		let marked: HTMLElement | null = null
		const check = () => {
			const element = wordElement(editor, shape.id, currentTarget.current)
			if (element !== marked) {
				marked?.classList.remove(lookupTarget)
				element?.classList.add(lookupTarget)
				marked = element ?? null
			}
			const rect = element?.getBoundingClientRect()
			const viewport = editor.getViewportScreenBounds()
			if (
				getComputedStyle(editor.getContainer()).visibility === 'hidden' ||
				!rect ||
				rect.bottom < Math.max(viewport.y, collisionPadding.top) ||
				rect.top > viewport.maxY ||
				rect.right < viewport.x ||
				rect.left > viewport.maxX
			)
				return closeRef.current()
			frame = requestAnimationFrame(check)
		}
		frame = requestAnimationFrame(check)
		return () => {
			cancelAnimationFrame(frame)
			marked?.classList.remove(lookupTarget)
		}
	}, [editor, shape.id, collisionPadding])
	const lookup = async (id: string, from?: LexiconEntry) => {
		const ticket = ++sequence.current
		setBusy(true)
		setError('')
		try {
			const response = await window.margin.lexicon.getEntry({ id })
			if (ticket !== sequence.current) return
			if (!response.ok) setError(response.error.message)
			else if (!response.data)
				setError(`This dictionary has no entry for ${id}. Try another Strong’s number.`)
			else {
				if (from) setTrail((trail) => [...trail, from])
				setEntry(response.data)
			}
		} catch {
			if (ticket === sequence.current) setError('Margin couldn’t read the dictionary. Try again.')
		} finally {
			if (ticket === sequence.current) setBusy(false)
		}
	}
	useEffect(() => {
		let active = true
		void window.margin.lexicon
			.lookupSelection({ text: shape.props.text, start: request.start, end: request.end })
			.then((response) => {
				if (!active) return
				setBusy(false)
				if (!response.ok) return setError(response.error.message)
				setResult(response.data)
				const span = response.data.spans[0]
				if (
					wordKey(request.start) === wordKey(request.end) &&
					span &&
					span.first === span.last &&
					span.ids.length === 1
				) {
					setSelected(span)
					void lookup(span.ids[0] ?? '')
				}
			})
			.catch(() => {
				if (active) {
					setBusy(false)
					setError('Margin couldn’t read the dictionary. Try again.')
				}
			})
		return () => {
			active = false
			sequence.current++
		}
	}, [])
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
	const previous = trail.at(-1)
	const follow = (id: string) => {
		if (!entry || id === entry.id) return
		void lookup(id, entry)
	}
	const back = () => {
		sequence.current++
		setBusy(false)
		setError('')
		if (previous) {
			setTrail(trail.slice(0, -1))
			setEntry(previous)
			return
		}
		setEntry(null)
		setSelected(null)
	}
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
					closeRef.current()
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
						data-testid="lookup-dictionaries"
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
											<Button
												variant="bare"
												key={index}
												onClick={() => {
													setSelected(span)
													void lookup(id)
												}}
											>
												<span>{span.text}</span>
												<span className={lookupMuted}>{id} · Strong’s</span>
											</Button>
										))}
									</div>
								) : (
									<p>{message}</p>
								)}
								<ManualLookup
									lookup={(id) => {
										setSelected(null)
										void lookup(id)
									}}
								/>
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
