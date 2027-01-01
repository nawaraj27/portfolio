import * as C from 'cannon-es'
import * as THREE from 'three'
import { Ball, lob } from '../acts'
import { block, draw, DUST, glow, label, LIGHT, solid, tube, V } from '../Spot'
import { Pitch } from '../spots/nature'
import type { Someone } from '../Someone'
import { ease, pick, rand, type Story } from '../story'
import { Game } from './Game'
import type { World } from '../World'

/** The start speed that lands a spinning ball on a point: flown in advance with the same air, and corrected. */
function plan(from: THREE.Vector3, to: THREE.Vector3, T: number, spin: number) { const v = lob(from, to, T), dt = 1 / 60; for (let n = 0; n < 5; n++) { const p = from.clone(), q = v.clone(); let w = spin; for (let t = 0; t < T - 1e-6; t += dt) { const a = .0016 * 6 / .43; q.x += a * w * q.z * dt; q.z -= a * w * q.x * dt; q.y -= 9.8 * dt; q.multiplyScalar(Math.pow(1 - .12, dt)); w *= Math.pow(1 - .35, dt); p.addScaledVector(q, dt) } v.add(to.clone().sub(p).divideScalar(T)) } return v }

export class Penalty extends Game {
  frame = { place: 'pitch' as const, x: 0, y: 1.0, z: -2.6, turn: 0, up: .29, w: 6.4, h: 4.6 }; cross = true; private kicks = 0; private busy = false; private s: Pitch; private man!: Someone; private keeper!: Someone; private ring = new THREE.Group(); private hoop = V(); private arrow!: THREE.Mesh; private bend = 0
  constructor(w: World) { super(w, 'pitch'); this.s = this.spot as Pitch }
  setup() { this.man = this.cast('bikash', -.25, 2.5, Math.PI); this.keeper = this.cast('courier', 0, Pitch.GOAL.z + .35, 0); this.s.ball.rest(0, 1.2); this.keeper.play('sneak', { speed: .5 }); const t = solid(new THREE.TorusGeometry(.36, .05, 12, 36), '#F0B93A'); this.ring.add(t); this.keep(this.ring); this.place3(); this.aim.y = .1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(44 * 3), 3)); this.arrow = this.keep(new THREE.Mesh(g, glow(null, '#FFF3D6', { transparent: true, opacity: .75, side: THREE.DoubleSide, depthTest: false }))); g.setIndex(Array.from({ length: 21 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); this.arrow.frustumCulled = false; this.arrow.renderOrder = 5; this.tries = '6 kicks left'; this.later(() => { this.s.ball.onTree = null; this.s.ball.rest(0, 1.4) }) }
  private place3() { this.hoop.set(pick([-1, 1]) * rand(.9, 1.4), rand(.55, 1.1), Pitch.GOAL.z); this.ring.position.copy(this.hoop) }
  private target() { const p = this.w.plane(this.spot, this.from.x, this.from.y, Pitch.GOAL.z) ?? V(0, 1, Pitch.GOAL.z); p.x = THREE.MathUtils.clamp(p.x, -2.6, 2.6); p.y = THREE.MathUtils.clamp(p.y, .18, 2.1); return p }
  press() { this.from = { ...this.aim } }
  release() { if (this.busy || this.waiting || this.over) return; this.busy = true; this.run(this.kick(this.target(), this.bend)) }
  step() {
    if (!this.down) this.from = { ...this.aim }; this.bend = this.down ? THREE.MathUtils.clamp((this.aim.x - this.from.x) * 5, -1, 1) : 0; this.ring.rotation.y = Math.sin(this.spot.t * 1.6) * .35; this.arrow.visible = !this.busy && !this.over && !this.waiting; if (!this.arrow.visible) return
    const a = V(0, .13, 1.2), b = this.target(), p = this.arrow.geometry.attributes.position; for (let i = 0; i < 22; i++) { const k = i / 21, q = a.clone().lerp(b, k); q.y += Math.sin(k * Math.PI) * .5; q.x += Math.sin(k * Math.PI) * this.bend * 1.0; const w = (.05 - k * .025) * (i % 2 ? 1 : .8); p.setXYZ(i * 2, q.x - w, q.y, q.z); p.setXYZ(i * 2 + 1, q.x + w, q.y, q.z) } p.needsUpdate = true
  }
  private *kick(to: THREE.Vector3, bend: number): Story {
    const s = this.s, B = s.ball, m = this.man, q = this.keeper, T = .58 + Math.abs(bend) * .12, spin = -bend * 30, Z = Pitch.GOAL.z; q.look = () => s.out(B.mesh.position.x, B.mesh.position.y, B.mesh.position.z); let state = '', side = 0
    yield* m.go(-.14, 1.95, 'run'); m.face(Math.PI); const goal0 = s.goals
    yield* m.act('kickball', [[.47, () => { const a = B.mesh.position.clone(); B.kick(plan(a, to, T, spin), V(8, spin, 0)); s.puff(0, .06, 1.2, 12, DUST, { speed: 1.1, up: .8, size: .06, g: -.2, grow: 1 }); s.w.dir.jolt(.02)
      // the keeper reads the shot better with every goal, and a bent ball fools them
      const read = Math.random() < .42 + s.goals * 0 + this.score * .05 - Math.abs(bend) * .28, want = read ? to.x : to.x * pick([-1, -.3]); side = Math.abs(want) < .35 ? 0 : Math.sign(want); if (side) { q.face(0); q.play(side > 0 ? 'diveL' : 'diveR', { loop: false, speed: .95, fade: .07 }) } else q.play('catch', { loop: false, speed: 1.4, fade: .07 }); const x0 = q.x, go = THREE.MathUtils.clamp(want * .55, -.85, .85); this.run(s.st.tween(.45, (k) => { q.root.position.x = x0 + (go - x0) * ease.out(k) })) }]], { speed: 1.35, fade: .1 })
    const wait = s.t + 1.1; yield () => { const b = B.mesh.position; if (state) return true; if (!B.held && b.z < Z + .5 && b.z > Z - .1) { const reach = side ? Math.abs(b.x - (q.x + side * .62)) < .62 && b.y < 1.15 : Math.abs(b.x - q.x) < .42 && b.y < 1.5; if (reach && s.goals === goal0) { state = 'save'; const v = B.body.velocity; v.set(v.x * .3 + rand(-1, 1), 2.4, 3.2); this.spark(b.clone(), 10) } } return s.t > wait }
    const scored = s.goals > goal0, ring = scored && Math.hypot(to.x - this.hoop.x, to.y - this.hoop.y) < .36; this.kicks++; if (ring) { this.score += 3; this.note = 'Through the ring! +3'; this.spark(this.hoop, 30) } else if (scored) { this.score++; this.note = 'Goal! +1' } else this.note = state === 'save' ? 'Saved' : 'Wide'
    m.feel('joy', scored ? 1 : 0); m.play(scored ? 'cheer' : 'think', { loop: false }); q.feel('joy', scored ? 0 : 1); yield 1.1; this.tries = `${6 - this.kicks} kicks left`; if (this.kicks >= 6) { if (this.score > 5) this.party(0, 2.4, -2); this.finish(); return }
    B.rest(0, 1.2); if (ring) this.place3(); q.play('sneak', { speed: .5 }); q.root.position.x = 0; q.face(0); m.calm(); m.place(-.25, 2.5, Math.PI); m.play('idle'); this.busy = false
  }
}

