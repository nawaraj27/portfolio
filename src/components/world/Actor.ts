import { draw, eyeLine, load, sizeOf, type Pose } from './Puppet'
import data from './rig.json'
import { animate, cadence, ease, greetLength, stride, type Mood } from './motion'
export type { Pose }

/** One copy of Nawaraj's character: where he stands, which pose he is in, and what he is busy with. */
export class Cancelled extends Error {}
const FULL: Partial<Record<Pose, number>> = { hero: 989, walk: 715, run: 715, jump: 700, celebrate: 700, relax: 700 }
/** Face height of each close-up, so his head stays the same size when one fades into another. */
const faceOf = (p: Pose) => { const f = data[p].face; return Math.hypot(f.top[0] - f.chin[0], f.top[1] - f.chin[1]) }
const EYES_UP = 495 / 304                                    // height of his eyes above the edge he stands behind, in face heights
type Task = { t: number; ms: number; step: (u: number) => void; ok: () => void; no: (e: Error) => void }
const actors = new Set<Actor>()
let raf = 0, last = 0, mover: Actor | null = null, scripts = 0
export const pointer = { x: 0, y: 0, on: false, moved: 0 }
/** How fast the page is scrolling, in screens per second, smoothed. Every copy leans into it a little. */
let sway = 0, lastY = 0
/** The copies drawn near the screen, for finding the one a visitor points at. */
export const nearby = () => [...actors].filter((a) => a.near && a.visible && !a.frozen)
function tick(now: number) {
  // Behind him the 3D valley needs the graphics card too, so he is drawn every other picture there: 30 a second look the same on him.
  if (now - last < 24 && document.documentElement.dataset.world === 'on') { raf = requestAnimationFrame(tick); return }
  // Real time, so a slow device drops frames instead of moving in slow motion. The limit stops a leap after the tab was hidden.
  const dt = Math.max(0, Math.min(.25, (now - last) / 1000)); last = now; let live = false
  if (dt) { const v = (scrollY - lastY) / innerHeight / dt; lastY = scrollY; sway += (Math.max(-1, Math.min(1, v * .5)) - sway) * (1 - Math.exp(-dt * 7)) }
  for (const a of actors) if (!a.frozen && (a.near || a.busy)) { a.update(dt); live = true }
  raf = live ? requestAnimationFrame(tick) : 0
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }

export class Actor {
  slot = document.createElement('div')
  el = document.createElement('div')
  private canvas = document.createElement('canvas')
  private shadow = document.createElement('div')
  x = 0
  y = 0
  /** Height of the standing figure, and height of the face in close-ups, both in page pixels. */
  full = 300
  close = 100
  rest: Pose = 'hero'
  frozen = false
  near = true
  priority = 0
  private script = 0
  private tasks = new Set<Task>()
  private cooldowns = new Map<string, number>()
  private now: { p: Pose; t: number } = { p: 'hero', t: 0 }
  private old: { p: Pose; t: number } | null = null
  private fade = 1
  private fadeMs = 220
  private mood: Mood = { look: 0, tilt: 0, smile: 0, greet: -1, gait: 0, land: 0, sway: 0, boop: 0, spark: 0 }
  private smile = 0
  private boopV = 0
  /** Where he looks when the cursor is away or resting: mostly straight ahead, sometimes around him. */
  private gaze = { x: 0, y: 0, until: 4 }
  /** Called every frame while he is near the screen and free, so a section can tie him to scrolling. */
  follow: (() => void) | null = null
  private blinkAt = 1.5
  private blinkT = -1

  constructor(public id: string) {
    this.slot.className = 'slot'; this.el.className = 'actor'; this.shadow.className = 'shadow'; this.canvas.className = 'puppet'
    this.el.dataset.actor = id; this.el.append(this.shadow, this.canvas); this.slot.append(this.el); this.hide(); actors.add(this)
  }
  destroy() { this.cancel(); actors.delete(this); this.slot.remove() }

