import { useState } from 'react'
import { defaultUserPreferences, getUserPreferences, setUserPreferences, useValue } from 'tldraw'
import type { TLStore } from 'tldraw'
import { Popover, PopoverContent, PopoverTrigger, TextField, Tooltip, cx } from '@margin/ui'
import { avatar, avatarButton, avatarMore, avatars, namePanel, people, peopleRow } from './live.css'

/** Circles shown before the rest fold into a "+N". */
const MAX_SHOWN = 5

interface Person {
	id: string
	name: string
	color: string
}

/** Black or white, whichever contrasts more with `color`: on any colour that is at least 4.58:1. */
function inkOn(color: string) {
	const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1]
	if (!hex) return '#000'
	const channel = (offset: number) => {
		const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
	}
	const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
	// Contrast with black is (L + 0.05) / 0.05 and with white 1.05 / (L + 0.05); they meet here.
	return luminance > 0.179 ? '#000' : '#fff'
}

const initial = (name: string) => (name.trim()[0] ?? '?').toLocaleUpperCase()

/** A person's circle: their initial on their cursor colour. */
const circle = (person: Person) => ({
	style: { background: person.color, color: inkOn(person.color) },
	'data-testid': 'person',
	'data-name': person.name,
	children: initial(person.name),
})

/** Your own circle: a button that opens a field for your name. */
function Me({ person }: { person: Person }) {
	const [open, setOpen] = useState(false)
	const [draft, setDraft] = useState(person.name)
	const rename = (value: string) => {
		setDraft(value)
		const name = value.trim()
		// tldraw's preferences carry the name to the cursor and to everyone else in the room.
		if (name) setUserPreferences({ ...getUserPreferences(), name })
	}
	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				setOpen(next)
				setDraft(person.name)
			}}
		>
			<Tooltip content={`${person.name} (you)`} side="bottom">
				<PopoverTrigger asChild>
					<button
						type="button"
						className={cx(avatar, avatarButton)}
						aria-label={`Your name: ${person.name}`}
						data-self=""
						{...circle(person)}
					/>
				</PopoverTrigger>
			</Tooltip>
			<PopoverContent align="end" sideOffset={8} className={namePanel}>
				<form
					onSubmit={(event) => {
						event.preventDefault()
						setOpen(false)
					}}
				>
					<label>
						Your name
						<TextField
							value={draft}
							maxLength={40}
							autoComplete="off"
							spellCheck={false}
							onChange={(event) => rename(event.target.value)}
							data-testid="your-name"
						/>
					</label>
				</form>
			</PopoverContent>
		</Popover>
	)
}

/**
 * Everyone in a live room, you first. Every other session counts, including your own other tabs:
 * the store's presence records, not `getCollaborators`, which drops sessions with your user id.
 */
export function People({ store, status }: { store: TLStore | null; status: string | null }) {
	const prefs = useValue('user preferences', () => getUserPreferences(), [])
	const others = useValue(
		'other sessions',
		() =>
			store
				? store.query
						.records('instance_presence')
						.get()
						.map((presence) => ({
							id: presence.id,
							name: presence.userName.trim() || 'Someone',
							color: presence.color,
						}))
						.sort((a, b) => a.id.localeCompare(b.id))
				: [],
		[store],
	)
	const me: Person = {
		id: 'me',
		name: prefs.name?.trim() || 'You',
		color: prefs.color ?? defaultUserPreferences.color,
	}
	const shown = others.length + 1 > MAX_SHOWN ? others.slice(0, MAX_SHOWN - 2) : others
	const rest = others.slice(shown.length)
	return (
		<div className={peopleRow} data-testid="room-people">
			{status && <span className={people}>{status}</span>}
			{store && (
				<ul className={avatars} aria-label="People in this room">
					<li>
						<Me person={me} />
					</li>
					{shown.map((person) => (
						<li key={person.id}>
							<Tooltip content={person.name} side="bottom">
								<span className={avatar} role="img" aria-label={person.name} {...circle(person)} />
							</Tooltip>
						</li>
					))}
					{rest.length > 0 && (
						<li>
							<Tooltip content={rest.map((person) => person.name).join(', ')} side="bottom">
								<span
									className={cx(avatar, avatarMore)}
									role="img"
									aria-label={`${rest.length} more: ${rest.map((person) => person.name).join(', ')}`}
								>
									+{rest.length}
								</span>
							</Tooltip>
						</li>
					)}
				</ul>
			)}
		</div>
	)
}
