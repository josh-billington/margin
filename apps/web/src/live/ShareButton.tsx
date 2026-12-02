import { useState } from 'react'
import { getSnapshot } from 'tldraw'
import { Button, Popover, PopoverContent, PopoverTrigger } from '@margin/ui'
import { toast } from '@margin/ui/toast'
import { useEditorStore } from '@renderer/app/editorStore'
import { useStudySession } from '@renderer/study/session'
import { createRoom, roomPath } from './api'
import { muted, shareActions, shareAnchor, sharePanel } from './live.css'

/**
 * Web only: start a live room from the study on screen. The room is seeded with a copy of the
 * document; the local study is left as it is, and edits made in the room stay in the room.
 */
export function ShareButton() {
	const editor = useEditorStore((state) => state.editor)
	const title = useStudySession((state) =>
		state.currentId ? state.sessions[state.currentId]?.study.title : undefined,
	)
	const [busy, setBusy] = useState(false)
	if (!editor || title === undefined) return null
	const start = async () => {
		setBusy(true)
		try {
			const roomId = await createRoom({ title, snapshot: getSnapshot(editor.store).document })
			// Straight into the room: the link to pass on is its address, with Copy link in its title bar.
			location.assign(roomPath(roomId))
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error))
			setBusy(false)
		}
	}
	return (
		<div className={shareAnchor}>
			<Popover>
				<PopoverTrigger asChild>
					<Button variant="plain" data-testid="share-study">
						Share
					</Button>
				</PopoverTrigger>
				<PopoverContent align="end" sideOffset={8} className={sharePanel}>
					<p className={muted}>
						Start a live room with a copy of “{title}”. You go straight into the room, and anyone
						you send its link to edits it with you. Your study here stays as it is.
					</p>
					<div className={shareActions}>
						<Button
							variant="primary"
							disabled={busy}
							onClick={() => void start()}
							data-testid="start-room"
						>
							{busy ? 'Starting…' : 'Start live room'}
						</Button>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	)
}
