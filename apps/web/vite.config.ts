import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { constants, createBrotliCompress } from 'node:zlib'
import { defineConfig, loadEnv } from 'vite'
import type { Connect, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { appCss, vanillaExtract } from '../../packages/ui/vite'

const workspace = resolve(import.meta.dirname, '../..')
const app = import.meta.dirname
const corpora = ['bible', 'lexicon'] as const

/**
 * The corpora are gitignored, so a fresh worktree has none. Look in this checkout's
 * apps/desktop/resources first, then in MARGIN_RESOURCES_DIR (another checkout's resources folder).
 */
function corpusPath(corpus: (typeof corpora)[number]) {
	const name = `${corpus}/margin-${corpus}.sqlite`
	const candidates = [
		resolve(workspace, 'apps/desktop/resources', name),
		...(process.env.MARGIN_RESOURCES_DIR ? [resolve(process.env.MARGIN_RESOURCES_DIR, name)] : []),
	]
	const found = candidates.find((candidate) => existsSync(candidate))
	if (!found)
		throw new Error(
			`margin-${corpus}.sqlite not found. Run pnpm import:${corpus}, or set MARGIN_RESOURCES_DIR to a checkout's apps/desktop/resources.`,
		)
	return found
}

/**
 * Serves each corpus brotli-encoded under a content-hashed name, as the deployed app does:
 * /corpus/manifest.json names the files, the client fetches and keeps them. The response carries
 * `Content-Encoding: br`, so the browser decodes it while downloading. Brotli at quality 11 with a
 * 16 MB window makes the Bible 42% smaller than gzip -9. The encoded copies are cached in
 * node_modules/.cache and rebuilt when the source changes; the Bible takes about a minute.
 *
 * `vite build` writes the same files into dist/corpus as `<name>.sqlite.br` with the manifest. On
 * Cloudflare the Worker serves them (worker/worker.ts, `serveCorpus`): static assets alone would send
 * the brotli bytes without `Content-Encoding`. Without the corpora the build leaves them out with a
 * warning, so CI can still build; `pnpm run deploy` sets MARGIN_WEB_DEPLOY to refuse that.
 */
function corpusPlugin(): Plugin {
	const cache = resolve(app, 'node_modules/.cache/margin-corpus')
	let prepared: Promise<
		Record<string, { file: string; url: string; bytes: number; encodedBytes: number }>
	>
	const prepare = async () => {
		await mkdir(cache, { recursive: true })
		const entries = await Promise.all(
			corpora.map(async (corpus) => {
				const source = corpusPath(corpus)
				const info = await stat(source)
				const hash = createHash('sha256')
				await pipeline(createReadStream(source), hash)
				const digest = hash.digest('hex').slice(0, 16)
				const name = `margin-${corpus}.${digest}.sqlite`
				const file = resolve(cache, `${name}.br`)
				if (!existsSync(file)) {
					await pipeline(
						createReadStream(source),
						createBrotliCompress({
							params: {
								[constants.BROTLI_PARAM_QUALITY]: 11,
								[constants.BROTLI_PARAM_LGWIN]: 24,
								[constants.BROTLI_PARAM_SIZE_HINT]: info.size,
							},
						}),
						createWriteStream(`${file}.tmp`),
					)
					await rename(`${file}.tmp`, file)
				}
				return [
					corpus,
					{ file, url: `/corpus/${name}`, bytes: info.size, encodedBytes: (await stat(file)).size },
				] as const
			}),
		)
		return Object.fromEntries(entries)
	}
	const manifestJson = (manifest: Awaited<typeof prepared>) =>
		JSON.stringify(
			Object.fromEntries(
				Object.entries(manifest).map(([corpus, { url, bytes, encodedBytes }]) => [
					corpus,
					{ url, bytes, encodedBytes },
				]),
			),
		)
	const handler: Connect.NextHandleFunction = async (request, response, next) => {
		if (!request.url?.startsWith('/corpus/')) return next()
		try {
			const manifest = await prepared
			if (request.url === '/corpus/manifest.json') {
				response.setHeader('Content-Type', 'application/json')
				response.setHeader('Cache-Control', 'no-cache')
				response.end(manifestJson(manifest))
				return
			}
			const entry = Object.values(manifest).find(({ url }) => url === request.url)
			if (!entry) return next()
			response.setHeader('Content-Type', 'application/vnd.sqlite3')
			response.setHeader('Content-Encoding', 'br')
			response.setHeader('Content-Length', String(entry.encodedBytes))
			response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
			response.end(await readFile(entry.file))
		} catch (error) {
			next(error)
		}
	}
	let outDir = ''
	return {
		name: 'margin-corpus',
		configResolved(config) {
			outDir = config.build.outDir
		},
		async writeBundle() {
			try {
				for (const corpus of corpora) corpusPath(corpus)
			} catch (error) {
				if (process.env.MARGIN_WEB_DEPLOY) throw error
				this.warn(`${(error as Error).message} Building without corpora.`)
				return
			}
			const manifest = await (prepared ??= prepare())
			const target = resolve(outDir, 'corpus')
			await mkdir(target, { recursive: true })
			for (const { file, url } of Object.values(manifest))
				await copyFile(file, resolve(outDir, `${url.slice(1)}.br`))
			await writeFile(resolve(target, 'manifest.json'), manifestJson(manifest))
		},
		configureServer(server) {
			prepared ??= prepare()
			server.middlewares.use(handler)
		},
		// `vite preview` serves the production build the same way, for measuring it.
		configurePreviewServer(server) {
			prepared ??= prepare()
			server.middlewares.use(handler)
		},
	}
}

export default defineConfig(({ mode }) => {
	// The web licence key goes in apps/web/.env.local (gitignored); the workspace .env still works.
	const env = { ...loadEnv(mode, workspace, 'VITE_'), ...loadEnv(mode, app, 'VITE_') }
	// Served over https from a real host, tldraw without a key hides the canvas after 5 seconds.
	if (process.env.MARGIN_WEB_DEPLOY && !env.VITE_TLDRAW_WEB_LICENSE_KEY)
		throw new Error('Set VITE_TLDRAW_WEB_LICENSE_KEY in apps/web/.env.local before deploying.')
	return {
		root: app,
		envDir: workspace,
		define: {
			// The web build has its own tldraw key, separate from the desktop's. On localhost tldraw
			// runs without one.
			'import.meta.env.VITE_TLDRAW_LICENSE_KEY': JSON.stringify(
				env.VITE_TLDRAW_WEB_LICENSE_KEY ?? '',
			),
		},
		optimizeDeps: {
			exclude: ['@tldraw/assets', '@sqlite.org/sqlite-wasm'],
			// Found late otherwise, which reloads the page on first visit.
			include: ['@margin/ui > @vanilla-extract/recipes/createRuntimeFn'],
		},
		resolve: {
			alias: {
				'@shared': resolve(workspace, 'packages/contract/src'),
				'@renderer': resolve(workspace, 'packages/core/src'),
			},
		},
		server: {
			port: 5180,
			strictPort: true,
			// Rooms live in the Worker (`pnpm dev:worker`); same origin keeps CSP and cookies simple.
			proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } },
		},
		preview: {
			port: 5181,
			strictPort: true,
			proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } },
		},
		worker: { format: 'es' },
		plugins: [corpusPlugin(), react(), vanillaExtract()],
		css: appCss.css,
		build: { ...appCss.build, outDir: resolve(app, 'dist'), emptyOutDir: true },
	}
})
