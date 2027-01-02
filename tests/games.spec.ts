import { expect, test, type Page } from '@playwright/test'
import { games as LIST } from '../src/content/games'

/** The rules of every game: what a good move does, what a bad one costs, how each game ends, and that it starts again. Time is moved by hand, so a slow machine gives the same result. */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare const realm: any, games: any, run: any, point: any
const errorsOf = (p: Page) => { const e: string[] = []; p.on('pageerror', (x) => e.push(x.message)); p.on('console', (m) => (m.type() === 'error' || m.text().includes('stopped')) && e.push(m.text())); return e }
const start = async (p: Page, id: string) => {
  await p.goto('./?world=full'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60_000 })
  await p.evaluate((i) => {
    const w = window as any; w.run = (s: number, each?: (g: any, t: number) => unknown) => { const g = games.now; for (let t = 0; t < s && g === games.now; t += 1 / 60) { if (each?.(g, t) === false) return t; realm.update(1 / 60); games.update(1 / 60) } return s }
    w.point = (x: number, y: number, z: number) => { const g = games.now, v = g.spot.out(x, y, z).project(realm.camera); g.aim.x = v.x; g.aim.y = v.y; g.aim.moved = true }
    games.open(i); for (let k = 0; k < 30; k++) realm.update(.1); games.play()
  }, id)
}
const over = async (p: Page) => { await p.evaluate(() => { for (let k = 0; k < 90; k++) { realm.update(1 / 60); games.update(1 / 60) } }); await expect(p.getByTestId('arena')).toHaveAttribute('data-phase', 'over') }
test.beforeEach(async ({ page }, info) => { test.setTimeout(150_000); if (info.project.name === 'desktop') await page.setViewportSize({ width: 800, height: 520 }) })

