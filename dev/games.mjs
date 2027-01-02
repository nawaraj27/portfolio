// Plays each game with a simple robot and takes pictures: node dev/games.mjs <out-prefix> <game,...|all> [WxH]   Time is moved by hand, so a slow screen does not matter.
import { chromium } from '@playwright/test'
import { BOTS } from '../tests/bots.mjs'
const [out, which = 'all', size = '1280x800'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), ids = which === 'all' ? Object.keys(BOTS) : which.split(',')
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
await Promise.all(ids.map(async (id) => {
  const p = await b.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 }); p.on('pageerror', (e) => console.log(id, 'ERR', e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && console.log(id, m.text().slice(0, 300)))
  await p.goto(process.env.BASE ?? 'http://127.0.0.1:5173/?world=full'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 120000 })
  await p.evaluate((i) => { games.open(i); for (let k = 0; k < 20; k++) realm.update(.1) }, id); await p.waitForTimeout(600); if (process.env.READY) await p.screenshot({ path: `${out}${id}-0.png` }); await p.evaluate(() => games.play())
  const shots = (process.env.AT ?? '6,14').split(','); let t = 0, n = 1; for (const s of shots) { const r = await p.evaluate(([src, sec]) => { const bot = window.bot ??= (0, eval)(`(${src})`)(); const g = games.now; for (let k = 0; k < sec * 30 && g && !g.over; k++) { bot(g, 1 / 30); realm.update(1 / 30); games.update(1 / 30) } return g ? `${g.score} | ${g.note} | ${g.tries} | t=${g.t.toFixed(1)} over=${g.over}` : 'closed' }, [BOTS[id].toString(), s - t]); t = +s; await p.waitForTimeout(1500); await p.screenshot({ path: `${out}${id}-${n++}.png` }); console.log(id, s, r) }
  const end = await p.evaluate(() => { const g = games.now; let k = 0; for (; k < 200 * 30 && g && !g.over; k++) { window.bot(g, 1 / 30); realm.update(1 / 30); games.update(1 / 30) } const r = `END ${g.score} | ${g.note} | t=${g.t.toFixed(1)}`; games.close(); for (let i = 0; i < 20; i++) realm.update(.1); return r + ` | left behind: people ${g.spot.people.filter((q) => q.busy).length}, playing ${g.spot.playing}` }); console.log(id, end); await p.close()
})); await b.close()
