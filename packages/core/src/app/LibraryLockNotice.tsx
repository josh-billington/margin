import { Button, ConfirmDialog, Icon } from '@margin/ui'
import type { LockNotice } from '@shared/ipc/contract'
import { takeOverLibrary } from '../study/session'
import { libraryLockNotice } from './LibraryLockNotice.css'

const sinceFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** "Nov 16, 2026, 3:04 p.m." in the reader's locale: no seconds, no raw timestamp. */
export function formatSince(since: string | null) {
	if (!since) return null
	const date = new Date(since)
	return Number.isNaN(date.getTime()) ? null : sinceFormat.format(date)
}

/** Read-only notice for a library locked by another computer. Takeover replaces that lock. */
export function LibraryLockNotice({ lock }: { lock: LockNotice }) {
	return (
		<div className={libraryLockNotice} role="status">
			<Icon name="lock" size="md" aria-hidden="true" />
			<p>
				Margin can’t save changes here. {lock.host} has this library open
				{formatSince(lock.since) ? ` since ${formatSince(lock.since)}` : ''}.
			</p>
			<ConfirmDialog
				trigger={<Button variant="text">Take over</Button>}
				title="Take over this library?"
				description={
					<>
						Close Margin on {lock.host} before you take over. Otherwise, both computers could
						overwrite your changes.
					</>
				}
				confirmLabel="Take over"
				onConfirm={() => void takeOverLibrary()}
			/>
		</div>
	)
}
