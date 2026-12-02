// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { toast } from '@margin/ui/toast'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Editor } from 'tldraw'
import { TranslationControl } from './TranslationControl'
import { amosFixture } from '../../fixtures/passages'
import type { PassageShape } from '../types'

vi.mock('@margin/ui/toast', () => ({ toast: { error: vi.fn() } }))

const original = {
	id: 'shape:one',
	type: 'passage',
	props: { text: amosFixture, highlights: [] },
} as unknown as PassageShape

/** A passage on a fake canvas whose shape and arrows the test can change mid-request. */
function canvas() {
	const state = {
		shape: original as PassageShape | undefined,
		arrows: [] as { meta: unknown }[],
	}
	const editor = {
		getShape: () => state.shape,
		getBindingsToShape: (_id: string, type: string) => (type === 'arrow' ? state.arrows : []),
		markHistoryStoppingPoint: vi.fn(),
		updateShape: vi.fn(),
	}
	return { state, editor }
}

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
	vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
	vi.clearAllMocks()
	container = document.createElement('div')
	document.body.append(container)
	root = createRoot(container)
})
afterEach(async () => {
	await act(() => root.unmount())
	container.remove()
	vi.unstubAllGlobals()
})

async function render(editor: ReturnType<typeof canvas>['editor']) {
	await act(() =>
		root.render(
			createElement(TranslationControl, {
				editor: editor as unknown as Editor,
				shape: original,
				lockReason: null,
			}),
		),
	)
}
const changeButton = () =>
	[...container.querySelectorAll('button')].find((button) =>
		button.textContent?.startsWith('Chang'),
	)!
const click = (button: HTMLButtonElement) => act(async () => button.click())

it.each(['highlight', 'word arrow', 'text', 'deleted', 'unchanged'])(
	'checks the live passage before translation completes: %s',
	async (mutation) => {
		const { state, editor } = canvas()
		let resolve!: (result: unknown) => void
		vi.stubGlobal('margin', {
			bible: {
				mapPassage: async () => ({ ok: true, data: { kind: 'mapped', ranges: [] } }),
				getPassage: () => new Promise((done) => (resolve = done)),
			},
		})
		await render(editor)
		expect(changeButton().textContent).toBe('Change to JPS 1917')
		await click(changeButton())
		expect(changeButton().textContent).toBe('Changing…')
		expect(changeButton().disabled).toBe(true)

		if (mutation === 'highlight')
			state.shape = {
				...original,
				props: { ...original.props, highlights: [{ start: {}, end: {} }] },
			} as PassageShape
		if (mutation === 'word arrow')
			state.arrows = [
				{ meta: { schemaVersion: 1, target: { verse: amosFixture.verses[0]!.ref, token: 0 } } },
			]
		if (mutation === 'text')
			state.shape = {
				...original,
				props: {
					...original.props,
					text: { ...amosFixture, edition: { ...amosFixture.edition, translationId: 'jps1917' } },
				},
			}
		if (mutation === 'deleted') state.shape = undefined
		await act(async () => resolve({ ok: true, data: 'new translation' }))

		expect(editor.updateShape).toHaveBeenCalledTimes(mutation === 'unchanged' ? 1 : 0)
		expect(changeButton().disabled).toBe(false)
	},
)

it.each(['mapPassage', 'getPassage'])(
	'reports a rejected translation %s and allows retry',
	async (method) => {
		const { editor } = canvas()
		const bible = {
			mapPassage: vi.fn().mockResolvedValue({ ok: true, data: { kind: 'mapped', ranges: [] } }),
			getPassage: vi.fn().mockResolvedValue({ ok: true, data: amosFixture }),
		}
		bible[method as keyof typeof bible].mockRejectedValueOnce(new Error('Transport failure'))
		vi.stubGlobal('margin', { bible })
		await render(editor)
		await click(changeButton())
		expect(toast.error).toHaveBeenCalledWith('Margin couldn’t change the translation. Try again.')
		expect(changeButton().disabled).toBe(false)
		await click(changeButton())
		expect(editor.updateShape).toHaveBeenCalledTimes(1)
	},
)

it('asks before using verses that split or combine, and keeps the passage when declined', async () => {
	const { editor } = canvas()
	const ranges = amosFixture.ranges
	vi.stubGlobal('margin', {
		bible: {
			mapPassage: async () => ({
				ok: true,
				data: { kind: 'confirmation-required', ranges, partialGroups: [], unmapped: [] },
			}),
			getPassage: async () => ({ ok: true, data: amosFixture }),
		},
	})
	await render(editor)
	await click(changeButton())
	const alert = container.querySelector('[role="alert"]')!
	expect(alert.textContent).toContain('JPS 1917 splits or combines these verses.')
	const keep = [...alert.querySelectorAll('button')].find((b) => b.textContent === 'Keep KJV')!
	await click(keep)
	expect(container.querySelector('[role="alert"]')).toBeNull()
	expect(editor.updateShape).not.toHaveBeenCalled()
})
