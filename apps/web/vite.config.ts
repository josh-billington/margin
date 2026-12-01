import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, rename, stat } from 'node:fs/promises'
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
 * Serves each corpus brotli-encoded under a content-hashed name, as the design has the deployed app
 * do: /corpus/manifest.json names the files, the client fetches and keeps them. The response carries
 * `Content-Encoding: br`, so the browser decodes it while downloading. Brotli at quality 11 with a
 * 16 MB window makes the Bible 42% smaller than gzip -9. The encoded copies are cached in
 * node_modules/.cache and rebuilt when the source changes; the Bible takes about a minute.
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
	const handler: Connect.NextHandleFunction = async (request, response, next) => {
		if (!request.url?.startsWith('/corpus/')) return next()
		try {
			const manifest = await prepared
			if (request.url === '/corpus/manifest.json') {
				response.setHeader('Content-Type', 'application/json')
				response.setHeader('Cache-Control', 'no-cache')
				response.end(
					JSON.stringify(
						Object.fromEntries(
							Object.entries(manifest).map(([corpus, { url, bytes, encodedBytes }]) => [
								corpus,
								{ url, bytes, encodedBytes },
							]),
						),
					),
				)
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
	return {
		name: 'margin-corpus',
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
	const env = loadEnv(mode, workspace, 'VITE_')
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