const POSTS: [number, number, number][] = [[0, 1.9, 2], [-1.6, 1.9, 2], [1.9, 1.6, 2], [-2.6, 2.9, 3], [.4, 3.4, 3], [2.8, 2.9, 3]]
export class Hoops extends Game {
  frame = { place: 'education' as const, x: 0, y: 1.55, z: .2, turn: .30, up: .14, w: 8, h: 4.9 }; private man!: Someone; private ball!: Ball; private v = 0; private busy = true; private at = 0; private zone = .5; private net!: THREE.Group; private H = V(0, 2.25, -1.75); private streak = 0
  constructor(w: World) { super(w, 'education') }
  setup() {
    this.away('grad', 'sita', 'bikash', 'maya'); this.man = this.cast('builder', 0, 1.9, Math.PI); this.left = 45; const s = this.spot, H = this.H, g = new THREE.Group(), dot = draw(256, 170, (x) => { x.fillStyle = '#FBF3E2'; x.fillRect(0, 0, 256, 170); x.strokeStyle = '#C9502E'; x.lineWidth = 10; x.strokeRect(6, 6, 244, 158); x.strokeRect(88, 62, 80, 64) }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .86), glow(dot)); f.position.set(0, .34, -.35); g.add(solid(block(1.36, .92, .06), '#7A4A2C', 0, .34, -.4), f, solid(tube(.06, 2.9, .08, 12), '#5E8B86', 0, -.85, -.62), solid(block(.3, .1, .3), '#5E8B86', 0, .05, -.5)); this.keep(g, H.x, H.y, H.z)
    this.net = new THREE.Group(); this.net.add(solid(new THREE.TorusGeometry(.3, .022, 10, 36).rotateX(Math.PI / 2), '#D9512C')); const n = new THREE.Mesh(new THREE.CylinderGeometry(.3, .17, .42, 14, 4, true).translate(0, -.22, 0), new THREE.MeshBasicMaterial({ color: '#FFF9EE', wireframe: true, transparent: true, opacity: .75 })); this.net.add(n); g.add(this.net); const walls: C.Body[] = [s.phys.wall(new C.Box(new C.Vec3(.66, .44, .04)), [H.x, H.y + .34, H.z - .38])]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; walls.push(s.phys.wall(new C.Sphere(.022), [H.x + Math.cos(a) * .3, H.y, H.z + Math.sin(a) * .3])) } this.later(() => walls.forEach((b) => s.phys.world.removeBody(b)))
    const skin = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 18), new THREE.MeshToonMaterial({ color: '#E07B3A' })); o.castShadow = true; skin.add(o); for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const l = new THREE.Mesh(new THREE.TorusGeometry(.151, .006, 5, 30), glow(null, '#3A2A22')); l.rotation.set(r[0], r[1], 0); skin.add(l) } this.ball = new Ball(s, skin, .15, .6, .68); this.later(() => { this.ball.hold(); skin.removeFromParent() }); this.ready()
  }
  private ready() { const [x, z] = POSTS[this.at], m = this.man; m.place(x, z, Math.atan2(this.H.x - x, this.H.z - z)); m.play('hold'); this.busy = false; this.v = 0; const d = Math.hypot(this.H.x - x, this.H.z - z); this.zone = THREE.MathUtils.clamp(.34 + (d - 3.3) * .17, .25, .82); this.bar = { v: 0, a: this.zone - .075, b: this.zone + .075 }; this.tries = POSTS[this.at][2] === 3 ? 'Worth 3' : 'Worth 2' }
  release() { if (this.busy || this.waiting || this.over || this.v < .06) return; this.busy = true; this.run(this.throw(this.v - this.zone)) }
  step(dt: number) { if (this.down && !this.busy && !this.waiting) this.v = (this.v + dt * .62) % 1.05; if (this.bar) this.bar.v = this.v; if (!this.busy) { this.man.between(this.spot.root, this.ball.mesh.position); this.ball.mesh.position.y += .04 } const k = this.net.userData; k.a = (k.a ?? 0) * Math.exp(-dt * 4); this.net.scale.set(1 - k.a * .15, 1 + k.a * .5 * Math.sin(this.t * 20), 1 - k.a * .15) }
  private *throw(off: number): Story {
    const m = this.man, B = this.ball, H = this.H, worth = POSTS[this.at][2]; let hold = true; const carry = this.spot.st.start((function* (g: Hoops): Story { for (;;) { if (hold) { m.between(g.spot.root, B.mesh.position); B.mesh.position.y += .06 } yield 0 } })(this)); m.look = this.spot.out(H.x, H.y, H.z)
    yield* m.act('shoot', [[.5, () => { hold = false; const a = B.mesh.position, err = Math.abs(off) < .075 ? off * .35 : off, d = V(H.x - a.x, 0, H.z - a.z), far = d.length(), T = .82 + far * .07, v = lob(a.clone(), V(H.x, H.y + .05, H.z), T); v.multiplyScalar(1 + .06 * T); const k = 1 + err * .9; v.x *= k; v.z *= k; v.y *= 1 + err * .35; B.kick(v, V(-6, 0, 0)) }]], { speed: 1.5, rest: null }); carry(); let inside = false, last = B.mesh.position.y; const until = this.spot.t + 1.7
    yield () => { const b = B.mesh.position; if (!inside && last > H.y && b.y <= H.y && Math.hypot(b.x - H.x, b.z - H.z) < .27) inside = true; last = b.y; return inside || this.spot.t > until }
    if (inside) { this.streak++; const bonus = this.streak >= 3 ? 1 : 0; this.score += worth + bonus; this.note = bonus ? `${this.streak} in a row! +${worth + 1}` : `+${worth}`; this.net.userData.a = 1; this.spark(H.clone(), 16); m.feel('joy', 1); m.play('jump', { loop: false, speed: 1.4 }); this.at = (this.at + 1 + Math.floor(rand(0, POSTS.length - 1))) % POSTS.length } else { this.streak = 0; m.feel('joy', 0); this.note = off < 0 ? 'Too short' : 'Too far' } yield .5; B.hold(); m.calm(); if (!this.over) this.ready()
  }
  finish() { super.finish(); this.man.play('cheer', { loop: false }); this.party(0, 2.4, 1); this.bar = null }
}
void LIGHT; void label
