import { expect, test, type Page } from '@playwright/test'
import { games as LIST } from '../src/content/games'
import { BOTS } from './bots.mjs'

/** What all ten games share: bodies that move like bodies, sounds that belong to what happens, three levels, a pause, and an honest end. Time is moved by hand. */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const realm: any, games: any
const ready = async (p: Page, q = '') => { await p.goto(`./?world=full${q}`); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 }); await p.evaluate(() => { realm.dir.cut() }) }
test.beforeEach(async ({ page }) => { test.setTimeout(150_000); await page.setViewportSize({ width: 800, height: 520 }) })

/** Sounds that one round of a robot must cause, and pairs where the first must come before the second. */
const HEARD: Record<string, [must: string[], order: [string, string][]]> = {
  penalty: [['whistle', 'kick'], [['whistle', 'kick']]], hoops: [['throw', 'swish', 'bounce', 'caught'], [['throw', 'swish']]], target: [['plane', 'paper', 'row'], [['plane', 'paper']]], fishing: [['cast', 'plop', 'bite', 'reel', 'splash'], [['cast', 'plop'], ['plop', 'bite'], ['bite', 'reel']]], run: [['step', 'jump', 'land', 'roll', 'coin'], [['jump', 'land']]],
  treasure: [['dig', 'near', 'chest', 'win'], [['dig', 'near'], ['dig', 'chest'], ['chest', 'win']]], orbs: [['light', 'gold', 'row'], []], race: [['count', 'go', 'boost', 'finish'], [['count', 'go'], ['go', 'finish']]], tower: [['rope', 'thud', 'light'], [['rope', 'thud']]], hidden: [['find', 'win'], [['find', 'win']]],
}
for (const { id } of LIST) test(`${id}: nobody's joints snap, feet stay above the ground, and every event is heard once it happens`, async ({ page }) => {
  await ready(page); const r = await page.evaluate(([i, src]) => {
    games.open(i); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); const g = games.now, bot = (0, eval)(`(${src})`)(), J = ['hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'], last = new Map<string, any>(), worst = { body: [0, ''] as [number, string], limb: [0, ''] as [number, string] }; let low = 0
    for (let k = 0; k < 45 * 60 && !g.over; k++) { bot(g, 1 / 60); realm.update(1 / 60); for (const p of g.spot.people) { if (!p.busy || !p.root.visible) continue; p.root.updateWorldMatrix(true, true); const floor = p.root.matrixWorld.elements[13] - p.y; if (!/dive|getup|fall|drive/.test(p.clip)) for (const t of ['footL', 'footR']) low = Math.min(low, p.bones[t].matrixWorld.elements[13] - floor); for (const j of J) { const q = p.bones[j]?.quaternion; if (!q) continue; const key = p.name + j, z = last.get(key); if (z && z.at === k - 1) { const d = z.q.angleTo(q) * 57.3, w = /Arm|Leg/.test(j) ? 'limb' : 'body'; if (d - (j === 'hips' && /roll|tumble/.test(p.clip) ? 8 : 0) /* a somersault turns the whole body */ > worst[w][0]) worst[w] = [Math.round(d), `${p.name} ${j} in ${p.clip}`] } last.set(key, { q: q.clone(), at: k }) } } }
    for (let k = 0; k < 60; k++) realm.update(1 / 60); return { worst, low, log: [...games.sound.log] as string[] }
  }, [id, BOTS[id as keyof typeof BOTS].toString()] as const)
  expect(r.worst.body[0], `head and back: ${r.worst.body[1]}, degrees in a sixtieth of a second`).toBeLessThan(22); expect(r.worst.limb[0], `arms and legs: ${r.worst.limb[1]}`).toBeLessThan(75); expect(r.low, 'ankles stay above the ground').toBeGreaterThan(-.03)
  const [must, order] = HEARD[id]; for (const n of must) expect(r.log, `${id} is heard: ${n}`).toContain(n); for (const [a, b] of order) expect(r.log.indexOf(a), `${a} before ${b}`).toBeLessThan(r.log.indexOf(b))
})

