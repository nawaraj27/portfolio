import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { BOTS } from './bots.mjs'

/** Valley run and Ring road race, played with the controls on the screen: real touches in the browser, several fingers at once. This is a browser that pretends to be a phone, not a phone. */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const realm: any, games: any, run: any
const start = async (p: Page, id: string, level = 1) => {
  await p.goto('./?world=full&q=0'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 })
  // between two touches the world stands still, however slow the machine is
  await p.evaluate(([i, l]) => { const w = window as any; w.run = (s: number, each?: (g: any, t: number) => unknown) => { realm.paused = false; let t = 0; for (; t < s; t += 1 / 60) { if (each?.(games.now, t) === false) break; realm.update(1 / 60); games.update(1 / 60) } realm.paused = true; return t }; games.level = l; games.open(i); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); realm.paused = true }, [id, level] as const)
}
/** Fingers by number. */
class Hand {
  private on = new Map<number, { x: number; y: number }>(); constructor(private c: CDPSession) {}
  private send(type: string, on = [...this.on]) { return this.c.send('Input.dispatchTouchEvent', { type, touchPoints: on.map(([id, q]) => ({ id, ...q })) } as any) }
  async down(id: number, x: number, y: number) { this.on.set(id, { x, y }); await this.send('touchStart') }
  async move(id: number, x: number, y: number) { this.on.set(id, { x, y }); await this.send('touchMove') }
  /** The browser wants to hear which finger has gone. */ async up(id: number) { const q = this.on.get(id)!; this.on.delete(id); await this.send('touchEnd', [[id, q]]) }
}
const hand = async (p: Page) => new Hand(await p.context().newCDPSession(p))
const middle = async (p: Page, name: string) => { const b = (await p.getByRole('button', { name, exact: true }).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const }
test.beforeEach(() => { test.setTimeout(240_000) })
const SIZES = { portrait: { width: 412, height: 839 }, landscape: { width: 839, height: 412 }, small: { width: 568, height: 320 } }

for (const way of ['portrait', 'landscape'] as const) test(`run: with a thumb, ${way}: run, low beam, roll under it, coins, run on, jump a log @phone @only-phone`, async ({ page }) => {
  await page.setViewportSize(SIZES[way]); await start(page, 'run'); const roll = page.getByRole('button', { name: 'Roll' }), jump = page.getByRole('button', { name: 'Jump' }), tap = async (n: string) => { await page.getByRole('button', { name: n }).tap() }
  // the second thing on every road is a low beam with coins under and behind it: get there, past the first one (which may be a tunnel)
  const before = await page.evaluate((src) => { const g = games.now, bot = (0, eval)(`(${src})`)(); run(20, () => { const o = g.O.find((q: any) => q.s > g.s); const beam = o.low && o.lanes.length === 3; if (beam && o.s - g.s < 9 && g.roll < 0 && !g.y) return false; if (!beam || o.s - g.s > 9) bot(g) }); g.hp = 3; g.safe = 0; const o = g.O.find((q: any) => q.low && q.lanes.length === 3 && q.s > g.s), c = g.coins.filter((q: any) => q.row === o.s); return { clip: g.man.clip, lane: g.lane, want: c[0].lane, coins: c.length, high: c[0].y, gems: g.gems, tall: g.tall } }, BOTS.run.toString())
  expect(before.clip).toBe('run'); expect(before.coins).toBe(5); expect(before.high).toBeLessThan(.5); expect(before.tall).toBeGreaterThan(1.4)
  for (let l = before.lane; l !== before.want; l += Math.sign(before.want - l)) await tap(before.want > l ? 'One lane right' : 'One lane left')
  await page.evaluate(() => run(5, (g: any) => g.O.find((q: any) => q.low && q.lanes.length === 3 && q.s > g.s).s - g.s > g.v * .22 + .2)); await roll.tap()
  const under = await page.evaluate(() => { const g = games.now, o = g.O.find((q: any) => q.low && q.lanes.length === 3 && q.s > g.s); let clip = '', tall = 9, top = 0; run(3, () => { if (Math.abs(o.s - g.s) < o.d) { clip = g.man.clip; tall = g.tall; top = Math.max(top, ...['head', 'hips', 'upperChest', 'lowerLegL', 'lowerLegR', 'footL', 'footR'].map((b) => g.man.at(b).y - g.man.root.position.y)) } return g.s < o.s + o.d }); return { clip, tall, top, hp: g.hp, past: g.s > o.s } })
  expect(under.past).toBe(true); expect(under.hp, 'nothing was touched').toBe(3); expect(under.clip).toMatch(/roll|tumble/); expect(under.tall).toBeLessThan(.98); expect(under.top, 'every joint is really below the beam').toBeLessThan(.9)
  const after = await page.evaluate(() => { const g = games.now; g.O.forEach((q: any) => { if (q.s > g.s) q.m.visible = false }); g.O = g.O.filter((q: any) => q.s < g.s); run(1.2); return { clip: g.man.clip, tall: g.tall, gems: g.gems, hp: g.hp, score: g.score, sum: Math.floor(g.s - 4) + g.gems * 5 + g.bonus, rolling: g.roll } })
  expect(after.gems - before.gems, 'five coins, each once').toBe(5); expect(after.score).toBe(after.sum); expect(after.clip, 'he runs again').toBe('run'); expect(after.tall).toBeGreaterThan(1.4); expect(after.rolling).toBe(-1)
  await page.evaluate(() => { const g = games.now; g.O.push({ m: g.man.root.clone(), s: g.s + g.v * .32, lanes: [-1, 0, 1], h: .42, d: .34 }) }); await jump.tap()
  const end = await page.evaluate(() => { const g = games.now; let high = 0; run(1.1, () => { high = Math.max(high, g.y) }); return { high, hp: g.hp, clip: g.man.clip, y: g.y } }); expect(end.high).toBeGreaterThan(.8); expect(end.hp, 'the log was cleared').toBe(3); expect(end.y).toBe(0)
})
test('run: standing hits what rolling passes, and rolling hits what only a jump clears', async ({ page }) => {
  await start(page, 'run'); const r = await page.evaluate(() => {
    const meet = (o: any, act?: string, lead = .22) => { const g = games.now; g.O.forEach((q: any) => q.m.removeFromParent()); g.O = []; g.made = g.s + 1000; g.hp = 3; g.safe = 0; g.down2 = 0; run(.9); g.O.push({ m: g.man.root.clone(), s: g.s + 6, lanes: [-1, 0, 1], ...o }); const q = g.O[0]; let done = !act; run(2.5, () => { if (!done && q.s - q.d - g.s < g.v * lead) { done = true; g.turn(act) } }); return 3 - g.hp }
    const beam = { low: .98, h: 1.5, d: .16 }, log = { h: .42, d: .34 }; return { stand: meet(beam), roll: meet(beam, 'down'), jumpBeam: meet(beam, 'up'), log: meet(log), logJump: meet(log, 'up', .18), logRoll: meet(log, 'down'), crate: meet({ h: .9, d: .34 }, 'down') } })
  expect(r).toEqual({ stand: 1, roll: 0, jumpBeam: 1, log: 1, logJump: 0, logRoll: 1, crate: 1 })
})
test('run: in a long tunnel he stays curled up until he is out, and roll and jump do not get in each other\'s way', async ({ page }) => {
  await start(page, 'run'); const r = await page.evaluate(() => {
    const g = games.now, clear = () => { g.O.forEach((q: any) => q.m.removeFromParent()); g.O = []; g.made = g.s + 1000 }; clear(); run(.5); g.hp = 3
    g.O.push({ m: g.man.root.clone(), s: g.s + 5, lanes: [0], h: 1.5, d: 2.6, low: .98 }); const o = g.O[0]; let inside = true, side = 0; run(4, () => { if (o.s - o.d - g.s < 1.2 && g.roll < 0 && g.s < o.s) g.turn('down'); if (Math.abs(o.s - g.s) < o.d) { inside &&= g.tall < 1; g.turn('left'); side = Math.min(side, g.lane) } }); const tunnel = { inside, side, hp: g.hp, out: g.roll, clip: g.man.clip }
    clear(); g.lane = 0; run(1); g.turn('up'); run(.2); const up = g.y; g.turn('down'); run(.25); const late = [g.y, g.man.clip]; run(1); const then = g.roll // down in the air: he comes down at once and rolls
    g.turn('down'); run(.15); g.turn('up'); run(.05); const both = g.roll >= 0; let high = 0; run(1, () => { high = Math.max(high, g.y) }); const wish = high; run(1); g.turn('down'); run(.4); g.turn('up'); run(.15); const cut = [g.roll, g.y > 0]
    run(1); for (let i = 0; i < 40; i++) { g.turn(['down', 'up', 'left', 'right', 'down'][i % 5]); run(.07) } run(1.5); return { tunnel, up, late, then, both, wish, cut, last: [g.roll, g.y, g.man.clip, g.tall] } })
  expect(r.tunnel).toEqual({ inside: true, side: 0, hp: 3, out: -1, clip: 'run' }); expect(r.up).toBeGreaterThan(.3); expect(r.late).toEqual([0, 'roll']); expect(r.then).toBe(-1); expect(r.both).toBe(true); expect(r.wish, 'a jump asked for in a roll follows it').toBeGreaterThan(.8); expect(r.cut).toEqual([-1, true]); expect(r.last, 'after forty wild presses he simply runs').toEqual([-1, 0, 'run', 1.5])
})
test('run: keys and swipes roll too @phone', async ({ page }, info) => {
  await start(page, 'run'); const clip = () => page.evaluate(() => { run(.2); const c = games.now.man.clip; run(1); return c }); await page.evaluate(() => { const g = games.now; g.O = []; g.made = 1e6; run(.5) })
  if (info.project.name === 'phone') { const h = await hand(page); await h.down(1, 200, 300); await h.move(1, 204, 380); await h.up(1); expect(await clip()).toBe('roll'); return }
  await page.keyboard.press('ArrowDown'); expect(await clip()).toBe('roll'); await page.keyboard.press('s'); expect(await clip()).toBe('roll'); await page.keyboard.press('w'); expect(await clip()).toMatch(/leap|drop/)
})

for (const way of ['portrait', 'landscape'] as const) test(`race: two thumbs, ${way}: gas, wheel left and right, let go, brake @phone @only-phone`, async ({ page }) => {
  await page.setViewportSize(SIZES[way]); await start(page, 'race'); await page.evaluate(() => { run(2.6); const g = games.now; g.cars.slice(1).forEach((c: any) => { c.s = 900; c.done = 1 }); g.pads = []; g.cars[0].x = 0 })
  const h = await hand(page), b = (await page.getByTestId('wheel').boundingBox())!, cx = b.x + b.width / 2, cy = b.y + b.height / 2, R = b.width * .4, at = (deg: number) => [cx + Math.sin(deg * Math.PI / 180) * R, cy - Math.cos(deg * Math.PI / 180) * R] as const, [gx, gy] = await middle(page, 'Gas'), [bx, by] = await middle(page, 'Brake')
  const look = () => page.evaluate(() => { const g = games.now, c = g.cars[0]; return { helm: g.helm, yaw: c.yaw, x: c.x, s: c.s, v: c.v, turn: c.g.rotation.y, wheel: +(/-?[\d.]+/.exec(document.getElementById('wheel')!.style.transform)?.[0] ?? 0), front: g.fronts[0].rotation.y } }), go = (s: number) => page.evaluate((t) => { run(t) }, s)
  const s0 = await look(); await go(.8); expect((await look()).s - s0.s, 'without gas it stands').toBeLessThan(.3); await h.down(1, gx, gy); await go(2.2); const fast = await look(); expect(fast.v, 'gas').toBeGreaterThan(8); expect(Math.abs(fast.x)).toBeLessThan(.05)
  const twist = async (to: number) => { for (let i = 1; i <= 5; i++) await h.move(2, ...at(to * i / 5)) }
  await h.down(2, ...at(0)); await twist(70); await go(.45); const right = await look(); expect(right.wheel, 'the wheel lies under the finger').toBeCloseTo(70, -1); expect(right.yaw).toBeGreaterThan(.1); expect(right.x - fast.x, 'the car has gone to the right').toBeGreaterThan(.25); expect(right.front, 'the front wheels are turned').toBeLessThan(-.2)
  await h.up(2); await go(.12); const back = await look(); expect(back.wheel).toBeGreaterThan(5); expect(back.wheel, 'it swings back, it does not jump').toBeLessThan(60); await go(1.4); const free = await look(); expect(Math.abs(free.wheel)).toBeLessThan(1); expect(Math.abs(free.yaw), 'and the car comes straight').toBeLessThan(.05); expect(free.v, 'the other thumb still holds the gas').toBeGreaterThan(fast.v)
  await h.down(3, ...at(0)); for (let i = 1; i <= 5; i++) await h.move(3, ...at(-16 * i)); await go(.5); const left = await look(); expect(left.wheel).toBeLessThan(-60); expect(left.yaw).toBeLessThan(-.1); expect(left.x).toBeLessThan(free.x - .25); await h.up(3)
  await h.up(1); await go(.5); const roll = await look(); expect(roll.v, 'without gas it rolls out').toBeLessThan(left.v); expect(roll.v).toBeGreaterThan(left.v * .6); await h.down(4, bx, by); await go(1.2); const stop = await look(); expect(stop.v, 'brake').toBe(0); await h.up(4)
  await page.evaluate(() => run(.5)); expect((await look()).s).toBeCloseTo(stop.s, 1)
})
test('race: a whole race with the wheel and the pedal: overtakes, touches without driving through, finishes, starts again @phone @only-phone', async ({ page }) => {
  await page.setViewportSize(SIZES.landscape); await start(page, 'race', 0); const h = await hand(page), b = (await page.getByTestId('wheel').boundingBox())!, [gx, gy] = await middle(page, 'Gas'), at = (deg: number) => [b.x + b.width / 2 + Math.sin(deg * Math.PI / 180) * b.width * .4, b.y + b.height / 2 - Math.cos(deg * Math.PI / 180) * b.width * .4] as const
  await h.down(1, gx, gy); await h.down(2, ...at(0)); let first = 0, best = 9, near = 9
  for (let n = 0; n < 260; n++) { const r = await page.evaluate(() => { const g = games.now, me = g.cars[0]; let near = 9; run(.2, () => { if (g.over) return false; for (let i = 1; i < 4; i++) { const o = g.cars[i]; if (Math.abs(o.s - me.s) < 1.2) near = Math.min(near, Math.abs(o.x - me.x)) } }); const pad = g.pads.find((p: any) => p.s > me.s && p.s < me.s + 24), want = pad ? pad.x : -.5; return { over: g.over, near, place: 1 + g.cars.filter((c: any) => c.s > me.s).length, to: Math.max(-85, Math.min(85, ((want - me.x) * .55 - me.yaw * 1.7) * 115)) } }); near = Math.min(near, r.near); best = Math.min(best, r.place); first ||= r.place; if (r.over) break; await h.move(2, ...at(r.to)) }
  const end = await page.evaluate(() => [games.now.over, games.now.note, games.now.place2, games.now.score]); expect(end[0]).toBe(true); expect(end[2], String(end[1])).toBeLessThan(4); expect(first).toBe(3); expect(best, 'he overtook').toBeLessThan(3); expect(near, 'cars never share a place').toBeGreaterThan(.45)
  await h.up(1); await h.up(2); await page.evaluate(() => run(1.6)); await page.getByRole('button', { name: 'Play again' }).tap(); await expect(page.getByTestId('wheel')).toBeVisible(); expect(await page.evaluate(() => [games.now.over, games.now.cars[0].v, games.now.pedals, games.now.helm])).toEqual([false, 0, { wheel: null, gas: false, brake: false }, 0])
})
test('race: keys steer, give gas and brake; a pause lets everything go', async ({ page }) => {
  await start(page, 'race'); await page.evaluate(() => { run(2.6); games.now.cars.slice(1).forEach((c: any) => { c.s = 900; c.done = 1 }); games.now.pads = [] }); const go = (s: number) => page.evaluate((t) => { run(t); const g = games.now, c = g.cars[0]; return { v: c.v, x: c.x, helm: g.helm } }, s)
  await page.keyboard.down('w'); const a = await go(2); expect(a.v).toBeGreaterThan(8); await page.keyboard.down('ArrowRight'); const b = await go(.5); expect(b.helm).toBeGreaterThan(.7); expect(b.x).toBeGreaterThan(a.x + .25); await page.keyboard.up('ArrowRight'); await page.keyboard.down('a'); const c = await go(.9); expect(c.helm).toBeLessThan(-.7); expect(c.x).toBeLessThan(b.x + .3); await page.keyboard.up('a'); await page.keyboard.up('w'); await page.keyboard.down('ArrowDown'); expect((await go(1.2)).v).toBe(0); await page.keyboard.up('ArrowDown')
  const g = (await page.getByRole('button', { name: 'Gas' }).boundingBox())!; await page.mouse.move(g.x + 20, g.y + 20); await page.mouse.down(); expect((await go(1)).v).toBeGreaterThan(4); await page.keyboard.press('p'); expect(await page.evaluate(() => games.now.pedals.gas)).toBe(false); await page.mouse.up()
})
test('the controls fit every screen, are big enough for a thumb, and leave the score alone @phone @only-phone', async ({ page }) => {
  for (const id of ['run', 'race']) { await start(page, id); for (const [name, size] of Object.entries(SIZES)) { await page.setViewportSize(size); await page.waitForTimeout(150); const r = await page.evaluate(() => { const q = (s: string) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()), c = q('.pad button, .wheel'), hud = q('.hud > *'), hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; return { n: c.length, out: c.filter((b) => b.left < 8 || b.top < 0 || b.right > innerWidth - 8 || b.bottom > innerHeight - 8).length, small: c.filter((b) => Math.min(b.width, b.height) < 44).length, over: c.some((a, i) => c.some((b, j) => j > i && hit(a, b)) || hud.some((b) => hit(a, b))) } }); expect(r, `${id} ${name}`).toEqual({ n: id === 'run' ? 4 : 3, out: 0, small: 0, over: false }) } }
})
