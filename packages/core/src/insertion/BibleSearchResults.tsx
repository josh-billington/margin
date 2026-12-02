import { Button, cx, Spinner } from '@margin/ui'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import type { BibleSearchHit } from '@margin/contract/bible/search'
import type { BookId, TranslationId } from '@margin/contract/bible/types'
import { formatRange, translationNames } from './labels'
import type { SearchList } from './useBibleSearch'
import { useSearchVirtualizer } from './useSearchVirtualizer'
import {
	searchEnd,
	searchGroupHeading,
	searchHit,
	searchHitRef,
	searchHitText,
	searchResults,
	searchRow,
	searchRows,
	searchSection,
} from './InsertPassageDialog.css'
import { bookById } from '@margin/contract/bible/refs'

function VerseSnippet({ text, matches }: BibleSearchHit) {
	let offset = 0
	return (
		<>
			{matches.map(([start, end]) => {
				const before = text.slice(offset, start)
				offset = end
				return (
					<span key={start}>
						{before}
						<mark>{text.slice(start, end)}</mark>
					</span>
				)
			})}
			{text.slice(offset)}
		</>
	)
}

export const searchOptionId = (index: number) => `search-hit-${index}`

export type SearchPick = { index: number; kind: 'select' | 'toggle' | 'range' | 'add' }

const PREFETCH_ROWS = 50

export type Row =
	| { kind: 'heading'; book: BookId; total: number; last: number }
	| { kind: 'hit'; hit: number; heading: number }
	| { kind: 'end' }

function flatten(
	hits: SearchList['hits'],
	counts: SearchList['counts'],
	more: boolean,
): { rows: Row[]; rowOfHit: Int32Array } {
	const totals = new Map(counts.books.map(({ book, total }) => [book, total]))
	const rows: Row[] = []
	const rowOfHit = new Int32Array(hits.length)
	let heading = -1
	hits.forEach((hit, index) => {
		const current = rows[heading]
		if (current?.kind !== 'heading' || current.book !== hit.ref.book) {
			heading = rows.length
			rows.push({
				kind: 'heading',
				book: hit.ref.book,
				total: totals.get(hit.ref.book) ?? 0,
				last: 0,
			})
		}
		const row = rows[heading]
		if (row?.kind === 'heading') row.last = rows.length
		rowOfHit[index] = rows.length
		rows.push({ kind: 'hit', hit: index, heading })
	})
	if (more) rows.push({ kind: 'end' })
	return { rows, rowOfHit }
}

function Heading({ book, total }: { book: BookId; total: number }) {
	return (
		<>
			{bookById(book)?.name}
			<span>{total.toLocaleString()}</span>
		</>
	)
}

interface HitRowProps {
	hit: BibleSearchHit
	index: number
	row: number
	start: number
	setSize: number
	selected: boolean
	active: boolean
	translation: string | undefined
	onPick: (pick: SearchPick) => void
	measure: (node: HTMLElement | null) => void
}

const HitRow = memo(function HitRow({
	hit,
	index,
	row,
	start,
	setSize,
	selected,
	active,
	translation,
	onPick,
	measure,
}: HitRowProps) {
	return (
		<div
			ref={measure}
			data-index={row}
			id={searchOptionId(index)}
			role="option"
			aria-selected={selected}
			aria-setsize={setSize}
			aria-posinset={index + 1}
			data-active={active}
			className={cx(searchRow, searchHit)}
			data-row="hit"
			style={{ transform: `translateY(${start}px)` }}
			onMouseDown={(event) => event.preventDefault()}
			onClick={(event) =>
				onPick({
					index,
					kind: event.shiftKey ? 'range' : event.metaKey || event.ctrlKey ? 'toggle' : 'select',
				})
			}
			onDoubleClick={() => onPick({ index, kind: 'add' })}
		>
			<span className={searchHitRef} data-testid="search-hit-ref">
				{formatRange({ start: hit.ref, end: hit.ref })}
				{translation && <span> · {translation}</span>}
			</span>{' '}
			<span className={searchHitText}>
				<VerseSnippet {...hit} />
			</span>
		</div>
	)
})

function useLatest<T>(value: T) {
	const ref = useRef(value)
	useLayoutEffect(() => {
		ref.current = value
	})
	return ref
}

interface RowsProps {
	list: SearchList
	scroller: RefObject<HTMLDivElement | null>
	active: number
	reveal: number
	selected: ReadonlySet<number>
	translation: TranslationId
	onPick: (pick: SearchPick) => void
	onLoadMore: () => void
}

