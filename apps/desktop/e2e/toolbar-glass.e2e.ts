import { expect, test } from '@playwright/test'
import type { ElectronApplication, Page } from '@playwright/test'
import { closeApp, launch, makeDirs, removeDirs } from './harness'
import type { Dirs } from './harness'

// The glass toolbar (@margin/ui glassToolbar, core app/toolbarGlass.tsx): a glass capsule wherever
// glass is on, refracting at the rim on the Mac; solid with glass off, at opacity 1, and under
// Reduce Transparency and Increase Contrast; and its opacity following macOS's glass tint amount or
// Margin's own. The harness launches with MARGIN_GLASS=0 and the system tint at 0, so these tests
// turn glass on, and set the tint, themselves.

let dirs: Dirs
test.beforeEach(async () => {
	dirs = await makeDirs()
})
test.afterEach(async () => {
	await removeDirs(dirs)
})

const glassOn = { MARGIN_GLASS: '1' }
const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'Canvas tools' })
const material = (page: Page) =>
	page.evaluate(() => {
		const bar = document.querySelector<HTMLElement>('.canvas-toolbar')!
		const style = getComputedStyle(bar)
		return {
			glass: document.documentElement.dataset.glass,
			background: style.backgroundColor,
			radius: style.borderTopLeftRadius,
			backdrop: style.backdropFilter,
			filters: document.querySelectorAll('.toolbar-lens-defs feDisplacementMap').length,
		}
	})
/** The alpha of a computed `color(srgb … / a)` or `rgba(…, a)`; 1 for an opaque colour. */
/** The alpha of `color(srgb r g b / a)` or `rgba(r, g, b, a)`; an `rgb()` with no alpha is opaque. */
const alphaOf = (color: string) => {
	const match = /\/\s*([\d.]+)\)$/.exec(color) ?? /^rgba\((?:[^,]+,){3}\s*([\d.]+)\)$/.exec(color)
	return Number(match?.[1] ?? 1)
}
/** Dark, once the renderer has it too: main tells it over APPEARANCE_CHANNEL after the switch. */
async function dark({ app, page }: { app: ElectronApplication; page: Page }) {
	await app.evaluate(({ nativeTheme }) => {
		nativeTheme.themeSource = 'dark'
	})
	await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark')
}

test('glass toolbar: a refracting capsule at the default opacity', async () => {
	const launched = await launch(dirs, glassOn)
	const { app, page } = launched
	try {
		await dark(launched)
		await expect(toolbar(page)).toBeVisible()
		const on = await material(page)
		// Liquid Glass on macOS 26 and later, vibrancy before.
		expect(['native', 'vibrancy']).toContain(on.glass)
		expect(on).toMatchObject({ radius: '999px', filters: 1 })
		expect(on.backdrop).toMatch(/^url\("#toolbar-lens-\d+"\) blur\(6px\) saturate\(1\.8\)/)
		// Dark toolbar floor 0.52, default opacity 0.15: 0.52 + 0.48 × 0.15.
		await expect.poll(async () => alphaOf((await material(page)).background)).toBeCloseTo(0.592, 2)
	} finally {
		await closeApp(app)
	}
})

