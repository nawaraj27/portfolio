import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** The facts this copy of the site was built with. A published copy is compared with the file the project holds. */
const facts = JSON.parse(readFileSync('src/content/github.json', 'utf8')) as { repos: Record<string, { files: number; groups: { name: string; path: string }[] }> }

type State = { pose: string; x: number; y: number; visible: boolean }
/** Pose and position of one copy of the character. y is where his feet are on the page. */
const state = (p: Page, id: string) => p.evaluate((k): State => { const e = document.querySelector<HTMLElement>(`[data-actor="${k}"]`)!, r = e.getBoundingClientRect(); return { pose: e.dataset.pose!, x: Math.round(r.x), y: Math.round(r.y + scrollY), visible: getComputedStyle(e).visibility !== 'hidden' } }, id)
const pose = (p: Page, id: string) => expect.poll(async () => (await state(p, id)).pose, { timeout: 15_000, intervals: [60] })
/** The painted page, which stands in wherever 3D cannot run. valley.spec.ts covers the 3D one. */
const ready = async (p: Page) => { await p.goto('./?world=off'); await p.waitForSelector('#world[data-ready]', { state: 'attached' }) }
const show = (p: Page, id: string) => p.evaluate((k) => document.getElementById(k)!.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), id)
const sections = ['about', 'agents', 'skills', 'projects', 'websites', 'experience', 'education', 'contact']

test('content is readable without JavaScript @phone', async ({ browser, baseURL }) => {
  const p = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await p.goto(baseURL!)
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Nawaraj')
  for (const t of ['CareerAI', 'Studio Laxmi', 'Data Analysis Intern', 'Bachelor of Computer Applications']) await expect(p.getByText(t, { exact: false }).first()).toBeVisible()
})

for (const world of ['off', 'full']) test(`page loads without errors and every picture is found (3D ${world})`, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`))
  await page.goto(`./?world=${world}`); await expect(page.getByTestId('hello')).toBeVisible({ timeout: 20_000 }); if (world === 'full') await page.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 45_000 })
  for (const id of sections) { await show(page, id); await page.waitForTimeout(250) }
  expect(await page.evaluate(() => [...document.images].filter((i) => i.complete && i.src && !i.naturalWidth).map((i) => i.src))).toEqual([])
  expect(errors).toEqual([])
})

for (const world of ['off', 'full']) test(`navigation reaches every section (3D ${world})`, async ({ page }) => {
  test.slow(); await page.goto(`./?world=${world}`); if (world === 'full') await page.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 })
  for (const id of sections) {
    await page.locator(`header a[href="#${id}"]`).click()
    await expect(page.locator(`#${id} h2`)).toBeInViewport({ timeout: world === 'full' ? 30_000 : 10_000 })
  }
})

test('a machine without a graphics card gets the light painted page, and no 3D download', async ({ page }) => {
  const heavy: string[] = []; page.on('request', (r) => /mount-|\.glb/.test(r.url()) && heavy.push(r.url())); await page.goto('./'); await page.waitForSelector('#world[data-ready]', { state: 'attached' })
  const soft = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return !g || /swiftshader|llvmpipe|basic render|software/i.test(String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER))) })
  if (soft) { await expect(page.locator('html')).not.toHaveAttribute('data-world', 'on'); await page.waitForTimeout(1500); expect(heavy).toEqual([]); await expect(page.locator('[data-game]')).toHaveCount(0) } else await expect(page.locator('html')).toHaveAttribute('data-world', 'on')
})

for (const world of ['off', 'full']) test(`a menu link never leaves a heading under the menu, or a last card under the contact bar (3D ${world}) @phone`, async ({ page, isMobile }) => {
  await page.goto(`./?world=${world}`); await page.waitForSelector('#world[data-ready]', { state: 'attached' })
  for (const id of sections) {
    await show(page, id); await page.waitForTimeout(250)
    expect(await page.evaluate((i) => document.querySelector(`#${i} h2`)!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom, id), id).toBeGreaterThan(20)
  }
  if (!isMobile) return
  await page.locator('#projects article').last().evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' as ScrollBehavior })); const bar = page.getByTestId('quick'); await expect(bar).toHaveAttribute('data-on', 'true')
  await expect.poll(async () => (await bar.boundingBox())!.y - (await page.locator('#projects article').last().evaluate((e) => e.getBoundingClientRect().bottom))).toBeGreaterThan(0)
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
  const card = page.locator('#projects article').nth(1), b = card.getByRole('button'); await b.click()
  await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(card.getByText('Falls back to simple rules')).toBeVisible()
  await pose(page, 'projects').toBe('you'); const box = (await card.boundingBox())!, x = (await state(page, 'projects')).x
  expect(x).toBeGreaterThan(box.x); expect(x).toBeLessThan(box.x + box.width)
  await b.click(); await expect(card.getByText('Falls back to simple rules')).toBeHidden(); await pose(page, 'projects').toBe('hero')
})

