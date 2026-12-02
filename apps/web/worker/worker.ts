import { DurableObject } from 'cloudflare:workers'
import {
	DurableObjectSqliteSyncWrapper,
	SQLiteSyncStorage,
	TLSocketRoom,
	TLSyncErrorCloseEventReason,
	type WebSocketMinimal,
} from '@tldraw/sync-core'
import type { TLStoreSnapshot } from '@tldraw/tlschema'
import { schema } from './schema'

/**
 * Live rooms for the web prototype. Deliberately smaller than tldraw's sync-cloudflare template
 * (see docs/plans/web-multiplayer.md, "Do not copy the template as it is"): rooms are created only
 * by POST with a seed document, never by visiting a name; there is no /api/unfurl proxy and no
 * upload route or R2 binding; observability is off; an idle room deletes itself.
 *
 * Limits, sized for a handful of testers rather than abuse: a seed document of at most 4 MiB, a room
 * that turns read-only past 16 MiB stored, about 30 messages a second per connection (tldraw sends
 * at most 30), and 12 new rooms an hour from one address.
 *
 * Not done yet: roles (every connection can edit), presence limits, and the in-memory buffering
 * that would cut rows written.
 */
interface Env {
	ROOMS: DurableObjectNamespace<LiveRoom>
	CREATE_LIMITS: DurableObjectNamespace<CreateLimit>
	ASSETS: Fetcher
}

const IDLE_MS = 24 * 60 * 60 * 1000
const MAX_SEED_BYTES = 4 * 1024 * 1024
const MAX_ROOM_BYTES = 16 * 1024 * 1024
/** Per connection: a burst of this many messages, refilled at MESSAGES_PER_SECOND. */
const MESSAGE_BURST = 120
const MESSAGES_PER_SECOND = 40
const CREATES_PER_WINDOW = 12
const CREATE_WINDOW_MS = 60 * 60 * 1000
const roomIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export class LiveRoom extends DurableObject<Env> {
	private room: TLSocketRoom | null = null
	private readonly sql = new DurableObjectSqliteSyncWrapper(this.ctx.storage)

	private open() {
		if (this.room) return this.room
		if (!SQLiteSyncStorage.hasBeenInitialized(this.sql)) return null
		this.room = new TLSocketRoom({
			schema,
			storage: new SQLiteSyncStorage({ sql: this.sql }),
			onSessionRemoved: (_room, { numSessionsRemaining }) => {
				if (numSessionsRemaining === 0) void this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
			},
		})
		return this.room
	}

	/** Seed the room. Throws if the document doesn't fit the schema. */
	async create({ title, snapshot }: { title: string; snapshot: TLStoreSnapshot }) {
		if (SQLiteSyncStorage.hasBeenInitialized(this.sql)) throw new Error('Room exists')
		const migrated = schema.migrateStoreSnapshot(snapshot)
		if (migrated.type === 'error') throw new Error(`Snapshot does not migrate: ${migrated.reason}`)
		for (const record of Object.values(migrated.value))
			schema.validateRecord(null as never, record, 'initialize', null)
		new SQLiteSyncStorage({ sql: this.sql, snapshot })
		await this.ctx.storage.put('title', title)
		await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
	}

	async info() {
		if (!SQLiteSyncStorage.hasBeenInitialized(this.sql)) return null
		return { title: (await this.ctx.storage.get<string>('title')) ?? 'Untitled' }
	}

	override async fetch(request: Request) {
		const room = this.open()
		if (!room) return new Response('No such room', { status: 404 })
		const sessionId = new URL(request.url).searchParams.get('sessionId')
		if (!sessionId) return new Response('Missing sessionId', { status: 400 })
		const { 0: client, 1: server } = new WebSocketPair()
		server.accept()
		await this.ctx.storage.deleteAlarm()
		// The room sees this wrapper, not the socket, so every message passes the rate check first.
		const socket: WebSocketMinimal = {
			send: (data) => server.send(data),
			close: (code, reason) => server.close(code, reason),
			get readyState() {
				return server.readyState
			},
		}
		const full = () => this.ctx.storage.sql.databaseSize > MAX_ROOM_BYTES
		const readOnly = full()
		let tokens = MESSAGE_BURST
		let last = Date.now()
		server.addEventListener('message', (event) => {
			const now = Date.now()
			tokens = Math.min(MESSAGE_BURST, tokens + ((now - last) / 1000) * MESSAGES_PER_SECOND)
			last = now
			if (tokens < 1) return room.closeSession(sessionId, TLSyncErrorCloseEventReason.RATE_LIMITED)
			tokens -= 1
			// Past the size cap, drop the session; the client reconnects and gets a read-only one.
			if (!readOnly && full()) return room.closeSession(sessionId)
			room.handleSocketMessage(sessionId, event.data, socket)
		})
		server.addEventListener('close', () => room.handleSocketClose(sessionId, socket))
		server.addEventListener('error', () => room.handleSocketError(sessionId, socket))
		room.handleSocketConnect({ sessionId, socket, isReadonly: readOnly })
		return new Response(null, { status: 101, webSocket: client })
	}

	override async alarm() {
		if (this.room && this.room.getNumActiveSessions() > 0) return
		this.room?.close()
		this.room = null
		await this.ctx.storage.deleteAll()
	}
}

