import { z } from 'zod'
import type { TLStoreSnapshot } from 'tldraw'

const createdSchema = z.object({ roomId: z.uuid() })
const infoSchema = z.object({ title: z.string() })

export const roomPath = (roomId: string) => `/room/${roomId}`
export const roomUrl = (roomId: string) => new URL(roomPath(roomId), location.origin).href
export const roomSocketUrl = (roomId: string) => {
	const url = new URL(`/api/rooms/${roomId}/connect`, location.origin)
	url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
	return url.href
}

/** Seed a new room with a study's document; the room keeps its own copy from then on. */
export async function createRoom({
	title,
	snapshot,
}: {
	title: string
	snapshot: TLStoreSnapshot
}) {
	const response = await fetch('/api/rooms', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ title, snapshot }),
	})
	if (!response.ok) throw new Error(`Margin couldn’t start a room (HTTP ${response.status}).`)
	return createdSchema.parse(await response.json()).roomId
}

export async function roomInfo(roomId: string) {
	const response = await fetch(`/api/rooms/${roomId}`)
	if (response.status === 404) return null
	if (!response.ok) throw new Error(`Margin couldn’t reach the room (HTTP ${response.status}).`)
	return infoSchema.parse(await response.json())
}
