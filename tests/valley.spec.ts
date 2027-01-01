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

test('valley: without WebGL the painted valley stays @phone', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return k.startsWith('webgl') ? null : (get as (...x: unknown[]) => unknown).call(this, k, ...a) } as typeof get })
  await page.goto('./'); await band(page); await page.waitForTimeout(2500); await expect(host(page)).toHaveCount(0); await expect(page.locator('[data-valley=one] > img').first()).toHaveCSS('opacity', '1'); await expect(page.getByRole('heading', { level: 1 })).toContainText('Nawaraj')
})

test('valley: the 3D code waits until the page has loaded and a valley is near', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => /builder\.glb|mount-/.test(r.url()) && asked.push(r.url())); await page.goto('./'); await page.waitForTimeout(700); const before = asked.length; await band(page); await expect.poll(() => asked.some((u) => u.includes('builder.glb')), { timeout: 30_000 }).toBe(true); expect(before).toBeLessThanOrEqual(2)
})

const ask = (page: Page, show: string) => host(page).evaluate((e, s) => e.dispatchEvent(new CustomEvent('valley:show', { detail: s })), show)
const px = (page: Page) => page.locator('[data-valley=one]').screenshot()
test('valley: the pause button freezes the whole world, the sky lantern included @phone', async ({ page }) => {
  test.slow(); await open(page); await ask(page, 'lantern'); await expect(host(page)).toHaveAttribute('data-show', 'lantern', { timeout: 30_000 }); await page.waitForTimeout(3000)
  const a = await px(page); await page.waitForTimeout(1500); expect((await px(page)).equals(a)).toBe(false)
  const button = page.getByRole('button', { name: /pause/i }).first(); await button.click(); await page.waitForTimeout(1500); await page.mouse.move(0, 0)
  const b = await px(page); await page.waitForTimeout(2000); expect((await px(page)).equals(b)).toBe(true); await expect(host(page)).toHaveAttribute('data-show', 'lantern')
  await page.getByRole('button', { name: /play|resume|start/i }).first().click(); await page.waitForTimeout(2000); expect((await px(page)).equals(b)).toBe(false)
})

test('valley: if the graphics chip gives up, the painted valley returns @phone', async ({ page }) => {
  test.slow(); await open(page); await host(page).locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(host(page)).toHaveCount(0); await expect(page.locator('[data-valley=one] > img').first()).toHaveCSS('opacity', '1'); await band(page, 'two'); await page.waitForTimeout(600); await expect(host(page)).toHaveCount(0)
})

test('valley: on a phone it meets its neighbours without a gap, and the contact bar clears it @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout'); await page.goto('./')
  for (const id of ['one', 'two', 'three']) {
    const m = await page.evaluate((k) => { const v = document.querySelector<HTMLElement>(`[data-valley=${k}]`)!, r = v.getBoundingClientRect(), c = v.previousElementSibling!.querySelector('.content')!; const last = Math.max(...[...c.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)); return { gap: r.top - last, ridge: getComputedStyle(v.querySelector('.ridge')!).display, touch: v.nextElementSibling!.getBoundingClientRect().top - r.bottom } }, id)
    expect(m.gap).toBeGreaterThanOrEqual(0); expect(m.gap).toBeLessThan(40); expect(m.ridge).toBe('none'); expect(Math.abs(m.touch)).toBeLessThan(1)
    // Scroll until the next section's heading is in view: the end of the world must then sit above the bar.
    await page.evaluate((k) => document.querySelector(`[data-valley=${k}]`)!.nextElementSibling!.querySelector('h2')!.scrollIntoView({ block: 'end', behavior: 'instant' as ScrollBehavior }), id); const bar = page.getByTestId('quick'); await expect(bar).toHaveAttribute('data-on', 'true'); await page.waitForTimeout(400)
    const end = (await page.locator(`[data-valley=${id}]`).boundingBox())!, top = (await bar.boundingBox())!.y; expect(end.y + end.height).toBeLessThan(top)
  }
})
