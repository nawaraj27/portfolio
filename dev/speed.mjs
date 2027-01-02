// What each place costs: node dev/speed.mjs [WxH]   Time for one step of the story, time to prepare one picture, draw calls and triangles (shadows included). The graphics card's own time is not in it.
import { chromium } from '@playwright/test'
const [width, height] = (process.argv[2] ?? '1280x800').split('x').map(Number), b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), p = await b.newPage({ viewport: { width, height } })
await p.goto(process.env.BASE ?? 'http://localhost:4173/?world=full'); await p.waitForSelector('#realm[data-ready]', { state: 'attached', timeout: 90000 })
console.table(await p.evaluate(async () => {
  const out = {}, r = realm.renderer, q = +(new URLSearchParams(location.search).get('q') ?? 0); realm.dir.skip(); realm.quality(q); r.info.autoReset = false
  for (const k of ['top', 'about', 'pitch', 'agents', 'skills', 'forest', 'careerai', 'studio', 'wedding', 'press', 'college', 'lake', 'education', 'contact', 'end']) {
    document.querySelector(`#page [data-place="${k}"]`).scrollIntoView({ block: 'center', behavior: 'instant' }); for (let i = 0; i < 40; i++) realm.update(.05)
    const t = []; for (let i = 0; i < 60; i++) { const a = performance.now(); realm.update(1 / 60); t.push(performance.now() - a) }
    r.info.reset(); const a = performance.now(); r.render(realm.scene, realm.camera); const d = performance.now() - a; out[k] = { step: +(t.reduce((x, y) => x + y) / 60).toFixed(2), worst: +Math.max(...t).toFixed(1), draw: +d.toFixed(1), calls: r.info.render.calls, ktris: Math.round(r.info.render.triangles / 1000), visible: [...realm.spots.values()].filter((s) => s.root.visible).length }
    await new Promise((f) => setTimeout(f, 30))
  }
  return out
})); await b.close()
