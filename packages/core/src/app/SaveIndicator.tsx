import { useEffect, useRef, useState } from 'react'
import { Button, Icon } from '@margin/ui'
import type { IconName } from '@margin/ui'
import { saveIndicator, saveIndicatorContent } from './SaveIndicator.css'

export type SaveState = 'saved' | 'saving' | 'unsaved' | 'error'
export type ShownSaveState = SaveState | 'quiet'

const states = {
	saved: { label: 'Saved', icon: 'check' },
	saving: { label: 'Saving…', icon: 'loader-circle' },
	unsaved: { label: 'Unsaved changes', icon: 'circle' },
	error: { label: 'Margin couldn’t save', icon: 'triangle-alert' },
} satisfies Record<SaveState, { label: string; icon: IconName }>

export const SAVE_TIMING = {
	savingAfterMs: 1000,
	unsavedAfterMs: 4000,
}

const showsSaved = (shown: ShownSaveState) => shown === 'saved' || shown === 'quiet'
export const shownLabel = (shown: ShownSaveState) =>
	states[shown === 'quiet' ? 'saved' : shown].label

export function nextShown(
	state: SaveState,
	now: ShownSaveState,
): { show: ShownSaveState; later?: { show: ShownSaveState; afterMs: number } } {
	switch (state) {
		case 'error':
			return { show: 'error' }
		case 'saved':
			return { show: 'saved' }
		case 'saving':
			return showsSaved(now)
				? { show: 'quiet', later: { show: 'saving', afterMs: SAVE_TIMING.savingAfterMs } }
				: { show: 'saving' }
		case 'unsaved':
			if (now === 'unsaved') return { show: 'unsaved' }
			return {
				show: showsSaved(now) ? 'quiet' : 'saving',
				later: { show: 'unsaved', afterMs: SAVE_TIMING.unsavedAfterMs },
			}
	}
}

function useShownState(state: SaveState): ShownSaveState {
	const [shown, setShown] = useState<ShownSaveState>(
		state === 'saved' || state === 'error' ? state : 'quiet',
	)
	const current = useRef(shown)
	useEffect(() => {
		current.current = shown
	})
	useEffect(() => {
		const { show, later } = nextShown(state, current.current)
		setShown(show)
		if (!later) return
		const timer = setTimeout(() => setShown(later.show), later.afterMs)
		return () => clearTimeout(timer)
	}, [state])
	return shown === 'saved' && state !== 'saved' ? 'quiet' : shown
}

export function SaveIndicator({
	state,
	onRetry,
	onSaveCopy,
}: {
	state: SaveState
	onRetry?: () => void
	onSaveCopy?: () => void
}) {
	const shown = useShownState(state)
	const message = shown === 'quiet' ? 'saved' : shown
	return (
		<span className={saveIndicator} data-testid="save-indicator" data-state={shown} role="status">
			<span className={saveIndicatorContent} key={message}>
				<Icon name={states[message].icon} size="sm" aria-hidden="true" />
				{shownLabel(shown)}
			</span>
			{shown === 'error' && (
				<>
					<Button variant="text" onClick={onRetry}>
						Try again
					</Button>
					<Button variant="text" onClick={onSaveCopy}>
						Save a copy
					</Button>
				</>
			)}
		</span>
	)
}
