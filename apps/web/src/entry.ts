import { bootStep, installHost } from './host'

/** Says what went wrong in place of a blank page: the app can't draw anything until the host is up. */
function showBootProblem(message: string) {
	const root = document.getElementById('root')
	if (!root || root.childElementCount > 0) return
	const note = document.createElement('p')
	note.dataset.testid = 'boot-problem'
	note.style.cssText =
		'margin: 20vh auto; max-width: 420px; padding: 0 20px; font: 14px system-ui; text-align: center'
	note.textContent = message
	root.replaceChildren(note)
}

const slow = setTimeout(
	() =>
		showBootProblem(`Margin is taking a long time to start (${bootStep}). Try reloading the page.`),
	6000,
)
try {
	await installHost()
	const room = /^\/room\/([0-9a-f-]{36})\/?$/.exec(location.pathname)
	if (room) {
		const { bootRoom } = await import('./room')
		bootRoom(room[1]!)
	} else await import('./solo')
} catch (error) {
	showBootProblem(
		`Margin couldn’t start (${bootStep}): ${error instanceof Error ? error.message : String(error)}`,
	)
	throw error
} finally {
	clearTimeout(slow)
}
