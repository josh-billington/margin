import { z } from 'zod'
import { glassOpacityForTint } from '@margin/contract/ipc/contract'
import type {
	MarginApi,
	LibraryEvent,
	Preferences,
	ResolvedAppearance,
} from '@margin/contract/ipc/contract'
import { createServices } from '@margin/services/services'
import { createServiceApi } from '@margin/services/api'
import { codec, hasher } from '@margin/services/codecs'
import { FileError } from '@margin/services/ports'
import type { HostIdentity, FileWatch } from '@margin/services/ports'
import { createFileStore } from './files'
import { createOpenDatabase } from './sqlite/database'

function listeners<Listener>() {
	const values = new Set<Listener>()
	return {
		values,
		subscribe(listener: Listener) {
			values.add(listener)
			return () => {
				values.delete(listener)
			}
		},
	}
}

const TAB_LOCK = 'margin-tab:'

/**
 * Each tab holds a Web Lock for its lifetime. The library lock file names the browser (hostname)
 * and the tab (pid), so a tab's lock is alive while that Web Lock is held: a second tab opens the
 * library read-only, and a reload takes over the lock its previous page left behind.
 */
async function tabIdentity(installId: string): Promise<HostIdentity> {
	const pid = crypto.getRandomValues(new Uint32Array(1))[0]! + 1
	await new Promise<void>((acquired) => {
		void navigator.locks.request(`${TAB_LOCK}${pid}`, () => {
			acquired()
			return new Promise<never>(() => {})
		})
	})
	let live = new Set<number>([pid])
	const refresh = async () => {
		const { held = [] } = await navigator.locks.query()
		live = new Set(
			held.flatMap(({ name }) =>
				name?.startsWith(TAB_LOCK) ? [Number(name.slice(TAB_LOCK.length))] : [],
			),
		)
	}
	await refresh()
	setInterval(() => void refresh(), 2000)
	const owner = { pid, hostname: `web:${installId}`, acquiredAt: new Date().toISOString() }
	return {
		current: () => owner,
		isAlive: (candidate) =>
			candidate.hostname === owner.hostname &&
			candidate.pid !== undefined &&
			live.has(candidate.pid),
	}
}

/** The step `installHost` is on, for entry.ts to name if the app never starts. */
export let bootStep = 'starting'

export async function installHost() {
	window.marginWebReports = []
	void navigator.storage?.persist?.()
	const appData = createFileStore({ root: 'app-data' })
	const library = createFileStore({ root: 'library' })
	bootStep = 'opening storage'
	await appData.makeDir('')
	await library.makeDir('')
	bootStep = 'reading the install id'
	let installId: string
	try {
		installId = z.uuid().parse(await appData.read('install-id'))
	} catch (error) {
		if (!(error instanceof FileError && error.kind === 'missing')) throw error
		installId = crypto.randomUUID()
		await appData.writeAtomic({ path: 'install-id', content: installId })
	}
	bootStep = 'taking the tab lock'
	const host = await tabIdentity(installId)
	const libraryEvents = listeners<(event: LibraryEvent) => void>()
	const flushEvents = listeners<Parameters<MarginApi['events']['onFlush']>[0]>()
	const commandEvents = listeners<Parameters<MarginApi['events']['onCommand']>[0]>()
	const appearanceEvents = listeners<(mode: ResolvedAppearance) => void>()
	const system = matchMedia('(prefers-color-scheme: dark)')
	let preference: Preferences['appearance'] = 'system'
	const appearance = (): ResolvedAppearance =>
		preference === 'dark' || (preference !== 'light' && system.matches) ? 'dark' : 'light'
	const publishAppearance = () => {
		for (const listener of appearanceEvents.values) listener(appearance())
	}
	const flush = async () => {
		try {
			const results = await Promise.all(
				[...flushEvents.values].map((listener) => listener('checkpoint')),
			)
			return results.every((result) => result === true)
		} catch {
			return false
		}
	}
	// Other tabs write through their own services; this prototype does not watch for them.
	const watch: FileWatch = { watch: () => ({ close: async () => {} }) }
	bootStep = 'starting services'
	const services = await createServices({
		openDatabase: createOpenDatabase(),
		appData,
		library: () => ({ files: library, watch }),
		host,
		clock: { now: () => Date.now() },
		hasher,
		codec,
		diagnostics: {
			event: () => {},
			failure: (name, error) => console.error('[margin-web]', name, error),
		},
		configuration: { defaultLibraryPath: 'Margin', setupComplete: true },
		ui: {
			pickFolder: async () => null,
			confirmDiscard: async () => 'keep',
			requestRendererFlush: flush,
			emit: (event) => {
				for (const listener of libraryEvents.values) listener(event)
			},
			describeFolder: () => ({ name: 'Margin', location: 'This browser' }),
			preferencesChanged: (prefs, changed) => {
				if (!changed.includes('appearance')) return
				preference = prefs.appearance
				publishAppearance()
			},
			copyText: (text) => navigator.clipboard.writeText(text),
			showLookupMenu: async () => {},
		},
	})
	preference = services.data.preferences.appearance
	const api = {
		...createServiceApi({ handlers: services.handlers }),
		platform: {
			kind: 'web',
			nativeMenu: false,
			nativeContextMenu: false,
			freehandInk: true,
			libraryFolderPicker: false,
		},
		appearance: { mode: appearance(), onChange: appearanceEvents.subscribe },
		glass: {
			mode: 'surfaces',
			// Set, so Settings' tint slider applies here as on the Mac.
			opacity: glassOpacityForTint(0),
			onChange: () => () => {},
			systemTint: 0,
			onSystemTintChange: () => () => {},
		},
		menu: { setSidebarShown: () => {} },
		events: {
			onLibrary: libraryEvents.subscribe,
			onFlush: flushEvents.subscribe,
			onCommand: commandEvents.subscribe,
		},
	} satisfies MarginApi
	window.margin = api
	system.addEventListener('change', publishAppearance)
	// A browser gives no quit event to wait on: save when the page is hidden, which covers closing
	// the tab, switching away and backgrounding on a phone.
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden')
			void flush().then((ok) => {
				if (!ok) console.error('[margin-web]', 'background-flush-failed')
			})
	})
}
