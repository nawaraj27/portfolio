// A strip of one move from the side: node dev/pose.mjs <clip> <out.png> <pictures>
import { chromium } from '@playwright/test'
const [clip, out, n = '8'] = process.argv.slice(2)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } })
p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 600))); await p.goto('http://127.0.0.1:5173/?world=full&q=0'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 60000 })
await p.evaluate((c) => { games.open('hoops'); const g = games.now, m = g.man; g.step = () => {}; for (let k = 0; k < 20; k++) realm.update(.05); window.len = m.play('run'); for (let k = 0; k < 20; k++) realm.update(1 / 60); g.ball.mesh.visible = false; m.place(0, 1.9, 1.9); g.frame.w = g.frame.h = 2.6; g.frame.y = .7; g.frame.z = 1.9; g.frame.up = .05; for (let k = 0; k < 40; k++) realm.update(.05); m.play(c, { loop: false, fade: .1 }); realm.paused = true; window.len = m.length; window.m = m; document.head.append(Object.assign(document.createElement('style'), { textContent: '.arena{display:none!important}' })) }, clip)
const files = []; for (let i = 0; i < +n; i++) { await p.evaluate(([i, n]) => { realm.paused = false; const k = Math.round(len / n * 60); if (i) for (let q = 0; q < k; q++) realm.update(1 / 60); else realm.update(1 / 60); realm.paused = true; const B = m.bones; window.low = Math.max(...['head', 'hips', 'upperChest', 'footL', 'footR', 'lowerLegL', 'handL'].map((j) => m.at(j).y)) - m.root.position.y }, [i, +n]); await p.waitForTimeout(150); const f = `/tmp/pose-${i}.png`; await p.screenshot({ path: f }); files.push(f); console.log(i, await p.evaluate(() => [m.beat.toFixed(2), low.toFixed(2)])) }
await b.close(); const { execSync } = await import('node:child_process'); execSync(`python3 -c "
from PIL import Image
import sys
a=[Image.open(f) for f in '${files.join(' ')}'.split()]
o=Image.new('RGB',(300*len(a),300))
[o.paste(x,(300*i,0)) for i,x in enumerate(a)]
o.save('${out}')"`)