test('easy, medium and hard change how every game plays, and medals ask for more', async ({ page }) => {
  await ready(page); const r = await page.evaluate((ids) => { const out: Record<string, string[]> = {}; for (const id of ids) out[id] = [0, 1, 2].map((l) => { games.level = l; games.open(id); const g = games.now; for (let k = 0; k < 3; k++) realm.update(.1); games.play(); if (id === 'orbs' || id === 'tower') for (let k = 0; k < 90; k++) realm.update(1 / 60); const s = JSON.stringify([g.left, g.holes, g.hp, g.hints, g.keeper?.level, g.ease, g.cars?.map((c: any) => c.top.toFixed(2)), id === 'tower' ? g.phase.toFixed(2) : 0]); games.close(); return s }); return out }, LIST.map((g) => g.id))
  for (const [id, v] of Object.entries(r)) expect(new Set(v).size, `${id}: ${v.join(' | ')}`).toBeGreaterThan(1)
  for (const g of LIST) if (g.medals) for (const m of g.medals) { expect(m[0]).toBeGreaterThan(0); expect(m[1]).toBeGreaterThan(m[0]); expect(m[2]).toBeGreaterThan(m[1]) }
})
test('the level is chosen on the card, kept for the next visit, and has its own best score @phone', async ({ page }) => {
  await ready(page); await page.evaluate(() => games.open('tower')); await page.getByRole('radio', { name: 'Hard' }).check(); expect(await page.evaluate(() => [games.level, games.now.level])).toEqual([2, 2]); await expect(page.getByTestId('arena')).toContainText('5 floors')
  await page.reload(); await page.waitForSelector('#realm[data-ready]', { state: 'attached' }); await page.evaluate(() => games.open('tower')); await expect(page.getByRole('radio', { name: 'Hard' })).toBeChecked()
  await page.evaluate(() => { games.play(); games.now.score = 11; games.now.finish(); for (let k = 0; k < 90; k++) { realm.update(1 / 60); games.update(1 / 60) } }); await expect(page.getByTestId('result')).toHaveText(/Silver! You win/); await expect(page.getByTestId('arena')).toContainText('Gold needs 17 floors')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nawaraj-best')!))).toEqual({ 'tower-hard': 11 })
})
test('pause stops the time and the sound, and the game goes on exactly where it was @phone', async ({ page }) => {
  await ready(page); await page.evaluate(() => { games.open('orbs'); for (let k = 0; k < 20; k++) realm.update(.1); games.play(); for (let k = 0; k < 60; k++) realm.update(1 / 60) }); await page.getByRole('button', { name: 'Pause', exact: true }).click(); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'pause')
  const a = await page.evaluate(() => { const s = () => JSON.stringify([games.now.t, games.now.left, games.now.L.map((l: any) => l.m.position.y)]); const x = s(); for (let k = 0; k < 60; k++) { realm.update(1 / 60); games.update(1 / 60) } return [x, s()] }); expect(a[1]).toBe(a[0])
  await page.getByRole('button', { name: 'Continue' }).click(); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'play'); expect(await page.evaluate(() => { const t = games.now.t; for (let k = 0; k < 10; k++) realm.update(1 / 60); return games.now.t - t })).toBeGreaterThan(.1)
  await page.keyboard.press('p'); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'pause'); await page.getByRole('button', { name: 'Start again' }).click(); expect(await page.evaluate(() => [games.now.score, games.now.over])).toEqual([0, false])
})
test('sound waits for the first press, can be switched off, and stays off', async ({ page }) => {
  await ready(page); expect(await page.evaluate(() => games.sound.log.length), 'silence before anybody plays').toBe(0); await page.evaluate(() => games.open('tower')); await page.getByRole('button', { name: 'Start' }).click(); expect(await page.evaluate(() => games.sound.log.length)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Sound' }).click(); expect(await page.evaluate(() => { const n = games.sound.log.length; for (let k = 0; k < 40; k++) realm.update(1 / 60); games.now.press(); for (let k = 0; k < 60; k++) realm.update(1 / 60); return [games.sound.on, games.sound.log.length - n] })).toEqual([false, 0])
  await page.reload(); await page.waitForSelector('#realm[data-ready]', { state: 'attached' }); expect(await page.evaluate(() => games.sound.on)).toBe(false)
})
test('all sounds can be heard and none is too loud', async ({ page }) => {
  await ready(page); const r = await page.evaluate(async () => { const out: [string, number, number][] = []; for (const n of games.sound.names) { const d: Float32Array = await games.sound.sample(n); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); let q = 0; for (const v of d) q += v * v; out.push([n, p, Math.sqrt(q / d.length)]) } return out })
  expect(r.length).toBeGreaterThan(35); for (const [n, p] of r) { expect(p, `${n} can be heard`).toBeGreaterThan(.02); expect(p, `${n} does not clip`).toBeLessThan(1) }
})
test('people take a win and a loss as what they are', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { const end = (id: string, score: number) => { games.level = 1; games.open(id); for (let k = 0; k < 20; k++) realm.update(.1); games.play(); for (let k = 0; k < 20; k++) realm.update(1 / 60); const g = games.now; g.score = score; g.finish(); const who = g.man ?? g.fans?.[0]; const c = who.clip, j = who.moodTo.joy, s = games.sound.log.slice(-1)[0]; games.close(); for (let k = 0; k < 10; k++) realm.update(.1); return [id, c, j, s] as [string, string, number, string] }; return [...['hoops', 'target', 'fishing', 'orbs', 'tower'].map((i) => end(i, 0)), ...['hoops', 'target', 'fishing', 'orbs', 'tower'].map((i) => end(i, 999))] })
  for (const [id, clip, joy] of r.slice(0, 5)) { expect(clip, id).toBe('sad'); expect(joy).toBe(0) } for (const [id, clip, joy] of r.slice(5)) { expect(clip, id).toMatch(/dance|hooray/); expect(joy).toBe(1) }
})
test('keys move the page even when pictures come slowly', async ({ page }) => {
  await ready(page, '&q=0'); await page.keyboard.press('Shift'); await page.waitForTimeout(1500); const y = () => page.evaluate(() => scrollY); await page.keyboard.press('PageDown'); await expect.poll(y).toBeGreaterThan(200); await page.keyboard.press('End'); await expect.poll(async () => await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY)).toBeLessThan(5); await page.keyboard.press('Home'); await expect.poll(y).toBe(0)
})
test('the hint shows a hidden thing, and there are only a few', async ({ page }) => {
  await ready(page); await page.evaluate(() => { games.level = 1; games.open('hidden'); for (let k = 0; k < 20; k++) realm.update(.1) }); await page.getByRole('button', { name: 'Start' }).click(); await page.getByRole('button', { name: /Hint/ }).click(); expect(await page.evaluate(() => [games.now.hints, games.now.note])).toEqual([1, expect.stringMatching(/^Look for /)]); await page.keyboard.press('h'); await page.evaluate(() => { for (let k = 0; k < 10; k++) { realm.update(1 / 60); games.update(1 / 60) } }); await expect(page.getByRole('button', { name: /Hint/ })).toBeDisabled()
})