  /** Fades to another pose. Eyes are lined up and blink during the change, so it reads as one movement. */
  pose(p: Pose, ms = 220) {
    this.el.dataset.pose = p
    if (this.now.p !== p) { this.old = ms && !this.frozen ? this.now : null; this.now = { p, t: 0 }; this.fade = this.old ? 0 : 1; this.fadeMs = this.old && FULL[p] && FULL[this.old.p] ? Math.min(ms, 100) : ms; if (!FULL[p] && this.old) this.blinkT = 0 }
    if (this.frozen) this.paint(); else wake()
  }
  private scale(p: Pose) { return FULL[p] ? this.full / FULL[p]! : this.close / faceOf(p) }
  /** Height of the current pose above the point where he stands. */
  get height() { const p = this.now.p; return FULL[p] || p === 'code' || p === 'peek' ? sizeOf(p).h * this.scale(p) : (EYES_UP + eyeLine(p).y / faceOf(p)) * this.close }
  get width() { return sizeOf(this.now.p).w * this.scale(this.now.p) }
  at(x: number, y: number) { this.x = x; this.y = y; this.el.style.transform = `translate3d(${x}px, ${y}px, 0)` }
  /** Hides what is below this line. A soft edge fades him out where there is no card to stand behind, only letters. */
  clip(bottom: number | null) {
    this.slot.style.height = bottom === null ? '100%' : `${bottom}px`
    this.slot.style.maskImage = this.soft && bottom !== null ? `linear-gradient(to top, transparent, #000 ${Math.round(this.close * .6)}px)` : ''
  }
  soft = false
  show() { this.el.style.visibility = 'visible'; if (this.frozen) this.paint(); else wake() }
  hide() { this.el.style.visibility = 'hidden' }
  /** Whether a point on the page is on his visible body, or within reach of it. */
  touches(px: number, py: number, reach = 0) {
    const p = this.now.p, half = (FULL[p] || p === 'code' || p === 'peek' ? this.width * .42 : this.close * .85) + reach, cut = this.slot.style.height.endsWith('px') ? parseFloat(this.slot.style.height) : Infinity
    return Math.abs(px - this.x) < half && py > this.y - this.height * .97 - reach && py < Math.min(this.y, cut) + reach
  }
  /** A soft tap: he dips and springs back. */
  boop(force = 1) { this.boopV += 9 * force; wake() }
  onTap: (() => void) | null = null
  spark() { this.mood.spark = 1 }
  get visible() { return this.el.style.visibility !== 'hidden' }
  get busy() { return this.script !== 0 }

  /** Runs a scripted action. A new one replaces the running one only if it matters more, so repeated clicks cannot pile up. */
  async run(priority: number, fn: () => Promise<void>, key = '', cooldown = 0) {
    const now = performance.now()
    if (this.frozen || (this.script && priority <= this.priority) || (key && (this.cooldowns.get(key) ?? 0) > now)) return false
    if (key) this.cooldowns.set(key, now + cooldown * 1000)
    this.cancel(); const id = ++scripts; this.script = id; this.priority = priority; this.el.dataset.busy = ''; wake()
    try { await fn(); return true } catch (e) { if (!(e instanceof Cancelled)) throw e; return false } finally { if (this.script === id) { this.script = 0; this.priority = 0; delete this.el.dataset.busy; this.release(); this.pose(this.rest) } }
  }
  cancel() { const t = [...this.tasks]; this.tasks.clear(); this.script = 0; this.priority = 0; delete this.el.dataset.busy; this.release(); t.forEach((k) => k.no(new Cancelled())) }
  private release() { if (mover === this) mover = null }
  private tween(ms: number, step: (u: number) => void) { return new Promise<void>((ok, no) => { this.tasks.add({ t: 0, ms, step, ok, no }); wake() }) }
  wait(ms: number) { return this.tween(ms, () => {}) }
  /** Glides to a point. bounce lets him overshoot a little and settle, as when popping up. */
  move(x: number, y: number, ms: number, how: 'smooth' | 'pop' | 'drop' = 'smooth') {
    const x0 = this.x, y0 = this.y; return this.tween(ms, (u) => { const k = how === 'pop' ? 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 : how === 'drop' ? u * u * (1.6 * u - .6) : ease(u); this.at(x0 + (x - x0) * k, y0 + (y - y0) * k) })
  }
  /** Only one copy may make a large movement at a time. */
  private async claim() { for (let i = 0; mover && mover !== this; i++) { if (i > 14) throw new Cancelled(); await this.wait(120) } mover = this }
  /** Walks or runs to the right. Speed comes from the length of his stride, so his feet do not slide. */
  async go(x: number, how: 'walk' | 'run' = 'walk') {
    if (x - this.x < 8) return
    await this.claim(); const k = this.scale(how), len = stride(how) * k, v = len * cadence(how), x0 = this.x, dist = x - x0, ms = (dist / v) * 1000 + 260
    this.mood.gait = .88; this.pose(how, 180); const g0 = this.mood.gait
    try { await this.tween(ms, (u) => { const s = u * ms, r = 260, d = Math.min(1, (s < r ? (s * s) / (2 * r) : s > ms - r ? ms - r - (ms - s) ** 2 / (2 * r) : s - r / 2) / (ms - r)); this.at(x0 + dist * d, this.y); this.mood.gait = g0 + (dist * d) / len }) } finally { this.release() }
  }
  private crouch(to: number, ms: number) { const a = this.mood.land; return this.tween(ms, (u) => { this.mood.land = a + (to - a) * ease(u) }) }
  /** Bends the knees, leaves the ground, lands softly. */
  async leap(x: number, y: number, high = .24, p: Pose = 'jump') {
    await this.claim(); const x0 = this.x, y0 = this.y, ms = 560 + high * 500
    try {
      this.pose('hero', 140); await this.crouch(1, 190); this.pose(p, 110)
      await this.tween(ms, (u) => { this.at(x0 + (x - x0) * u, y0 + (y - y0) * u - this.full * high * 4 * u * (1 - u)) })
      this.mood.land = 1.1; this.pose('hero', 90); await this.crouch(0, 330)
    } finally { this.mood.land = 0; this.release() }
  }
  async cheer() { this.pose('hero', 160); await this.leap(this.x, this.y, .16, 'celebrate'); await this.leap(this.x, this.y, .10, 'celebrate') }
  /** Raises his arm and waves. If he is already waving, he simply finishes. */
  async greet() { this.pose('hello', 200); if (this.mood.greet < 0) { await this.wait(160); this.mood.greet = 0 } await this.wait((greetLength - this.mood.greet) * 1000) }
  get waving() { return this.mood.greet >= 0 }
  still(p: Pose, x: number, y: number) { this.cancel(); this.pose(p, 0); this.at(x, y); this.show() }

