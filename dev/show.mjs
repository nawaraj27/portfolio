// Pictures of one event of a place over time: node dev/show.mjs <place> <show> <out-prefix> <seconds,...> [WxH]
import { chromium } from '@playwright/test'
const [place, show, out, at, size = '1280x720'] = process.argv.slice(2), [width, height] = size.split('x').map(Number)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width, height }, isMobile: width < 500 }); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 600)))
await p.goto('http://127.0.0.1:5173/?world=full'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 90000 })
await p.evaluate(([i, s]) => { realm.dir.skip(); realm.dir.opening = 0; document.querySelector(`[data-place="${i}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }); const q = realm.spot(i); q.wish = s; for (let k = 0; k < 600 && q.show !== s; k++) realm.update(1 / 30); window.q = q }, [place, show])
let t = 0, n = 0; for (const s of at.split(',')) { const r = await p.evaluate((d) => { for (let k = 0; k < d * 30; k++) realm.update(1 / 30); return q.show + ' ' + q.done }, s - t); t = +s; await p.waitForTimeout(1300); await p.screenshot({ path: `${out}${n++}.png` }); console.log(s, r) } await b.close()
