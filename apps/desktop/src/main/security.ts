import type { BrowserWindow } from 'electron'

export function hardenWebContents(window: BrowserWindow) {
	const { webContents } = window
	webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
	webContents.on('will-navigate', (event) => event.preventDefault())
	webContents.session.setPermissionRequestHandler((_contents, _permission, callback) =>
		callback(false),
	)
	webContents.session.setPermissionCheckHandler(() => false)
}
