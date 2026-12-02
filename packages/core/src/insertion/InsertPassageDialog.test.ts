// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { toast } from '@margin/ui/toast'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Editor } from 'tldraw'
import type { BibleSearchHit } from '@margin/contract/bible/search'
import { InsertPassageDialog } from './InsertPassageDialog'
import { insertPassages } from '../canvas/tools/commands'

vi.mock('@margin/ui/toast', () => ({ toast: { error: vi.fn() } }))
vi.mock('../canvas/tools/commands', () => ({ insertPassages: vi.fn() }))

const amos = { book: 'AMO', chapter: 1, verse: 3 } as const
const resolved = {
	kind: 'resolved',
	edition: { translationId: 'kjv' },
	ranges: [{ start: amos, end: amos }],
	label: 'Amos 1:3',
	translation: 'kjv',
	numberingSystem: 'kjv',
	notice: null,
}
const hit = (verse: number): BibleSearchHit => ({
	ref: { book: 'GEN', chapter: 1, verse },
	translationId: 'kjv',
	text: 'the',
	matches: [],
})
function deferred<T>() {
	let resolve!: (value: T) => void
	const promise = new Promise<T>((done) => (resolve = done))
	return { promise, resolve }
}

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
	vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
	vi.useFakeTimers()
	vi.clearAllMocks()
	container = document.createElement('div')
	document.body.append(container)
	root = createRoot(container)
})
afterEach(async () => {
	await act(() => root.unmount())
	container.remove()
	vi.useRealTimers()
	vi.unstubAllGlobals()
})

/** Lets the preview and search debounces fire and their requests settle. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(300))

async function render({
	query = 'Amos 1:3',
	hits = [] as BibleSearchHit[],
	getPassage = vi.fn(),
	existing = 0,
	limit = 4000,
} = {}) {
	vi.stubGlobal('margin', {
		bible: {
			resolveReference: async () => ({ ok: true, data: resolved }),
			mapPassage: async () => ({ ok: true, data: { kind: 'mapped', ranges: resolved.ranges } }),
			search: async () => ({
				ok: true,
				data: { hits, counts: { total: hits.length, books: [] }, next: null },
			}),
			getPassage,
		},
	})
	const close = vi.fn()
	await act(() =>
		root.render(
			createElement(InsertPassageDialog, {
				open: true,
				onOpenChange: close,
				initialQuery: query,
				editor: {
					options: { maxShapesPerPage: limit },
					getCurrentPageShapeIds: () => ({ size: existing }),
				} as unknown as Editor,
				translation: 'kjv',
				onTranslationChange: vi.fn(),
			}),
		),
	)
	await settle()
	const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
	const add = dialog.querySelector<HTMLButtonElement>('[data-testid="add-passage"]')!
	return {
		dialog,
		add,
		close,
		submit: () => act(async () => add.click()),
		button: (name: string) =>
			[...dialog.querySelectorAll('button')].find((button) => button.textContent === name)!,
	}
}

/** Selects every result, as Shift+End from the first does. */
async function selectAll(dialog: HTMLElement) {
	const list = dialog.querySelector<HTMLElement>('[role="listbox"]')!
	await act(async () => {
		list.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', shiftKey: true, bubbles: true }))
	})
}

it('rejects more runs than the canvas can hold without fetching or closing', async () => {
	const getPassage = vi.fn()
	const { dialog, add, submit, close } = await render({
		query: 'the',
		hits: [1, 2, 4].map(hit),
		getPassage,
		existing: 3999,
	})
	await selectAll(dialog)
	expect(add.textContent).toBe('Add 3 verses')
	await submit()
	expect(getPassage).not.toHaveBeenCalled()
	expect(close).not.toHaveBeenCalled()
	expect(dialog.textContent).toContain('These verses won’t fit on this canvas. Select fewer verses')
})

it('fits consecutive verses together and fetches only eight blocks at a time', async () => {
	const firstBatch = deferred<{ ok: true; data: string }>()
	const getPassage = vi.fn(() => firstBatch.promise)
	const { dialog, submit, close } = await render({
		query: 'the',
		hits: [1, 2, 4, 6, 8, 10, 12, 14, 16, 18].map(hit),
		getPassage,
		existing: 3991,
	})
	await selectAll(dialog)
	await submit()
	expect(getPassage).toHaveBeenCalledTimes(8)
	expect(getPassage).toHaveBeenNthCalledWith(1, {
		translationId: 'kjv',
		ranges: [
			{ start: { book: 'GEN', chapter: 1, verse: 1 }, end: { book: 'GEN', chapter: 1, verse: 2 } },
		],
	})
	await act(async () => firstBatch.resolve({ ok: true, data: 'passage' }))
	expect(getPassage).toHaveBeenCalledTimes(9)
	expect(insertPassages).toHaveBeenCalledWith(expect.anything(), Array(9).fill('passage'))
	expect(close).toHaveBeenCalledWith(false)
})

it.each(['Cancel', 'Escape', 'unmount'])(
	'discards a pending insertion after %s',
	async (action) => {
		const response = deferred<unknown>()
		const { dialog, submit, close, button } = await render({
			getPassage: vi.fn(() => response.promise),
		})
		await submit()
		if (action === 'Cancel') await act(async () => button('Cancel').click())
		else if (action === 'Escape')
			await act(async () => {
				dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
			})
		else await act(() => root.unmount())
		await act(async () => response.resolve({ ok: true, data: 'delayed passage' }))
		expect(insertPassages).not.toHaveBeenCalled()
		expect(close).toHaveBeenCalledTimes(action === 'unmount' ? 0 : 1)
		if (action === 'unmount') root = createRoot(container)
	},
)

it('reports a rejected insertion request and allows another attempt', async () => {
	const getPassage = vi
		.fn()
		.mockRejectedValueOnce(new Error('Transport failure'))
		.mockResolvedValueOnce({ ok: true, data: 'passage' })
	const { add, submit } = await render({ getPassage })
	expect(add.textContent).toBe('Add verse')
	await submit()
	expect(toast.error).toHaveBeenCalledWith('Margin couldn’t load the verses. Try again.')
	expect(add.disabled).toBe(false)
	await submit()
	expect(insertPassages).toHaveBeenCalledTimes(1)
})
