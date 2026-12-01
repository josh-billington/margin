import type { Editor, TLStoreWithStatus } from 'tldraw'
import type { OpenReport } from './sqlite/protocol'

declare global {
	interface Window {
		/** How each corpus opened in this page: storage used, download or not, time taken. */
		marginWebReports: OpenReport[]
		/** Development only: the room's editor and store, for checks from the console. */
		marginRoom?: { editor: Editor | null; store: TLStoreWithStatus }
	}
}
