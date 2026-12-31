import { expect, test, type Page } from '@playwright/test'

type State = { pose: string; x: number; y: number; visible: boolean }
/** Pose and position of one copy of the character. y is where his feet are on the page. */
const state = (p: Page, id: string) => p.evaluate((k): State => { const e = document.querySelector<HTMLElement>(`[data-actor="${k}"]`)!, r = e.getBoundingClientRect(); return { pose: e.dataset.pose!, x: Math.round(r.x), y: Math.round(r.y + scrollY), visible: getComputedStyle(e).visibility !== 'hidden' } }, id)
const pose = (p: Page, id: string) => expect.poll(async () => (await state(p, id)).pose, { timeout: 15_000, intervals: [60] })
const ready = async (p: Page) => { await p.goto('/'); await p.waitForSelector('#world[data-ready]', { state: 'attached' }) }
const show = (p: Page, id: string) => p.evaluate((k) => document.getElementById(k)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id)
const sections = ['about', 'skills', 'projects', 'websites', 'experience', 'education', 'contact']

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
  await page.goto('/')
  for (const id of sections) {
    await page.locator(`header a[href="#${id}"]`).click()
    await expect(page.locator(`#${id} h2`)).toBeInViewport({ timeout: 10_000 })
  }
})

test('links point to the right places', async ({ page }) => {
  await page.goto('/')
  const urls = ['https://github.com/nawaraj27/job-to-you-', 'https://github.com/nawaraj27/job-recommendation-system', 'https://github.com/nawaraj27/paddleocr-', 'https://studiolaxmi.com', 'https://weddingclicknepal.com', 'https://nilkanthapress.com', 'https://vsic.edu.np', 'https://github.com/nawaraj27', 'mailto:gautamnavraj61@gmail.com']
  for (const u of urls) await expect(page.locator(`main a[href="${u}"]`)).toHaveCount(1)
  for (const a of await page.locator('a[target=_blank]').all()) expect(await a.getAttribute('rel')).toContain('noreferrer')
})

test('he peeks, waves, answers hello and settles by the introduction', async ({ page }) => {
  await ready(page); await pose(page, 'hero').toBe('think'); await pose(page, 'hero').toBe('hello')
  const high = (await state(page, 'hero')).y
  await page.getByTestId('hello').click()
  for (const p of ['excited', 'run', 'jump', 'celebrate', 'hero']) await pose(page, 'hero').toBe(p)
  expect((await state(page, 'hero')).y).toBeGreaterThan(high + 200)
  await expect(page.getByTestId('hello')).toHaveCount(0)
})

test('opening a project brings him over to inspect it', async ({ page }) => {
  await ready(page); await show(page, 'projects'); await pose(page, 'projects').toBe('run'); await pose(page, 'projects').toBe('celebrate'); await pose(page, 'projects').toBe('hero')
  const card = page.locator('#projects article').first(), b = card.getByRole('button'); await b.click()
  await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(card.getByText('Vector search')).toBeVisible()
  await pose(page, 'projects').toBe('you'); const box = (await card.boundingBox())!, x = (await state(page, 'projects')).x
  expect(x).toBeGreaterThan(box.x); expect(x).toBeLessThan(box.x + box.width)
  await b.click(); await expect(card.getByText('Vector search')).toBeHidden(); await pose(page, 'projects').toBe('hero')
})

test('skills: hover makes him think, click makes a copy peek out', async ({ page }) => {
  await ready(page); await show(page, 'skills'); await pose(page, 'skills').toBe('magic'); await page.waitForTimeout(900)
  await page.getByText('Python', { exact: true }).hover(); await pose(page, 'skills').toBe('think')
  await page.locator('[data-skillcard]').first().click()
  await expect.poll(async () => (await state(page, 'peeker')).visible).toBe(true)
  await expect.poll(async () => (await state(page, 'peeker')).visible, { timeout: 10_000 }).toBe(false)
})

test('pause freezes him, play brings him back, and the choice is remembered', async ({ page }) => {
  await ready(page); await pose(page, 'hero').toBe('hello')
  const b = page.getByTestId('motion-toggle'); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(300); const a = await state(page, 'hero'); await page.waitForTimeout(700); expect(await state(page, 'hero')).toEqual(a)
  await page.reload(); await page.waitForSelector('#world[data-ready]', { state: 'attached' }); await expect(b).toHaveAttribute('aria-pressed', 'true')
  await b.click(); await pose(page, 'hero').toBe('hello')
})

test('reduced motion shows a still character', async ({ browser }) => {
  const p = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
  await ready(p); const a = await state(p, 'hero'); await p.waitForTimeout(800); expect(await state(p, 'hero')).toEqual(a)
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
  await page.goto('/'); await page.keyboard.press('Tab'); await expect(page.locator('.skip')).toBeFocused()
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
  await page.setViewportSize({ width: w, height: 800 }); await page.goto('/')
  expect(await page.evaluate(() => { const out = [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).map((e) => e.textContent); return [document.documentElement.scrollWidth - innerWidth, ...out] })).toEqual([0])
})

test('phone: menu, peeking and settling work @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await ready(page); await pose(page, 'hero').toBe('hello'); await page.getByTestId('hello').tap(); await pose(page, 'hero').toBe('hero')
  await page.getByRole('button', { name: 'Open menu' }).tap(); await page.locator('header a[href="#projects"]').tap(); await expect(page.locator('#projects h2')).toBeInViewport()
  await page.locator('#projects article').nth(1).getByRole('button').tap()
  await expect.poll(async () => (await state(page, 'peeker')).visible).toBe(true)
})
