import * as C from 'cannon-es'
import * as THREE from 'three'
import { AIR, toon } from './look'
import type { LiveTree } from './land'
import { axe, ball as football, log, lantern } from './props'
import type { Someone } from './Someone'
import { DUST, freeze, LIGHT, solid, tube, V, WATER, WOOD, type Spot } from './Spot'
import { ease, rand, type Story } from './story'

const G = 9.8
/** The push that lands a thing at a point after t seconds. */
export const lob = (from: THREE.Vector3, to: THREE.Vector3, t: number) => { const v = to.clone().sub(from).divideScalar(t); v.y += .5 * G * t; return v }

/** A ball with weight, spin and a curved flight. It bumps into trees, posts, walls and people, and each of them answers. */
export class Ball {
  mesh: THREE.Object3D; body: C.Body; r: number; held = true; free = 0; trees: LiveTree[] = []; onPerson: ((p: Someone, speed: number) => void) | null = null; onTree: (() => void) | null = null; private cool = 0; private mark = V()
  constructor(private s: Spot, mesh: THREE.Object3D = football(), r = .13, mass = .43, bounce = .62) {
    this.mesh = mesh; this.r = r; s.root.add(mesh); const m = new C.Material(); this.body = new C.Body({ mass, shape: new C.Sphere(r), material: m, linearDamping: .12, angularDamping: .35 }); s.phys.world.addContactMaterial(new C.ContactMaterial(m, s.phys.world.defaultMaterial, { restitution: bounce, friction: .45 })); s.every((dt) => this.step(dt)); this.rest(0, 0)
  }
  /** Lies still on the ground. */
  rest(x: number, z: number, y = this.r) { this.hold(); this.mesh.position.set(x, y, z) }
  hold() { if (!this.held || !this.body.world) { this.held = true } if (this.body.world) this.s.phys.world.removeBody(this.body) }
  kick(v: THREE.Vector3, spin = V()) { const b = this.body, p = this.mesh.position; this.hold(); this.held = false; this.free = 0; this.cool = .12; b.position.set(p.x, Math.max(p.y, this.r + .01), p.z); b.velocity.set(v.x, v.y, v.z); b.angularVelocity.set(spin.x, spin.y, spin.z); this.s.phys.world.addBody(b); b.wakeUp() }
  get speed() { return this.held ? 0 : this.body.velocity.length() }
  private step(dt: number) {
    if (this.held) return; const b = this.body, v = b.velocity, w = b.angularVelocity, p = this.mesh.position; this.free += dt; this.cool -= dt
    const k = .0016 * b.mass / .43; b.applyForce(new C.Vec3(k * (w.y * v.z - w.z * v.y) * 6, k * (w.z * v.x - w.x * v.z) * 6, k * (w.x * v.y - w.y * v.x) * 6)) // the air bends a spinning ball
    if (!this.s.phys.moved) { this.s.phys.world.step(dt); this.s.phys.moved = true } p.set(b.position.x, b.position.y, b.position.z); this.mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); const sp = v.length()
    if (sp > 1 && p.distanceTo(this.mark) > .5) { this.mark.copy(p); if (p.y < .6) { this.s.push(p.x, p.z, .6, Math.min(1, sp / 7)); this.s.loud(p.x, p.z, 2.5) } }
    for (const t of this.trees) { const g = t.group.position, k2 = t.group.scale.x, top = V(g.x, 2.5 * k2, g.z); if (sp > 2 && p.distanceTo(top) < 1.15 * k2 && this.cool < 0) { this.cool = .5; this.shake(t, Math.min(1.6, sp / 7)); b.velocity.scale(.45, b.velocity); b.velocity.x += rand(-1, 1); this.onTree?.() } else { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < .2 * k2 + this.r && p.y < 2 && sp > .8 && this.cool < 0) { this.cool = .25; const nx = (p.x - g.x) / d, nz = (p.z - g.z) / d, q = v.x * nx + v.z * nz; if (q < 0) { v.x -= 1.6 * q * nx; v.z -= 1.6 * q * nz } this.shake(t, Math.min(1.3, sp / 8)); this.onTree?.() } } }
    if (this.onPerson && sp > 2.6 && this.cool < 0) for (const q of this.s.people) { const dy = Math.max(0, .25 - p.y, p.y - 1.5 * q.size), d = Math.hypot(p.x - q.x, p.z - q.z, dy); if (d < .30 + this.r) { this.cool = .8; const nx = (p.x - q.x) / (d + .01), nz = (p.z - q.z) / (d + .01); this.onPerson(q, sp); b.velocity.set(nx * 2.2 + v.x * -.1, 3, nz * 2.2 + v.z * -.1); break } }
  }
  /** Branches shake, leaves come down. */
  shake(t: LiveTree, power: number) { shakeTree(this.s, t, power) }
}
export function shakeTree(s: Spot, t: LiveTree, power: number) { const g = t.group.position, k = t.group.scale.x; t.hit(power); for (let i = 0; i < 3; i++) s.puff(g.x + rand(-.6, .6) * k, (2.1 + rand(0, .9)) * k, g.z + rand(-.5, .5) * k, 9 * power, [t.leaves, '#D9964A', '#C9C36B'], { speed: .9, up: .6, size: .055, life: 2.2, g: 1.3, spread: .9 }); s.push(g.x, g.z, 1.6, .7); s.loud(g.x, g.z, 6) }

