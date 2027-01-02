// Plays a game many times without drawing it and counts what happens: node dev/sim.mjs <game> <rounds> '<robot source>'   The robot is a function (g, dt, mem), as in tests/bots.mjs.
import { chromium } from '@playwright/test'
import { BOTS } from '../tests/bots.mjs'
const [id, rounds = '5', src] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width: 800, height: 520 } })
p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 600))); await p.goto(process.env.BASE ?? 'http://127.0.0.1:5173/?world=full&q=3'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60000 })
console.log(await p.evaluate(([id, rounds, src, level]) => {
  const notes = {}, ends = []; for (let r = 0; r < rounds; r++) { games.level = level; games.open(id); for (let k = 0; k < 30; k++) realm.update(.1); games.play(); const g = games.now, bot = (0, eval)(`(${src})`)(); let last = g.said, k = 0; for (; k < 240 * 60 && !g.over; k++) { bot(g, 1 / 60); realm.update(1 / 60); if (g.said !== last) { last = g.said; if (g.note) notes[g.note] = (notes[g.note] ?? 0) + 1 } } ends.push(`${g.score} m${g.medal()} | ${g.note} | ${g.t.toFixed(0)}s${g.over ? '' : ' NOT OVER'}`); games.close(); for (let i = 0; i < 15; i++) realm.update(.1) }
  return [...ends, ...Object.entries(notes).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([n, c]) => `${c}\t${n}`)].join('\n')
}, [id, +rounds, src ?? BOTS[id].toString(), +(process.env.LEVEL ?? 1)])); await b.close()
