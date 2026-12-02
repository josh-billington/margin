import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { closeApp, launch, makeDirs, removeDirs, saved } from './harness'

async function search(page: Page, query: string) {
	const dialog = page.getByRole('dialog', { name: 'Add verses' })
	await dialog.getByRole('combobox', { name: 'Reference or words to search' }).fill(query)
	return dialog
}

const arrived = (page: Page) =>
	expect(page.locator('[data-testid="passage-block"][data-arrival="pending"]')).toHaveCount(0)

test('adding several verses places them evenly, selects them and frames them all', async () => {
	const dirs = await makeDirs()
	try {
		const { app, page } = await launch(dirs)
		try {
			await app.evaluate(({ BrowserWindow }) =>
				BrowserWindow.getAllWindows()[0]?.setSize(1280, 1100),
			)
			await saved(page)
			await page.keyboard.press('Meta+Shift+F')
			let dialog = await search(page, 'Psalm 119')
			await expect(dialog.getByTestId('insert-preview')).toContainText('Psalm 119')
			await page.keyboard.press('Enter')
			await expect(dialog).toBeHidden()
			await arrived(page)

			await page.keyboard.press('Meta+Shift+F')
			dialog = await search(page, 'mercies')
			await expect(dialog.getByRole('status')).toHaveText('44 verses found')
			await page.keyboard.press('ArrowDown')
			for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowDown')
			await expect(dialog.getByRole('button', { name: 'Add 4 verses' })).toBeEnabled()
			await page.keyboard.press('Enter')
			await expect(dialog).toBeHidden()
			await arrived(page)

			const titles = ['Genesis 32:10', '2 Samuel 24:14', '1 Chronicles 21:13', '2 Chronicles 6:42']
			const blocks = titles.map((title) =>
				page.locator('.tl-shape[data-shape-type="passage"]').filter({
					has: page.getByTestId('passage-header').filter({ hasText: title }),
				}),
			)
			const canvas = (await page.getByRole('main', { name: 'Study canvas' }).boundingBox())!
			const toolbar = (await page.getByRole('toolbar', { name: 'Canvas tools' }).boundingBox())!
			await expect
				.poll(async () => {
					const boxes = await Promise.all(blocks.map((block) => block.boundingBox()))
					return boxes.every(
						(box) =>
							!!box &&
							box.y >= canvas.y &&
							box.y + box.height <= toolbar.y &&
							box.x >= canvas.x &&
							box.x + box.width <= canvas.x + canvas.width,
					)
				})
				.toBe(true)
			const boxes = (await Promise.all(blocks.map((block) => block.boundingBox()))).map(
				(box) => box!,
			)
			const gaps = boxes
				.slice(1)
				.map((box, index) => box.y - boxes[index]!.y - boxes[index]!.height)
			for (const gap of gaps) expect(gap).toBeGreaterThan(20)
			expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(2)
			await expect(page.getByRole('separator', { name: 'Resize left edge' })).toHaveCount(4)
		} finally {
			await closeApp(app)
		}
	} finally {
		await removeDirs(dirs)
	}
})

test('Reduce Motion leaves Add verses with nothing moving', async () => {
	const dirs = await makeDirs()
	try {
		const { app, page } = await launch(dirs)
		try {
			await page.emulateMedia({ reducedMotion: 'reduce' })
			await saved(page)
			await page.evaluate(() => {
				const frames: { results: boolean; animating: string[] }[] = []
				Object.assign(window, { __frames: frames })
				const tick = () => {
					const dialog = document.querySelector('[role="dialog"]')
					const overlay = document.querySelector('[data-testid="dialog-overlay"]')
					const animating = [dialog, overlay].flatMap((element) =>
						(element?.getAnimations({ subtree: true }) ?? [])
							.filter((animation) => animation.playState === 'running')
							.flatMap((animation) =>
								animation instanceof CSSTransition
									? [animation.transitionProperty]
									: ((animation.effect as KeyframeEffect | null)?.getKeyframes() ?? []).flatMap(
											(frame) =>
												Object.keys(frame).filter(
													(key) =>
														!['offset', 'computedOffset', 'easing', 'composite'].includes(key),
												),
										),
							),
					)
					frames.push({ results: !!dialog?.querySelector('[data-row="hit"]'), animating })
					requestAnimationFrame(tick)
				}
				tick()
			})
			await page.getByRole('button', { name: 'Add verses' }).first().click()
			const opened = page.getByRole('dialog', { name: 'Add verses' })
			await opened.evaluate((element) =>
				Promise.all(element.getAnimations().map((animation) => animation.finished)),
			)
			const dialog = await search(page, 'mercies')
			await expect(dialog.getByRole('status')).toHaveText('44 verses found')
			await page.keyboard.press('ArrowDown')
			await page.keyboard.press('Shift+ArrowDown')
			await expect(dialog.getByRole('button', { name: 'Add 2 verses' })).toBeEnabled()
			type Frame = { results: boolean; animating: string[] }
			const frames = () =>
				page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames)
			const adding = (await frames()).length
			await page.keyboard.press('Enter')
			await expect(dialog).toBeHidden()
			const all = await frames()
			expect(new Set(all.flatMap((frame) => frame.animating))).toEqual(new Set(['opacity']))
			const shown = all.findIndex((frame) => frame.results)
			expect(shown).toBeGreaterThan(-1)
			expect(all.slice(shown, adding).flatMap((frame) => frame.animating)).toEqual([])
		} finally {
			await closeApp(app)
		}
	} finally {
		await removeDirs(dirs)
	}
})
