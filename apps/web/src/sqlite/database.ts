import { z } from 'zod'
import type { OpenDatabase } from '@margin/services/ports'
import type { OpenReport, WorkerRequest, WorkerResponse } from './protocol'

type Distribute<T> = T extends unknown ? Omit<T, 'id'> : never

/** The `Database` port over the sqlite-wasm worker; one worker serves both corpora. */
export function createOpenDatabase(): OpenDatabase {
	let worker: Worker | undefined
	let nextId = 1
	const pending = new Map<
		number,
		{ resolve: (value: unknown) => void; reject: (error: Error) => void }
	>()
	const call = (request: Distribute<WorkerRequest>) => {
		worker ??= (() => {
			const created = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
			created.onmessage = (event: MessageEvent<WorkerResponse>) => {
				const response = event.data
				const waiting = pending.get(response.id)
				pending.delete(response.id)
				if (!waiting) return
				if (response.ok) waiting.resolve(response.value)
				else waiting.reject(new Error(response.message))
			}
			return created
		})()
		const id = nextId++
		return new Promise<unknown>((resolve, reject) => {
			pending.set(id, { resolve, reject })
			worker!.postMessage({ ...request, id })
		})
	}
	return async (corpus) => {
		const { handle, report } = (await call({ type: 'open', corpus })) as {
			handle: number
			report: OpenReport
		}
		window.marginWebReports.push(report)
		console.info('[margin-web] opened', report)
		const all = async (sql: string, params: readonly unknown[] = []) =>
			(await call({ type: 'all', handle, sql, params })) as readonly unknown[]
		return {
			all,
			get: async (sql, params) => (await all(sql, params))[0],
			userVersion: async () => z.number().parse(await call({ type: 'userVersion', handle })),
			close: async () => {
				await call({ type: 'close', handle })
			},
		}
	}
}
