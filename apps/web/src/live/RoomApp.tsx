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
import { TitleField } from '@renderer/app/TitleBar'
import { titleActions, titleBar, titleLeading } from '@renderer/app/TitleBar.css'
import { MarginCanvas, bindingUtils, shapeUtils } from '@renderer/canvas/MarginCanvas'
import { loadPreferences } from '@renderer/lib/preferences'
import { roomInfo, roomSocketUrl, roomUrl } from './api'
import { roomStatus } from './live.css'
import { pickColor } from './colors'
import { pickName } from './names'
import { People } from './People'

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

// Cursors carry a name: a browser without one (or with the old `Reader 123` placeholder) gets a
// name from the Bible straight away, so it never joins nameless.
let freshName = false
{
	const prefs = getUserPreferences()
	if (!prefs.name || /^Reader \d{3}$/.test(prefs.name)) {
		setUserPreferences({ ...prefs, name: pickName() })
		freshName = true
	}
}

export function RoomApp({ roomId }: { roomId: string }) {
	useGlobalShortcuts()
	useEffect(() => void loadPreferences(), [])
	const [title, setTitle] = useState<string | null | undefined>(undefined)
	// Only a 404 means the room is gone; an unreachable server is retried, as the socket is.
	useEffect(() => {
		let cancelled = false
		let retry: ReturnType<typeof setTimeout> | undefined
		const load = () =>
			void roomInfo(roomId).then(
				(info) => !cancelled && setTitle(info ? info.title : null),
				() => {
					if (!cancelled) retry = setTimeout(load, 2000)
				},
			)
		load()
		return () => {
			cancelled = true
			clearTimeout(retry)
		}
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
	const synced = store.status === 'synced-remote' ? store.store : null
	// The title everyone sees is the document's name, which syncs like the rest of it; until someone
	// renames the study it is the title the room was started with.
	const documentName = useValue('document name', () => editor?.getDocumentSettings().name ?? '', [
		editor,
	])
	const shownTitle = documentName || title
	// Once the room has loaded and its people are known: a name just given that someone there
	// already has is swapped for one no one has, and so is a cursor colour someone else is using
	// (tldraw has twelve), so people can be told apart by it.
	useEffect(() => {
		if (!synced) return
		const prefs = getUserPreferences()
		const others = synced.query
			.records('instance_presence')
			.get()
			.filter((presence) => presence.userId !== prefs.id)
		const next = { ...prefs }
		const names = others.map((presence) => presence.userName)
		if (freshName && prefs.name && names.includes(prefs.name)) next.name = pickName(names)
		freshName = false
		const colors = others.map((presence) => presence.color.toUpperCase())
		if (prefs.color && colors.includes(prefs.color.toUpperCase())) next.color = pickColor(colors)
		if (next.name !== prefs.name || next.color !== prefs.color) setUserPreferences(next)
	}, [synced])
	return (
		<AppProviders>
			<div className={appShell}>
				<header className={cx(titleBar, 'title-bar')}>
					<div className={titleLeading} />
					<h1 data-testid="room-title">
						{shownTitle && (
							<TitleField
								key={shownTitle}
								title={shownTitle}
								onRename={editor ? (name) => editor.updateDocumentSettings({ name }) : undefined}
							/>
						)}
					</h1>
					<div className={titleActions}>
						<People
							store={synced}
							status={
								store.status === 'loading'
									? 'Connecting…'
									: store.status === 'error'
										? 'Disconnected'
										: store.connectionStatus === 'offline'
											? 'Reconnecting…'
											: null
							}
						/>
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
