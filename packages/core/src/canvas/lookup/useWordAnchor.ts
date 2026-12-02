import { useEffect, useMemo, useRef } from 'react'
import type { Editor } from 'tldraw'
import type { WordTarget } from '@margin/contract/study/types'
import { verseKey } from '@margin/contract/bible/refs'
import type { TagRequest } from '../highlights/tagging'
import { useLookup } from './store'
import { lookupTarget } from './LookupPopover.css'
import { passageText } from '../shapes/passage/PassageComponent.css'
import { titleBar } from '../../app/TitleBar.css'

export function wordElement(editor: Editor, passageId: string, target: WordTarget) {
	return [...editor.getContainer().querySelectorAll<HTMLElement>('[data-word]')].find(
		(element) =>
			element.dataset.passageId === passageId &&
			element.dataset.verseRef === verseKey(target.verse) &&
			element.dataset.tokenIndex === String(target.token),
	)
}

/**
 * Anchors the lookup to the word it reads, marks that word, and closes the lookup once the word
 * scrolls out of view or the canvas hides. Closing returns focus to the passage.
 */
export function useWordAnchor({
	editor,
	passageId,
	target,
	request,
}: {
	editor: Editor
	passageId: string
	target: WordTarget
	request: TagRequest
}) {
	const currentTarget = useRef(target)
	currentTarget.current = target
	const close = () => {
		if (useLookup.getState().request !== request) return
		useLookup.setState({ request: null })
		wordElement(editor, passageId, currentTarget.current)
			?.closest<HTMLElement>(`.${passageText}`)
			?.focus({ preventScroll: true })
	}
	const closeRef = useRef(close)
	closeRef.current = close
	const anchor = useMemo(
		() => ({
			current: {
				getBoundingClientRect: () =>
					wordElement(editor, passageId, currentTarget.current)?.getBoundingClientRect() ??
					new DOMRect(request.x, request.y, 0, 0),
			},
		}),
		[editor, passageId, request.x, request.y],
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
			const element = wordElement(editor, passageId, currentTarget.current)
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
	}, [editor, passageId, collisionPadding])
	return { anchor, collisionPadding, close }
}
