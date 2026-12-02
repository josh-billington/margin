import { createId } from '@shared/ids'
import { mergeImportedTags, referencedTagIds } from '@shared/study/tags'
import type { Highlight, Tag } from '@shared/study/types'
import { remapHighlightIds } from './duplicate'

interface PassageLike {
	type: string
	props: { highlights?: Highlight[] } & Record<string, unknown>
}

export function prepareImport<S extends PassageLike>(
	shapes: readonly S[],
	sourceTags: readonly Tag[],
	destinationTags: readonly Tag[],
	makeId: () => string = createId,
) {
	const highlightLists = shapes
		.filter((s) => s.type === 'passage')
		.map((s) => s.props.highlights ?? [])
	const known = new Map(sourceTags.map((t) => [t.id, t]))
	const incoming = referencedTagIds(highlightLists).map(
		(id) => known.get(id) ?? { id, name: 'Imported tag', color: 'sky' as const },
	)
	const { tags, idMap, added } = mergeImportedTags(destinationTags, incoming, makeId)
	const mapped = shapes.map((shape) => {
		if (shape.type !== 'passage') return shape
		const highlights = remapHighlightIds(shape.props.highlights ?? [], makeId).map((h) => ({
			...h,
			...(h.tagId ? { tagId: idMap[h.tagId] ?? h.tagId } : {}),
		}))
		return { ...shape, props: { ...shape.props, highlights } }
	})
	return { shapes: mapped, tags, added }
}
