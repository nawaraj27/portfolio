// Pictures of a game while a robot plays it: node dev/film.mjs <game> <out.png> <seconds between> <pictures> [width height]
import { chromium } from '@playwright/test'
import { BOTS } from '../tests/bots.mjs'
const [id, out, every = '.25', n = '8', w = '640', h = '440', from = '1.5'] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 600))); await p.goto(process.env.BASE ?? 'http://127.0.0.1:5173/?world=full&q=1'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60000 })
await p.evaluate(([id, src, level]) => { games.level = level; games.open(id); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); window.bot = (0, eval)(`(${src})`)(); window.go = (s) => { realm.paused = false; for (let i = 0; i < s * 60; i++) { if (!games.now.over) bot(games.now, 1 / 60); realm.update(1 / 60) } realm.paused = true }; go(0) }, [id, BOTS[id].toString(), +(process.env.LEVEL ?? 1)])
await p.evaluate((s) => go(s), +from); const files = []; for (let i = 0; i < +n; i++) { await p.waitForTimeout(150); const f = `${out.replace('.png', '')}-${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f }); files.push(f); await p.evaluate((s) => go(s), +every) }
await b.close(); console.log(files.join(' '))
