import { Button, cx, Icon, IconButton, TextField } from '@margin/ui'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { openStudy, renameStudy, useStudySession } from '../study/session'
import { createDoubleTap } from '../lib/gestures'
import { rowActions, studyTitleInput } from './Sidebar.css'

export function RenameStudy({
	id,
	title,
	disabled,
	current,
	children,
}: {
	id: string
	title: string
	disabled: boolean
	current: boolean
	children: ReactNode
}) {
	const [value, setValue] = useState(title)
	const [editing, setEditing] = useState(false)
	const titleButton = useRef<HTMLButtonElement>(null)
	const titleInput = useRef<HTMLInputElement>(null)
	const restoreTitleFocus = useRef(false)
	useEffect(() => {
		if (editing) titleInput.current?.select()
		else if (restoreTitleFocus.current) {
			restoreTitleFocus.current = false
			titleButton.current?.focus()
		}
	}, [editing])
	const finish = (save: boolean, restoreFocus: boolean) => {
		if (save && !disabled && useStudySession.getState().currentId === id) renameStudy(value)
		restoreTitleFocus.current = restoreFocus
		setEditing(false)
	}
	const begin = async () => {
		if (disabled) return
		await openStudy(id)
		const state = useStudySession.getState()
		if (state.currentId !== id || state.readOnly || state.closing) return
		setValue(state.sessions[id]?.study.title ?? title)
		setEditing(true)
	}
	const beginRef = useRef(begin)
	beginRef.current = begin
	// Touch does not reliably raise dblclick; a double tap renames as a double click does.
	const [onDoubleTap] = useState(() =>
		createDoubleTap({ onDoubleTap: () => void beginRef.current() }),
	)
	return (
		<>
			<Button
				ref={titleButton}
				variant="row"
				hidden={editing}
				aria-current={current ? 'page' : undefined}
				onClick={() => void openStudy(id)}
				onDoubleClick={() => void begin()}
				onPointerUp={(event) => onDoubleTap(event)}
				onKeyDown={(event) => {
					if (event.key === 'F2' && !disabled) {
						event.preventDefault()
						void begin()
					}
				}}
			>
				{title}
			</Button>
			{editing && (
				<TextField
					ref={titleInput}
					autoFocus
					className={studyTitleInput}
					aria-label="New study title"
					value={value}
					disabled={disabled}
					onChange={(event) => setValue(event.target.value)}
					onBlur={() => finish(true, false)}
					onKeyDown={(event) => {
						event.stopPropagation()
						if (event.nativeEvent.isComposing) return
						if (event.key === 'Enter' || event.key === 'Escape') {
							event.preventDefault()
							finish(event.key === 'Enter', true)
						}
					}}
				/>
			)}
			<span className={cx(rowActions, 'row-actions')} hidden={editing}>
				<IconButton
					row
					disabled={disabled}
					label={`Rename ${title}`}
					tip="Rename"
					onClick={() => void begin()}
				>
					<Icon name="pencil" size="sm" aria-hidden="true" />
				</IconButton>
				{children}
			</span>
		</>
	)
}
