/** Nawaraj's character. Every pose is cut straight from the character sheet; this class only moves, tilts and swaps those pictures. */
export type Pose = 'hero' | 'hello' | 'think' | 'wink' | 'excited' | 'code' | 'you' | 'peek' | 'magic' | 'walk' | 'run' | 'jump' | 'celebrate' | 'relax'
/** Size of each pose on the sheet. */
const SIZE: Record<Pose, [number, number]> = {
  hero: [354, 989], hello: [255, 262], think: [223, 259], wink: [206, 258], excited: [237, 260], code: [249, 312], you: [177, 274], peek: [145, 235], magic: [228, 275],
  walk: [134, 223], run: [139, 215], jump: [120, 203], celebrate: [150, 213], relax: [136, 167],
}
const SMALL = new Set<Pose>(['walk', 'run', 'jump', 'celebrate', 'relax'])
export const src = (p: Pose) => `/character/${p}.webp`
export class Cancelled extends Error {}
/** Only one copy may make a large movement at a time. */
let mover: Actor | null = null

export class Actor {
  /** Fills the page; its height is shortened to hide him below an edge. */
  slot = document.createElement('div')
  el = document.createElement('div')
  private body = document.createElement('div')
  private img = document.createElement('img')
  x = 0
  y = 0
  /** Height in pixels of the standing figure, and pixels per sheet pixel for the close-up poses. */
  full = 300
  close = 1
  rest: Pose = 'hero'
  frozen = false
  priority = 0
  private script = 0
  private stops = new Set<() => void>()
  private cooldowns = new Map<string, number>()

  constructor(public id: string) {
    this.slot.className = 'slot'; this.el.className = 'actor'; this.body.className = 'actor-body'; this.img.alt = ''; this.img.draggable = false; this.img.decoding = 'async'
    this.el.dataset.actor = id; this.body.append(this.img); this.el.append(this.body); this.slot.append(this.el); this.hide()
  }

  /** Switches picture with a small squash so the change reads as movement. */
  pose(p: Pose, pop = true) {
    const [w, h] = SIZE[p], k = p === 'hero' ? this.full / 989 : SMALL.has(p) ? this.full / 232 : this.close
    if (!this.img.src.endsWith(src(p))) this.img.src = src(p)
    this.img.width = Math.round(w * k); this.img.height = Math.round(h * k); this.el.dataset.pose = p
    if (pop && !this.frozen) this.body.animate([{ transform: 'scale(1.06,.92)' }, { transform: 'scale(.97,1.04)', offset: .45 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' })
  }
  get size() { return { w: this.img.width, h: this.img.height } }
  at(x: number, y: number) { this.x = x; this.y = y; this.el.style.transform = `translate(${x}px, ${y}px)` }
  /** Cuts him off below this height on the page. */
  clip(bottom: number | null) { this.slot.style.height = bottom === null ? '100%' : `${bottom}px` }
  show() { this.el.style.visibility = 'visible' }
  hide() { this.el.style.visibility = 'hidden' }
  get visible() { return this.el.style.visibility !== 'hidden' }

  /** Runs a scripted action. A new script replaces the running one only if it matters at least as much. */
  async run(priority: number, fn: () => Promise<void>, key = '', cooldown = 0) {
    const now = performance.now()
    if (this.frozen || (this.script && priority < this.priority) || (key && (this.cooldowns.get(key) ?? 0) > now)) return false
    if (key) this.cooldowns.set(key, now + cooldown * 1000)
    this.cancel()
    const id = ++scripts; this.script = id; this.priority = priority
    try { await fn(); return true } catch (e) { if (!(e instanceof Cancelled)) throw e; return false } finally {
      if (this.script === id) { this.script = 0; this.priority = 0; if (this.el.dataset.pose !== this.rest) this.pose(this.rest); this.release() }
    }
  }
  get busy() { return this.script !== 0 }
  cancel() { const s = [...this.stops]; this.stops.clear(); this.script = 0; this.release(); s.forEach((f) => f()) }
  private release() { if (mover === this) mover = null }
  wait(ms: number) {
    return new Promise<void>((ok, no) => {
      const stop = () => { clearTimeout(t); no(new Cancelled()) }, t = setTimeout(() => { this.stops.delete(stop); ok() }, ms); this.stops.add(stop)
    })
  }
  /** Glides to a point. arc lifts the middle of the path. */
  async move(x: number, y: number, ms: number, easing = 'cubic-bezier(.3,.8,.3,1)', arc = 0) {
    const x0 = this.x, y0 = this.y, from = `translate(${x0}px, ${y0}px)`, mid = `translate(${(x0 + x) / 2}px, ${Math.min(y0, y) - arc}px)`, to = `translate(${x}px, ${y}px)`
    const a = this.el.animate(arc ? [{ transform: from, easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: mid, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: to }] : [{ transform: from }, { transform: to }], { duration: ms, easing: arc ? 'linear' : easing })
    this.at(x, y)
    const stop = () => { const m = new DOMMatrix(getComputedStyle(this.el).transform); a.cancel(); this.at(m.e, m.f) }
    this.stops.add(stop)
    try { await a.finished } catch { throw new Cancelled() } finally { this.stops.delete(stop) }
  }
  /** Waits for the right to make a large movement and gives up quietly if another copy keeps it. */
  private async claim() {
    for (let i = 0; mover && mover !== this; i++) { if (i > 12) throw new Cancelled(); await this.wait(120) }
    mover = this
  }
  /** Walks or runs. The artwork faces right, so he always travels that way. */
  async go(x: number, how: 'walk' | 'run' = 'walk') {
    if (x - this.x < 8) return
    await this.claim(); this.pose(how, false)
    try { await this.move(x, this.y, ((x - this.x) / (this.full * (how === 'run' ? 1.5 : .62))) * 1000, 'linear') } finally { this.release() }
  }
  async leap(x: number, y: number, high = .35) { await this.claim(); this.pose('jump'); try { await this.move(x, y, 720, 'linear', this.full * high) } finally { this.release() } }
  still(p: Pose, x: number, y: number) { this.cancel(); this.pose(p, false); this.at(x, y); this.show() }
}
let scripts = 0
