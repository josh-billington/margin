import { ConfirmDialog } from '@margin/ui'
import { describeImpact } from '../canvas/annotations/deletion'
import type { DeletionPlan } from '../canvas/annotations/deletion'
import { cancelDeletion, confirmDeletion, useDeleteRequest } from '../canvas/annotations/editorOps'

function deleteTitle({ passages, passageNoun }: DeletionPlan['counts']) {
	if (passages > 1) return `Delete ${passages} blocks of verses?`
	if (!passageNoun) return 'Delete these verses?'
	return passageNoun.endsWith('s') ? `Delete these ${passageNoun}?` : `Delete this ${passageNoun}?`
}

/** One confirmation for deleting verses and chapters, listing what else goes with them (SPEC §4.6). */
export function DeleteConfirm() {
	const plan = useDeleteRequest((state) => state.plan)
	return (
		<ConfirmDialog
			open={plan !== null}
			onOpenChange={(open) => !open && cancelDeletion()}
			title={plan ? deleteTitle(plan.counts) : ''}
			description={<>{plan ? describeImpact(plan.counts) : ''} You can undo this.</>}
			confirmLabel="Delete"
			onConfirm={confirmDeletion}
			danger
		/>
	)
}
