/// <reference types="vite/client" />
import type { MarginApi } from '@margin/contract/ipc/contract'

declare global {
	interface Window {
		margin: MarginApi
	}
	interface ImportMetaEnv {
		readonly VITE_TLDRAW_LICENSE_KEY?: string
	}
}
