import { useSyncExternalStore } from 'react'
import { platformSchema } from '@margin/contract/ipc/contract'

export const platform = platformSchema.parse(window.margin.platform)

const coarsePointer = matchMedia('(pointer: coarse)')
const subscribeCoarsePointer = (listener: () => void) => {
	coarsePointer.addEventListener('change', listener)
	return () => coarsePointer.removeEventListener('change', listener)
}
export const useCoarsePointer = () =>
	useSyncExternalStore(subscribeCoarsePointer, () => coarsePointer.matches)
