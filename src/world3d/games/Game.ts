import type * as C from 'cannon-es'
import * as THREE from 'three'
import { games, type GameInfo } from '../../content/games'
import { sound, type SoundName } from '../../lib/sound'
import type { Ball } from '../acts'
import type { Frame } from '../Director'
import type { PlaceId } from '../map'
import type { Someone } from '../Someone'
import { LIGHT, type Spot, V } from '../Spot'
import type { Story } from '../story'
import type { World } from '../World'

export const PARTY = ['#E8764A', '#F4B477', '#F2D06B', '#7FA05A', '#4F8CA8', '#FBF3E2']
/** Gives the memory of things that only a game used back to the graphics card. What is shared with the valley is simply sent there again when it is next drawn. */
const free = (o: THREE.Object3D) => o.traverse((q) => { const m = q as THREE.Mesh; if (!m.geometry) return; m.geometry.dispose(); for (const k of [m.material].flat() as THREE.MeshBasicMaterial[]) if ((k?.map as THREE.CanvasTexture | null)?.isCanvasTexture) k.map!.dispose() })
/** One game. It borrows a place and its people, and puts everything back when it ends. */
export abstract class Game {
  id = ''; /** 0 easy, 1 medium, 2 hard. It is set before the scene is built. */ level = 1; score = 0; left = Infinity; tries = ''; over = false; /** Seconds between the end and the result. */ linger = 1.1; t = 0; /** Only the scene is set; time does not run yet. */ waiting = true; /** Hints that are left; undefined where a game has none. */ hints: number | undefined; /** Small pictures of what is looked for. */ pics: { name: string; src: string; found: boolean }[] | undefined
  /** The marker on the screen (-1 to 1), moved by the pointer or the arrow keys. */
  aim = { x: 0, y: 0, moved: false }; from = { x: 0, y: 0 }; down = false; /** The last press came from a finger. */ touch = false; keys = new Set<string>(); cross = false; keySpeed = .8
  /** The strength meter: filled to v, with the good part from a to b. */
  bar: { v: number; a?: number; b?: number; bad?: boolean } | null = null
  private text = ''; /** Counts what was called out, so that the same words twice are shown twice. */ said = 0
  get note() { return this.text } set note(v: string) { this.text = v; this.said++ }
  spot: Spot; abstract frame: Frame; private undo: (() => void)[] = []
  constructor(public w: World, public place: PlaceId) { this.spot = w.spot(place); this.spot.playing = true; this.undo.push(this.spot.every((dt) => this.tick(dt))) }
  abstract setup(): void
  begin() {}
  step(_: number) {}
  press() {}
  release() {}
  /** The press was interrupted, by a call or another window: nothing must happen. */
  cancel() {}
  hint() {}
  /** Nobody holds the wheel or a pedal any more. */
  let() { this.pedals = { wheel: null, gas: false, brake: false } }
  /** Something is still in the air when the time is up, and may still count. */
  pending() { return false }
  /** New moves are welcome. */
  get live() { return !this.waiting && !this.over && this.left > 0 }
  /** One of three values, by level. */
  by<T>(easy: T, medium: T, hard: T) { return [easy, medium, hard][this.level] }
  get info(): GameInfo { return games.find((g) => g.id === this.id)! }
  /** 3 gold, 2 silver, 1 bronze, 0 not won. */
  medal() { const m = this.info.medals?.[this.level]; return m ? m.filter((q) => this.score >= q).length : 0 }
  /** A sound that belongs to what has just happened, from where it happened. */
  sfx(n: SoundName, o: { v?: number; k?: number; at?: { x: number; y?: number; z: number } } = {}) { let x = 0; if (o.at) x = this.spot.out(o.at.x, o.at.y ?? 0, o.at.z).project(this.w.camera).x; sound.play(n, { v: o.v, k: o.k, x }); if (this.touch) sound.buzz(n) }
  /** A ball is heard where it hits something: `what` names the sound for the thing it met. */
  hear(ball: Ball, what: (other: C.Body, speed: number) => SoundName | null) { const f = (e: { body: C.Body; contact?: C.ContactEquation }) => { const v = Math.abs(e.contact?.getImpactVelocityAlongNormal() ?? 2); if (v < .5) return; const n = what(e.body, v); if (n) this.sfx(n, { v: Math.min(1, .2 + v / 7), at: ball.mesh.position }) }; ball.body.addEventListener('collide', f); this.undo.push(() => ball.body.removeEventListener('collide', f)) }
  /** Left, right, up and down, from a key, a swipe or a button on the screen. */
  turn(_: 'left' | 'right' | 'up' | 'down') {}
  /** The controls that are drawn on the screen for this game. */
  pad: 'run' | 'drive' | undefined; /** What the fingers do with the steering wheel (-1 to 1, null when nobody holds it) and the pedals. */ pedals = { wheel: null as number | null, gas: false, brake: false }; /** How far the wheel is turned now. */ helm = 0
  private tick(dt: number) { if (this.keys.size && this.cross) { const s = this.keySpeed * dt, k = (a: string) => (this.keys.has(a) ? 1 : 0); this.aim.x = THREE.MathUtils.clamp(this.aim.x + (k('ArrowRight') - k('ArrowLeft')) * s, -.95, .95); this.aim.y = THREE.MathUtils.clamp(this.aim.y + (k('ArrowUp') - k('ArrowDown')) * s * 1.3, -.9, .8) } if (!this.waiting && !this.over) { this.t += dt; const was = this.left; this.left -= dt; if (was <= 10 && Math.ceil(was) !== Math.ceil(this.left) && this.left > 0) this.sfx('tick', { k: this.left < 3 ? 1.25 : 1 }); if (this.left <= 0) { this.left = 0; if (!this.pending()) this.finish() } } this.step(dt) }
  finish() { if (this.over) return; this.over = true; this.down = false; this.sfx(this.medal() ? 'win' : 'lose') }
  /** How somebody takes the result. */
  react(...who: Someone[]) { const m = this.medal(); for (const p of who) { p.reach = null; p.grip = {}; p.tilt.x = p.tilt.y = p.tilt.z = 0; p.feel('browUp', 0); p.feel('joy', m ? 1 : 0); p.look = m ? this.w.camera.position : null; if (m === 3) p.play('dance', { fade: .25 }); else if (m) p.play(p.clip === 'hooray' ? 'clap' : 'hooray', { loop: false, fade: .2 }); else p.play('sad', { fade: .35 }) } }
  // ---- borrowing, and giving back
  keep<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, turn?: number) { this.spot.add(o, x, y, z, turn); this.undo.push(() => { o.removeFromParent(); free(o) }); return o }
  later(f: () => void) { this.undo.push(f) }
  run(s: Story) { const stop = this.spot.st.start(s); this.undo.push(stop); return stop }
  /** Somebody from the place, or a guest who leaves afterwards. Their own routine rests meanwhile. */
  cast(who: Parameters<Spot['person']>[0], x: number, z: number, a: number): Someone { const s = this.spot; let p = s.people.find((q) => q.name === who); if (!p) { const n = s.person(who, x, z, a); s.hot.pop(); this.undo.push(() => s.leave(n)); p = n } const q = p, y = q.y; this.run(q.lend(s.st, (function* (): Story { for (;;) yield () => false })())); q.place(x, z, a); q.play('idle'); this.undo.push(() => { q.y = y; q.reach = null; q.grip = {}; q.onStep = null; q.stand = true; q.calm() }); return q }
  /** Keeps somebody out of the way, and out of sight, for the length of the game. */
  away(...who: string[]) { for (const p of this.spot.people.filter((q) => who.includes(q.name))) { p.root.visible = false; this.undo.push(() => { p.root.visible = true }); this.run(p.lend(this.spot.st, (function* (): Story { for (;;) yield () => false })())) /* whatever they were doing ends, and what they held goes with them */ } }
  end() { this.undo.reverse().forEach((f) => f()); this.undo = []; this.spot.playing = false; sound.quiet() }
  party(x = 0, y = 2.4, z = 0) { for (let i = 0; i < 4; i++) this.spot.puff(x + (i - 1.5) * .9, y, z, 16, PARTY, { speed: 2, up: 2.6, size: .05, life: 2.2, g: 2.4, spread: .6 }) }
  spark(p: THREE.Vector3, n = 14, c = LIGHT) { this.spot.puff(p.x, p.y, p.z, n, c, { speed: 1.6, up: 1.6, size: .04, life: .8, g: 2 }) }
  ground(x = this.aim.x, y = this.aim.y) { let g = this.w.ground(x, y); for (let n = 0; !g && n < 40; n++) g = this.w.ground(x, y -= .05); return g ? this.spot.in(g) : V(0, 0, 3) } // above the horizon: the far ground below it
}
