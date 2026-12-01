import { useEffect, useState } from 'react'
import {
	defaultBindingUtils,
	defaultShapeUtils,
	getUserPreferences,
	setUserPreferences,
	useValue,
} from 'tldraw'
import type {
	Editor,
	TLAnyBindingUtilConstructor,
	TLAnyShapeUtilConstructor,
	TLAssetStore,
} from 'tldraw'
import { useSync } from '@tldraw/sync'
import { Button, cx } from '@margin/ui'
import { AppProviders } from '@renderer/app/AppProviders'
import { DialogsHost } from '@renderer/app/DialogsHost'
import { ErrorBoundary } from '@renderer/app/ErrorBoundary'
import { Toolbar } from '@renderer/app/Toolbar'
import { setActiveEditor } from '@renderer/app/editorStore'
import { useGlobalShortcuts } from '@renderer/app/useGlobalShortcuts'
import { appShell, canvasArea, workspace } from '@renderer/app/AppShell.css'
import { titleActions, titleBar, titleLeading } from '@renderer/app/TitleBar.css'
import { MarginCanvas, bindingUtils, shapeUtils } from '@renderer/canvas/MarginCanvas'
import { loadPreferences } from '@renderer/lib/preferences'
import { roomInfo, roomSocketUrl, roomUrl } from './api'
import { people, roomStatus } from './live.css'

/** tldraw's defaults with Margin's utils in place of any of the same type (its arrow). */
function withDefaults<U extends { type: string }>(defaults: readonly U[], custom: readonly U[]) {
	const types = new Set(custom.map((util) => util.type))
	return [...defaults.filter((util) => !types.has(util.type)), ...custom]
}
const syncShapeUtils = withDefaults<TLAnyShapeUtilConstructor>(defaultShapeUtils, shapeUtils)
const syncBindingUtils = withDefaults<TLAnyBindingUtilConstructor>(
	defaultBindingUtils,
	bindingUtils,
)

/** No uploads in the prototype: pasted images and video are refused rather than stored. */
const assets: TLAssetStore = {
	upload: async () => {
		throw new Error('Images can’t be added to a live room yet.')
	},
	resolve: (asset) => asset.props.src,
}

// Cursors carry a name; a browser that has never chosen one gets a short placeholder.
if (!getUserPreferences().name)
	setUserPreferences({
		...getUserPreferences(),
		name: `Reader ${Math.floor(100 + Math.random() * 900)}`,
	})

export function RoomApp({ roomId }: { roomId: string }) {
	useGlobalShortcuts()
	useEffect(() => void loadPreferences(), [])
	const [title, setTitle] = useState<string | null | undefined>(undefined)
	useEffect(() => {
		void roomInfo(roomId).then(
			(info) => setTitle(info ? info.title : null),
			() => setTitle(null),
		)
	}, [roomId])
	const store = useSync({
		uri: roomSocketUrl(roomId),
		assets,
		shapeUtils: syncShapeUtils,
		bindingUtils: syncBindingUtils,
	})
	const [editor, setEditor] = useState<Editor | null>(null)
	useEffect(() => {
		setActiveEditor(editor)
		if (import.meta.env.DEV) window.marginRoom = { editor, store }
	}, [editor, store])
	const count = useValue('collaborators', () => editor?.getCollaborators().length ?? 0, [editor])
	return (
		<AppProviders>
			<div className={appShell}>
				<header className={cx(titleBar, 'title-bar')}>
					<div className={titleLeading}>
						<Button variant="text" onClick={() => location.assign('/')}>
							My studies
						</Button>
					</div>
					<h1 data-testid="room-title">{title ? `${title} · live` : 'Live room'}</h1>
					<div className={titleActions}>
						<span className={people} data-testid="room-people">
							{store.status === 'synced-remote'
								? `${count + 1} ${count === 0 ? 'person' : 'people'} here`
								: store.status === 'loading'
									? 'Connecting…'
									: 'Disconnected'}
						</span>
						<Button onClick={() => void navigator.clipboard.writeText(roomUrl(roomId))}>
							Copy link
						</Button>
					</div>
				</header>
				<div className={workspace}>
					<main className={cx(canvasArea, 'canvas-area')} aria-label="Study canvas">
						{title === null ? (
							<p className={roomStatus}>This room doesn’t exist or has ended.</p>
						) : store.status === 'error' ? (
							<p className={roomStatus}>Margin couldn’t join the room: {store.error.message}</p>
						) : (
							<>
								<ErrorBoundary message="Margin couldn’t display the room.">
									<MarginCanvas store={store} onMount={setEditor} />
								</ErrorBoundary>
								{editor && <Toolbar editor={editor} />}
							</>
						)}
					</main>
				</div>
			</div>
			<ErrorBoundary message="Margin couldn’t display the dialog.">
				<DialogsHost />
			</ErrorBoundary>
		</AppProviders>
	)
}