/** They fall, see stars, get up and shake it off. */
export function* tumble(s: Spot, p: Someone): Story { p.feel('browUp', 1); yield* p.act('hit', [], { speed: 1.5, fade: .06, rest: null }); yield* p.act('fallA', [[.7, () => s.puff(p.x, .08, p.z, 16, DUST, { speed: 1.3, up: .6, size: .065, g: -.2, grow: 1.4, spread: .6 })]], { fade: .08, rest: null }); yield* stars(s, p, 1.1); yield* p.act('getup', [], { speed: 1.9, fade: .2 }); p.feel('browUp', 0) }
const STAR = new THREE.OctahedronGeometry(.045, 0), YELLOW = new THREE.MeshBasicMaterial({ color: '#FFC957' })
export function* stars(s: Spot, p: Someone, d: number): Story { const set = [0, 1, 2, 3].map(() => s.add(new THREE.Mesh(STAR, YELLOW))), h = s.in(p.at('head')); try { yield* s.st.tween(d, (k) => set.forEach((m, i) => { const a = k * 9 + i * 1.571; m.position.set(h.x + Math.cos(a) * .3, h.y + .28, h.z + Math.sin(a) * .22); m.rotation.y = a; m.scale.setScalar(Math.min(1, k * 8, (1 - k) * 8)) })) } finally { set.forEach((m) => m.removeFromParent()) } }