test('penalty: the goalkeeper reads the ball, stops weak shots and can be beaten by good ones', async ({ page }) => {
  const errors = errorsOf(page); await start(page, 'penalty')
  const r = await page.evaluate(() => {
    const out = { weak: 0, weakSaved: 0, hard: 0, hardIn: 0, dives: 0, right: 0, notes: [] as string[], wrong: [] as string[], ends: [] as string[] }
    const shoot = (x: number, y: number, hold: number, kind: 'weak' | 'hard') => {
      const g = games.now, before = g.s.goals, score = g.score; run(20, () => g.busy ? undefined : false); point(x, y, -4.2); run(.05); g.down = true; g.press(); run(hold); g.release(); g.down = false; let side = 0
      run(20, () => { if (!side && g.keeper.state === 'dive') side = g.keeper.side; return g.busy && !g.over ? undefined : false }); const scored = g.s.goals > before
      out[kind]++; if (kind === 'weak' && !scored) out.weakSaved++; if (kind === 'hard' && scored) out.hardIn++; if (side) { out.dives++; if (side === Math.sign(x)) out.right++ } if (scored !== g.score > score) out.wrong.push(`${g.score - score} points, ball ${scored ? 'in' : 'out'}`)
    }
    for (let round = 0; round < 4; round++) { for (let i = 0; i < 6; i++) { if (round < 2) shoot((i % 2 ? 1 : -1) * .7, .5, .06, 'weak'); else shoot((i % 2 ? 1 : -1) * 1.62, 1.2, .64, 'hard') } out.ends.push(games.now.note); games.again(); run(.3) }
    return out
  })
  expect(r.wrong, 'the score says what the ball did').toEqual([]); expect(r.weakSaved, 'weak shots are mostly stopped').toBeGreaterThanOrEqual(4); expect(r.hardIn, 'hard shots into the corner mostly go in').toBeGreaterThanOrEqual(3); expect(r.dives).toBeGreaterThan(6); expect(r.right / r.dives, 'he dives where the ball goes').toBeGreaterThan(.7)
  expect(r.ends.every((n) => /^\d of 6 went in\. (You beat the goalkeeper|The goalkeeper wins this time)$/.test(n)), r.ends.join()).toBe(true); expect(errors).toEqual([])
})
test('penalty: too much strength goes over, and the ball never passes through the posts or the bar', async ({ page }) => {
  await start(page, 'penalty'); const r = await page.evaluate(() => { const notes: string[] = []; games.now.keeper.meet = () => ''; /* the frame alone */ for (const [x, y, hold] of [[1.2, 1.9, 1.2], [-1.2, 1.9, 1.2], [1.2, 1.9, 1.2], [1.9, .6, .55], [-1.9, .6, .55], [0, 1.55, .55]]) { const g = games.now; run(20, () => g.busy ? undefined : false); point(x, y, -4.2); run(.05); g.down = true; g.press(); run(hold); g.release(); g.down = false; run(20, () => g.busy && !g.over && !g.note ? undefined : false); notes.push(g.note) } return notes })
  expect(r.slice(0, 3).filter((n) => /Over|crossbar/.test(n)).length, r.join()).toBeGreaterThanOrEqual(2); expect(r.slice(3).some((n) => /post|crossbar/i.test(n)), r.join()).toBe(true)
})
test('hoops: the green part scores, a bad throw misses, and a ball in the air at the end still counts', async ({ page }) => {
  await start(page, 'hoops'); const r = await page.evaluate(() => {
    const shot = (off: number) => { const g = games.now, was = g.score; run(10, () => g.busy ? undefined : false); g.down = true; g.press(); run(3, () => g.v >= g.zone + off ? false : undefined); g.release(); g.down = false; run(6, () => g.air ? undefined : false); return [g.score - was, g.note] }
    const good = [shot(0), shot(0), shot(0)], soft = shot(-.3), g = games.now, before = g.score; run(10, () => g.busy ? undefined : false); g.down = true; g.press(); run(3, () => g.v >= g.zone - .01 ? false : undefined); g.release(); g.down = false; g.left = .3; run(.6); const still = !g.over; run(5); return { good, soft, still, late: g.score - before, over: g.over }
  })
  expect(r.good.every(([n]) => (n as number) >= 2), JSON.stringify(r)).toBe(true); expect(r.soft[0]).toBe(0); expect(r.soft[1]).toMatch(/too soft/); expect(r.still, 'the game waits for the ball').toBe(true); expect(r.late).toBeGreaterThan(0); expect(r.over).toBe(true); await over(page)
})
test('hoops: the strength goes up and down without a jump, and an interrupted press throws nothing', async ({ page }) => {
  await start(page, 'hoops'); const r = await page.evaluate(() => { const g = games.now; run(5, () => g.busy ? undefined : false); g.down = true; g.press(); let last = 0, jump = 0; run(4, () => { jump = Math.max(jump, Math.abs(g.v - last)); last = g.v }); dispatchEvent(new Event('blur')); run(.2); return { jump, busy: g.busy, v: g.v } })
  expect(r.jump).toBeLessThan(.03); expect(r.busy).toBe(false); expect(r.v).toBe(0)
})
test('targets: planes hit what they cross, miss what they do not, and a quick second press is not lost', async ({ page }) => {
  await start(page, 'target'); const r = await page.evaluate(() => {
    const g = games.now; run(3); g.next = 99; g.T.forEach((t: any) => { t.vx = 0; t.until = 99 }); run(.8); /* all standing */ const t = g.T.find((q: any) => q.until > 0); g.T.forEach((q: any, i: number) => { if (q !== t) { q.g.position.x = 40 + i; q.up = q.g.position.y } }); /* one target stands alone in the middle */ t.g.position.set(.6, t.up, -1.5); run(.1); const p = t.g.position; point(p.x, p.y, p.z); g.press(); run(1.6); const hit = [g.score, g.hits, g.note], eye = games.sound.log.includes('eye'); const score = g.score
    g.aim.x = 0; g.aim.y = .93; g.press(); run(.05); g.press(); run(2.5); return { hit, eye, worth: t.worth, after: g.score - score, thrown: g.thrown, note: g.note }
  }); expect(r.hit[0]).toBeGreaterThanOrEqual(r.worth * 2); expect(r.eye, 'the middle has its own sound').toBe(true); expect(r.hit[1]).toBe(1); expect(r.after).toBe(0); expect(r.note).toBe('Missed'); expect(r.thrown).toBe(3)
  expect(await page.evaluate(() => { const g = games.now; g.T.forEach((t: any) => { t.until = 999; t.vx = 1.4; t.g.position.x = 0 }); let far = 0; run(20, () => { for (const t of g.T) if (t.until === 999) far = Math.max(far, Math.abs(t.g.position.x)) }); return far }), 'moving targets stay in the picture').toBeLessThan(3.5)
})
test('fishing: reeling well lands the fish, holding on snaps the line, and a slack line loses it', async ({ page }) => {
  await start(page, 'fishing'); const r = await page.evaluate(() => {
    const go = (hold: (g: any) => boolean) => { const g = games.now, notes: string[] = []; g.left = 500; let n = g.said; const was = g.score; run(20, () => g.state === 'ready' ? false : undefined); const q = g.shoals[0]; point(q.x, 0, q.z); g.press(); run(20, () => g.state === 'bite' ? false : undefined); g.press(); run(60, () => { g.down = hold(g); if (g.said !== n) { n = g.said; notes.push(g.note) } return g.state === 'fight' || g.state === 'bite' ? undefined : false }); g.down = false; run(1.6); return [g.score - was, notes.join(' / ')] as [number, string] }
    return { good: go((g) => !g.bar || g.bar.v < .6), snap: go(() => true), slack: go(() => false) }
  }); expect(r.good[0], r.good[1]).toBeGreaterThan(0); expect(r.snap[0]).toBe(0); expect(r.snap[1]).toContain('snapped'); expect(r.slack[0]).toBe(0); expect(r.slack[1]).toContain('slack')
  expect(await page.evaluate(() => { const g = games.now; run(10, () => g.state === 'ready' ? false : undefined); g.press(); run(3, () => g.state === 'wait' ? false : undefined); g.press(); return g.note })).toContain('Too early')
})
test('run: three stumbles end it, a jump clears a log, and a press just before landing is kept', async ({ page }) => {
  await start(page, 'run'); const r = await page.evaluate(() => { const g = games.now; run(60); return { over: g.over, hp: g.hp, note: g.note, seen: g.man.root.visible } }); expect(r.over).toBe(true); expect(r.hp).toBe(0); expect(r.note).toMatch(/metres and \d+ coins/); expect(r.seen).toBe(true); await over(page); await page.getByRole('button', { name: 'Play again' }).click()
  const j = await page.evaluate(() => { const g = games.now; const clear = () => { g.O.forEach((o: any) => o.m.removeFromParent()); g.O = [] }; clear(); g.made = g.s + 1000; run(1); g.turn('up'); run(.1); let jumps = 1, air = true; g.O.push({ m: g.man.root.clone(), s: g.s + g.v * .28, lanes: [-1, 0, 1], h: .42, d: .34 }); run(1.6, (q: any, t: number) => { if (t > .55 && t < .57) q.turn('up'); if (q.y === 0) air = false; else if (!air) { air = true; jumps++ } }); return { hp: g.hp, jumps } }); expect(j.hp, 'the log was cleared').toBe(3); expect(j.jumps).toBe(2)
})
test('treasure: flags tell the truth, the same place costs no second hole, and both endings are explained', async ({ page }) => {
  await start(page, 'treasure'); const r = await page.evaluate(() => {
    const g = games.now, dig = (x: number, z: number) => { run(12, () => g.busy ? undefined : false); point(x, 0, z); run(.05); g.press(); const n = g.note; run(12, () => g.busy ? undefined : false); return n || g.note }; g.C[0].x = -4; g.C[0].z = 0; g.C[1].x = 3; g.C[1].z = 2; g.C[2].x = 3.4; g.C[2].z = -1
    const cold = dig(0, 3), again = dig(0, 3), holes = g.holes, hot = dig(-2.7, .3), chest = dig(-4, 0); return { cold, again, holes, hot, chest, score: g.score }
  }); expect(r.cold).toMatch(/Cold|Warm/); expect(r.again).toBe('You have dug here already'); expect(r.holes).toBe(9); expect(r.hot).toMatch(/Hot/); expect(r.chest).toContain('A chest'); expect(r.score).toBe(100)
  const lost = await page.evaluate(() => { const g = games.now; for (let i = 0; i < 9 && !g.over; i++) { run(12, () => g.busy ? undefined : false); point(-1.9 + (i % 5) * .7, 0, 2.9 - Math.floor(i / 5) * .8); run(.05); g.press(); run(12, () => g.busy ? undefined : false) } return [g.over, g.note, g.holes] }); expect(lost).toEqual([true, '1 of 3 chests found', 0]); await over(page)
})
test('orbs: good lights score, dark ones cost, the wizard gathers speed and stays in the circle', async ({ page }) => {
  await start(page, 'orbs'); const r = await page.evaluate(() => {
    const g = games.now; g.rain.at = 999; const over = (worth: number) => { g.next = 99; run(6, () => g.L.length ? undefined : false); g.next = 0; run(.02); const l = g.L[0]; g.next = 99; l.worth = worth; l.sway = 0; l.m.position.set(g.man.x, 1.9, g.man.z); const was = g.score; run(.5); return [g.score - was, g.note] }
    const good = over(5), dark = over(-3); g.score = 1; const low = over(-3), floor = g.score; g.keys.add('ArrowRight'); const x0 = g.man.x; run(1 / 30); const first = g.man.x - x0; run(3); const edge = g.man.x; g.keys.clear(); run(1); return { good, dark, low, floor, first, edge, clip: g.man.clip }
  }); expect(r.good[0]).toBe(5); expect(r.dark[0]).toBe(-3); expect(r.floor).toBe(0); expect(r.first).toBeLessThan(.1); expect(r.edge).toBeGreaterThan(2.7); expect(r.edge).toBeLessThan(2.9); expect(r.clip).not.toBe('run')
})
test('race: nobody moves before Go, steering wins and no steering loses, and cars never share a place', async ({ page }) => {
  await start(page, 'race'); const r = await page.evaluate(() => { const g = games.now, s0 = g.cars.map((c: any) => c.s); run(1.5); const held = g.cars.every((c: any, i: number) => c.s === s0[i]), clock = g.clock; let worst = 9; g.keys.add('ArrowUp'); run(90, () => { if (g.over) return false; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = g.cars[i], b = g.cars[j]; if (Math.abs(a.s - b.s) < 1.2) worst = Math.min(worst, Math.abs(a.x - b.x)) } }); return { held, clock, note: g.note, worst } }); expect(r.held).toBe(true); expect(r.clock).toBe(0); expect(r.note, 'gas, but no steering').toBe('Fourth place'); expect(r.worst).toBeGreaterThan(.45)
  await over(page); await page.getByRole('button', { name: 'Play again' }).click()
  const w = await page.evaluate(() => { const g = games.now, me = g.cars[0]; run(90, () => { if (g.over) return false; g.down = true; const pad = g.pads.find((p: any) => p.s > me.s && p.s < me.s + 26), v = me.g.position.clone().project(realm.camera); g.aim.x = v.x + ((pad ? pad.x : -.6) - me.x - me.yaw * 1.2) * .4 }); return { note: g.note, time: g.score } }); expect(w.note, 'steered with the pointer').toMatch(/You won|Second|Third/); expect(w.time).toBeLessThan(40)
})
test('tower: a perfect drop keeps the size, an overhang is cut and falls, and a miss ends it', async ({ page }) => {
  await start(page, 'tower'); const r = await page.evaluate(() => { const g = games.now, drop = (off: number) => { run(3, () => g.now ? false : undefined); const last = g.pile[g.pile.length - 1].m.position.x; run(12, () => Math.abs(g.pos - last - off) < .03 ? false : undefined); g.press(); run(1); return [g.pile.length - 1, +g.size.toFixed(2), g.note] }; return { perfect: drop(0), cut: drop(.5), miss: drop(1.75), over: g.over } })
  expect(r.perfect).toEqual([1, 1.6, 'Perfect']); expect(r.cut[0]).toBe(2); expect(r.cut[1]).toBeGreaterThan(1); expect(r.cut[1]).toBeLessThan(1.2); expect(r.miss[2]).toContain('missed'); expect(r.over).toBe(true); await over(page)
})
test('hidden: a find scores, a wrong press costs two seconds, and a finger looks around without a penalty @phone', async ({ page }) => {
  await start(page, 'hidden'); const phone = (page.viewportSize()?.width ?? 0) < 600
  const r = await page.evaluate((touch) => {
    const g = games.now; g.touch = touch; const pick = () => { g.down = true; g.press(); run(.05); g.release(); g.down = false }; g.things.forEach((t: any, i: number) => { if (i) { t.o.position.set(20 + i, 0, -3) } else t.o.position.set(.4, 0, 1) }); run(.3); let left = g.left; g.aim.x = 0; g.aim.y = .8; pick(); const cost = left - g.left; point(.4, .2, 1); pick(); run(.1); const score = g.score, note = g.note; left = g.left
    const x0 = g.frame.x; g.aim.x = .6; g.aim.y = 0; g.down = true; g.press(); for (let i = 0; i < 40; i++) { g.aim.x -= .03; run(1 / 60) } g.release(); g.down = false; run(1); return { cost, score, note, look: g.frame.x - x0, dragCost: left - g.left }
  }, phone); expect(r.cost).toBeGreaterThan(1.9); expect(r.cost).toBeLessThan(2.3); expect(r.score).toBe(10); expect(r.note).toContain('Found a cactus'); if (phone) { expect(r.look).toBeGreaterThan(1); expect(r.dragCost, 'no penalty for looking').toBeLessThan(1.9) }
  await page.evaluate(() => { games.now.left = .1; run(1) }); expect(await page.evaluate(() => games.now.note)).toBe('1 of 8 found'); await over(page)
})