/** One per client address: when it last created rooms, to cap how fast it can. */
export class CreateLimit extends DurableObject<Env> {
	async take() {
		const now = Date.now()
		const recent = ((await this.ctx.storage.get<number[]>('times')) ?? []).filter(
			(time) => now - time < CREATE_WINDOW_MS,
		)
		if (recent.length >= CREATES_PER_WINDOW) return false
		recent.push(now)
		await this.ctx.storage.put('times', recent)
		await this.ctx.storage.setAlarm(now + CREATE_WINDOW_MS)
		return true
	}

	override async alarm() {
		await this.ctx.storage.deleteAll()
	}
}

const noindex = { 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' }

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', ...noindex },
	})

/** The request body as text, or null once it passes `max` bytes. */
async function readCapped(request: Request, max: number) {
	if (Number(request.headers.get('Content-Length') ?? 0) > max) return null
	if (!request.body) return ''
	const chunks: Uint8Array[] = []
	let total = 0
	for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
		total += chunk.byteLength
		if (total > max) return null
		chunks.push(chunk)
	}
	const bytes = new Uint8Array(total)
	let offset = 0
	for (const chunk of chunks) {
		bytes.set(chunk, offset)
		offset += chunk.byteLength
	}
	return new TextDecoder().decode(bytes)
}

/**
 * The corpora, stored in the assets as `<name>.sqlite.br`, sent as `<name>.sqlite` with
 * `Content-Encoding: br` so the browser decodes them as they download. Static assets alone would
 * send the brotli bytes as they are, with no encoding header; `encodeBody: 'manual'` stops the
 * runtime from compressing them again.
 */
async function serveCorpus(request: Request, env: Env) {
	const url = new URL(request.url)
	const brotli = url.pathname.endsWith('.sqlite')
	const asset = await env.ASSETS.fetch(new URL(brotli ? `${url.pathname}.br` : url.pathname, url))
	// A missing file comes back as the app's index.html (single-page fallback).
	if (!asset.ok || asset.headers.get('Content-Type')?.startsWith('text/html'))
		return new Response('Not found', { status: 404, headers: noindex })
	if (!brotli)
		return new Response(asset.body, {
			headers: {
				'Content-Type': asset.headers.get('Content-Type') ?? 'application/json',
				'Cache-Control': 'no-cache',
				...noindex,
			},
		})
	return new Response(asset.body, {
		encodeBody: 'manual',
		headers: {
			'Content-Type': 'application/vnd.sqlite3',
			'Content-Encoding': 'br',
			'Cache-Control': 'public, max-age=31536000, immutable',
			...noindex,
		},
	})
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url)
		const parts = url.pathname.split('/').filter(Boolean)
		if (parts[0] === 'corpus') return serveCorpus(request, env)
		if (parts[0] !== 'api' || parts[1] !== 'rooms') return json({ error: 'Not found' }, 404)
		if (parts.length === 2 && request.method === 'POST') {
			const text = await readCapped(request, MAX_SEED_BYTES)
			if (text === null) return json({ error: 'Study too large' }, 413)
			const address = request.headers.get('CF-Connecting-IP') ?? 'local'
			const limit = env.CREATE_LIMITS.get(env.CREATE_LIMITS.idFromName(address))
			if (!(await limit.take())) return json({ error: 'Too many new rooms; try again later' }, 429)
			let body: { title?: unknown; snapshot?: unknown }
			try {
				body = JSON.parse(text) as typeof body
			} catch {
				return json({ error: 'Invalid study' }, 400)
			}
			if (typeof body.snapshot !== 'object' || body.snapshot === null)
				return json({ error: 'Missing snapshot' }, 400)
			const roomId = crypto.randomUUID()
			const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId))
			try {
				await stub.create({
					title: typeof body.title === 'string' ? body.title.slice(0, 200) : 'Untitled',
					snapshot: body.snapshot as TLStoreSnapshot,
				})
			} catch (error) {
				return json({ error: error instanceof Error ? error.message : 'Invalid study' }, 400)
			}
			return json({ roomId }, 201)
		}
		const roomId = parts[2]
		if (!roomId || !roomIdPattern.test(roomId)) return json({ error: 'Not found' }, 404)
		const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId))
		if (parts.length === 3 && request.method === 'GET') {
			const info = await stub.info()
			return info ? json(info) : json({ error: 'Not found' }, 404)
		}
		if (parts.length === 4 && parts[3] === 'connect') {
			if (request.headers.get('Upgrade') !== 'websocket')
				return json({ error: 'Expected a WebSocket' }, 426)
			return stub.fetch(request)
		}
		return json({ error: 'Not found' }, 404)
	},
}
