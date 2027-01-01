// Records the proof picture by picture: node proof/film.mjs URL OUTDIR move:picturesPerSecond:speed:lastFrame ...
// Each picture moves the story on by speed / rate seconds, through the same advance() the live page uses.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const [url, out, ...jobs] = process.argv.slice(2), b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
await Promise.all(jobs.map(async (job) => {
  const [move, fps, speed, last] = job.split(':'), dir = `${out}/${move}-${fps}-${(+speed).toFixed(2)}`; mkdirSync(dir, { recursive: true }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto(url); await p.waitForFunction(() => document.body.dataset.ready === '', null, { timeout: 45000 }); await p.addStyleTag({ content: '#controls{display:none!important}#say{position:fixed;right:20px;top:18px;padding:6px 14px;border-radius:10px;background:#282019;color:#f7f0e3;font:700 20px system-ui;font-variant-numeric:tabular-nums}' })
  await p.evaluate(({ move, fps }) => { window.film = true; const s = document.createElement('div'); s.id = 'say'; document.body.append(s); document.querySelector('#fps').previousElementSibling.textContent = 'Recorded at'; document.querySelector('#fps').textContent = `${fps} frames/s`; document.querySelector('#took').parentElement.remove(); proof.choose(move); while (proof.actor.run?.move.clip !== move) proof.advance(1 / 60); window.clock = 0 }, { move, fps })
  const n = Math.round(last / 30 / speed * fps)
  for (let i = 0; i <= n; i++) { await p.evaluate(({ fps, speed, i }) => { if (i) proof.advance(speed / fps); panel(); document.querySelector('#say').textContent = `${speed < 1 ? 'Slowed to one third' : 'Real speed'}  ${(i / fps).toFixed(1)} s`; draw() }, { fps: +fps, speed: +speed, i }); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }) }
  console.log(job, n + 1)
})); await b.close()