test('the code skyline shows every file that GitHub reports @phone', async ({ page }) => {
  await page.goto('./')
  for (const [name, r] of Object.entries(facts.repos)) {
    const sky = page.getByTestId(`skyline-${name}`), drawn = await sky.locator('path').evaluateAll((p) => p.reduce((n, e) => n + e.getAttribute('d')!.split('M').length - 1, 0))
    expect(drawn).toBe(r.files); await expect(sky.locator('.tower')).toHaveCount(r.groups.length)
  }
  const first = page.getByTestId('skyline-job-to-you-'), g = facts.repos['job-to-you-'].groups.find((x) => x.path)!, link = first.getByRole('link').first()
  await expect(link).toHaveAttribute('href', `https://github.com/nawaraj27/job-to-you-/tree/main/${g.path}`); await link.focus(); await expect(first.locator('figcaption')).toContainText(`${g.name}:`)
  await expect(page.getByTestId('facts').first()).toContainText('Python'); await expect(page.locator('#projects')).not.toContainText('0 stars')
})

test('match score follows the rules of CareerAI @phone', async ({ page }) => {
  await ready(page); await page.getByRole('button', { name: 'Try its scoring' }).click(); const box = page.getByTestId('match'), score = box.getByTestId('score')
  await expect(score).toHaveText('92'); await expect(box).toContainText('Strong match')          // 5 of 6 skill points: 41.7, and everything else in full
  await box.getByRole('button', { name: 'Docker' }).click(); await expect(score).toHaveText('100')
  await box.getByRole('button', { name: 'Python' }).click(); await expect(score).toHaveText('83'); await expect(box).toContainText('Partial match'); await expect(box).toContainText('A required skill is missing')
  await box.getByRole('slider').fill('0'); await expect(score).toHaveText('63')
})

test('skills: every group is listed and has a working demonstration @phone', async ({ page }) => {
  test.slow(); await ready(page); await show(page, 'skills'); await pose(page, 'skills').toBe('think'); await expect(page.locator('[data-actor=skills]')).not.toHaveAttribute('data-busy', '')
  const box = page.locator('#skills'), demo = page.getByTestId('demo'), group = (n: string) => box.locator('.group-row').filter({ hasText: n }).click(), press = (n: string) => demo.getByRole('button', { name: n }).click(), now = demo.locator('li[data-state=now]')
  await press('Send the request'); await expect(now).toContainText('202 Accepted', { timeout: 15_000 }); await expect(now).toContainText('200 OK', { timeout: 15_000 }); await pose(page, 'skills').toBe('excited'); await pose(page, 'skills').toBe('think')
  await press('Expired token'); await press('Send the request'); await expect(now).toContainText('401 Unauthorized', { timeout: 15_000 })
  await group('Payments'); await expect(demo.getByTestId('verdict')).toContainText('They match'); await press('Someone edits'); await expect(demo.getByTestId('verdict')).toContainText('do not match')
  await group('Databases'); await press('Who still owes'); await expect(demo.locator('[role=row][data-out=false]')).toHaveCount(3); await press('Total per client'); await expect(demo.locator('[role=row][data-out=false]')).toHaveCount(3); await expect(demo.getByRole('cell', { name: '3,800' })).toBeVisible()
  await group('Frontend'); await press('React'); await press('Mark Website'); await expect(demo.getByText('Rs 900 to collect')).toBeVisible(); await press('Mark Yearly'); await expect(demo.getByText('Everything is paid')).toBeVisible()
  await group('AI and ML'); await press('draw a logo'); await expect(demo.locator('li[data-close=true]')).toHaveText(/Brand and print artist/)
  await group('Tools'); await press('New branch'); await press('Commit'); await press('Merge'); await expect(demo.getByTestId('git-says')).toContainText('goes live'); await expect(demo.locator('circle')).toHaveCount(5)
  await group('Languages'); await press('SQL'); await expect(demo.locator('pre')).toContainText('SELECT SUM(total)')
  for (const t of ['FastAPI', 'HTMX', 'PyTorch', 'PostgreSQL', 'Khalti', 'cPanel']) await expect(box.locator('.group-row').getByText(t, { exact: false }).first()).toBeVisible()
})

