import type { MenuItemConstructorOptions } from 'electron'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
	build: vi.fn<(template: MenuItemConstructorOptions[]) => MenuItemConstructorOptions[]>(
		(template) => template,
	),
	set: vi.fn(),
	check: vi.fn(),
	open: vi.fn(),
	reveal: vi.fn(),
}))
vi.mock('electron', () => ({
	app: { name: 'Margin', isPackaged: true, getVersion: () => '0.9.0-beta.1' },
	Menu: { buildFromTemplate: mocks.build, setApplicationMenu: mocks.set },
}))
vi.mock('./updates', () => ({ checkForUpdates: mocks.check }))
vi.mock('./help', () => ({
	feedbackUrl: () => 'https://github.com/josh-billington/margin/issues/new?title=',
	openLink: mocks.open,
	revealLogs: mocks.reveal,
	WEBSITE: 'https://margin-bible.pages.dev',
}))
import { installAppMenu } from './menu'

beforeEach(() => vi.clearAllMocks())

/** The application menu: the one holding About. */
function appSubmenu() {
	const template = mocks.build.mock.calls[0]?.[0] ?? []
	for (const item of template)
		if (Array.isArray(item.submenu) && item.submenu.some((entry) => entry.role === 'about'))
			return item.submenu
	throw new Error('Missing app submenu')
}
afterEach(() => vi.unstubAllGlobals())

it('places explicit updates under About and never checks while installing the menu', () => {
	installAppMenu(() => null)
	const submenu = appSubmenu()
	const about = submenu.findIndex((item) => item.role === 'about')
	const update = submenu.find((item) => item.label === 'Check for Updates…')
	if (!update?.click) throw new Error('Missing update action')
	expect(submenu.indexOf(update)).toBe(about + 1)
	expect(update.visible).toBe(true)
	expect(mocks.check).not.toHaveBeenCalled()
	Reflect.apply(update.click, undefined, [])
	expect(mocks.check).toHaveBeenCalledOnce()
})

it('exposes feedback, local logs, the website, and the privacy policy in Help', () => {
	installAppMenu(() => null)
	const template = mocks.build.mock.calls[0]?.[0] ?? []
	const submenu = template.find((item) => item.role === 'help')?.submenu
	if (!Array.isArray(submenu)) throw new Error('Missing Help submenu')
	expect(submenu.map((item) => item.label).filter(Boolean)).toEqual([
		'Send Feedback…',
		'Show Logs in Finder',
		'Margin Website',
		'Privacy Policy',
	])
	expect(mocks.open).not.toHaveBeenCalled()
	const reveal = submenu.find((item) => item.label === 'Show Logs in Finder')?.click
	const website = submenu.find((item) => item.label === 'Margin Website')?.click
	const privacy = submenu.find((item) => item.label === 'Privacy Policy')?.click
	if (!reveal || !website || !privacy) throw new Error('Missing Help actions')
	Reflect.apply(reveal, undefined, [])
	Reflect.apply(website, undefined, [])
	Reflect.apply(privacy, undefined, [])
	expect(mocks.reveal).toHaveBeenCalledOnce()
	expect(mocks.open).toHaveBeenCalledWith('https://margin-bible.pages.dev')
	expect(mocks.open).toHaveBeenCalledWith('https://margin-bible.pages.dev/privacy/')
})

it('hides the update action in Mac App Store builds', () => {
	vi.stubGlobal('process', { ...process, mas: true })
	installAppMenu(() => null)
	expect(appSubmenu().find((item) => item.label === 'Check for Updates…')?.visible).toBe(false)
	expect(mocks.check).not.toHaveBeenCalled()
})
