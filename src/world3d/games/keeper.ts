import * as THREE from 'three'
import type { Ball } from '../acts'
import type { Someone } from '../Someone'
import { DUST, type Spot, V } from '../Spot'
import { rand, type Story } from '../story'

const clamp = THREE.MathUtils.clamp, LIMBS: [string, string, number][] = [['hips', 'head', .19], ['upperChest', 'handL', .09], ['upperChest', 'handR', .09], ['hips', 'footL', .1], ['hips', 'footR', .1], ['handL', 'handL', .11], ['handR', 'handR', .11]], line = new THREE.Line3(), near = V()

/** A goalkeeper who works with what he can see: the ball, its speed, and where it seems to be going. He needs a moment to react, moves only as fast as a person can,
    and stops the ball with his real hands and body. Spin is something he notices late, so a bent ball can beat him. */
export class Keeper {
  /** Where he expects the ball to cross his line. */
  sees = V(); touched = 0; holds = false; state: 'watch' | 'set' | 'dive' | 'stand' | 'down' = 'watch'; private t = 0; private react = .2; private side = 0; private roll = 0; private vy = 0; private error = V(); private lean = 0; private sway = rand(0, 6); private memory: number[] = []; private arms = 0; private seen = V(); private home: number
  constructor(private s: Spot, public man: Someone, private ball: Ball, private Z: number, public skill = .5, /** 0 easy to 2 hard. */ private level = 1) { this.home = Z }
  /** Back on his line, light on his feet. */
  ready() { const m = this.man; this.state = 'watch'; this.holds = false; this.arms = this.touched = this.roll = this.vy = this.lean = 0; m.reach = null; m.y = 0; m.root.rotation.z = 0; m.face(0); m.empty(); m.look = () => { const b = this.ball.mesh.position; return this.s.out(b.x, b.y, b.z) }; m.play('guard', { fade: .25 }) }
  /** The run-up: now and then he leans early towards the corner this visitor likes best. */
  brace() { this.state = 'set'; this.Z = this.home + [0, .1, .18][this.level]; const n = this.memory.length, habit = n ? this.memory.reduce((a, b) => a + b, 0) / n : 0; this.lean = Math.random() < .28 + this.skill * .2 ? (Math.abs(habit) > .3 ? Math.sign(habit) : Math.random() < .5 ? -1 : 1) * .22 : 0 }
  /** The ball has just left the foot. The harder the shot, the less exactly he can judge it. */
  strike(goalX: number, flight: number) { this.t = 0; this.side = 0; this.react = rand(.28, .4) - this.skill * .09 + [.045, .03, .015][this.level]; const e = (.9 - this.skill * .35) * [1.2, 1.1, 1][this.level] * clamp(1.15 - (flight - .5) * 3, .25, 1.15); this.error.set(rand(-e, e), rand(-e, e) * .5, 0); this.memory.push(Math.sign(goalX) * Math.min(1, Math.abs(goalX))); if (this.memory.length > 4) this.memory.shift() }
  /** A straight look ahead, with gravity but without spin: what a person would expect from this ball now. He changes his mind only gradually, so a bent ball runs away from him. */
  private expect(dt: number) { const b = this.ball.body, p = b.position, v = b.velocity, T = v.z < -.5 ? (this.Z - p.z) / v.z : -1; if (T > 0) { const doubt = clamp(1 - this.t * .85, 0, 1); near.set(clamp(p.x + v.x * T + this.error.x * doubt, -2.6, 2.6), Math.max(.1, p.y + v.y * T - 4.9 * T * T + this.error.y * doubt), this.Z); if (this.t <= dt * 1.5) this.sees.copy(near); else this.sees.lerp(near, 1 - Math.exp(-dt * 3.5)) } return T }
  step(dt: number) {
    const m = this.man, p = m.root.position
    if (this.state === 'watch' || this.state === 'set') { this.sway += dt; const want = this.state === 'set' ? this.lean : Math.sin(this.sway * 1.5) * .2; const go = clamp((want - p.x) * 5, -1, 1); p.x += go * dt; p.z += clamp(this.Z - p.z, -.5 * dt, .5 * dt); /* a step towards the ball makes the goal behind him smaller */ this.shuffle(go); if (!this.ball.held) { this.t += dt; const T = this.expect(dt); if (this.t >= this.react && T > 0) this.commit() } return }
    if (this.state === 'down') { this.arms = Math.max(0, this.arms - dt * (this.holds ? 0 : 2.5)); this.hold(); this.vy -= 9.8 * dt; m.y = Math.max(0, m.y + this.vy * dt); this.roll += ((this.side ? .44 : 0) - this.roll) * Math.min(1, dt * 7); m.root.rotation.z = -this.side * this.roll; return }
    this.t += dt; const T = this.expect(dt); this.arms = Math.min(1, this.arms + dt * 4); this.hold(); const dive = this.state === 'dive', h = this.s.in(m.at(dive ? (this.side > 0 ? 'handL' : 'handR') : 'handL')), ex = this.sees.x - (dive ? h.x : p.x), ey = this.sees.y - h.y
    if (T <= 0 || this.touched) { this.state = 'down'; this.vy = Math.min(this.vy, .4); if (this.side) this.s.st.start(this.land()); return }
    // the last part of the way: feet push, the body tips or lifts, each within human speed
    const fast = [.92, .97, 1][this.level], run = clamp(ex * 7, dive ? -.8 : -1.9, dive ? .8 : 1.9) * fast; if (!dive) this.shuffle(run); p.x = clamp(p.x + run * dt * (dive && ex * this.side < 0 ? .5 : 1), -.85, .85); const up = clamp(ey * 7, -2.4, dive ? 1.3 : 2.2); this.vy = up; m.y = clamp(m.y + up * dt, 0, dive ? .42 : .5); if (dive) { this.roll = clamp(this.roll - clamp(ey * 5, -2.2, 1.4) * dt, -.3, .5); m.root.rotation.z = -this.side * this.roll }
  }
  /** His feet go where he goes: small steps to the side, never a glide. */
  private shuffle(v: number) { const m = this.man, a = Math.abs(v); if (a < (m.clip.startsWith('side') ? .18 : .32)) m.play('guard', { fade: .14 }); else m.play(v > 0 ? 'sideL' : 'sideR', { fade: .09, speed: clamp(a / .9, .5, 2.2) }) }
  /** Both arms follow the ball as he sees it. */
  private hold() { const b = this.ball.mesh.position; if (!this.touched) this.seen.set(b.x, b.y, Math.max(b.z, this.Z + .1)).lerp(V(this.sees.x, this.sees.y, this.Z + .1), .85); this.man.reach = this.arms > 0 ? { to: this.s.out(this.seen.x, this.seen.y, this.seen.z), k: this.arms * .95 } : null }
  private commit() { const m = this.man, dx = this.sees.x - m.x; m.face(0); const T = (this.Z - this.ball.body.position.z) / Math.min(-.5, this.ball.body.velocity.z); if (Math.abs(dx) < .42 + clamp(T - .2, 0, .5) * 1.5) /* near, or slow enough to step across */ { this.state = 'stand'; this.shuffle(dx * 4) } else { this.state = 'dive'; this.side = Math.sign(dx); m.play(this.side > 0 ? 'diveL' : 'diveR', { loop: false, speed: .68 + this.skill * .2, fade: .06 }); this.s.puff(m.x, .05, this.Z, 6, DUST, { speed: .9, up: .5, size: .05, g: -.2, grow: 1 }) } }
  private *land(): Story { yield () => this.man.y <= .02; this.s.puff(this.man.x + this.side * 1.1, .06, this.Z + .1, 14, DUST, { speed: 1.2, up: .5, size: .06, g: -.2, grow: 1.3, spread: .7 }) }
  /** Hands, arms, body and legs against the ball, in this very step. Returns how he touched it. */
  meet(): '' | 'hold' | 'push' {
    const b = this.ball.body, p = this.ball.mesh.position; if (this.ball.held || this.touched || Math.abs(p.z - this.man.z) > 1) return ''; let best = 1, n = V(), hand = false; const v = V(b.velocity.x, b.velocity.y, b.velocity.z); if (v.z > -.5) return ''
    for (const [a, c, r] of LIMBS) { line.set(this.s.in(this.man.at(a).clone()), this.s.in(this.man.at(c).clone())); line.closestPointToPoint(p, true, near); const d = near.distanceTo(p) - r - this.ball.r; if (d < 0 && d < best) { best = d; n = p.clone().sub(near); n.z += .03; n.normalize(); hand = a.startsWith('hand') } } if (best === 1) return ''
    this.touched = 1; const speed = v.length(); if (hand && speed < 9.2 && this.state === 'stand') { this.holds = true; this.ball.hold(); return 'hold' }
    // a push: the part of the speed that runs into him is turned round, the rest goes on, so that a fingertip only changes the way
    const into = v.dot(n); if (into < 0) v.addScaledVector(n, -into * 1.42); v.multiplyScalar(.72); v.y += .8; if (v.z < 0 && (n.z > .35 || best < -.07 || this.state === 'stand')) v.z = rand(.6, 1.8); b.velocity.set(v.x, v.y, v.z); b.angularVelocity.set(rand(-8, 8), rand(-5, 5), rand(-8, 8)); return 'push'
  }
  /** Gets up, unhurried, and returns to the middle of his line. */
  *back(): Story { const m = this.man; this.holds = false; if (this.side) { const r = m.root.rotation.z, s = this.s.st; s.start(s.tween(.35, (k) => { m.root.rotation.z = r * (1 - k) })); yield* m.act('getup', [], { speed: 2.3, from: .12, fade: .22 }) } m.root.rotation.z = 0; m.y = 0; this.side = 0; this.Z = this.home; yield* m.go(0, this.Z, 'walk'); this.ready() }
}
