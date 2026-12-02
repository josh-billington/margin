import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { toast } from '@margin/ui/toast'
import type { Editor } from 'tldraw'
import { books, normalizeBookAlias } from '@margin/contract/bible/books'
import { looksLikeReference } from '@margin/contract/bible/reference'
import { BIBLE_SEARCH_QUERY_LENGTH } from '@margin/contract/bible/search'
import type { BibleSearchHit } from '@margin/contract/bible/search'
import type { PassageRange, PassageText, TranslationId } from '@margin/contract/bible/types'
import { insertPassages } from '../canvas/tools/commands'
import { BibleSearchResults } from './BibleSearchResults'
import type { SearchPick } from './BibleSearchResults'
import { blockNoun, formatRanges, translationNames, translationOrder } from './labels'
import { usePreview } from './usePreview'
import type { PreviewState } from './usePreview'
import { Button, cx, Dialog, Icon, Select, Spinner, TextField, VisuallyHidden } from '@margin/ui'
import { useLingering } from '../lib/useLingering'
import { useBibleSearch } from './useBibleSearch'
import type { SearchList, SearchState } from './useBibleSearch'
import {
	insertActions,
	insertCandidates,
	insertDialog,
	insertEquivalent,
	insertError,
	insertFeedback,
	insertHint,
	insertLoading,
	insertNotice,
	insertPreview,
	insertRow,
	insertTitle,
	insertTranslation,
	plainPopup,
	searchStatus,
} from './InsertPassageDialog.css'

interface Props {
	open: boolean
	onOpenChange: (open: boolean) => void
	initialQuery: string
	editor: Editor | null
	translation: TranslationId
	oldTestamentTranslation?: TranslationId
	onTranslationChange: (translation: TranslationId) => void
}

const TYPING_HINT = 'Enter a book and chapter.'
const PASSAGE_FETCH_BATCH = 8

function PreviewBody({
	state,
	onPick,
	insist,
}: {
	state: PreviewState
	onPick: (value: string) => void
	insist: boolean
}) {
	switch (state.status) {
		case 'idle':
			return null
		case 'loading':
			return (
				<div className={insertLoading} aria-busy="true">
					<Spinner label="Looking up verses" />
				</div>
			)
		case 'failed':
			return (
				<p className={insertError} role="alert">
					{state.message}
				</p>
			)
		case 'error':
			if (!insist && state.error.code === 'INVALID_SYNTAX')
				return (
					<p className={insertHint} data-testid="insert-hint">
						{TYPING_HINT}
					</p>
				)
			return (
				<div role={insist ? 'alert' : undefined} aria-live={insist ? undefined : 'polite'}>
					<p className={insist ? insertError : insertHint} data-testid="insert-hint">
						{state.error.message}
					</p>
					{state.error.candidates.length > 0 && (
						<ul className={insertCandidates} aria-label="Suggested books">
							{state.error.candidates.map((candidate) => (
								<li key={candidate}>
									<Button variant="bare" onClick={() => onPick(candidate)}>
										{candidate}
									</Button>
								</li>
							))}
						</ul>
					)}
				</div>
			)
		case 'resolved': {
			const { preview, equivalent } = state
			const other =
				equivalent && equivalent.kind !== 'incomplete' && equivalent.ranges.length > 0
					? formatRanges(equivalent.ranges)
					: null
			const showOther = other !== null && other !== formatRanges(preview.ranges)
			return (
				<div className={insertPreview} data-testid="insert-preview" aria-live="polite">
					<strong>{preview.label}</strong>
					<span>{translationNames[preview.translation].long}</span>
					{preview.notice && (
						<p className={insertNotice} data-testid="insert-notice">
							{preview.notice}
						</p>
					)}
					{showOther && equivalent && (
						<span className={insertEquivalent}>
							{other} in {translationNames[equivalent.translation].short}
							{equivalent.kind === 'confirmation-required' && ' (partial verses)'}
						</span>
					)}
				</div>
			)
		}
	}
}

const startsBookName = (query: string) => {
	const typed = normalizeBookAlias(query)
	return (
		/\p{L}/u.test(typed) && books.some(({ name }) => normalizeBookAlias(name).startsWith(typed))
	)
}

