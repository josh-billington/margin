import { _electron as electron, expect } from '@playwright/test'
import type { ElectronApplication, Page } from '@playwright/test'
import { createServer } from 'node:http'
import type { Server } from 'node:http'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'

export interface Dirs {
	userData: string
	library: string
}

export async function makeDirs(): Promise<Dirs> {
	const root = await mkdtemp(join(tmpdir(), 'margin-e2e-'))
	return { userData: join(root, 'userData'), library: join(root, 'library') }
}

export async function removeDirs(dirs: Dirs) {
	await rm(resolve(dirs.userData, '..'), { recursive: true, force: true })
}

export interface Launched {
	app: ElectronApplication
	page: Page
}

const MIME: Record<string, string> = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
	'.wasm': 'application/wasm',
}
let rendererServer: Promise<string> | undefined
/**
 * Serves out/renderer over loopback http. Production tldraw gates an unlicensed editor off five
 * seconds after mount, but treats an http origin as development, so a file:// renderer would blank
 * mid-test. The app loads this URL through its unpackaged ELECTRON_RENDERER_URL path; the packaged
 * test still runs the real file:// build.
 */
function serveRenderer(): Promise<string> {
	rendererServer ??= new Promise((resolveUrl) => {
		const root = resolve(__dirname, '../out/renderer')
		const server: Server = createServer((request, response) => {
			const path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/')
			readFile(join(root, path === '/' ? 'index.html' : path))
				.then((body) => {
					response.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'text/html' })
					response.end(body)
				})
				.catch(() => {
					response.writeHead(404)
					response.end()
				})
		})
		server.unref()
		server.listen(0, '127.0.0.1', () => {
			const address = server.address()
			resolveUrl(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/`)
		})
	})
	return rendererServer
}

const glassFlag = (extraEnv: Record<string, string>) =>
	extraEnv.MARGIN_E2E_GLASS_OPACITY ?? process.env.MARGIN_E2E_GLASS_OPACITY

function withUrlFlags(url: string, extraEnv: Record<string, string>) {
	const flags = new URLSearchParams()
	const glass = glassFlag(extraEnv)
	if (glass) flags.set('glass', glass)
	return flags.size ? `${url}?${flags}` : url
}

export async function launch(
	dirs: Dirs,
	extraEnv: Record<string, string> = {},
	options: {
		executablePath?: string
		args?: string[]
		firstRun?: boolean
		systemGlassTint?: number
	} = {},
): Promise<Launched> {
	const env: Record<string, string> = {}
	for (const [key, value] of Object.entries(process.env))
		if (value !== undefined && key !== 'ELECTRON_RUN_AS_NODE' && key !== 'MARGIN_LIBRARY_DIR')
			env[key] = value
	const rendererUrl = options.executablePath ? undefined : await serveRenderer()
	// An argument sets the default in this process only (NSArgumentDomain).
	const glassTint = ['-NSGlassTintAmount', String(options.systemGlassTint ?? 0)]
	const app = await electron.launch({
		executablePath: options.executablePath,
		args: options.executablePath
			? [...(options.args ?? []), ...glassTint]
			: [resolve(__dirname, '..'), ...(options.args ?? []), ...glassTint],
		env: {
			...env,
			MARGIN_USER_DATA_DIR: dirs.userData,
			...(options.firstRun
				? { MARGIN_DEFAULT_LIBRARY_DIR: dirs.library }
				: { MARGIN_LIBRARY_DIR: dirs.library }),
			MARGIN_GLASS: '0',
			...(rendererUrl ? { ELECTRON_RENDERER_URL: withUrlFlags(rendererUrl, extraEnv) } : {}),
			...extraEnv,
		},
	})
	const page = await app.firstWindow()
	await page.waitForSelector('[aria-label="Study canvas"]')
	const width = await app.evaluate(({ BrowserWindow, screen }) => {
		const { workArea } = screen.getPrimaryDisplay()
		BrowserWindow.getAllWindows()[0]?.setBounds(workArea)
		return workArea.width
	})
	await page.waitForFunction((w) => innerWidth === w, width)
	return { app, page }
}

export async function closeApp(app: ElectronApplication) {
	await app.close().catch(() => undefined)
}

export async function studyFiles(dirs: Dirs): Promise<string[]> {
	const folder = join(dirs.library, 'studies')
	const names = await readdir(folder).catch(() => [] as string[])
	return names.filter((name) => name.endsWith('.study.json')).map((name) => join(folder, name))
}

export async function readStudy(path: string) {
	return JSON.parse(await readFile(path, 'utf8')) as Record<string, any>
}

/** Waits until a note is open for typing: its textarea mounts only while editing. */
export const editingNote = (page: Page) =>
	expect(page.locator('[data-testid="note"] textarea')).toBeFocused()

export const saved = (page: Page) =>
	expect(page.locator('[data-testid="save-indicator"][data-state="saved"]')).toHaveText('Saved')

export async function addAmos(page: Page) {
	await page.getByRole('button', { name: 'Add verses' }).first().click()
	await page.getByLabel('Reference').fill('Amos 1:3-5')
	await expect(page.getByRole('button', { name: 'Add verses' }).last()).toBeEnabled({
		timeout: 15_000,
	})
	await page.keyboard.press('Enter')
	await expect(page.getByRole('dialog', { name: 'Add verses' })).toBeHidden()
	await page.waitForSelector('[data-word]')
	await expect(page.locator('[data-testid="passage-block"][data-arrival="pending"]')).toHaveCount(0)
}

export async function selectWords(page: Page, extend: number) {
	await page.getByTestId('passage-text').focus()
	await page.keyboard.press('ArrowRight')
	await page.keyboard.press('ArrowRight')
	for (let i = 0; i < extend; i++) await page.keyboard.press('Shift+ArrowRight')
}

export async function createTagFromPopover(page: Page, name: string) {
	const dialog = page.getByRole('dialog', { name: 'Tag selected words' })
	await dialog.getByRole('button', { name: 'New tag…' }).click()
	await dialog.getByLabel('Name').fill(name)
	await dialog.getByRole('button', { name: 'Add', exact: true }).click()
	await expect(dialog).toBeHidden()
}

export function wordAt(page: Page, index: number) {
	return page.locator('[data-word]').nth(index)
}

export async function center(locator: ReturnType<Page['locator']>) {
	const box = (await locator.boundingBox())!
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

export function records(study: Record<string, any>): any[] {
	const doc = study.document
	const store = doc?.store ?? doc?.document?.store ?? doc?.snapshot?.document?.store ?? {}
	return Array.isArray(store) ? store : Object.values(store)
}

export async function firstStudyFile(dirs: Dirs): Promise<string> {
	const [file] = await studyFiles(dirs)
	if (!file) throw new Error('No study file was written')
	return file
}