// ---- what the study of other games brought
test('hoops: every fifth ball is golden and counts double', async ({ page }) => {
  await start(page, 'hoops'); const r = await page.evaluate(() => { const g = games.now, got: [boolean, number, string][] = []; g.left = 500; for (let i = 0; i < 6; i++) { run(12, () => g.busy ? undefined : false); g.at = 0; g.ready(); const was = g.score, gold = g.gold; g.down = true; g.press(); run(3, () => g.v >= g.zone - .01 ? false : undefined); g.release(); g.down = false; run(6, () => g.air ? undefined : false); got.push([gold, g.score - was, g.note]) } return got })
  expect(r.map((q) => q[0])).toEqual([false, false, false, false, true, false]); expect(r[4][1], JSON.stringify(r)).toBeGreaterThanOrEqual(4); expect(r[5][1]).toBeLessThan(4)
})
test('targets: three stand up at once, and hitting all of them gives ten more; two do not', async ({ page }) => {
  await start(page, 'target'); const r = await page.evaluate(() => { const g = games.now, round = (n: number) => { g.T.forEach((t: any) => { t.until = 0; t.to = -1.6 }); g.next = 99; run(3, () => g.T.length ? undefined : false); g.row.at = 0; run(1); const T = g.T.filter((t: any) => t.row === g.row.n); let plain = 0; const was = g.score, say: string[] = [], s0 = g.streak; for (const t of T.slice(0, n)) { run(4, () => g.busy ? undefined : false); point(t.g.position.x, t.g.position.y, t.g.position.z); g.press(); run(1, () => t.until ? undefined : false); plain += t.worth * 2; say.push(g.note) } return [T.length, g.score - was - plain - (Math.floor((s0 + n) / 5) - Math.floor(s0 / 5)) * 5, say.join()] }; return [round(3), round(2)] })
  expect(r[0][0]).toBe(3); expect(r[0][1], JSON.stringify(r)).toBe(10); expect(r[0][2]).toContain('The whole row!'); expect(r[1][1], JSON.stringify(r)).toBe(0)
})
test('fishing: the golden fish is heavier than any other bite of its kind, and the next one is plain again', async ({ page }) => {
  await start(page, 'fishing'); const r = await page.evaluate(() => { const one = (gold: boolean) => { const g = games.now; g.left = 500; run(20, () => g.state === 'ready' ? false : undefined); const was = g.score; g.aim.x = 0; g.aim.y = -.1; g.press(); run(20, () => g.state === 'wait' ? false : undefined); g.kind = gold ? 'gold' : 'quick'; g.tint(); run(20, () => g.state === 'bite' ? false : undefined); g.press(); let told = ''; run(60, () => { if (/kg/.test(g.note)) told ||= g.note; g.down = !g.bar || g.bar.v < .6; return g.state === 'busy' || g.landing ? false : undefined }); g.down = false; run(2); return [+(g.score - was).toFixed(1), told, '#' + g.F.children[0].material.color.getHexString()] }; return [one(true), one(false)] })
  expect(r[0][0], JSON.stringify(r)).toBeGreaterThanOrEqual(1.7); expect(r[0][1]).toContain('golden'); expect(r[0][2]).toBe('#ffc02e'); expect(r[1][2]).toBe('#e58a3c'); expect(r[1][1]).toMatch(/quick|strong/)
})
test('run: full rows one after another are worth 5, 10 and 15, and a coin left behind starts again', async ({ page }) => {
  await start(page, 'run'); const r = await page.evaluate(() => { const g = games.now, out: number[] = []; const row = (miss: boolean) => { g.O.forEach((o: any) => o.m.removeFromParent()); g.O = []; g.coins.forEach((c: any) => c.m.removeFromParent()); g.coins = []; g.made = g.s + 1000; const was = g.bonus; for (let i = 0; i < 5; i++) g.coins.push({ m: g.man.root.clone(), s: g.s + 3 + i, lane: miss && i === 2 ? 1 : 0, y: .75, row: out.length + 9000 }); run(3); out.push(g.bonus - was) }; for (const m of [false, false, false, false, true, false]) row(m); return { out, score: g.score, sum: Math.floor(g.s - 4) + g.gems * 5 + g.bonus } })
  expect(r.out).toEqual([5, 10, 15, 15, 0, 5]); expect(r.score).toBe(r.sum)
})
test('treasure: after cold holes the flag points at the nearest chest, but never on hard', async ({ page }) => {
  for (const [level, want] of [[0, 2], [1, 3], [2, 0]]) {
    await start(page, 'treasure'); const r = await page.evaluate((l) => { games.level = l; games.open('treasure'); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); const g = games.now; g.C.forEach((c: any, i: number) => { c.x = 3.6; c.z = 2.6 - i * .1 }); for (let i = 0; i < 4; i++) { run(12, () => g.busy ? undefined : false); point(-4.5 + i * .8, 0, -.6); run(.05); g.press(); run(12, () => g.busy ? undefined : false); if (/wind/.test(g.note)) { const f = g.spot.root.children.filter((o: any) => o.children.length === 2 && Math.abs(o.position.x - g.dug[i].x) < .01 && Math.abs(o.position.z - g.dug[i].z) < .01).pop(), c = g.C.slice().sort((p: any, q: any) => Math.hypot(p.x - g.dug[i].x, p.z - g.dug[i].z) - Math.hypot(q.x - g.dug[i].x, q.z - g.dug[i].z))[0]; return [i + 1, Math.abs(Math.cos(f.rotation.y) * (c.z - g.dug[i].z) + Math.sin(f.rotation.y) * (c.x - g.dug[i].x)), Math.cos(f.rotation.y) * (c.x - g.dug[i].x) > 0] } } return [0, 0, true] }, level)
    expect(r[0], `level ${level}`).toBe(want); expect(r[1]).toBeLessThan(.01); expect(r[2]).toBe(true)
  }
  await page.evaluate(() => { games.level = 1 })
})
test('orbs: a shower is five lights that a runner can catch, and the whole of it gives five more', async ({ page }) => {
  await start(page, 'orbs'); const r = await page.evaluate(() => { const g = games.now; g.next = 99; g.rain.at = 0; run(.1); g.next = 99; const was = g.score; let most = 0, all = ''; run(9, () => { most = Math.max(most, g.L.length); const l = g.L.slice().sort((a: any, b: any) => a.m.position.y - b.m.position.y)[0]; if (l) point(l.m.position.x, 0, l.m.position.z); g.rain.at = 999; g.next = 99; if (/whole/.test(g.note)) all = g.note }); return { got: g.score - was, lost: g.lost, all, most } })
  expect(r.got, JSON.stringify(r)).toBe(10); expect(r.lost).toBe(0); expect(r.all).toBe('The whole shower! +6')
})
test('race: braking leaves tyre marks on the road, driving straight does not', async ({ page }) => {
  await start(page, 'race'); const r = await page.evaluate(() => { const g = games.now; g.cars.slice(1).forEach((c: any) => { c.s = 900; c.done = 1 }); g.keys.add('ArrowUp'); run(6); const before = g.skids.n; g.keys.add('ArrowDown'); run(1); g.keys.clear(); return [before, g.skids.n, g.skids.mesh.count] }); expect(r[0]).toBe(0); expect(r[1]).toBeGreaterThan(10); expect(r[2]).toBe(r[1])
})
test('penalty: the goalkeeper comes off his line to make the goal smaller, and goes back to it', async ({ page }) => {
  await start(page, 'penalty'); const r = await page.evaluate(() => { const g = games.now, k = g.keeper, home = k.man.z; let far = 0, air = 0; point(1.6, 1, -4.2); run(.05); g.down = true; g.press(); run(.6); g.release(); g.down = false; run(20, () => { if (k.state === 'set') far = Math.max(far, k.man.z - home); if (g.streak.mesh.visible) air++; return g.busy ? undefined : false }); return { far, air, back: Math.abs(k.man.z - home), left: g.streak.mesh.visible } })
  expect(r.far).toBeGreaterThan(.05); expect(r.far).toBeLessThan(.12); expect(r.back).toBeLessThan(.06); expect(r.air, 'a fast ball draws a streak').toBeGreaterThan(5); expect(r.left).toBe(false)
})
test('hidden: the pictures show what is missing, and a find is ticked off @phone', async ({ page }) => {
  await start(page, 'hidden'); const pics = page.locator('.finds li'); await page.evaluate(() => run(.1)); await expect(pics).toHaveCount(8); await expect(pics.locator('img')).toHaveCount(8)
  const drawn = await pics.locator('img').evaluateAll((l) => Promise.all(l.map(async (e) => { const i = e as HTMLImageElement; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 96; x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, 96, 96).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 200) n++; return n / 9216 }))); for (const v of drawn) { expect(v, drawn.join()).toBeGreaterThan(.08); expect(v).toBeLessThan(.95) }
  await page.evaluate(() => { const g = games.now, t = g.things[0].o; g.things.forEach((q: any, i: number) => { if (i) q.o.position.set(20 + i, 0, -3) }); t.position.set(.4, 0, 1); run(.3); g.touch = false; point(.4, .2, 1); g.press(); run(.2) }); await expect(page.locator('.finds li[data-found]')).toHaveCount(1); await expect(page.getByAltText('a cactus, found')).toBeVisible()
})
test('a phone that can, lets the hits be felt, unless the sound is off @phone', async ({ page }) => {
  await page.addInitScript(() => { (window as any).felt = 0; Object.defineProperty(navigator, 'vibrate', { value: () => { (window as any).felt++; return true }, configurable: true }) }); await start(page, 'tower')
  const r = await page.evaluate(() => { const g = games.now, w = window as any; g.touch = false; g.sfx('thud'); const mouse = w.felt; g.touch = true; g.sfx('thud'); const finger = w.felt; games.sound.set(false); g.sfx('thud'); const quiet = w.felt; games.sound.set(true); return [mouse, finger, quiet] }); expect(r).toEqual([0, 1, 1])
})

