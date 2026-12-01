import { useState } from 'react'
import { getSnapshot } from 'tldraw'
import { Button, Popover, PopoverContent, PopoverTrigger } from '@margin/ui'
import { toast } from '@margin/ui/toast'
import { useEditorStore } from '@renderer/app/editorStore'
import { useStudySession } from '@renderer/study/session'
import { createRoom, roomPath, roomUrl } from './api'
import { muted, shareActions, shareAnchor, shareLink, sharePanel } from './live.css'

/**
 * Web only: start a live room from the study on screen. The room is seeded with a copy of the
 * document; the local study is left as it is, and edits made in the room stay in the room.
 */
export function ShareButton() {
	const editor = useEditorStore((state) => state.editor)
	const title = useStudySession((state) =>
		state.currentId ? state.sessions[state.currentId]?.study.title : undefined,
	)
	const [roomId, setRoomId] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)
	if (!editor || title === undefined) return null
	const start = async () => {
		setBusy(true)
		try {
			setRoomId(
				await createRoom({ title, snapshot: getSnapshot(editor.store).document }),
			)
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error))
		} finally {
			setBusy(false)
		}
	}
	return (
		<div className={shareAnchor}>
			<Popover onOpenChange={(open) => !open && setRoomId(null)}>
				<PopoverTrigger asChild>
					<Button variant="plain" data-testid="share-study">
						Share
					</Button>
				</PopoverTrigger>
				<PopoverContent align="end" sideOffset={8} className={sharePanel}>
					{roomId ? (
						<>
							<p className={muted}>Anyone with this link can see and edit the room.</p>
							<a className={shareLink} href={roomPath(roomId)} data-testid="room-link">
								{roomUrl(roomId)}
							</a>
							<div className={shareActions}>
								<Button
									onClick={() =>
										void navigator.clipboard
											.writeText(roomUrl(roomId))
											.then(() => toast.success('Link copied'))
									}
								>
									Copy link
								</Button>
								<Button
									variant="primary"
									onClick={() => window.open(roomPath(roomId), '_blank', 'noopener')}
								>
									Open room
								</Button>
							</div>
						</>
					) : (
						<>
							<p className={muted}>
								Start a live room with a copy of “{title}”. People with the link edit it together;
								your study here stays as it is.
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
						</>
					)}
				</PopoverContent>
			</Popover>
		</div>
	)
}
