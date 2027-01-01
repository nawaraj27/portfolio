/** Stories are generator functions. A story yields a number (seconds to wait), a test (wait until true) or another story.
    They run inside the world's own steps, so a slow screen, a pause or a hidden tab can never put them out of order. */
export type Beat = number | (() => boolean) | Story
export type Story = Generator<Beat, void, void>
type Run = { stack: Story[]; wait: number; test: (() => boolean) | null; dead: boolean }

export class Stories {
  dt = 0; t = 0; private runs = new Set<Run>()
  /** Starts a story and returns a way to stop it. Stopping runs its clean-up (`finally`) at once. */
  start(s: Story) { const r: Run = { stack: [s], wait: 0, test: null, dead: false }; this.runs.add(r); this.push(r); return () => this.kill(r) }
  private kill(r: Run) { if (r.dead) return; r.dead = true; this.runs.delete(r); while (r.stack.length) { const s = r.stack.pop()!; try { s.return() } catch { /* it stopped itself: it is running right now and ends at its next pause */ } } }
  private push(r: Run) {
    for (let guard = 0; guard < 200; guard++) {
      const s = r.stack[r.stack.length - 1]; if (!s) { this.runs.delete(r); return }
      const { value, done } = s.next(); if (r.dead) { if (!done) s.return(); return }
      if (done) { r.stack.pop(); continue }
      if (typeof value === 'number') { r.wait += value; if (r.wait > 0) return; r.wait = 0; return }
      if (typeof value === 'function') { if (value()) continue; r.test = value; return }
      r.stack.push(value)
    }
  }
  step(dt: number) {
    this.dt = dt; this.t += dt
    for (const r of [...this.runs]) {
      if (r.dead) continue
      if (r.test) { if (!r.test()) continue; r.test = null } else if (r.wait > 0) { r.wait -= dt; if (r.wait > 1e-6) continue }
      this.push(r)
    }
  }
  /** Runs f with a value from 0 to 1 over d seconds. */
  *tween(d: number, f: (k: number) => void): Story { let t = 0; f(0); while (t < d) { yield 0; t += this.dt; f(Math.min(1, t / d)) } }
  *all(...list: Story[]): Story { let left = list.length; const wrap = function* (s: Story): Story { yield s; left-- }, stops = list.map((s) => this.start(wrap(s))); try { yield () => left === 0 } finally { stops.forEach((f) => f()) } }
  stop() { [...this.runs].forEach((r) => this.kill(r)) }
}
export const ease = { out: (k: number) => 1 - (1 - k) ** 3, inOut: (k: number) => k * k * (3 - 2 * k), back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, in: (k: number) => k ** 3 }
export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
export const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
