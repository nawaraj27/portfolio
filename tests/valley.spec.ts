import { expect, test, type Page } from '@playwright/test'
import { BOTS } from './bots.mjs'

/** The 3D valley behind the page. Time in it is moved by hand, so that a test machine without a graphics card gives the same result as a fast one. */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const realm: any, games: any
const size = { width: 640, height: 480 }
const errorsOf = (p: Page) => { const e: string[] = []; p.on('pageerror', (x) => e.push(x.message)); p.on('console', (m) => (m.type() === 'error' || m.text().includes('stopped')) && e.push(m.text())); return e }
const open = async (p: Page) => { await p.goto('./?world=full'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 }) }
const pass = (p: Page, s: number) => p.evaluate((n) => { for (let i = 0; i < n * 20; i++) realm.update(.05) }, s)
const go = async (p: Page, place: string) => { await p.evaluate((k) => { realm.dir.skip(); document.querySelector(`#page [data-place="${k}"]`)!.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }) }, place); await pass(p, 4) }

const ROUTE = [['top', 'about', 'pitch'], ['agents', 'skills', 'forest'], ['careerai', 'skill-analyzer', 'invoice-extractor'], ['studio', 'wedding', 'press', 'college'], ['lake', 'experience', 'education'], ['contact', 'end']]
for (const places of ROUTE) test(`every event plays to its end: ${places.join(', ')}`, async ({ page }) => {
  test.setTimeout(180_000); await page.setViewportSize(size); const errors = errorsOf(page); await open(page)
  for (const place of places) {
    await go(page, place); expect(await page.evaluate(() => realm.here), 'the camera follows the page').toBe(place)
    const r = await page.evaluate((k) => {
      const q = realm.spot(k), names = Object.keys(q.shows), out: string[] = []; let moved = 0
      for (const n of names) { q.done.length = 0; q.wish = n; let t = 0; for (; !q.done.includes(n) && t < 120; t += .05) realm.update(.05); if (t >= 120) out.push(n) }
      const print = () => q.people.map((p: any) => { const v = p.bones.handR.getWorldPosition(p.root.position.clone()); return v.x + v.y + v.z }), all = () => { const a = print(); for (let i = 0; i < 5; i++) realm.update(.05); const b = print(); return b.some((v: number, i: number) => Math.abs(v - a[i]) > .004) }
      for (let i = 0; i < 60; i++) moved += all() ? 1 : 0
      return { names, unfinished: out, moved, people: q.people.length }
    }, place)
    expect(r.unfinished, `${place} finishes ${r.names}`).toEqual([]); expect(r.people).toBeGreaterThan(0); expect(r.moved, `${place} is alive`).toBeGreaterThan(44)
  }
  expect(errors).toEqual([])
})

for (const [id, bot] of Object.entries(BOTS as Record<string, () => unknown>)) test(`game: ${id} can be played, scored, finished and replayed`, async ({ page }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 800, height: 520 }); const errors = errorsOf(page); await open(page)
  await page.evaluate((i) => games.open(i), id); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'ready'); await pass(page, 2); await page.getByRole('button', { name: 'Start' }).click(); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'play')
  const end = await page.evaluate((src) => { const play = (0, eval)(`(${src})`)(), g = games.now; for (let k = 0; k < 240 * 30 && !g.over; k++) { if (g.pile?.length > 14) g.press(); else if (g.id === 'run' && g.s > 200) { /* he never stumbles by himself, so the robot lets go */ } else play(g, 1 / 30); realm.update(1 / 30); games.update(1 / 30) } return { over: g.over, score: g.score } }, bot.toString())
  expect(end.over).toBe(true); expect(end.score).toBeGreaterThan(0)
  await pass(page, 1); await page.evaluate(() => { for (let k = 0; k < 120; k++) games.update(1 / 30) }); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'over')
  await page.getByRole('button', { name: 'Play again' }).click(); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'play'); await expect.poll(() => page.evaluate(() => games.now.over)).toBe(false)
  await page.keyboard.press('Escape'); await expect(page.getByTestId('arena')).toHaveCount(0); await pass(page, 12)
  expect(await page.evaluate(() => [...realm.spots.values()].some((q: any) => q.playing))).toBe(false); expect(errors).toEqual([])
})

