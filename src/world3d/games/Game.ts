import * as THREE from 'three'
import type { Frame } from '../Director'
import type { PlaceId } from '../map'
import type { Gait, Someone } from '../Someone'
import { LIGHT, type Spot, V } from '../Spot'
import type { Story } from '../story'
import type { World } from '../World'

export const PARTY = ['#E8764A', '#F4B477', '#F2D06B', '#7FA05A', '#4F8CA8', '#FBF3E2']
/** One game. It borrows a place and its people, and puts everything back when it ends. */
export abstract class Game {
  score = 0; left = Infinity; note = ''; tries = ''; over = false; t = 0; /** Only the scene is set; time does not run yet. */ waiting = true
  /** The marker on the screen (-1 to 1), moved by the pointer or the arrow keys. */
  aim = { x: 0, y: 0, moved: false }; from = { x: 0, y: 0 }; down = false; keys = new Set<string>(); cross = false; keySpeed = .8
  /** The strength meter: filled to v, with the good part from a to b. */
  bar: { v: number; a?: number; b?: number; bad?: boolean } | null = null
  spot: Spot; abstract frame: Frame; private undo: (() => void)[] = []
  constructor(public w: World, public place: PlaceId) { this.spot = w.spot(place); this.spot.playing = true; this.undo.push(this.spot.every((dt) => this.tick(dt))) }
  abstract setup(): void
  begin() {}
  step(_: number) {}
  press() {}
  release() {}
  /** Left, right and up, from a key or a swipe. */
  turn(_: 'left' | 'right' | 'up') {}
  private tick(dt: number) { if (this.keys.size && this.cross) { const s = this.keySpeed * dt, k = (a: string) => (this.keys.has(a) ? 1 : 0); this.aim.x = THREE.MathUtils.clamp(this.aim.x + (k('ArrowRight') - k('ArrowLeft')) * s, -.95, .95); this.aim.y = THREE.MathUtils.clamp(this.aim.y + (k('ArrowUp') - k('ArrowDown')) * s * 1.3, -.9, .8) } if (!this.waiting && !this.over) { this.t += dt; this.left -= dt; if (this.left <= 0) { this.left = 0; this.finish() } } this.step(dt) }
  finish() { if (this.over) return; this.over = true; this.down = false }
  // ---- borrowing, and giving back
  keep<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, turn?: number) { this.spot.add(o, x, y, z, turn); this.undo.push(() => o.removeFromParent()); return o }
  later(f: () => void) { this.undo.push(f) }
  run(s: Story) { const stop = this.spot.st.start(s); this.undo.push(stop); return stop }
  /** Somebody from the place, or a guest who leaves afterwards. Their own routine rests meanwhile. */
  cast(who: Parameters<Spot['person']>[0], x: number, z: number, a: number): Someone { const s = this.spot; let p = s.people.find((q) => q.name === who); if (!p) { const n = s.person(who, x, z, a); s.hot.pop(); this.undo.push(() => s.leave(n)); p = n } const q = p, y = q.y; this.run(q.lend(s.st, (function* (): Story { for (;;) yield () => false })())); q.place(x, z, a); q.play('idle'); this.undo.push(() => { q.y = y }); return q }
  /** Keeps somebody out of the way, and out of sight, for the length of the game. */
  away(...who: string[]) { for (const p of this.spot.people.filter((q) => who.includes(q.name))) { p.root.visible = false; this.undo.push(() => { p.root.visible = true }) } }
  end() { this.undo.reverse().forEach((f) => f()); this.undo = []; this.spot.playing = false }
  party(x = 0, y = 2.4, z = 0) { for (let i = 0; i < 4; i++) this.spot.puff(x + (i - 1.5) * .9, y, z, 16, PARTY, { speed: 2, up: 2.6, size: .05, life: 2.2, g: 2.4, spread: .6 }) }
  spark(p: THREE.Vector3, n = 14, c = LIGHT) { this.spot.puff(p.x, p.y, p.z, n, c, { speed: 1.6, up: 1.6, size: .04, life: .8, g: 2 }) }
  ground(x = this.aim.x, y = this.aim.y) { const g = this.w.ground(x, y); return g ? this.spot.in(g) : V(0, 0, 3) }
}
/** Runs towards a point, as directly steered by the player. */
export function steer(p: Someone, x: number, z: number, speed: number, dt: number, gait: Gait = 'run') { const d = Math.hypot(x - p.x, z - p.z); if (d < .12) { if (p.clip === gait) p.play('idle', { fade: .15 }); return } const s = Math.min(d, speed * dt); p.root.position.x += (x - p.x) / d * s; p.root.position.z += (z - p.z) / d * s; p.faceTo(x, z); if (p.clip !== gait) p.play(gait, { fade: .12, speed: speed / 3.4 }) }
