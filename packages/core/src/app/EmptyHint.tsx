import { shortcutFor } from './commands'
import { emptyHint } from './EmptyHint.css'

/** The only empty-study affordance: one quiet hint line beside the toolbar. */
export function EmptyHint() {
	return (
		<p className={emptyHint}>
			<kbd>{shortcutFor('palette.toggle')}</kbd> to add verses
		</p>
	)
}
