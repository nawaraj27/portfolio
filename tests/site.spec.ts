import { expect, test, type Page } from '@playwright/test'

type State = { pose: string; x: number; y: number; visible: boolean }
/** Pose and position of one copy of the character. y is where his feet are on the page. */
const state = (p: Page, id: string) => p.evaluate((k): State => { const e = document.querySelector<HTMLElement>(`[data-actor="${k}"]`)!, r = e.getBoundingClientRect(); return { pose: e.dataset.pose!, x: Math.round(r.x), y: Math.round(r.y + scrollY), visible: getComputedStyle(e).visibility !== 'hidden' } }, id)
const pose = (p: Page, id: string) => expect.poll(async () => (await state(p, id)).pose, { timeout: 15_000, intervals: [60] })
const ready = async (p: Page) => { await p.goto('./'); await p.waitForSelector('#world[data-ready]', { state: 'attached' }) }
const show = (p: Page, id: string) => p.evaluate((k) => document.getElementById(k)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id)
const sections = ['about', 'agents', 'skills', 'projects', 'websites', 'experience', 'education', 'contact']

test('content is readable without JavaScript @phone', async ({ browser, baseURL }) => {
  const p = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await p.goto(baseURL!)
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Nawaraj')
  for (const t of ['CareerAI', 'Studio Laxmi', 'Data Analysis Intern', 'Bachelor of Computer Applications']) await expect(p.getByText(t, { exact: false }).first()).toBeVisible()
})

test('page loads without errors and every picture is found', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`))
  await ready(page); await expect(page.getByTestId('hello')).toBeVisible({ timeout: 20_000 })
  for (const id of sections) { await show(page, id); await page.waitForTimeout(250) }
  expect(await page.evaluate(() => [...document.images].filter((i) => i.complete && i.src && !i.naturalWidth).map((i) => i.src))).toEqual([])
  expect(errors).toEqual([])
})

test('navigation reaches every section', async ({ page }) => {
  await page.goto('./')
  for (const id of sections) {
    await page.locator(`header a[href="#${id}"]`).click()
    await expect(page.locator(`#${id} h2`)).toBeInViewport({ timeout: 10_000 })
  }
})

test('links point to the right places', async ({ page }) => {
  await page.goto('./')
  const urls = ['https://github.com/nawaraj27/job-to-you-', 'https://github.com/nawaraj27/job-recommendation-system', 'https://github.com/nawaraj27/paddleocr-', 'https://studiolaxmi.com', 'https://weddingclicknepal.com', 'https://nilkanthapress.com', 'https://vsic.edu.np', 'https://github.com/nawaraj27', 'mailto:gautamnavraj61@gmail.com', 'tel:+9779864298008', 'https://wa.me/9779864298008']
  for (const u of urls) await expect(page.locator(`main a[href="${u}"]`)).toHaveCount(1)
  for (const a of await page.locator('a[target=_blank]').all()) expect(await a.getAttribute('rel')).toContain('noreferrer')
})

test('hello: he peeks, waves with a still body, and repeated clicks never clash', async ({ page }) => {
  test.slow()                                                           // three full waves, on machines that may have no graphics card
  await ready(page); const him = page.locator('[data-actor=hero]'), hello = page.getByTestId('hello')
  await expect(him).toHaveAttribute('data-waving', '', { timeout: 15_000 }); await expect(him).not.toHaveAttribute('data-waving', '', { timeout: 10_000 })
  const place = await him.evaluate((e) => e.style.transform)
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 6; i++) await hello.click()
    await expect(him).toHaveAttribute('data-waving', ''); const seen = new Set<string>()
    for (let i = 0; i < 12; i++) { seen.add(await him.evaluate((e) => `${e.style.transform} ${e.dataset.pose}`)); await page.waitForTimeout(90) }
    expect([...seen]).toEqual([`${place} hello`])                       // he stays on his spot, in one pose, while the arm waves
    await expect(him).not.toHaveAttribute('data-busy', '', { timeout: 10_000 })
  }
})

test('on a slow device the wave drops frames but keeps its normal speed', async ({ page }) => {
  // The page's clock is moved by hand, five frames a second, so the result does not depend on how fast the test machine draws.
  await page.clock.install({ time: 0 })
  await page.addInitScript(() => { window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 200) })
  await ready(page); await page.clock.pauseAt(60_000); const waving = () => page.locator('[data-actor=hero]').evaluate((e) => (e as HTMLElement).dataset.waving === '')
  for (let i = 0; i < 100 && !(await waving()); i++) await page.clock.runFor(200)
  let ms = 0; while (await waving() && ms < 20_000) { await page.clock.runFor(200); ms += 200 }
  expect(ms).toBeGreaterThan(3000); expect(ms).toBeLessThan(5000)       // the wave is 3.8 seconds long
})

