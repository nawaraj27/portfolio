import * as C from 'cannon-es'
import * as THREE from 'three'
import { Ball, lob } from '../acts'
import { block, draw, glow, solid, tube, V } from '../Spot'
import type { Someone } from '../Someone'
import { rand, type Story } from '../story'
import { Game } from './Game'
import type { World } from '../World'

const POSTS: [number, number, number][] = [[0, 1.9, 2], [-1.6, 1.9, 2], [1.9, 1.6, 2], [-2.6, 2.9, 3], [.4, 3.4, 3], [2.8, 2.9, 3]]
/** The yard: a shooter, and a friend under the hoop who picks up every ball and passes it back. */
export class Hoops extends Game {
  frame = { place: 'education' as const, x: 0, y: 1.4, z: .2, turn: .30, up: .14, w: 8, h: 5.3 }; private man!: Someone; private mate!: Someone; private ball!: Ball; private v = 0; private sweep = 0; private air = false; private walls: C.Body[] = []; private busy = true; private at = 0; private zone = .5; private net!: THREE.Group; private H = V(0, 2.25, -1.75); private streak = 0; private made = 0; private thrown = 0; /** Every fifth ball is golden and counts double. */ private gold = false; private skin = new THREE.MeshToonMaterial({ color: '#E07B3A' })
  constructor(w: World) { super(w, 'education') }
  setup() {
    this.away('grad', 'bikash', 'maya'); this.man = this.cast('builder', 0, 1.9, Math.PI); this.mate = this.cast('sita', 1.3, -1.1, -.5); this.left = this.by(50, 45, 45); const s = this.spot, H = this.H, g = new THREE.Group(), dot = draw(256, 170, (x) => { x.fillStyle = '#FBF3E2'; x.fillRect(0, 0, 256, 170); x.strokeStyle = '#C9502E'; x.lineWidth = 10; x.strokeRect(6, 6, 244, 158); x.strokeRect(88, 62, 80, 64) }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .86), glow(dot)); f.position.set(0, .34, -.35); g.add(solid(block(1.36, .92, .06), '#7A4A2C', 0, .34, -.4), f, solid(tube(.06, 2.9, .08, 12), '#5E8B86', 0, -.85, -.62), solid(block(.3, .1, .3), '#5E8B86', 0, .05, -.5)); this.keep(g, H.x, H.y, H.z)
    this.net = new THREE.Group(); this.net.add(solid(new THREE.TorusGeometry(.3, .022, 10, 36).rotateX(Math.PI / 2), '#D9512C')); const n = new THREE.Mesh(new THREE.CylinderGeometry(.3, .17, .42, 14, 4, true).translate(0, -.22, 0), new THREE.MeshBasicMaterial({ color: '#FFF9EE', wireframe: true, transparent: true, opacity: .75 })); this.net.add(n); g.add(this.net); const walls = this.walls = [s.phys.wall(new C.Box(new C.Vec3(.66, .44, .04)), [H.x, H.y + .34, H.z - .38])]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; walls.push(s.phys.wall(new C.Sphere(.022), [H.x + Math.cos(a) * .3, H.y, H.z + Math.sin(a) * .3])) } this.later(() => walls.forEach((b) => s.phys.world.removeBody(b)))
    const skin = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 18), this.skin); o.castShadow = true; skin.add(o); for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const l = new THREE.Mesh(new THREE.TorusGeometry(.151, .006, 5, 30), glow(null, '#3A2A22')); l.rotation.set(r[0], r[1], 0); skin.add(l) } this.ball = new Ball(s, skin, .15, .6, .68); this.later(() => { this.ball.hold(); skin.removeFromParent() }); this.hear(this.ball, (b) => b === walls[0] ? 'board' : walls.includes(b) ? 'rim' : 'bounce'); this.man.place(POSTS[0][0], POSTS[0][1], Math.PI)
    const ball = () => { const p = this.ball.mesh.position; return s.out(p.x, p.y, p.z) }; this.mate.look = ball; this.man.look = () => (this.busy ? ball() : s.out(H.x, H.y + .1, H.z)); this.man.onStep = () => this.sfx('step', { v: .3, at: this.man }); this.ready()
  }
  /** Half the width of the green part: every basket in a row makes it a little narrower. */
  private get ease() { return this.by(.105, .08, .058) - Math.min(this.by(.03, .032, .024), this.streak * .007) }
  private ready() { const [x, z] = POSTS[this.at], m = this.man; m.face(Math.atan2(this.H.x - x, this.H.z - z)); m.play('ball'); this.busy = false; this.sweep = this.v = 0; const d = Math.hypot(this.H.x - x, this.H.z - z); this.zone = THREE.MathUtils.clamp(.34 + (d - 3.3) * .17, .25, .82); this.bar = { v: 0, a: this.zone - this.ease, b: this.zone + this.ease }; this.gold = this.thrown % 5 === 4; this.skin.color.set(this.gold ? '#FFC02E' : '#E07B3A'); const n = POSTS[this.at][2]; this.tries = this.gold ? `Golden ball, worth ${n * 2}` : `Worth ${n}`; if (this.gold) { this.sfx('light', { v: .6, at: m }); this.spark(this.ball.mesh.position, 8) } }
  press() { this.sweep = 0 }
  cancel() { this.sweep = this.v = 0 }
  pending() { return this.air }
  release() { if (this.busy || !this.live || this.v < .06) { this.cancel(); return } this.busy = this.air = true; this.run(this.throw(this.v - this.zone)) }
  step(dt: number) {
    const narrow = innerWidth < innerHeight; this.frame.x += ((narrow ? this.man.x * .8 : 0) - this.frame.x) * Math.min(1, dt * 3); if (this.down && !this.busy && this.live) { this.sweep += dt * this.by(.5, .62, .8); const q = this.sweep % 2; this.v = q < 1 ? q : 2 - q } if (this.bar) { this.bar.v = this.v; if (this.busy) this.bar = null }
    if (!this.busy) { this.man.tilt.x = this.v * .22; this.man.between(this.spot.root, this.ball.mesh.position); this.ball.mesh.position.y += .04 } const k = this.net.userData; k.a = (k.a ?? 0) * Math.exp(-dt * 4); this.net.scale.set(1 - k.a * .15, 1 + k.a * .5 * Math.sin(this.spot.t * 20), 1 - k.a * .15)
  }
  /** The ball rests between somebody's hands until `stop` is called. */
  private carry(m: Someone) { const stop = this.spot.st.start((function* (g: Hoops): Story { for (;;) { m.between(g.spot.root, g.ball.mesh.position); g.ball.mesh.position.y += .05; yield 0 } })(this)); this.later(stop); return stop }
  private *throw(off: number): Story {
    const m = this.man, B = this.ball, H = this.H, gold = this.gold, worth = POSTS[this.at][2] * (gold ? 2 : 1); this.thrown++; let rim = false, board = false; this.note = ''; m.tilt.x = 0; const free = this.carry(m)
    const hit = (e: { body: C.Body }) => { const n = this.walls.indexOf(e.body); if (n === 0) { board = true; this.w.dir.jolt(.012) } else if (n > 0) { rim = true; this.net.userData.a = Math.max(this.net.userData.a ?? 0, .35) } }; B.body.addEventListener('collide', hit)
    try {
      yield* m.act('shoot', [[.5, () => { free(); this.sfx('throw', { at: m }); const a = B.mesh.position, err = Math.abs(off) < this.ease ? off * .35 : off, d = V(H.x - a.x, 0, H.z - a.z), far = d.length(), T = .82 + far * .07, v = lob(a.clone(), V(H.x, H.y + .05, H.z), T); v.multiplyScalar(1 + .06 * T); const k = 1 + err * .9; v.x *= k; v.z *= k; v.y *= 1 + err * .35; B.kick(v, V(-6, 0, 0)) }]], { speed: 1.6, rest: null })
      // a basket is a ball that came in from above and left through the net below
      let inside = false, scored = false, last = B.mesh.position.y; const until = this.spot.t + 2.6
      yield () => { const b = B.mesh.position, off2 = Math.hypot(b.x - H.x, b.z - H.z); if (last > H.y && b.y <= H.y) inside = off2 < .28; if (inside) { if (off2 > .36) inside = false; else if (b.y < H.y - .22) scored = true } last = b.y; return scored || (b.y < .9 && B.body.velocity.y < 0) || this.spot.t > until }
      if (scored) { this.streak++; this.made++; const bonus = this.streak >= 3 ? 1 : 0, how = bonus ? `${this.streak} in a row!` : board ? 'Off the board!' : rim ? 'In!' : 'Swish!'; this.score += worth + bonus; this.note = `${gold && !bonus ? 'Golden ball!' : how} +${worth + bonus}`; this.sfx('swish', { at: H }); if (gold) this.sfx('gold'); this.sfx(bonus ? 'row' : 'light', { v: .8 }); this.net.userData.a = 1; { const v = B.body.velocity; v.x *= .4; v.z *= .4; v.y *= .74; B.body.angularVelocity.scale(.5, B.body.angularVelocity) } /* the net holds it back */ this.spark(H.clone(), rim ? 12 : 20); m.feel('joy', 1); m.play('hooray', { loop: false, speed: 1.3, fade: .2 }); if (!this.mate.moving) this.mate.feel('joy', 1) } else { this.streak = 0; m.feel('joy', 0); m.play('sad', { fade: .3 }); this.sfx('miss', { v: .6 }); this.note = `${rim || board ? 'So close, a little' : Math.abs(off) < .2 ? 'A little' : 'Much'} too ${off < 0 ? 'soft' : 'hard'}` }
      this.air = false; if (this.over) return
      if (scored) this.at = this.next(); const [x, z] = POSTS[this.at]; yield* this.spot.st.all(this.fetch(x, z), (function* (g: Hoops): Story { yield scored ? .55 : .35; m.feel('joy', 0); yield* m.go(x, z, 'run'); m.faceTo(g.mate.x, g.mate.z) })(this)); this.ready()
    } finally { B.body.removeEventListener('collide', hit) }
  }
  /** Near places first; the far ones come with every fourth basket, and always on hard. */
  private next() { const far = this.level === 2 || (this.level === 1 ? this.made > 2 : this.made > 5), n = far ? POSTS.length : 3; return (this.at + 1 + Math.floor(rand(0, n - 1))) % n }
  /** The friend runs to the ball, takes it with both hands and throws it to the shooter, who catches it. */
  private *fetch(x: number, z: number): Story {
    const q = this.mate, B = this.ball, s = this.spot, m = this.man, b = B.mesh.position, t0 = s.t; while (b.y > .9 || Math.hypot(b.x - q.x, b.z - q.z) > .6) { const v = B.body.velocity, px = THREE.MathUtils.clamp(b.x + v.x * .25, -2.4, 2.4), pz = THREE.MathUtils.clamp(b.z + v.z * .25, -1.6, 2.2), d = Math.hypot(px - q.x, pz - q.z); if (d > .45) { const stop = s.st.start(q.go(px - (px - q.x) / d * .35, pz - (pz - q.z) / d * .35, 'run')); yield .12; stop() } else { q.faceTo(b.x, b.z); yield 0 } if (s.t - t0 > 1.3) break }
    // both hands go to the ball, then lift it
    q.stop(); q.faceTo(b.x, b.z); q.tilt.x = b.y < .5 ? .7 : .2; let k = 0; const at = V(); q.reach = { to: s.out(b.x, b.y, b.z), k: 0 }; yield* s.st.tween(.16, (e) => { k = e; if (q.reach) { s.out(b.x, b.y, b.z, q.reach.to); q.reach.k = e } }); void k; const a = b.clone(); B.hold(); q.reach = null; q.tilt.x = 0; q.feel('joy', 0); q.play('ball', { fade: .2 }); yield* s.st.tween(.2, (e) => { q.between(s.root, at); at.y += .05; b.lerpVectors(a, at, e) }); const free = this.carry(q); q.faceTo(x, z); yield .1
    q.play('shoot', { loop: false, speed: 2.1, from: .14, fade: .12 }); yield () => q.beat >= .5; free(); this.sfx('throw', { v: .6, at: q }); B.kick(lob(b.clone(), V(x, 1.0, z).lerp(V(q.x, 1.0, q.z), .1), .58), V(-4, 0, 0)); yield () => q.beat > .8; q.play('idle', { fade: .25 }); s.st.start(q.go(1.3, -1.1, 'run'))
    yield () => !m.moving; m.faceTo(q.x, q.z); const late = s.t + .9; m.play('ball', { fade: .15 }); m.reach = { to: s.out(b.x, b.y, b.z), k: 0 }; yield () => { s.out(b.x, b.y, b.z, m.reach!.to); const d = Math.hypot(b.x - m.x, b.z - m.z); m.reach!.k = THREE.MathUtils.clamp((1.5 - d) * 1.2, 0, 1); return d < .55 || s.t > late }; const c = b.clone(); B.hold(); this.sfx('caught', { v: .35, at: m }); m.reach = null; yield* s.st.tween(.14, (e) => { m.between(s.root, at); at.y += .05; b.lerpVectors(c, at, e) })
  }
  finish() { super.finish(); this.react(this.man, this.mate); if (this.medal()) this.party(0, 2.4, 1); this.bar = null; this.note = `${this.made} ${this.made === 1 ? 'basket' : 'baskets'}. ${this.medal() ? 'Good shooting!' : 'Time is up'}` }
}
