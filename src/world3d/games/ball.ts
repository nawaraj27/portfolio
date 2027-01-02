import * as C from 'cannon-es'
import * as THREE from 'three'
import { Ball, lob } from '../acts'
import { block, draw, glow, solid, tube, V } from '../Spot'
import type { Someone } from '../Someone'
import { rand, type Story } from '../story'
import { Game } from './Game'
import type { World } from '../World'

const POSTS: [number, number, number][] = [[0, 1.9, 2], [-1.6, 1.9, 2], [1.9, 1.6, 2], [-2.6, 2.9, 3], [.4, 3.4, 3], [2.8, 2.9, 3]]
export class Hoops extends Game {
  frame = { place: 'education' as const, x: 0, y: 1.55, z: .2, turn: .30, up: .14, w: 8, h: 4.9 }; private man!: Someone; private ball!: Ball; private v = 0; private sweep = 0; private air = false; private walls: C.Body[] = []; private busy = true; private at = 0; private zone = .5; private net!: THREE.Group; private H = V(0, 2.25, -1.75); private streak = 0
  constructor(w: World) { super(w, 'education') }
  setup() {
    this.away('grad', 'sita', 'bikash', 'maya'); this.man = this.cast('builder', 0, 1.9, Math.PI); this.left = 45; const s = this.spot, H = this.H, g = new THREE.Group(), dot = draw(256, 170, (x) => { x.fillStyle = '#FBF3E2'; x.fillRect(0, 0, 256, 170); x.strokeStyle = '#C9502E'; x.lineWidth = 10; x.strokeRect(6, 6, 244, 158); x.strokeRect(88, 62, 80, 64) }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .86), glow(dot)); f.position.set(0, .34, -.35); g.add(solid(block(1.36, .92, .06), '#7A4A2C', 0, .34, -.4), f, solid(tube(.06, 2.9, .08, 12), '#5E8B86', 0, -.85, -.62), solid(block(.3, .1, .3), '#5E8B86', 0, .05, -.5)); this.keep(g, H.x, H.y, H.z)
    this.net = new THREE.Group(); this.net.add(solid(new THREE.TorusGeometry(.3, .022, 10, 36).rotateX(Math.PI / 2), '#D9512C')); const n = new THREE.Mesh(new THREE.CylinderGeometry(.3, .17, .42, 14, 4, true).translate(0, -.22, 0), new THREE.MeshBasicMaterial({ color: '#FFF9EE', wireframe: true, transparent: true, opacity: .75 })); this.net.add(n); g.add(this.net); const walls = this.walls = [s.phys.wall(new C.Box(new C.Vec3(.66, .44, .04)), [H.x, H.y + .34, H.z - .38])]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; walls.push(s.phys.wall(new C.Sphere(.022), [H.x + Math.cos(a) * .3, H.y, H.z + Math.sin(a) * .3])) } this.later(() => walls.forEach((b) => s.phys.world.removeBody(b)))
    const skin = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 18), new THREE.MeshToonMaterial({ color: '#E07B3A' })); o.castShadow = true; skin.add(o); for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const l = new THREE.Mesh(new THREE.TorusGeometry(.151, .006, 5, 30), glow(null, '#3A2A22')); l.rotation.set(r[0], r[1], 0); skin.add(l) } this.ball = new Ball(s, skin, .15, .6, .68); this.later(() => { this.ball.hold(); skin.removeFromParent() }); this.man.place(POSTS[0][0], POSTS[0][1], Math.PI); this.ready()
  }
  /** Half the width of the green part: every basket in a row makes it a little narrower. */
  private get ease() { return .08 - Math.min(.032, this.streak * .007) }
  private ready() { const [x, z] = POSTS[this.at], m = this.man; m.face(Math.atan2(this.H.x - x, this.H.z - z)); m.play('hold'); this.busy = false; this.sweep = this.v = 0; const d = Math.hypot(this.H.x - x, this.H.z - z); this.zone = THREE.MathUtils.clamp(.34 + (d - 3.3) * .17, .25, .82); this.bar = { v: 0, a: this.zone - this.ease, b: this.zone + this.ease }; this.tries = POSTS[this.at][2] === 3 ? 'Worth 3' : 'Worth 2' }
  press() { this.sweep = 0 }
  cancel() { this.sweep = this.v = 0 }
  pending() { return this.air }
  release() { if (this.busy || !this.live || this.v < .06) { this.cancel(); return } this.busy = this.air = true; this.run(this.throw(this.v - this.zone)) }
  step(dt: number) { const narrow = innerWidth < innerHeight; this.frame.x += ((narrow ? this.man.x * .8 : 0) - this.frame.x) * Math.min(1, dt * 3); if (this.down && !this.busy && this.live) { this.sweep += dt * .62; const q = this.sweep % 2; this.v = q < 1 ? q : 2 - q } if (this.bar) this.bar.v = this.v; if (!this.busy) { this.man.between(this.spot.root, this.ball.mesh.position); this.ball.mesh.position.y += .04 } const k = this.net.userData; k.a = (k.a ?? 0) * Math.exp(-dt * 4); this.net.scale.set(1 - k.a * .15, 1 + k.a * .5 * Math.sin(this.spot.t * 20), 1 - k.a * .15) }
  private *throw(off: number): Story {
    const m = this.man, B = this.ball, H = this.H, me = this, worth = POSTS[this.at][2]; let hold = true, rim = false, board = false; this.note = ''; const carry = this.spot.st.start((function* (): Story { for (;;) { if (hold) { m.between(me.spot.root, B.mesh.position); B.mesh.position.y += .06 } yield 0 } })()); this.later(carry); m.look = this.spot.out(H.x, H.y, H.z)
    const hit = (e: { body: C.Body }) => { const n = this.walls.indexOf(e.body); if (n === 0) { board = true; this.w.dir.jolt(.012) } else if (n > 0) { rim = true; this.net.userData.a = Math.max(this.net.userData.a ?? 0, .35) } }; B.body.addEventListener('collide', hit)
    try {
      yield* m.act('shoot', [[.5, () => { hold = false; const a = B.mesh.position, err = Math.abs(off) < this.ease ? off * .35 : off, d = V(H.x - a.x, 0, H.z - a.z), far = d.length(), T = .82 + far * .07, v = lob(a.clone(), V(H.x, H.y + .05, H.z), T); v.multiplyScalar(1 + .06 * T); const k = 1 + err * .9; v.x *= k; v.z *= k; v.y *= 1 + err * .35; B.kick(v, V(-6, 0, 0)) }]], { speed: 1.5, rest: null }); carry()
      // a basket is a ball that came in from above and left through the net below
      let inside = false, scored = false, last = B.mesh.position.y; const until = this.spot.t + 2.6
      yield () => { const b = B.mesh.position, off2 = Math.hypot(b.x - H.x, b.z - H.z); if (last > H.y && b.y <= H.y) inside = off2 < .28; if (inside) { if (off2 > .36) inside = false; else if (b.y < H.y - .22) scored = true } last = b.y; return scored || (b.y < .9 && B.body.velocity.y < 0) || this.spot.t > until }
      if (scored) { this.streak++; const bonus = this.streak >= 3 ? 1 : 0, how = bonus ? `${this.streak} in a row!` : board ? 'Off the board!' : rim ? 'In!' : 'Swish!'; this.score += worth + bonus; this.note = `${how} +${worth + bonus}`; this.net.userData.a = 1; B.body.velocity.x *= .4; B.body.velocity.z *= .4; this.spark(H.clone(), rim ? 12 : 20); m.feel('joy', 1); m.play('jump', { loop: false, speed: 1.4 }) } else { this.streak = 0; m.feel('joy', 0); m.play('think', { speed: 1.4 }); this.note = `${rim || board ? 'So close, a little' : Math.abs(off) < .2 ? 'A little' : 'Much'} too ${off < 0 ? 'soft' : 'hard'}` }
      this.air = false; yield scored ? .5 : .55; m.calm(); if (this.over) return
      // the ball comes back while the player runs to the next place
      if (scored) this.at = (this.at + 1 + Math.floor(rand(0, POSTS.length - 1))) % POSTS.length; const a = B.mesh.position.clone(), h = V(); B.hold(); const [x, z] = POSTS[this.at]; let there = false
      yield* this.spot.st.all((function* (): Story { yield* m.go(x, z, 'run'); there = true })(), (function* (): Story { let t = 0; for (;;) { t += me.spot.st.dt; const k = Math.min(1, t / .55), e = k * k * (3 - 2 * k); m.between(me.spot.root, h); B.mesh.position.lerpVectors(a, h, e); B.mesh.position.y += Math.sin(k * Math.PI) * .7 + .04 * k; if (k === 1 && there) return; yield 0 } })()); this.ready()
    } finally { B.body.removeEventListener('collide', hit) }
  }
  finish() { super.finish(); this.man.calm(); this.man.feel('joy', 1); this.man.play('cheer', { loop: false }); this.party(0, 2.4, 1); this.bar = null; this.note = this.score ? 'Time is up. Good shooting!' : 'Time is up' }
}