  update(dt: number) {
    for (const k of [...this.tasks]) { k.t += dt * 1000; const u = Math.min(1, k.ms ? k.t / k.ms : 1); k.step(u); if (u >= 1) { this.tasks.delete(k); k.ok() } }
    this.now.t += dt; if (this.old) { this.old.t += dt; this.fade += (dt * 1000) / this.fadeMs; if (this.fade >= 1) { this.fade = 1; this.old = null } }
    const m = this.mood; if (m.greet >= 0) { m.greet += dt; this.el.dataset.waving = ''; if (m.greet >= greetLength) { m.greet = -1; delete this.el.dataset.waving } }
    this.blinkAt -= dt; if (this.blinkAt < 0) { this.blinkT = 0; this.blinkAt = Math.random() < .18 ? .32 : 2.2 + Math.random() * 3.6 }
    if (this.blinkT >= 0) { this.blinkT += dt; if (this.blinkT > .24) this.blinkT = -1 }
    if (!this.near) return
    if (this.follow && !this.busy && this.visible) this.follow()
    // His head follows the visitor's cursor, gently. When the cursor rests, he goes back to looking around on his own.
    const g = this.gaze; g.until -= dt; if (g.until < 0) { const away = Math.random() < .45; g.x = away ? (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .4) : 0; g.y = away ? Math.random() * .6 - .2 : 0; g.until = away ? 1.2 + Math.random() * 1.6 : 3 + Math.random() * 5 }
    let lx = g.x, ly = g.y
    if (pointer.on && performance.now() - pointer.moved < 4000) { const eye = this.y - this.height * .7; lx = Math.max(-1, Math.min(1, (pointer.x + scrollX - this.x) / 420)); ly = Math.max(-1, Math.min(1, (pointer.y + scrollY - eye) / 380)) }
    const c = 1 - Math.exp(-dt * 5); m.look += (lx - m.look) * c; m.tilt += (ly - m.tilt) * c; m.smile += (this.smile - m.smile) * c; m.sway = sway; m.spark *= Math.exp(-dt * 2.2)
    this.boopV += (-120 * m.boop - 11 * this.boopV) * dt; m.boop = dt > .06 ? 0 : m.boop + this.boopV * dt; if (dt > .06) this.boopV = 0
    const b = m.boop; this.canvas.style.transform = Math.abs(b) > .002 ? `scale(${(1 + b * .07).toFixed(4)}, ${(1 - b * .09).toFixed(4)})` : ''
    if (this.visible) this.paint()
  }
  /** 0 when nobody is close, 1 when the cursor is on him. */
  smileFor(k: number) { this.smile = k * .8 }

  private paint() {
    const p = this.now.p, tall = Math.max(this.full * 1.34, this.close * (this.rest === 'code' ? 5.2 : 3.6)), wide = Math.max(this.full * 1.25, this.close * (this.now.p === 'hello' ? 6 : 4.2)), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(wide * dpr), H = Math.round(tall * dpr)
    const { canvas } = this; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; canvas.style.width = `${W / dpr}px`; canvas.style.height = `${H / dpr}px`; canvas.style.left = `${-W / dpr / 2}px`; canvas.style.top = `${-H / dpr}px` }
    const img = load(p)
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', () => this.paint(), { once: true }); if (!this.old) return }
    canvas.getContext('2d')!.clearRect(0, 0, W, H)
    const b = this.blinkT, blink = b < 0 ? 0 : b < .07 ? b / .07 : b < .11 ? 1 : 1 - (b - .11) / .13
    const one = (n: { p: Pose; t: number }, alpha: number, add: boolean) => {
      const d = sizeOf(n.p), k = this.scale(n.p) * dpr, f = animate(n.p, n.t, this.mood); f.blink = Math.max(0, blink)
      const e = eyeLine(n.p), full = FULL[n.p], sit = n.p === 'code' || n.p === 'peek', ox = full || sit ? W / 2 - (d.w * k) / 2 : W / 2 - e.x * k, oy = full || sit ? H - d.h * k : H - EYES_UP * this.close * dpr - e.y * k
      return draw(canvas, n.p, f, ox, oy, k, alpha, add)
    }
    if (this.old) { one(this.old, 1 - this.fade, false); one(this.now, this.fade, true) } else one(this.now, 1, false)
    const ground = FULL[p] ? 1 : p === 'code' ? 1.6 : 0; this.shadow.style.width = `${(ground > 1 ? this.width * .9 : this.full * (p === 'relax' ? .62 : .40))}px`; this.shadow.style.opacity = ground ? '1' : '0'
  }
}
