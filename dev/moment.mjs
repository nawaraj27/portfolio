// A picture of a game at the moment a condition holds, while a robot plays: node dev/moment.mjs <game> "<condition on g>" <out.png> <width> <height> [steps more]
import { chromium } from '@playwright/test'
import { BOTS } from '../tests/bots.mjs'
const [id, when, out, w = '844', h = '390', more = '0'] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 500))); await p.goto('http://127.0.0.1:5173/?world=full&q=2'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60000 })
console.log(id, await p.evaluate(([id, src, when, more]) => { games.open(id); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); const g = games.now, bot = (0, eval)(`(${src})`)(), c = (0, eval)(`((g)=>${when})`), step = () => { bot(g, 1 / 60); realm.update(1 / 60); games.update(1 / 60) }; let k = 0; for (; k < 5400 && !g.over && !c(g); k++) step(); for (let i = 0; i < +more; i++) step(); realm.paused = true; return [(k / 60).toFixed(1), g.score, g.note] }, [id, BOTS[id].toString(), when, more]))
await p.waitForTimeout(900); await p.screenshot({ path: out }); await b.close()