/** What a first touch must change, per game. */
const ANSWER: Record<string, (g: any) => boolean> = { penalty: (g) => g.busy, hoops: (g) => g.busy, target: (g) => g.thrown + g.flying > 0, fishing: (g) => g.state !== 'ready', run: (g) => g.y > 0 || g.lane !== 0, treasure: (g) => g.busy || g.holes < 10, orbs: (g) => Math.abs(g.man.x) + Math.abs(g.man.z - 1.7) > .05, race: (g) => Math.abs(g.cars[0].yaw) > .01, tower: (g) => g.pile.length > 1 || g.over || !g.now, hidden: (g) => g.score > 0 || g.left < 74.5 }
test('every game answers real touches, mouse and keys, fits the screen and can be restarted @phone', async ({ page }, info) => {
  test.setTimeout(240_000); const errors = errorsOf(page), phone = info.project.name === 'phone'; await start(page, 'tower'); await page.evaluate(() => games.close())
  await page.evaluate(() => { const w = window as any; w.held = 0; const add = window.addEventListener.bind(window), del = window.removeEventListener.bind(window); w.addEventListener = (...a: any[]) => { w.held++; return (add as any)(...a) }; w.removeEventListener = (...a: any[]) => { w.held--; return (del as any)(...a) } })
  for (const [n, { id, name }] of LIST.entries()) {
    if (n === 1) await page.evaluate(() => { (window as any).held = 0 }) // from the first full round on, every game must tidy up after itself
    await page.evaluate((i) => { games.open(i); for (let k = 0; k < 25; k++) realm.update(.1) }, id); await expect(page.getByRole('heading', { name })).toBeVisible(); const go = page.getByRole('button', { name: 'Start' }); if (phone) await go.tap(); else await go.press('Enter')
    await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'play'); await page.evaluate((i) => run(i === 'race' ? 2.5 : .6), id); const { width, height } = page.viewportSize()!, hold = /penalty|hoops|race|orbs/.test(id)
    const answered = () => page.evaluate(([src, h]) => { const f = (0, eval)(`(${src})`), g = games.now; return f(g) || run(h ? .5 : .3, () => f(g) ? false : undefined) < (h ? .5 : .3) }, [ANSWER[id].toString(), hold] as const)
    const x = Math.round(width * (id === 'race' ? .8 : id === 'orbs' ? .75 : .62)), y = Math.round(height * .55)
    await page.mouse.move(x, y); await page.mouse.down(); if (hold) await page.evaluate(() => run(.4)); const early = id === 'race' || id === 'orbs' ? await answered() : false; await page.mouse.up(); expect(early || await answered(), `${id} answers the pointer`).toBe(true)
    const box = await page.locator('.hud').evaluate((e) => [...e.children].every((c) => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 })); expect(box, `${id}: the score fits the screen`).toBe(true)
    await page.evaluate(() => { games.again(); for (let k = 0; k < 20; k++) realm.update(.1) }); const fresh = await page.evaluate(() => [games.now.score, games.now.over]); expect(fresh[0], `${id} starts afresh`).toBeLessThan(id === 'run' ? 40 : 2.5); expect(fresh[1]).toBe(false)
    if (!phone) { await page.evaluate((i) => run(i === 'race' ? 2.5 : .6), id); const act = id === 'race' ? 'ArrowUp' : 'Space'; await page.keyboard.down('ArrowRight'); await page.evaluate(() => run(.2)); await page.keyboard.down(act); await page.evaluate(() => run(.35)); const k = id === 'race' || id === 'orbs' ? await answered() : false; await page.keyboard.up(act); await page.keyboard.up('ArrowRight'); expect(k || await answered(), `${id} answers the keys`).toBe(true) }
    await page.keyboard.press('Escape'); await expect(page.getByTestId('arena')).toHaveCount(0); await page.evaluate(() => { for (let k = 0; k < 20; k++) realm.update(.1) })
  }
  expect(await page.evaluate(() => (window as any).held), 'no listener is left behind').toBe(0); expect(errors).toEqual([])
})
test('from one game to another the camera flies, it never jumps', async ({ page }) => {
  await start(page, 'penalty'); const r = await page.evaluate(() => { const c = realm.camera, worst: Record<string, number> = {}; const fly = (name: string, f: () => void) => { f(); let a = c.position.clone(), top = 0; for (let i = 0; i < 180; i++) { realm.update(1 / 60); top = Math.max(top, a.distanceTo(c.position)); a = c.position.clone() } worst[name] = top }; fly('to hoops', () => games.open('hoops')); fly('to the run', () => games.open('run')); games.play(); run(20); fly('the run again', () => games.again()); fly('back to the page', () => games.close()); return worst })
  for (const [k, v] of Object.entries(r)) expect(v, `${k}: metres in one picture`).toBeLessThan(5)
})
test('tower: it sways after a crooked crate, a perfect one calms it, and too much sway brings it down as real bodies', async ({ page }) => {
  await start(page, 'tower'); const r = await page.evaluate(() => {
    const drop = (off: number) => { const g = games.now; run(3, () => g.now || g.over ? false : undefined); run(12, () => g.over || Math.abs(g.pos - g.pile[g.pile.length - 1].m.position.x - off) < .03 ? false : undefined); g.press(); run(.3) }, g = games.now, far = () => { let m = 0; run(1.2, () => { m = Math.max(m, Math.abs(g.lean)) }); return m }
    for (let i = 0; i < 9; i++) drop(0); const straight = far(); g.pile.forEach((p: any) => { p.w = Math.min(p.w, 1.5) }); drop(.2); const crooked = far(), weak = g.risk; let heavy = 0; while (!g.over && heavy++ < 14) { run(2, () => g.swing * g.lean > 0 ? undefined : false); drop(.16) } const floors = g.score, note = g.note, n = g.pile.length; run(2.6); const down = g.pile.filter((p: any, i: number) => p.m.position.y < i * .34 - .3).length, under = g.pile.filter((p: any) => p.m.parent && p.m.position.y < .05).length; return { straight, crooked, weak, over: g.over, floors, note, n, down, under }
  }); expect(r.straight).toBeLessThan(.004); expect(r.crooked).toBeGreaterThan(.01); expect(r.over).toBe(true); expect(r.note).toBe(`The tower fell at ${r.floors} floors`); expect(r.floors).toBe(r.n - 1); expect(r.down, 'crates that really came down').toBeGreaterThan(1); expect(r.under, 'none sinks into the ground').toBe(0); await page.evaluate(() => { for (let k = 0; k < 150; k++) { realm.update(1 / 60); games.update(1 / 60) } }); await expect(page.getByTestId('arena')).toHaveAttribute('data-phase', 'over')
})
test('treasure: the picture comes near while he digs, and the heap lies beside the hole; fishing: the fish leaps and is gone when the line snaps', async ({ page }) => {
  await start(page, 'treasure'); const t = await page.evaluate(() => { const g = games.now, c = g.C[0]; const wide = g.frame.w; point(c.x > 0 ? c.x - 2.4 : c.x + 2.4, 0, c.z); g.press(); let near = 99; run(6, () => { near = Math.min(near, g.frame.w); return g.busy ? undefined : false }); run(2); return { wide, near, back: g.frame.w } }); expect(t.near).toBeLessThan(t.wide - 3); expect(t.back).toBeGreaterThan(t.wide - .3)
  await page.evaluate(() => { games.open('fishing'); for (let k = 0; k < 30; k++) realm.update(.1); games.play() }); const f = await page.evaluate(() => { let leaps = 0, seen = false, hang = 0; for (let n = 0; n < 6 && leaps < 1; n++) { const g = games.now; run(25, () => { if (g.state === 'ready' || g.state === 'bite') g.press(); g.down = g.state === 'fight' && (!g.bar || g.bar.v < .7); const up = g.state === 'fight' && g.F.visible; if (up && !seen) leaps++; seen = up; return leaps ? false : undefined }) } const g = games.now; g.down = true; run(12, () => { g.down = true; return g.state === 'fight' ? undefined : false }); run(.1); if (g.F.visible && !g.landing && g.state !== 'busy') hang++; return { leaps, hang } }); expect(f).toEqual({ leaps: 1, hang: 0 })
})
