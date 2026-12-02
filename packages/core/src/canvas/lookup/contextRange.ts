import type { PassageText } from '@margin/contract/bible/types'
import type { WordTarget } from '@margin/contract/study/types'
import { wordIndex } from '../highlights/ranges'
import type { TagRequest } from '../highlights/tagging'

export function contextLookupRequest(
	text: PassageText,
	passageId: string,
	selection: TagRequest | null,
	clicked: WordTarget,
	point: { x: number; y: number },
): TagRequest {
	if (selection?.passageId === passageId) {
		const at = wordIndex(text, clicked),
			start = wordIndex(text, selection.start),
			end = wordIndex(text, selection.end)
		if (at >= Math.min(start, end) && at <= Math.max(start, end)) return selection
	}
	return { passageId, start: clicked, end: clicked, ...point }
}