test('glass toolbar: the opacity runs from the floor to solid, and 1 is glass off', async () => {
	const clearest = await launch(dirs, { ...glassOn, MARGIN_E2E_GLASS_OPACITY: '0' })
	try {
		await dark(clearest)
		await expect(toolbar(clearest.page)).toBeVisible()
		await expect
			.poll(async () => alphaOf((await material(clearest.page)).background))
			.toBeCloseTo(0.52, 2)
	} finally {
		await closeApp(clearest.app)
	}
	// The renderer's `?glass=` flag sets the CSS layers, for captures, over main's value.
	const flagged = await launch(dirs, { ...glassOn, MARGIN_E2E_GLASS_OPACITY: '0.5' })
	try {
		await dark(flagged)
		await expect(toolbar(flagged.page)).toBeVisible()
		expect(await flagged.page.evaluate(() => window.location.search)).toContain('glass=0.5')
		await expect
			.poll(async () => alphaOf((await material(flagged.page)).background))
			.toBeCloseTo(0.76, 2)
	} finally {
		await closeApp(flagged.app)
	}
	const solid = await launch(dirs, { ...glassOn, MARGIN_E2E_GLASS_OPACITY: '1' })
	try {
		await expect(toolbar(solid.page)).toBeVisible()
		const state = await material(solid.page)
		expect(state).toMatchObject({ glass: 'none', backdrop: 'none', radius: '11px' })
		expect(state.background).toMatch(/^rgb\(/)
	} finally {
		await closeApp(solid.app)
	}
})

test('glass toolbar: glass off, Reduce Transparency and Increase Contrast keep the solid toolbar', async () => {
	const off = await launch(dirs)
	try {
		await expect(toolbar(off.page)).toBeVisible()
		const state = await material(off.page)
		expect(state).toMatchObject({ glass: 'none', backdrop: 'none', radius: '11px' })
		expect(state.background).toMatch(/^rgb\(/)
	} finally {
		await closeApp(off.app)
	}
	const { app, page } = await launch(dirs, glassOn)
	try {
		await expect(toolbar(page)).toBeVisible()
		const solid = await (async () => {
			const cdp = await page.context().newCDPSession(page)
			const results = []
			for (const feature of [
				{ name: 'prefers-reduced-transparency', value: 'reduce' },
				{ name: 'prefers-contrast', value: 'more' },
			]) {
				await cdp.send('Emulation.setEmulatedMedia', { features: [feature] })
				results.push(await material(page))
			}
			await cdp.send('Emulation.setEmulatedMedia', { features: [] })
			return results
		})()
		for (const state of solid) {
			expect(state).toMatchObject({ backdrop: 'none', radius: '11px' })
			expect(state.background).toMatch(/^rgb\(/)
		}
		expect(await material(page)).toMatchObject({ radius: '999px' })
	} finally {
		await closeApp(app)
	}
})

test('glass toolbar: the iPad keeps its toolbar, with no lens', async () => {
	const { app, page } = await launch(dirs, { MARGIN_PLATFORM: 'ipad' })
	try {
		await expect(toolbar(page)).toBeVisible()
		expect(await material(page)).toMatchObject({ backdrop: 'none', filters: 0 })
	} finally {
		await closeApp(app)
	}
})

const cssOpacity = (page: Page) =>
	page.evaluate(() =>
		getComputedStyle(document.documentElement).getPropertyValue('--glass-opacity').trim(),
	)

test('glass tint: follows macOS’s tint amount, and Settings’ own value applies live', async () => {
	// macOS fully tinted: opacity 0.75, so the dark toolbar is 0.52 + 0.48 × 0.75.
	const { app, page } = await launch(dirs, glassOn, { systemGlassTint: 1 })
	try {
		await dark({ app, page })
		await expect(toolbar(page)).toBeVisible()
		expect(await page.evaluate(() => window.margin.glass.systemTint)).toBe(1)
		await expect.poll(() => cssOpacity(page)).toBe('0.75')
		await expect.poll(async () => alphaOf((await material(page)).background)).toBeCloseTo(0.88, 2)

		await page.keyboard.press('Meta+,')
		const transparency = page.getByLabel('Transparency')
		await expect(transparency).toHaveValue('system')
		// Custom starts at the system's amount, so nothing jumps.
		await transparency.selectOption({ label: 'Custom' })
		const tint = page.getByRole('slider', { name: 'Tint' })
		await expect(tint).toHaveAttribute('aria-valuenow', '1')
		expect(await cssOpacity(page)).toBe('0.75')
		await tint.focus()
		await page.keyboard.press('Home')
		await expect(tint).toHaveAttribute('aria-valuenow', '0')
		await expect.poll(() => cssOpacity(page)).toBe('0.15')
		await expect.poll(async () => alphaOf((await material(page)).background)).toBeCloseTo(0.592, 2)
		await expect
			.poll(async () => {
				const prefs = await page.evaluate(() => window.margin.prefs.get())
				return prefs.ok ? prefs.data.glassTintAmount : undefined
			})
			.toBe(0)

		await transparency.selectOption({ label: 'Match system' })
		await expect(tint).toBeHidden()
		await expect.poll(() => cssOpacity(page)).toBe('0.75')
	} finally {
		await closeApp(app)
	}
})

test('glass tint: the setting is unavailable exactly while no glass shows', async () => {
	// Glass on: unchecking it applies at the next launch, so the glass, and the setting, stay.
	const on = await launch(dirs, glassOn)
	try {
		await on.page.keyboard.press('Meta+,')
		await on.page.getByLabel('Translucent title bar and sidebar').uncheck()
		await expect(on.page.getByLabel('Transparency')).toBeEnabled()
	} finally {
		await closeApp(on.app)
	}
	// Relaunched with glass off (saved, and the harness's MARGIN_GLASS=0): nothing to tint.
	const off = await launch(dirs)
	try {
		await off.page.keyboard.press('Meta+,')
		await expect(off.page.getByLabel('Transparency')).toBeDisabled()
	} finally {
		await closeApp(off.app)
	}
})
