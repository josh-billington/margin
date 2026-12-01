import { installHost } from './host'

await installHost()
const room = /^\/room\/([0-9a-f-]{36})\/?$/.exec(location.pathname)
if (room) {
	const { bootRoom } = await import('./room')
	bootRoom(room[1]!)
} else await import('./solo')
