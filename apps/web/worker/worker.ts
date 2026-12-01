import { DurableObject } from 'cloudflare:workers'
import {
	DurableObjectSqliteSyncWrapper,
	SQLiteSyncStorage,
	TLSocketRoom,
} from '@tldraw/sync-core'
import type { TLStoreSnapshot } from '@tldraw/tlschema'
import { schema } from './schema'

/**
 * Live rooms for the web prototype. Deliberately smaller than tldraw's sync-cloudflare template
 * (see docs/plans/web-multiplayer.md, "Do not copy the template as it is"): rooms are created only
 * by POST with a seed document, never by visiting a name; there is no /api/unfurl proxy and no
 * upload route or R2 binding; observability is off; an idle room deletes itself.
 *
 * Not done yet: roles (every connection can edit), presence limits, rate and size caps per socket,
 * and the in-memory buffering that would cut rows written.
 */
interface Env {
	ROOMS: DurableObjectNamespace<LiveRoom>
}

const IDLE_MS = 24 * 60 * 60 * 1000
const MAX_SEED_BYTES = 8 * 1024 * 1024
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
		for (const record of Object.values(migrated.value)) schema.validateRecord(null as never, record, 'initialize', null)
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
		room.handleSocketConnect({ sessionId, socket: server })
		return new Response(null, { status: 101, webSocket: client })
	}

	override async alarm() {
		if (this.room && this.room.getNumActiveSessions() > 0) return
		this.room?.close()
		this.room = null
		await this.ctx.storage.deleteAll()
	}
}

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', 'Referrer-Policy': 'no-referrer' },
	})

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url)
		const parts = url.pathname.split('/').filter(Boolean)
		if (parts[0] !== 'api' || parts[1] !== 'rooms') return json({ error: 'Not found' }, 404)
		if (parts.length === 2 && request.method === 'POST') {
			const length = Number(request.headers.get('Content-Length') ?? 0)
			if (length > MAX_SEED_BYTES) return json({ error: 'Study too large' }, 413)
			const body = (await request.json()) as { title?: unknown; snapshot?: unknown }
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