test('opening a project brings him over to inspect it', async ({ page }) => {
  await ready(page); await show(page, 'projects'); await pose(page, 'projects').toBe('run'); await pose(page, 'projects').toBe('celebrate'); await pose(page, 'projects').toBe('hero')
  await expect(page.locator('[data-actor=projects]')).not.toHaveAttribute('data-busy', '', { timeout: 10_000 })
  const card = page.locator('#projects article').first(), b = card.getByRole('button'); await b.click()
  await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(card.getByText('Vector search')).toBeVisible()
  await pose(page, 'projects').toBe('you'); const box = (await card.boundingBox())!, x = (await state(page, 'projects')).x
  expect(x).toBeGreaterThan(box.x); expect(x).toBeLessThan(box.x + box.width)
  await b.click(); await expect(card.getByText('Vector search')).toBeHidden(); await pose(page, 'projects').toBe('hero')
})

test('skills: he thinks, and points at the visitor when a row is clicked', async ({ page }) => {
  await ready(page); await show(page, 'skills'); await pose(page, 'skills').toBe('think'); await expect(page.locator('[data-actor=skills]')).not.toHaveAttribute('data-busy', '')
  await page.locator('[data-skillcard]').first().click(); await pose(page, 'skills').toBe('you'); await pose(page, 'skills').toBe('think')
})

test('AI agents: the walkthrough plays, steps, switches task and finishes @phone', async ({ page }) => {
  await ready(page); await page.locator('.agent-map').scrollIntoViewIfNeeded(); const panel = page.getByTestId('agent-step'), box = page.locator('[data-anchor=flow]')
  await expect(box.getByRole('button', { name: 'Pause' })).toBeVisible(); await expect(panel).toContainText('Step 2 of 9')          // starts by itself
  await box.getByRole('button', { name: 'Read an invoice photo' }).click(); await expect(panel).toContainText('Step 1 of 7')
  for (let i = 2; i <= 7; i++) { await box.getByRole('button', { name: 'Next step' }).click(); await expect(panel).toContainText(`Step ${i} of 7`) }
  await expect(page.locator('[data-node=answer]')).toHaveAttribute('data-state', 'now'); await pose(page, 'agents').toBe('excited')
  await expect(box.getByRole('button', { name: 'Run again' })).toBeVisible(); await expect(box.getByRole('button', { name: 'Next step' })).toBeDisabled()
  await expect(page.getByText('scripted walkthrough with sample data')).toBeVisible()
  for (const t of ['Multi-agent systems', 'Retrieval-Augmented Generation (RAG)', 'Workflow automation', 'Gemini API']) await expect(page.locator('#agents dl').getByText(t, { exact: true })).toBeVisible()
})

test('every pose of the character draws, blinks and moves', async ({ page }) => {
  await ready(page); const want: Record<string, string[]> = { about: ['relax'], agents: ['magic'], skills: ['think'], projects: ['run', 'celebrate', 'hero'], websites: ['peek'], experience: ['code'], education: ['walk', 'hero'], contact: ['hello'] }
  for (const [id, list] of Object.entries(want)) {
    await show(page, id); for (const p of list) await pose(page, id).toBe(p)
    const print = () => page.evaluate((k) => { const c = document.querySelector<HTMLCanvasElement>(`[data-actor="${k}"] canvas`)!, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0; for (let i = 3; i < d.length; i += 28) { n += d[i] > 200 ? 1 : 0; h = (h * 31 + d[i - 3] + d[i]) | 0 } return { n, h } }, id)
    await expect.poll(async () => (await print()).n).toBeGreaterThan(400); const a = await print(); await page.waitForTimeout(400); expect((await print()).h, `${id} is alive`).not.toBe(a.h)
  }
})

test('mountain landscape loads and its layers drift apart on scroll', async ({ page }) => {
  await ready(page); const far = page.locator('[data-land=hero] [data-depth]').first()
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('[data-land=hero] img')].map((i) => i.naturalWidth > 0))).toEqual(Array(7).fill(true))
  await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' as ScrollBehavior })); await expect.poll(() => far.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f)).toBeGreaterThan(20)
})