function describeSearch({
	state,
	shown,
	query,
	slow,
}: {
	state: SearchState
	shown: number
	query: string
	slow: boolean
}) {
	switch (state.kind) {
		case 'idle':
			return ''
		case 'loading':
			return state.previous
				? describeTotal({ total: state.previous.counts.total, shown, query })
				: slow
					? 'Searching…'
					: ''
		case 'error':
			return state.message
		case 'ready':
			return describeTotal({ total: state.list.counts.total, shown, query })
	}
}

function describeTotal({ total, shown, query }: { total: number; shown: number; query: string }) {
	if (!total && startsBookName(query)) return TYPING_HINT
	if (!total) return 'No verses found. Try other words or another translation.'
	if (total === 1) return '1 verse found'
	const count = total.toLocaleString()
	return shown < total ? `Showing ${shown} of ${count} verses` : `${count} verses found`
}

function passageRequests(hits: readonly BibleSearchHit[]) {
	const requests: { translationId: TranslationId; ranges: [PassageRange] }[] = []
	for (const { translationId, ref } of hits) {
		const last = requests.at(-1)
		const end = last?.ranges[0].end
		if (
			last?.translationId === translationId &&
			end?.book === ref.book &&
			end.chapter === ref.chapter &&
			end.verse + 1 === ref.verse
		)
			last.ranges[0].end = ref
		else requests.push({ translationId, ranges: [{ start: ref, end: ref }] })
	}
	return requests
}

