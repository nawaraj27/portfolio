import type * as C from 'cannon-es'
import * as THREE from 'three'
import { lob } from '../acts'
import { DUST, glow, solid, V } from '../Spot'
import { Pitch } from '../spots/nature'
import type { Someone } from '../Someone'
import { ease, pick, rand, type Story } from '../story'
import type { World } from '../World'
import { Game } from './Game'
import { Keeper } from './keeper'
import { Streak } from './marks'

const DT = 1 / 60, MARK = V(0, .13, 1.2)
const BACK = 8 // a little backspin carries every shot
/** One step of a flying, spinning ball, with the same air as in `Ball`. */
const fly = (p: THREE.Vector3, q: THREE.Vector3, w: { x: number; y: number }) => { const a = .0016 * 6 / .43 * DT, { x, y, z } = q; q.x += a * w.y * z; q.y += -a * w.x * z - 9.8 * DT; q.z += a * (w.x * y - w.y * x); q.multiplyScalar(Math.pow(1 - .12, DT)); p.addScaledVector(q, DT); const k = Math.pow(1 - .35, DT); w.x *= k; w.y *= k }
/** The start speed that lands a spinning ball on a point: flown in advance, and corrected. */
function plan(from: THREE.Vector3, to: THREE.Vector3, T: number, spin: number) { const v = lob(from, to, T); for (let n = 0; n < 5; n++) { const p = from.clone(), q = v.clone(), w = { x: BACK, y: spin }; for (let t = 0; t < T - 1e-6; t += DT) fly(p, q, w); v.add(to.clone().sub(p).divideScalar(T)) } return v }