test('games are found in the page, listed, and leave the page as it was @phone', async ({ page }) => {
  test.slow(); await open(page); const menu = page.locator('#top [data-game]'); await menu.click(); const box = page.getByTestId('arena'); await expect(box.locator('[data-play]')).toHaveCount(10); await expect(box.locator('[data-play]').first()).toBeFocused()
  await box.locator('[data-play=hoops]').click(); await expect(box.getByRole('heading', { name: 'School yard hoops' })).toBeVisible(); await box.getByRole('button', { name: 'Back to the page' }).click()
  await expect(box).toHaveCount(0); await expect(page.getByTestId('skip-opening')).toHaveCount(0); await expect(menu).toBeFocused({ timeout: 30_000 }); expect(await page.evaluate(() => scrollY)).toBeLessThan(5); await page.getByRole('link', { name: 'See my projects' }).click(); await expect(page.locator('#projects h2')).toBeInViewport({ timeout: 15_000 })
})

test('a visitor can kick the ball and greet people with real clicks', async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 1000, height: 700 }); await open(page); await page.evaluate(() => realm.dir.skip()); await pass(page, 2)
  // every touchable thing that can be seen and is not under text gets a click where it is drawn
  const spots = await page.evaluate(() => { const q = realm.spot('top'); window.scrollTo(0, 0); return q.hot.map((h: any, i: number) => { const v = h.at().clone().project(realm.camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; return { i, x, y, ok: x > 20 && x < innerWidth - 20 && y > 80 && y < innerHeight - 10 && !document.elementFromPoint(x, y)?.closest('a, button, .slab, .skip-flight') } }).filter((s: any) => s.ok) }); expect(spots.length).toBeGreaterThan(2)
  await page.evaluate(() => { const q = realm.spot('top'); (window as any).hits = 0; q.hot.forEach((h: any) => { const f = h.f; h.f = () => { (window as any).hits++; f() } }) })
  let n = 0; for (let k = 0; k < spots.length; k++) { const at = await page.evaluate((i) => { const v = realm.spot('top').hot[i].at().clone().project(realm.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } }, spots[k].i); if (at.x < 20 || at.x > 980) continue; await page.mouse.click(at.x, at.y); n++ }
  expect(await page.evaluate(() => (window as any).hits)).toBeGreaterThan(Math.floor(n / 2))
})

test('the opening flies in, can be skipped, and Back to top flies home', async ({ page }) => {
  test.slow(); await page.setViewportSize(size); await open(page); await expect(page.getByTestId('skip-opening')).toBeVisible(); const at = () => page.evaluate(() => realm.camera.position.toArray() as number[]), a = await at()
  await page.getByTestId('skip-opening').click(); await pass(page, 2); await expect(page.getByTestId('skip-opening')).toHaveCount(0); const home = await at(); expect(Math.hypot(...home.map((v, i) => v - a[i]))).toBeGreaterThan(5)
  await go(page, 'end'); const far = await at(); expect(Math.hypot(...home.map((v, i) => v - far[i]))).toBeGreaterThan(30)
  await page.locator('.foot-top').click(); await expect.poll(() => page.evaluate(() => scrollY), { timeout: 20_000 }).toBe(0); await pass(page, 5); const back = await at(); expect(Math.hypot(...home.map((v, i) => v - back[i]))).toBeLessThan(6)
})

test('walking the whole page twice does not use more and more memory', async ({ page }) => {
  test.setTimeout(180_000); await page.setViewportSize(size); await open(page); const lap = async () => { for (const k of ROUTE.flat()) await page.evaluate((id) => { document.querySelector(`#page [data-place="${id}"]`)!.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior }); for (let i = 0; i < 20; i++) realm.update(.05); realm.renderer.render(realm.scene, realm.camera) }, k); return page.evaluate(() => ({ g: realm.renderer.info.memory.geometries, t: realm.renderer.info.memory.textures })) }
  await lap(); const a = await lap(), b = await lap(); expect(b.g - a.g).toBeLessThan(40); expect(b.t - a.t).toBeLessThan(6)
})