test('pause freezes him, play brings him back, and the choice is remembered', async ({ page }) => {
  await ready(page); await pose(page, 'hero').toBe('hello')
  const b = page.getByTestId('motion-toggle'), frame = () => page.locator('[data-actor=hero] canvas').evaluate((c: HTMLCanvasElement) => { let h = 0; for (const x of c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data) h = (h * 31 + x) | 0; return h }); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(frame, { message: 'his still picture is drawn' }).not.toBe(0)
  await page.waitForTimeout(500); const a = await frame(); await page.waitForTimeout(600); expect(await frame()).toBe(a)
  await page.reload(); await page.waitForSelector('#world[data-ready]', { state: 'attached' }); await expect(b).toHaveAttribute('aria-pressed', 'true')
  await b.click(); await expect(page.locator('[data-actor=hero]')).toHaveAttribute('data-waving', '', { timeout: 15_000 })
})

test('reduced motion shows a still character', async ({ browser }) => {
  const p = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
  await ready(p); await expect.poll(async () => (await state(p, 'hero')).visible).toBe(true)
  const a = await state(p, 'hero'); await p.waitForTimeout(800); expect(await state(p, 'hero')).toEqual(a)
  await expect(p.getByTestId('hello')).toHaveCount(0)
})

test('he never covers text or buttons', async ({ page }) => {
  await ready(page)
  for (const id of ['top', ...sections]) {
    await show(page, id); await page.waitForTimeout(300)
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main h1, main h2, main p, main a, main button')].filter((e) => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (!r.width || y < 80 || y > innerHeight) return false; const t = document.elementFromPoint(x, y); return !!t?.closest('#world') }).length)).toBe(0)
  }
  expect(await page.evaluate(() => { const z = (q: string) => Number(getComputedStyle(document.querySelector(q)!).zIndex); return z('.content') > z('#world') })).toBe(true)
})


test('everything is reachable by keyboard', async ({ page }) => {
  await page.goto('./'); await page.keyboard.press('Tab'); await expect(page.locator('.skip')).toBeFocused()
  const names = new Set<string>()
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => { const e = document.activeElement as HTMLElement; if (e === document.body) return null; const r = e.getBoundingClientRect(); return { t: e.innerText.trim(), ok: r.width > 0 && getComputedStyle(e).outlineStyle !== 'none' } })
    if (!f) break
    expect(f.ok, `visible focus on ${f.t}`).toBe(true); names.add(f.t)
  }
  for (const t of ['See my projects', 'Say namaste', 'gautamnavraj61@gmail.com']) expect([...names].some((n) => n.includes(t))).toBe(true)
  const d = page.locator('#projects article').first().getByRole('button'); await d.focus(); await page.keyboard.press('Enter'); await expect(d).toHaveAttribute('aria-expanded', 'true')
})

for (const w of [320, 390, 768, 1024, 1440]) test(`no sideways scrolling at ${w}px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 800 }); await page.goto('./')
  expect(await page.evaluate(() => { const out = [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).map((e) => e.textContent); return [document.documentElement.scrollWidth - innerWidth, ...out] })).toEqual([0])
})

test('phone: menu, contact bar and peeking work @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await ready(page); const quick = page.getByTestId('quick'); await expect(quick).toHaveAttribute('data-on', 'false')
  await page.getByRole('button', { name: 'Open menu' }).tap(); await page.locator('header a[href="#projects"]').tap(); await expect(page.locator('#projects h2')).toBeInViewport()
  await expect(quick).toHaveAttribute('data-on', 'true'); await expect(quick.locator('a[href="tel:+9779864298008"]')).toBeVisible(); await expect(quick.locator('a[href="https://wa.me/9779864298008"]')).toBeVisible()
  await page.locator('#projects article').nth(1).getByRole('button').tap(); await expect.poll(async () => (await state(page, 'peeker')).visible).toBe(true)
  await show(page, 'contact'); await expect(quick).toHaveAttribute('data-on', 'false')
})

test('without WebGL he is still there and the page works', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith('webgl') ? null : (g as (...x: unknown[]) => unknown).call(this, t, ...a) } as never })
  await ready(page); await pose(page, 'hero').toBe('hello')
  await expect.poll(() => page.locator('[data-actor=hero] canvas').evaluate((c: HTMLCanvasElement) => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) n += d[i] > 200 ? 1 : 0; return n })).toBeGreaterThan(400)
  await page.locator('#projects article').first().getByRole('button').click(); await expect(page.locator('#projects').getByText('Vector search')).toBeVisible()
})