/** The middle of his visible face or body, in window pixels. */
const spot = async (p: Page, id: string, up: number) => { const s = await state(p, id); return { x: s.x, y: s.y - (await p.evaluate(() => scrollY)) - up } }
const free = (p: Page, id: string) => expect(p.locator(`[data-actor=${id}]`)).not.toHaveAttribute('data-busy', '', { timeout: 15_000 })

test('he notices the cursor and answers clicks with a different face each time', async ({ page }) => {
  await ready(page); await show(page, 'skills'); await pose(page, 'skills').toBe('think'); await free(page, 'skills')
  const at = await spot(page, 'skills', 90), html = page.locator('html'); await page.mouse.move(at.x, at.y); await expect(html).toHaveAttribute('data-on-him', '')
  for (const face of ['excited', 'wink', 'you']) { await page.mouse.click(at.x, at.y); await pose(page, 'skills').toBe(face); await pose(page, 'skills').toBe('think'); await free(page, 'skills') }
  await page.mouse.move(200, at.y); await expect(html).not.toHaveAttribute('data-on-him', ''); await page.mouse.click(200, at.y); await page.waitForTimeout(300); expect((await state(page, 'skills')).pose).toBe('think')
})

test('scrolling moves him: he sinks behind his name, gets up from the grass and walks to the temple', async ({ page }) => {
  await ready(page); await expect(page.getByTestId('hello')).toBeVisible({ timeout: 20_000 }); await free(page, 'hero')
  const to = (y: number) => page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' as ScrollBehavior }), y), y0 = (await state(page, 'hero')).y, at = async () => (await state(page, 'hero')).y
  await to(160); await expect.poll(at).toBeGreaterThan(y0 + 30); await to(0); await expect.poll(at).toBe(y0)
  await show(page, 'about'); await pose(page, 'about').toBe('relax'); const top = await page.evaluate(() => scrollY)
  await to(top + 420); await pose(page, 'about').toBe('hero'); await to(top); await pose(page, 'about').toBe('relax')
  await show(page, 'education'); await pose(page, 'education').toBe('walk'); await page.evaluate(() => scrollBy({ top: 260, behavior: 'instant' as ScrollBehavior })); await pose(page, 'education').toBe('celebrate')
  const s = (await page.locator('[data-stage=education]').boundingBox())!, x = (await state(page, 'education')).x; expect(x).toBeGreaterThan(s.x + s.width * .55); expect(x).toBeLessThan(s.x + s.width * .65)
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
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => { const e = document.activeElement as HTMLElement; if (e === document.body) return null; const r = e.getBoundingClientRect(); return { t: e.innerText.trim(), ok: r.width > 0 && getComputedStyle(e).outlineStyle !== 'none' } })
    if (!f) break
    expect(f.ok, `visible focus on ${f.t}`).toBe(true); names.add(f.t)
  }
  for (const t of ['See my projects', 'Say namaste', 'gautamnavraj61@gmail.com']) expect([...names].some((n) => n.includes(t))).toBe(true)
  const d = page.locator('#projects article').first().getByRole('button', { name: 'about CareerAI' }); await d.focus(); await page.keyboard.press('Enter'); await expect(d).toHaveAttribute('aria-expanded', 'true')
})

for (const w of [320, 390, 768, 1024, 1440]) for (const world of ['off', 'on']) test(`no sideways scrolling at ${w}px (3D ${world})`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 800 }); await page.goto(`./?world=${world}`)
  expect(await page.evaluate(() => { const out = [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) }).map((e) => e.textContent); return [document.documentElement.scrollWidth - innerWidth, ...out] })).toEqual([0])
})

test('phone: menu, contact bar and peeking work @phone @only-phone', async ({ page }) => {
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