test('reduced motion shows a still valley without games @phone', async ({ browser, baseURL }) => {
  test.slow(); const p = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 420, height: 700 } })).newPage(); await p.goto(`${baseURL}?world=full`); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 }); await p.waitForTimeout(1500)
  const a = await p.screenshot(); await p.waitForTimeout(1200); expect((await p.screenshot()).equals(a)).toBe(true); await expect(p.locator('[data-game]')).toHaveCount(0); await expect(p.getByTestId('skip-opening')).toHaveCount(0)
  await p.evaluate(() => document.querySelector('#page [data-place=college]')!.scrollIntoView({ block: 'center' })); await expect.poll(() => p.evaluate(() => document.getElementById('realm')!.dataset.place)).toBe('college')
})

test('a still valley also appears when the graphics card needs seconds to prepare it', async ({ browser, baseURL }) => {
  test.slow(); const p = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 420, height: 700 } })).newPage()
  await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, ext = P.getExtension, get = P.getProgramParameter; let t = 0; P.getExtension = function (this: WebGL2RenderingContext, n: string) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : ext.call(this, n as never) } as never; P.getProgramParameter = function (this: WebGL2RenderingContext, a: WebGLProgram, k: number) { if (k !== 0x91B1) return get.call(this, a, k); t ||= performance.now(); return performance.now() - t > 2500 } as never })
  await p.goto(`${baseURL}?world=full`); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 })
})

test('pause stops the valley and play starts it again', async ({ page }) => {
  test.slow(); await page.setViewportSize(size); await open(page); const t = () => page.evaluate(() => realm.spot('top').t); const b = page.getByTestId('motion-toggle'); await b.click(); let a = -1, same = 0; await expect.poll(async () => { const was = a; a = await t(); return same = a === was ? same + 1 : 0 }, { timeout: 40_000, intervals: [500] }).toBeGreaterThan(3); await page.waitForTimeout(1200); expect(await t()).toBe(a); await b.click(); await expect.poll(t, { timeout: 20_000 }).toBeGreaterThan(a)
})

test('without WebGL, or when the graphics card gives up, the painted page stands in @phone', async ({ browser, baseURL }) => {
  test.slow(); const a = await (await browser.newContext()).newPage(); await a.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...x: unknown[]) { return k.startsWith('webgl') ? null : (get as (...y: unknown[]) => unknown).call(this, k, ...x) } as never })
  await a.goto(baseURL!); await expect(a.locator('html')).not.toHaveAttribute('data-world', 'on'); await expect(a.locator('#realm')).toBeHidden(); await expect(a.locator('.valley .painted').first()).toBeAttached(); await expect(a.locator('[data-game]')).toHaveCount(0)
  const b = await (await browser.newContext({ viewport: size })).newPage(); await open(b); await b.evaluate(() => realm.renderer.forceContextLoss()); await expect(b.locator('html')).not.toHaveAttribute('data-world', 'on'); await expect(b.locator('#realm canvas')).toHaveCount(0); await expect(b.getByRole('heading', { level: 1 })).toBeVisible()
})

test('the page is readable before any 3D arrives, and the 3D stays small', async ({ page }) => {
  let total = 0, three = 0; const early: string[] = []; let ready = false
  page.on('request', (r) => { if (!ready && /mount-|\.glb/.test(r.url())) early.push(r.url()) }); page.on('response', async (r) => { const n = (await r.body().catch(() => Buffer.alloc(0))).length; total += n; if (/mount-|\.glb/.test(r.url())) three += n })
  await page.goto('./?world=full', { waitUntil: 'domcontentloaded' }); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); expect(early).toEqual([]); ready = true
  await page.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 }); expect(three).toBeLessThan(4.5e6); expect(total).toBeLessThan(7e6)
})