function SearchRows({
	list,
	scroller,
	active,
	reveal,
	selected,
	translation,
	onPick,
	onLoadMore,
}: RowsProps) {
	const { hits, counts } = list
	const more = list.next !== null
	const { rows, rowOfHit } = useMemo(() => flatten(hits, counts, more), [hits, counts, more])
	useLayoutEffect(() => {
		scroller.current?.scrollTo({ top: 0 })
	}, [scroller])
	const activeRow = rowOfHit[active] ?? -1
	const virtualizer = useSearchVirtualizer({ rows, hits, scroller, activeRow, reveal })
	const items = virtualizer.getVirtualItems()
	const measurements = virtualizer.measurementsCache

	const loadMore = useLatest(onLoadMore)
	const end = virtualizer.range?.endIndex ?? -1
	const wantsMore = more && list.more === 'idle' && end >= rows.length - 1 - PREFETCH_ROWS
	useEffect(() => {
		if (wantsMore) loadMore.current()
	}, [wantsMore, hits.length, loadMore])

	const latestPick = useLatest(onPick)
	const pick = useCallback((value: SearchPick) => latestPick.current(value), [latestPick])

	const sections = new Set<number>()
	for (const item of items) {
		const row = rows[item.index]
		if (row?.kind === 'heading') sections.add(item.index)
		else if (row?.kind === 'hit') sections.add(row.heading)
	}

	return (
		<div className={searchRows} style={{ height: virtualizer.getTotalSize() }}>
			{items.map((item) => {
				const row = rows[item.index]
				if (row?.kind === 'hit') {
					const hit = list.hits[row.hit]
					if (!hit) return null
					return (
						<HitRow
							key={item.key}
							hit={hit}
							index={row.hit}
							row={item.index}
							start={item.start}
							setSize={list.counts.total}
							selected={selected.has(row.hit)}
							active={row.hit === active}
							translation={
								hit.translationId === translation
									? undefined
									: translationNames[hit.translationId].short
							}
							onPick={pick}
							measure={virtualizer.measureElement}
						/>
					)
				}
				if (row?.kind === 'heading')
					return (
						<div
							key={item.key}
							ref={virtualizer.measureElement}
							data-index={item.index}
							className={cx(searchRow, searchGroupHeading)}
							data-row="heading"
							data-placeholder=""
							role="presentation"
							aria-hidden="true"
							style={{ transform: `translateY(${item.start}px)` }}
						>
							<Heading book={row.book} total={row.total} />
						</div>
					)
				return (
					<div
						key={item.key}
						ref={virtualizer.measureElement}
						data-index={item.index}
						className={cx(searchRow, searchEnd)}
						data-row="end"
						role="none"
						style={{ transform: `translateY(${item.start}px)` }}
					>
						{list.more === 'error' ? (
							<p role="alert">
								Couldn’t load more verses.{' '}
								<Button
									variant="text"
									tabIndex={-1}
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => loadMore.current()}
								>
									Try again
								</Button>
							</p>
						) : (
							list.more === 'loading' && <Spinner label={null} />
						)}
					</div>
				)
			})}
			{[...sections].map((index) => {
				const row = rows[index]
				const top = measurements[index]
				const bottom = row?.kind === 'heading' ? measurements[row.last] : undefined
				if (row?.kind !== 'heading' || !top || !bottom) return null
				return (
					<div
						key={`section:${row.book}`}
						className={searchSection}
						aria-hidden="true"
						style={{ top: top.start, height: bottom.end - top.start }}
					>
						<div className={searchGroupHeading} onMouseDown={(event) => event.preventDefault()}>
							<Heading book={row.book} total={row.total} />
						</div>
					</div>
				)
			})}
		</div>
	)
}

export function BibleSearchResults({
	listRef,
	list,
	open,
	busy,
	active,
	reveal,
	selected,
	translation,
	onPick,
	onLoadMore,
	onKeyDown,
}: {
	listRef: RefObject<HTMLDivElement | null>
	list: SearchList | undefined
	open: boolean
	busy: boolean
	active: number
	reveal: number
	selected: ReadonlySet<number>
	translation: TranslationId
	onPick: (pick: SearchPick) => void
	onLoadMore: () => void
	onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void
}) {
	return (
		<div
			ref={listRef}
			id="search-results"
			role="listbox"
			aria-label="Matching verses"
			aria-multiselectable="true"
			aria-busy={busy}
			aria-activedescendant={open ? searchOptionId(active) : undefined}
			tabIndex={open ? 0 : -1}
			className={searchResults}
			data-open={open}
			onKeyDown={onKeyDown}
		>
			{open && list && (
				<SearchRows
					key={list.key}
					list={list}
					scroller={listRef}
					active={active}
					reveal={reveal}
					selected={selected}
					translation={translation}
					onPick={onPick}
					onLoadMore={onLoadMore}
				/>
			)}
		</div>
	)
}
