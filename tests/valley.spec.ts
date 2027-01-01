import { expect, test, type Page } from '@playwright/test'

/** The living 3D valley that shows between sections. */
const band = (p: Page, id = 'one') => p.evaluate((k) => document.querySelector(`[data-valley="${k}"]`)!.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }), id)
const host = (p: Page) => p.locator('.valley-host')
const open = async (p: Page) => { await p.goto('./'); await band(p); await expect(host(p)).toHaveAttribute('data-ready', '', { timeout: 45_000 }) }

for (const show of ['chop', 'fish', 'football', 'magic', 'lantern'])
  test(`valley: the ${show} event plays from start to finish`, async ({ page }) => {
    test.setTimeout(240_000); const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => (m.type() === 'error' || m.text().includes('skipped an event')) && errors.push(m.text()))
    await page.setViewportSize({ width: 480, height: 560 }); await open(page); await host(page).evaluate((e, s) => e.dispatchEvent(new CustomEvent('valley:show', { detail: s })), show)
    await expect(host(page)).toHaveAttribute('data-show', show, { timeout: 30_000 }); await expect.poll(() => host(page).getAttribute('data-done'), { timeout: 200_000 }).toContain(show); expect(errors).toEqual([])
  })

test('valley: one canvas serves every opening, and the page stays usable @phone', async ({ page }) => {
  test.slow(); await open(page); const canvas = host(page).locator('canvas')
  for (const id of ['two', 'three', 'one']) { await band(page, id); await expect(page.locator(`[data-valley="${id}"] canvas`)).toHaveCount(1); await expect(page.locator('.valley canvas')).toHaveCount(1) }
  expect(await canvas.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
  // Only the builders themselves take clicks, they stay inside the opening, and nothing 3D reaches the keyboard or a screen reader.
  const area = await page.locator('[data-valley=one]').boundingBox(); expect(area!.width).toBeGreaterThan(300)
  expect(await page.evaluate(() => { const b = document.querySelector('[data-valley=one]')!, r = b.getBoundingClientRect(); return [document.elementFromPoint(r.left + r.width / 2, r.top - 8), document.elementFromPoint(r.left + r.width / 2, r.bottom + 8)].some((e) => e?.closest('.valley')) })).toBe(false)
  expect(await page.locator('.valley').evaluateAll((v) => v.every((e) => e.getAttribute('aria-hidden') === 'true' && !e.querySelector('a, button, [tabindex="0"]')))).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('valley: clicking a builder gets an answer', async ({ page }) => {
  test.slow(); await open(page); const hit = page.locator('.valley-hit').first(); await expect(hit).toBeAttached(); expect(await page.locator('.valley-hit').count()).toBe(3)
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); for (let i = 0; i < 4; i++) { await hit.dispatchEvent('click'); await page.waitForTimeout(200) } expect(errors).toEqual([])
})

test('valley: reduced motion shows a still scene and starts no events @phone', async ({ browser, baseURL }) => {
  test.slow(); const p = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 420, height: 700 } })).newPage(); await p.goto(baseURL!); await band(p); await expect(host(p)).toHaveAttribute('data-ready', '', { timeout: 45_000 }); await p.waitForTimeout(900)
  const c = p.locator('[data-valley=one]'), a = await c.screenshot(); await p.waitForTimeout(1500); expect((await c.screenshot()).equals(a)).toBe(true); expect(await host(p).getAttribute('data-show')).toBeNull()
})

test('valley: without WebGL the painted valley stays', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return k.startsWith('webgl') ? null : (get as (...x: unknown[]) => unknown).call(this, k, ...a) } as typeof get })
  await page.goto('./'); await band(page); await page.waitForTimeout(2500); await expect(host(page)).toHaveCount(0); await expect(page.locator('[data-valley=one] > img').first()).toHaveCSS('opacity', '1'); await expect(page.getByRole('heading', { level: 1 })).toContainText('Nawaraj')
})

test('valley: the 3D code waits until the page has loaded and a valley is near', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => /builder\.glb|mount-/.test(r.url()) && asked.push(r.url())); await page.goto('./'); await page.waitForTimeout(700); const before = asked.length; await band(page); await expect.poll(() => asked.some((u) => u.includes('builder.glb')), { timeout: 30_000 }).toBe(true); expect(before).toBeLessThanOrEqual(2)
})
