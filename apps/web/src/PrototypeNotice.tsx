import { useState } from 'react'
import { Button, Icon } from '@margin/ui'
import { notice, text } from './notice.css'

const KEY = 'margin-web:prototype-notice-dismissed'

/** Web only: a quiet line saying what this prototype keeps and for how long, until dismissed. */
export function PrototypeNotice() {
	const [dismissed, setDismissed] = useState(() => localStorage.getItem(KEY) === '1')
	if (dismissed) return null
	return (
		<div className={notice} role="note" data-testid="prototype-notice">
			<p className={text}>
				This is a prototype. Studies are kept only in this browser and may be lost. Shared studies
				are removed after 24 hours without activity.
			</p>
			<Button
				variant="row-icon"
				aria-label="Dismiss"
				onClick={() => {
					localStorage.setItem(KEY, '1')
					setDismissed(true)
				}}
			>
				<Icon name="x" size="sm" aria-hidden="true" />
			</Button>
		</div>
	)
}