export function InsertPassageDialog({
	open,
	onOpenChange,
	initialQuery,
	editor,
	translation,
	oldTestamentTranslation,
	onTranslationChange,
}: Props) {
	const [query, setQuery] = useState(initialQuery)
	const [busy, setBusy] = useState(false)
	const [capacityError, setCapacityError] = useState<string | null>(null)
	const generation = useRef(0)
	const inFlight = useRef(false)
	useEffect(() => {
		inFlight.current = false
		setBusy(false)
		setCapacityError(null)
		return () => {
			generation.current++
			inFlight.current = false
		}
	}, [open, editor])
	function changeOpen(next: boolean) {
		if (!next) {
			generation.current++
			inFlight.current = false
			setBusy(false)
		}
		onOpenChange(next)
	}
	const [insist, setInsist] = useState(false)
	useEffect(() => setInsist(false), [query, open])
	const [wide, setWide] = useState(false)
	const [chosen, setChosen] = useState<TranslationId | null>(null)
	const [scope, setScope] = useState('all')
	const [session, setSession] = useState({ open, initialQuery })
	if (session.open !== open || (open && session.initialQuery !== initialQuery)) {
		setSession({ open, initialQuery })
		if (open) setQuery(initialQuery)
		if (open && !session.open) {
			setWide(false)
			setChosen(null)
			setScope('all')
		}
	}
	const mode = !query.trim() ? 'empty' : looksLikeReference(query) ? 'reference' : 'search'
	const state = usePreview(
		mode === 'reference' ? query : '',
		chosen ?? translation,
		chosen ? undefined : oldTestamentTranslation,
	)
	const resolved = state.status === 'resolved' ? state.preview : null
	const switched = !!resolved?.notice && resolved.translation !== (chosen ?? translation)

	const search = useBibleSearch({
		query: mode === 'search' ? query : '',
		edition: chosen,
		translation,
		oldTestamentTranslation,
		scope,
	})
	const list: SearchList | undefined =
		search.state.kind === 'ready'
			? search.state.list
			: search.state.kind === 'loading'
				? search.state.previous
				: undefined
	const hits = list?.hits ?? []
	const more = search.state.kind === 'ready' && search.state.list.next !== null
	const [active, setActive] = useState(0)
	const [selected, setSelected] = useState<ReadonlySet<number>>(new Set([0]))
	const [marking, setMarking] = useState(false)
	const anchor = useRef(0)
	const listbox = useRef<HTMLDivElement>(null)
	const input = useRef<HTMLInputElement>(null)
	const follow = useRef<{ to: 'end' | 'next'; from: number; kind: 'select' | 'range' | 'move' }>(
		null,
	)
	useEffect(() => {
		setActive(0)
		setSelected(new Set([0]))
		setMarking(false)
		setCapacityError(null)
		anchor.current = 0
		follow.current = null
	}, [search.key])
	const chosenHits = [...selected]
		.sort((left, right) => left - right)
		.flatMap((index) => hits[index] ?? [])
	const searchReady = search.state.kind === 'ready'
	const searchSlow = useLingering(search.state.kind === 'loading' && !list, 300)

	const [reveal, setReveal] = useState(0)
	function moveTo(index: number) {
		setActive(index)
		setReveal((count) => count + 1)
	}

	function step(index: number, kind: 'select' | 'range' | 'move') {
		if (kind === 'move') moveTo(index)
		else pick({ index, kind })
	}
	useEffect(() => {
		const pending = follow.current
		if (!pending || busy) return
		const last = hits.length - 1
		if (pending.to === 'next') {
			if (last <= pending.from) return
			follow.current = null
			return step(pending.from + 1, pending.kind)
		}
		if (last > pending.from) step(last, pending.kind)
		pending.from = last
		if (more) search.loadMore()
		else follow.current = null
	}, [hits.length])

	function pick({ index, kind }: SearchPick) {
		if (busy || !hits[index]) return
		setCapacityError(null)
		moveTo(index)
		if (kind === 'add') return void confirm([index])
		if (kind === 'range') {
			const [first, last] = [Math.min(anchor.current, index), Math.max(anchor.current, index)]
			setMarking(true)
			return setSelected(new Set(Array.from({ length: last - first + 1 }, (_, i) => first + i)))
		}
		anchor.current = index
		if (kind === 'select') {
			setMarking(false)
			return setSelected(new Set([index]))
		}
		const next = new Set(selected)
		if (!marking) next.add(index)
		else if (!next.delete(index)) next.add(index)
		setMarking(true)
		setSelected(next)
	}

	function onResultsKey(event: KeyboardEvent<HTMLDivElement>) {
		if (busy || !hits.length) return
		const last = hits.length - 1
		const move: Record<string, number> = {
			ArrowDown: Math.min(last, active + 1),
			ArrowUp: active - 1,
			Home: 0,
			End: last,
		}
		const to = move[event.key]
		follow.current = null
		if (to !== undefined) {
			event.preventDefault()
			if (to < 0) return input.current?.focus()
			const kind = marking && !event.shiftKey ? 'move' : event.shiftKey ? 'range' : 'select'
			const ahead =
				event.key === 'End' ? 'end' : event.key === 'ArrowDown' && active === last ? 'next' : null
			if (ahead && more) {
				follow.current = { to: ahead, from: last, kind }
				search.loadMore()
			}
			step(to, kind)
		} else if (event.key === ' ') {
			event.preventDefault()
			pick({ index: active, kind: 'toggle' })
		} else if (event.key === 'Enter') {
			event.preventDefault()
			void confirm()
		} else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
			input.current?.focus()
		}
	}

	async function confirm(only?: number[]) {
		const searchHits = only ? only.flatMap((index) => hits[index] ?? []) : chosenHits
		const requests =
			mode === 'search'
				? searchReady || only
					? passageRequests(searchHits)
					: []
				: resolved && !(state.status === 'resolved' && state.stale)
					? [{ translationId: resolved.translation, ranges: resolved.ranges }]
					: []
		if (!requests.length || !editor || busy || inFlight.current) return
		const fits = () => {
			const remaining = editor.options.maxShapesPerPage - editor.getCurrentPageShapeIds().size
			if (requests.length <= remaining) return true
			setCapacityError(
				remaining <= 0
					? 'This canvas is full. Remove something from it or open another study, then try again.'
					: 'These verses won’t fit on this canvas. Select fewer verses or open another study.',
			)
			return false
		}
		if (!fits()) return
		setCapacityError(null)
		setBusy(true)
		inFlight.current = true
		const request = ++generation.current
		try {
			const passages: PassageText[] = []
			for (let offset = 0; offset < requests.length; offset += PASSAGE_FETCH_BATCH) {
				const batch = requests.slice(offset, offset + PASSAGE_FETCH_BATCH)
				const results = await Promise.all(
					batch.map((entry) => window.margin.bible.getPassage(entry)),
				)
				if (request !== generation.current) return
				for (const result of results) {
					if (!result.ok) return void toast.error(result.error.message)
					passages.push(result.data)
				}
			}
			if (!fits()) return
			insertPassages(editor, passages)
			changeOpen(false)
		} catch {
			if (request === generation.current) toast.error('Margin couldn’t load the verses. Try again.')
		} finally {
			if (request === generation.current) {
				inFlight.current = false
				setBusy(false)
			}
		}
	}

	const adding = useLingering(busy)
	const addLabel = adding
		? 'Adding…'
		: mode === 'search'
			? chosenHits.length > 1
				? `Add ${chosenHits.length.toLocaleString()} verses`
				: 'Add verse'
			: switched && resolved
				? `Add verses in ${translationNames[resolved.translation].short}`
				: `Add ${resolved ? blockNoun(resolved.ranges, resolved.translation) : 'verses'}`
	const canAdd =
		!!editor &&
		!adding &&
		(mode === 'search'
			? searchReady && chosenHits.length > 0
			: !!resolved && !(state.status === 'resolved' && state.stale))
	const showResults = mode === 'search' && hits.length > 0
	if (open && showResults && !wide) setWide(true)

	return (
		<Dialog
			open={open}
			onOpenChange={changeOpen}
			surface="command"
			keyboard="instant"
			className={insertDialog}
			data-wide={wide}
			title="Add verses"
			titleProps={{ className: insertTitle }}
			description="Enter a Bible reference, or words to search for. Check the verses before adding them."
			descriptionHidden
			descriptionProps={{ id: 'insert-description' }}
		>
			<form
				onSubmit={(event) => {
					event.preventDefault()
					void confirm()
				}}
			>
				<div className={insertRow}>
					<TextField
						bare
						ref={input}
						autoFocus
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						onKeyDown={(event) => {
							if (event.nativeEvent.isComposing) return
							if (mode === 'search' && event.key === 'ArrowDown' && hits.length) {
								event.preventDefault()
								listbox.current?.focus()
							}
							// A disabled submit button blocks implicit submission, so Enter is caught here.
							if (event.key === 'Enter' && mode !== 'search' && !resolved) setInsist(true)
						}}
						placeholder="Amos 1:3–5 or words to find"
						aria-label="Reference or words to search"
						role="combobox"
						aria-autocomplete="list"
						aria-expanded={showResults}
						aria-controls="search-results"
						maxLength={BIBLE_SEARCH_QUERY_LENGTH}
						autoComplete="off"
						spellCheck={false}
					/>
					<label className={cx(plainPopup, insertTranslation)}>
						<VisuallyHidden>Translation</VisuallyHidden>
						<Select
							bare
							value={chosen ?? resolved?.translation ?? translation}
							onChange={(event) => {
								const id = event.target.value as TranslationId
								setChosen(id)
								onTranslationChange(id)
							}}
						>
							{translationOrder.map((id) => (
								<option value={id} key={id}>
									{translationNames[id].short}
								</option>
							))}
						</Select>
						<Icon name="chevron-down" size="sm" aria-hidden="true" />
					</label>
				</div>
				<div className={insertFeedback}>
					{mode === 'search' ? (
						<div className={searchStatus}>
							<p role="status">
								{describeSearch({
									state: search.state,
									shown: hits.length,
									query,
									slow: searchSlow,
								})}
							</p>
							<label className={plainPopup}>
								<VisuallyHidden>Search in</VisuallyHidden>
								<Select bare value={scope} onChange={(event) => setScope(event.target.value)}>
									<option value="all">Whole Bible</option>
									<option value="old">Old Testament</option>
									<option value="new">New Testament</option>
									{(['old', 'new'] satisfies ('old' | 'new')[]).map((testament) => (
										<optgroup
											key={testament}
											label={testament === 'old' ? 'Old Testament books' : 'New Testament books'}
										>
											{books
												.filter((book) => book.testament === testament)
												.map(({ id, name }) => (
													<option value={id} key={id}>
														{name}
													</option>
												))}
										</optgroup>
									))}
								</Select>
								<Icon name="chevron-down" size="sm" aria-hidden="true" />
							</label>
						</div>
					) : (
						<PreviewBody state={state} onPick={setQuery} insist={insist} />
					)}
				</div>
				<BibleSearchResults
					listRef={listbox}
					list={list}
					open={showResults}
					busy={search.state.kind === 'loading' || list?.more === 'loading'}
					active={active}
					reveal={reveal}
					selected={selected}
					translation={chosen ?? translation}
					onPick={(value) => {
						follow.current = null
						pick(value)
					}}
					onLoadMore={search.loadMore}
					onKeyDown={onResultsKey}
				/>
				{capacityError && (
					<p className={insertError} role="alert">
						{capacityError}
					</p>
				)}
				<div className={insertActions} data-testid="insert-actions">
					<Button onClick={() => changeOpen(false)}>Cancel</Button>
					<Button variant="primary" type="submit" disabled={!canAdd} data-testid="add-passage">
						{addLabel}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