/** Cutting a tree down: run up, several two-handed blows that each bite, the fall, and the wood carried off. */
export function* chopDown(s: Spot, p: Someone, t: LiveTree, home: [number, number], onDown: () => void = () => {}): Story {
  const g = t.group.position, k = t.group.scale.x, a = bigAxe(), L = log(); const reach = [.39, 1.17], ang = Math.atan2(home[0] - g.x, home[1] - g.z), face = ang + Math.PI, sx = g.x - (Math.sin(face) * reach[1] + Math.cos(face) * reach[0]) * p.size, sz = g.z - (Math.cos(face) * reach[1] - Math.sin(face) * reach[0]) * p.size
  try {
    yield* p.go(sx, sz, 'run'); p.face(face); p.feel('browUp', 1); yield .35; p.give(a); p.bones.handR.add(a); p.fistTo = { L: 1, R: 1 }; s.puff(p.x, 1.1, p.z, 7, LIGHT, { speed: .7, up: .8, size: .035, life: .5, g: 0 }); yield .25; p.feel('browUp', 0)
    for (let i = 0; i < 4; i++) yield* p.act('Chop', [[.50, () => { const h = s.in(a.localToWorld(V(0, .6, .1))); s.puff(h.x, h.y, h.z, 15, WOOD, { speed: 1.8, up: 2.6, size: .04, life: 1.1, dir: V(Math.sin(ang) * 1.2, 0, Math.cos(ang) * 1.2) }); t.hit(.45 + i * .18); s.puff(g.x, 2.4 * k, g.z, 7, [t.leaves, '#D9964A'], { speed: .7, up: .3, size: .05, life: 2, g: 1.3, spread: 1.3 }); s.loud(g.x, g.z, 5); s.w.dir.jolt(.02) }]], { speed: 1.25, fade: .1, rest: i < 3 ? null : 'idle' })
    a.removeFromParent(); p.empty(); p.feel('browUp', 1); p.look = s.out(g.x, 2.5, g.z); const fall = Math.cos(ang) > 0 ? ang + 1.9 : ang - 1.9, ax = V(Math.cos(fall), 0, -Math.sin(fall)), crash = [1.55, 1.8]
    yield* s.st.tween(1.15, (q) => t.top.quaternion.setFromAxisAngle(ax, 1.50 * q ** 3)); t.hit(1.5); const fx = Math.sin(fall), fz = Math.cos(fall); for (const d of crash) s.puff(g.x + fx * d * k, .15, g.z + fz * d * k, 20, DUST, { speed: 2.3, up: .8, size: .08, life: 1.1, g: -.3, grow: 1.6, spread: 1.4 }); s.puff(g.x + fx * 2.4, .6, g.z + fz * 2.4, 34, [t.leaves, '#D9964A', '#C9C36B'], { speed: 2.4, up: 2.2, size: .06, life: 2, g: 3, spread: 1.5 }); s.push(g.x + fx * 2.2, g.z + fz * 2.2, 2.4, 1); s.loud(g.x, g.z, 12); s.w.dir.jolt(.11); onDown()
    yield* s.st.tween(.3, (q) => t.top.quaternion.setFromAxisAngle(ax, 1.5 - Math.sin(q * Math.PI) * .06)); p.feel('browUp', 0); p.feel('joy', 1); p.look = null; yield* p.act('cheer', [], { speed: 1.3 })
    const lx = g.x + fx * .9, lz = g.z + fz * .9; yield* s.st.tween(.35, (q) => t.top.scale.setScalar(1 - q * .999)); s.puff(lx, .3, lz, 18, DUST, { speed: 1, up: .8, size: .07, g: -.2, grow: 1, spread: 1.2 }); s.add(L, lx, .09, lz); L.rotation.set(Math.PI / 2, 0, fall); L.scale.setScalar(1.25)
    yield* p.go(lx + Math.sin(ang) * .5, lz + Math.cos(ang) * .5, 'walk'); p.faceTo(lx, lz); yield* p.act('pickup', [[.5, () => { p.bones.upperChest ? p.bones.upperChest.add(L) : p.bones.chest.add(L); L.position.set(-.17, .19, .02); L.rotation.set(1.35, 0, .2); L.scale.setScalar(1.1) }]], { speed: 1.4 })
    yield* p.go(home[0], home[1], 'walk')
  } finally { a.removeFromParent(); L.removeFromParent(); p.empty(); t.top.quaternion.identity(); t.top.scale.setScalar(.001); s.st.start(grow(s, t)) }
}
function* grow(s: Spot, t: LiveTree): Story { yield 1.5; yield* s.st.tween(2.2, (q) => t.top.scale.setScalar(Math.max(.001, ease.back(q)))); }
/** An axe long enough for two hands. */
export function bigAxe() { const a = new THREE.Group(), h = solid(new THREE.CylinderGeometry(.11, .11, .04, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), '#D5CDBF', 0, .6, .05); a.add(solid(tube(.018, .98, .022, 8), '#9A6A40', 0, .17), solid(new THREE.BoxGeometry(.06, .1, .11), '#5A5048', 0, .6), h); void axe; return a }

