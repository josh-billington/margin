import { useEffect, useState } from 'react'
import type { InsertionPreview } from '@margin/contract/bible/reference'
import type { MappedPassage } from '@margin/contract/ipc/contract'
import type { TranslationId } from '@margin/contract/bible/types'

export type ResolvedPreview = Extract<InsertionPreview, { kind: 'resolved' }>
export type PreviewState =
	| { status: 'idle' }
	| { status: 'loading' }
	| { status: 'failed'; message: string }
	| { status: 'error'; error: Extract<InsertionPreview, { kind: 'error' }> }
	| {
			status: 'resolved'
			preview: ResolvedPreview
			equivalent: MappedPassage | null
			stale?: boolean
	  }

export function usePreview(
	query: string,
	translationId: TranslationId,
	oldTestamentTranslationId?: TranslationId,
	delay = 200,
): PreviewState {
	const [state, setState] = useState<PreviewState>({ status: 'idle' })
	useEffect(() => {
		const reference = query.trim()
		if (!reference) {
			setState({ status: 'idle' })
			return
		}
		let current = true
		setState((previous) =>
			previous.status === 'resolved' ? { ...previous, stale: true } : { status: 'loading' },
		)
		const timer = setTimeout(() => {
			void (async () => {
				const result = await window.margin.bible.resolveReference({
					reference,
					translationId,
					oldTestamentTranslationId,
				})
				if (!current) return
				if (!result.ok) return setState({ status: 'failed', message: result.error.message })
				if (result.data.kind === 'error') return setState({ status: 'error', error: result.data })
				const preview = result.data
				const mapped = await window.margin.bible.mapPassage({
					from: preview.translation,
					to: preview.translation === 'jps1917' ? 'kjv' : 'jps1917',
					ranges: preview.ranges,
				})
				if (current)
					setState({ status: 'resolved', preview, equivalent: mapped.ok ? mapped.data : null })
			})().catch(() => {
				if (current)
					setState({ status: 'failed', message: 'Margin couldn’t load these verses. Try again.' })
			})
		}, delay)
		return () => {
			current = false
			clearTimeout(timer)
		}
	}, [query, translationId, oldTestamentTranslationId, delay])
	return state
}