export class Penalty extends Game {
  frame = { place: 'pitch' as const, x: 0, y: .8, z: -1.9, turn: 0, up: .34, w: 6.6, h: 5 }; cross = true; private kicks = 0; private scored = 0; private busy = false; private s: Pitch; private man!: Someone; private keeper!: Keeper; private ring = new THREE.Group(); private hoop = V(); private arrow!: THREE.Mesh; private bend = 0; private power = 0; private streak = new Streak()
  constructor(w: World) { super(w, 'pitch'); this.s = this.spot as Pitch }
  setup() {
    const s = this.s, B = s.ball; this.man = this.cast('bikash', -.25, 2.5, Math.PI); this.keeper = new Keeper(s, this.cast('courier', 0, Pitch.GOAL.z + .35, 0), B, Pitch.GOAL.z + .35, .5, this.level); this.keeper.ready(); B.rest(0, 1.2); this.later(() => { this.keeper.man.root.rotation.z = 0; this.keeper.man.reach = null })
    const bump = B.onPerson; B.onPerson = null; this.later(() => { B.onPerson = bump }) // in the game the goalkeeper has real hands instead
    const t = solid(new THREE.TorusGeometry(.36 * this.wide, .05, 12, 36), '#F0B93A'); this.ring.add(t); this.hear(B, (o, v) => s.frame.includes(o) ? (v > 1.2 ? 'post' : null) : o.position.z < Pitch.GOAL.z - .3 ? 'net' : v > 1 ? 'bounce' : null); this.man.look = () => this.eyes(); this.later(() => { this.man.look = null }); this.keep(this.ring); this.place3(); this.aim.y = .1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(44 * 3), 3)); this.arrow = this.keep(new THREE.Mesh(g, glow(null, '#FFF3D6', { transparent: true, opacity: .75, side: THREE.DoubleSide, depthTest: false }))); g.setIndex(Array.from({ length: 21 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); this.arrow.frustumCulled = false; this.arrow.renderOrder = 5; this.keep(this.streak.mesh); this.tries = '6 kicks left'; this.later(() => { B.onTree = null; B.rest(0, 1.4) })
  }
  /** The golden ring, wider on easy and tighter on hard. */
  private get wide() { return this.by(1.25, 1, .85) }
  /** The shooter looks where he aims, then down at the ball, then after it. */
  private eyes() { const b = this.s.ball.mesh.position, s = this.spot; if (this.busy) return s.out(b.x, b.y, b.z); const p = this.target(); return s.out(p.x, p.y, p.z) }
  begin() { this.sfx('whistle', { v: .7 }) }
  private place3() { this.hoop.set(pick([-1, 1]) * rand(.95, 1.4), rand(.55, 1.1), Pitch.GOAL.z); this.ring.position.copy(this.hoop) }
  private target() { const p = this.w.plane(this.spot, this.from.x, this.from.y, Pitch.GOAL.z) ?? V(0, 1, Pitch.GOAL.z); p.x = THREE.MathUtils.clamp(p.x, -2.6, 2.6); p.y = THREE.MathUtils.clamp(p.y, .18, 2.1); return p }
  /** How long the ball flies to the goal line: hard shots are quick. */
  private flight(power: number, bend: number) { return THREE.MathUtils.lerp(.92, .47, power) + Math.abs(bend) * .05 }
  press() { this.from = { ...this.aim }; this.power = .25 }
  release() { if (this.busy || this.waiting || this.over || !this.power) return; this.busy = true; const p = this.power; this.power = 0; this.run(this.kick(this.target(), this.bend, p)) }
  step(dt: number) {
    if (this.down && !this.busy && this.power) this.power = Math.min(1, this.power + dt * .85); else if (!this.down) this.power = 0
    this.bar = this.busy || this.over ? null : { v: this.power, a: .5, b: .84, bad: this.power > .86 }
    if (!this.down) this.from = { ...this.aim }; this.bend = this.down ? THREE.MathUtils.clamp((this.aim.x - this.from.x) * 5, -1, 1) : 0; this.ring.rotation.y = Math.sin(this.spot.t * 1.6) * .35; this.keeper.step(dt); const B = this.s.ball; this.streak.step(B.mesh.position, this.spot.in(this.w.camera.position.clone()), B.held || !this.busy ? 0 : THREE.MathUtils.clamp((B.speed - 6) / 5, 0, 1)); this.arrow.visible = !this.busy && !this.over && !this.waiting; if (!this.arrow.visible) return
    // the line shows the real flight
    const T = this.flight(this.power || .5, this.bend), b = this.target(), spin = -this.bend * 48, v = plan(MARK, b, T, spin), q = MARK.clone(), p = this.arrow.geometry.attributes.position, N = Math.round(T / DT); const w = { x: BACK, y: spin }; let n = 0; const far = this.by(1, 1, .55); /* on hard only the first part of the way is shown */ for (let i = 0; i < 22; i++) { for (const to = i / 21 * N * far; n < to; n++) fly(q, v, w); const k = i / 21, r = (.05 - k * .025) * (i % 2 ? 1 : .8); p.setXYZ(i * 2, q.x - r, q.y, q.z); p.setXYZ(i * 2 + 1, q.x + r, q.y, q.z) } p.needsUpdate = true
  }
  private *kick(to: THREE.Vector3, bend: number, power: number): Story {
    const s = this.s, B = s.ball, m = this.man, K = this.keeper, T = this.flight(power, bend), spin = -bend * 48, Z = Pitch.GOAL.z, goal0 = s.goals, wild = Math.max(0, power - .86) / .14; this.note = ''; let touch = '', frame = '', crossed: THREE.Vector3 | null = null, before = V()
    K.skill = Math.min(.97, this.by(.14, .26, .42) + this.scored * this.by(.04, .07, .07)); K.brace(); const at = to.clone(); at.x += rand(-.4, .4) * wild; at.y += rand(.3, 1) * wild // too much strength lifts the ball
    const hit = (e: { body: C.Body }) => { if (!s.frame.includes(e.body) || frame || s.goals > goal0) return; frame = e.body === s.frame[2] ? 'bar' : 'post'; s.puff(B.mesh.position.x, B.mesh.position.y, B.mesh.position.z, 10, ['#FBF6EA', '#F2D06B'], { speed: 1.6, up: .8, size: .035, life: .5 }); s.w.dir.jolt(.04) }; B.body.addEventListener('collide', hit)
    try {
      yield* m.go(-.05, 2.0, 'run'); m.face(Math.PI)
      const see = () => { const b = B.mesh.position; if (!crossed && b.z < Z) { crossed = before.clone().lerp(b, (before.z - Z) / (before.z - b.z || 1)) } before = b.clone(); if (B.held && !K.holds) return; if (!touch) { touch = K.meet(); if (touch) { this.spark(b.clone(), 12); this.sfx(touch === 'hold' ? 'caught' : 'save', { at: b }) } } if (K.holds) K.man.between(s.root, B.mesh.position) }
      const stop = s.every(see); this.later(stop)
      yield* m.act('kickball', [[.47, () => { B.kick(plan(B.mesh.position.clone(), at, T, spin), V(BACK, spin, 0)); K.strike(at.x, T); this.sfx('kick', { v: .55 + power * .45, k: 1.1 - power * .2 }); s.puff(0, .06, 1.2, 12, DUST, { speed: 1.1, up: .8, size: .06, g: -.2, grow: 1 }); s.w.dir.jolt(.015 + power * .02) }]], { speed: 1.5, fade: .12, rest: null })
      const late = s.t + 1.8; let calm = 0
      yield () => { const b = B.mesh.position; calm = !B.held && B.speed < .6 ? calm + DT : 0; return s.goals > goal0 || K.holds || b.z < Z - 1.3 || Math.abs(b.x) > 5 || calm > .25 || (!!touch && b.z > Z + 1.4) || (!!frame && b.z > Z + 1.2) || s.t > late }
      yield .12; const goal = s.goals > goal0, c = crossed as THREE.Vector3 | null, ring = goal && !touch && !!c && Math.hypot(c.x - this.hoop.x, c.y - this.hoop.y) < .34 * this.wide; this.kicks++
      if (ring) { this.score += 3; this.note = 'Through the ring! +3'; this.spark(this.hoop, 30) } else if (goal) { this.score++; this.note = frame ? 'In off the post! +1' : touch ? 'Past his hands! +1' : 'Goal! +1' } else this.note = K.holds ? 'Caught' : touch ? 'Saved' : frame === 'bar' ? 'Off the crossbar' : frame ? 'Off the post' : c && c.y > Pitch.GOAL.h ? 'Over the bar' : 'Wide'
      this.sfx(goal ? 'cheer' : 'ooh', { v: ring ? 1 : .75 }); if (ring) this.sfx('gold'); if (goal) this.scored++; m.feel('joy', goal ? 1 : 0); m.play(goal ? 'hooray' : 'sad', { loop: !goal, fade: .2 }); K.man.feel('joy', goal ? 0 : 1); for (const f of s.people) if ((f.name === 'kid' || f.name === 'maya') && !f.busy) f.interrupt(s.st, f.act(goal ? 'cheer' : 'clap', [], { speed: 1.2 }))
      this.tries = `${6 - this.kicks} ${this.kicks === 5 ? 'kick' : 'kicks'} left`; yield .9; stop()
      if (this.kicks >= 6) { const n = this.scored; this.note = `${n} of 6 went in. ${this.medal() ? 'You beat the goalkeeper' : 'The goalkeeper wins this time'}`; if (this.medal()) this.party(0, 2.4, -2); const won = this.medal(); K.man.root.rotation.z = 0; this.react(m); K.man.reach = null; if (won) { if (K.man.clip !== 'sad' && !/dive/.test(K.man.clip)) K.man.play('sad', { fade: .3 }) } else if (!/dive/.test(K.man.clip)) K.man.play('hooray', { loop: false }); this.finish(); return }
      // everybody walks back, and the ball comes back to its mark
      m.feel('joy', 0); const a = B.mesh.position.clone(); K.holds = false; B.hold(); yield* s.st.all(K.back(), (function* (): Story { yield* m.go(-.25, 2.5, 'walk'); m.face(Math.PI) })(), s.st.tween(.75, (k) => { const e = ease.inOut(k); B.mesh.position.lerpVectors(a, MARK, e); B.mesh.position.y += Math.sin(k * Math.PI) * .9; B.mesh.rotation.x -= .12 }))
      B.rest(0, 1.2); if (ring) this.place3(); this.busy = false
    } finally { B.body.removeEventListener('collide', hit) }
  }
}