/** Strings of small flags that flutter, as on every pass in Nepal. */
export function flags(a: THREE.Vector3, b: THREE.Vector3, n = 14, drop = .8) {
  const g = new THREE.Group(), pts = Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).add(V(0, -Math.sin(i / n * Math.PI) * drop))), rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, .008, 4), toon({ color: new THREE.Color('#6B4A38') })), m = toon({ color: new THREE.Color('#fff') }, { double: true, rim: 0, soft: true }), base = m.onBeforeCompile; m.customProgramCacheKey = () => 'flag'
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.uTime = AIR.uTime; s.uniforms.uGust = AIR.uGust; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uTime, uGust;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n float hang = -position.y * 3.4; float fp = instanceMatrix[3].x * 2.3 + instanceMatrix[3].z; transformed.z += hang * (.10 + .10 * uGust * sin(uTime * 4.5 + fp + position.x * 7.)) ; transformed.x += hang * .03 * sin(uTime * 3. + fp);') }
  const f = new THREE.InstancedMesh(new THREE.PlaneGeometry(.26, .3, 4, 4).translate(0, -.15, 0), m, n - 1), o = new THREE.Object3D(), d = b.clone().sub(a); for (let i = 1; i < n; i++) { o.position.copy(pts[i]); o.rotation.y = Math.atan2(-d.z, d.x); o.updateMatrix(); f.setMatrixAt(i - 1, o.matrix); f.setColorAt(i - 1, new THREE.Color(['#4F8CA8', '#FBF3E2', '#CF4F32', '#7FA05A', '#F0C04E'][i % 5])) } f.castShadow = true; g.add(rope, f); return g
}
/** The Newari temple with its tiered roofs. */
export function pagoda(tiers = 3) {
  const g = new THREE.Group(), brick = '#B5694B', gold = '#E2A94A', B = (w: number, h: number, y: number, c: string) => g.add(solid(new THREE.BoxGeometry(w, h, w), c, 0, y)); B(4, .3, .15, '#C79A78'); B(3.3, .3, .45, '#B5694B'); B(2.6, .22, .7, '#C79A78')
  const T = [[1.75, 1.25, 1.42], [1.3, .85, 2.75], [.88, .68, 3.78]].slice(0, tiers); for (const [w, h, y] of T) {
    B(w, h, y, brick); B(w + .08, .07, y + h / 2 - .1, '#6B3F2C'); const r = new THREE.ConeGeometry(w * 1.32, .62, 4, 5, false, Math.PI / 4), p = r.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + .31) / .62; p.setY(i, p.getY(i) + (1 - k) ** 3 * .17) } r.computeVertexNormals(); g.add(solid(r, '#7A4636', 0, y + h / 2 + .27, 0, { double: true })); const e = new THREE.ConeGeometry(w * 1.36, .07, 4, 1, true, Math.PI / 4); g.add(solid(e, gold, 0, y + h / 2 + .10, 0, { double: true }))
    for (const a of [0, 1, 2, 3]) { const q = new THREE.Group(); q.rotation.y = a * Math.PI / 2; q.add(solid(new THREE.BoxGeometry(w * .3, h * .58, .05), '#5A3323', 0, y - h * .1, w / 2 + .01)); for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.BoxGeometry(w * .15, h * .28, .05), new THREE.MeshBasicMaterial({ color: '#FFD08A' })); n.position.set(s * w * .33, y, w / 2 + .01); q.add(n); const st = solid(new THREE.BoxGeometry(.05, .5, .05), gold, s * w * .42, y + h / 2 + .02, w / 2 + .16); st.rotation.x = .75; q.add(st) } g.add(q) } }
  const top = T[T.length - 1], y = top[2] + top[1] / 2 + .5; g.add(solid(new THREE.LatheGeometry([[.15, 0], [.11, .09], [.16, .17], [.05, .28], [.07, .36], [0, .62]].map(([a, b]) => new THREE.Vector2(a, b)), 14), gold, 0, y)); return freeze(g)
}
/** A spell: a floating thing turns, shines and comes back. */
export function* levitate(s: Spot, o: THREE.Object3D, h: number, d: number, cast: () => THREE.Vector3): Story { const p0 = o.position.clone(), q0 = o.quaternion.clone(), e = new THREE.Euler(); let n = 0; try { yield* s.st.tween(d, (k) => { const u = ease.inOut(Math.min(1, k * 3)) * ease.inOut(Math.min(1, (1 - k) * 4)); o.position.set(p0.x + Math.sin(k * 9) * .15 * u, p0.y + h * u + Math.sin(k * 14) * .08 * u, p0.z); o.quaternion.setFromEuler(e.set(Math.sin(k * 5) * .5 * u, k * 12.566 * (u > 0 ? 1 : 0), 0)).multiply(q0); if (++n % 5 === 0) { const c = cast(); s.puff(THREE.MathUtils.lerp(c.x, o.position.x, .9), o.position.y, o.position.z, 1, LIGHT, { speed: .4, up: .4, size: .035, life: .9, g: -.4, spread: .5 }) } }) } finally { o.position.copy(p0); o.quaternion.copy(q0) } }
/** A paper lantern that rises into the sky from a pair of hands. */
export function* skyLantern(s: Spot, p: Someone): Story { const l = lantern(); l.scale.setScalar(.01); s.root.add(l); let up = false; try { p.play('hold'); yield* s.st.tween(.6, (k) => { l.scale.setScalar(Math.max(.01, ease.back(k)) * 1.3); p.between(s.root, l.position); l.position.y += .22 }); yield .5; const a = l.position.clone(); up = true; const drift = rand(-1, 1); s.st.start((function* (): Story { try { yield* s.st.tween(11, (k) => { l.position.set(a.x + Math.sin(k * 7) * .3 * k + drift * k * 3, a.y + 9 * k ** 1.25, a.z - k * 4); l.rotation.z = Math.sin(k * 9) * .07; l.scale.setScalar(1.3 * Math.min(1, (1 - k) * 8)) }) } finally { l.removeFromParent() } })()); yield* p.act('raise', [], { speed: 1.25 }); p.look = () => s.out(l.position.x, l.position.y, l.position.z); yield 1.6 } finally { if (!up) l.removeFromParent() } }
export const splash = (s: Spot, x: number, y: number, z: number, big = 1) => { s.puff(x, y, z, 20 * big, WATER, { speed: 1.2 * big, up: 2.6 * big, size: .034, life: .9 }); s.puff(x, y, z, 7 * big, ['#FFFFFF'], { speed: .5, up: .7, size: .06, life: .6, grow: 1, g: 1 }) }
