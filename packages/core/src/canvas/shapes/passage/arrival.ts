import { atom } from 'tldraw'
import type { TLShapeId } from 'tldraw'

export type Arrival = 'pending' | 'in'

export const arrivals = atom<ReadonlyMap<TLShapeId, Arrival>>('arrivals', new Map())

export function setArrival(ids: readonly TLShapeId[], arrival: Arrival | null) {
	const next = new Map(arrivals.get())
	for (const id of ids) {
		if (arrival) next.set(id, arrival)
		else next.delete(id)
	}
	arrivals.set(next)
}
