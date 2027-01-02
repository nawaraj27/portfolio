import * as THREE from 'three'
import { ALL, height, ORDER, type Place, type PlaceId } from './map'
import { emit } from '../lib/bus'
import type { World } from './World'

const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp, soft = (k: number) => k * k * k * (k * (k * 6 - 15) + 10)
const turnMix = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
type Shot = { at: THREE.Vector3; turn: number; up: number; far: number; cx: number; cy: number }
export type View = { a: PlaceId; b: PlaceId; k: number; day: number; at: THREE.Vector3; turn: number }
/** A close or special framing that takes over from the page, for the games and the opening. Place coordinates. */
export type Frame = { place: PlaceId; x?: number; y?: number; z?: number; turn?: number; up?: number; w: number; h: number; follow?: () => THREE.Vector3 }

/** The camera. The page decides where it goes: each place belongs to a box in the page, and its subject is framed inside that box. */
export class Director {
  private marks: { id: PlaceId; el: HTMLElement; block: HTMLElement }[] = []; private s: Shot | null = null; private k = -1; W = 1; H = 1; frame: Frame | null = null; private f = 0; private shake = 0; private t = 0; private lean = { x: 0, y: 0 }; opening = 0; private run = 0; private pos = -1; private pace = new THREE.Vector3(); private rate = [0, 0, 0, 0]; private up = 0; private trip: { s: Shot; /** The movement it starts from: speed and height. */ v: THREE.Vector3; w: number[]; lift: number; day: number; t: number; /** How fast its own time runs just now. */ r: number; age: number; d: number; /** Where it goes. The page may still be rushing by, so this changes gradually. */ to?: Shot } | null = null; private today = .1; still = false; frustum = new THREE.Frustum(); private m = new THREE.Matrix4(); private ball = new THREE.Sphere(); private last: Frame | null = null; private seen: Frame | null = null; private flow = -1
  constructor(private w: World) {}
  /** The opening flight, over the trees and down to the square. */
  open() { if (this.still || this.opening) return; this.opening = 1; this.run = 0; emit('opened', { on: true }) }
  cut() { if (this.opening) { this.opening = 0; emit('opened', { on: false }) } }
  skip() { if (!this.opening) return; this.opening = Math.min(this.opening, .25); this.run = Math.max(this.run, 5.2) }
  mark() { this.marks = [...document.querySelectorAll<HTMLElement>('#page [data-place]')].map((el) => ({ id: el.dataset.place as PlaceId, el, block: el.closest<HTMLElement>('[data-block]') ?? el })).filter((m) => ORDER.includes(m.id)) }
  size(W: number, H: number) { this.W = W; this.H = H }
  jolt(p = .08) { this.shake = Math.max(this.shake, p) }
  sees(p: Place) { this.ball.center.set(p.x, 2, p.z); this.ball.radius = 11; return this.frustum.intersectsSphere(this.ball) && this.ball.center.distanceTo(this.w.camera.position) < [78, 58, 44, 36][this.w.level] }
  /** How far away to stand so that a place fills its box in the page. */
  private shot(p: { x: number; y: number; z: number; turn: number; up: number; w: number; h: number }, r: { left: number; top: number; width: number; height: number }, swing: number, narrow = .60): Shot {
    const { W, H } = this, per = W < 620 ? Math.max(p.w * narrow / r.width, p.h * .92 / r.height) : Math.max(p.w / r.width, p.h / r.height), far = clamp(per * H / (2 * Math.tan(this.w.camera.fov * Math.PI / 360)), 5.5, 46)
    return { at: new THREE.Vector3(p.x, p.y, p.z), turn: p.turn + swing, up: p.up, far, cx: r.left + r.width / 2 - W / 2, cy: r.top + r.height / 2 - H / 2 }
  }
  private place(id: PlaceId, r: DOMRect | { left: number; top: number; width: number; height: number }) { const p = ALL[id], H = this.H, k = clamp((r.top + r.height / 2) / H, -.5, 1.5) - .5, s = this.shot(p, r, -(p.swing ?? .4) * k * .55); s.cy = clamp(s.cy, -H * .24, H * .26); return s }
  update(dt: number): View {
    const c = this.w.camera, H = this.H; this.t += dt; if (!this.marks.length) this.mark(); const M = this.marks; let i = 0, k = 0
    // Each new place takes over while its part of the page climbs from the bottom edge to the upper third.
    for (let n = 1; n < M.length; n++) { const q = clamp((H * .90 - M[n].block.getBoundingClientRect().top) / (H * .62), 0, 1); if (q > 0) { i = n - 1; k = q } if (q < 1) break } if (this.still) k = k > .5 ? 1 : 0
    // A mouse wheel moves the page in jerks. The camera follows the same way a moment later, at an even pace.
    const raw = i + k, gap = this.flow < 0 ? 0 : Math.abs(raw - this.flow); this.flow = this.still || this.flow < 0 || gap > 1.2 || this.trip ? raw : this.flow + (raw - this.flow) * (1 - Math.exp(-dt * 5)); if (Math.abs(raw - this.flow) < .0005) this.flow = raw; i = Math.min(M.length - 1, Math.floor(this.flow)); k = soft(this.flow - i)
    const a = M[i]?.id ?? 'top', b = M[i + 1]?.id ?? a; let S = M[i] ? this.place(a, M[i].el.getBoundingClientRect()) : this.place('top', { left: 0, top: 0, width: this.W, height: H }), day = ALL[a].day, lift = 0
    if (k > 0 && M[i + 1]) { const T = this.place(b, M[i + 1].el.getBoundingClientRect()), d = S.at.distanceTo(T.at), e = Math.sin(k * Math.PI); lift = e * Math.min(7, d * .15); S = { at: S.at.clone().lerp(T.at, k), turn: turnMix(S.turn, T.turn, k), up: mix(S.up, T.up, k) + e * .10, far: mix(S.far, T.far, k) + e * 3, cx: mix(S.cx, T.cx, k), cy: mix(S.cy, T.cy, k) }; day = mix(day, ALL[b].day, k) }
    // a game, or the opening, borrows the camera
    const F = this.frame ?? this.last; this.f = clamp(this.f + (this.frame ? dt : -dt) / (this.still ? .01 : 1.1), 0, 1); if (this.frame) this.last = this.frame; else if (!this.f) this.last = null
    let va: PlaceId = a, vb: PlaceId = b, vk = k; if (F && this.f > 0) { const p = ALL[F.place], root = this.w.spot(F.place), g = soft(this.f), o = F.follow ? F.follow() : root.out(F.x ?? 0, F.y ?? 1.3, F.z ?? 0), T = this.shot({ x: o.x, y: o.y, z: o.z, turn: p.turn + (F.turn ?? 0), up: F.up ?? .2, w: F.w, h: F.h }, { left: 0, top: 0, width: this.W, height: H }, 0, .9); const d = S.at.distanceTo(T.at); lift = lift * (1 - g) + Math.sin(g * Math.PI) * Math.min(10, d * .12); S = { at: S.at.clone().lerp(T.at, g), turn: turnMix(S.turn, T.turn, g), up: mix(S.up, T.up, g), far: mix(S.far, T.far, g), cx: mix(S.cx, 0, g), cy: mix(S.cy, 0, g) }; day = mix(day, p.day > .9 ? p.day : p.day, g); if (g > .5) { va = vb = F.place; vk = 0 } else { vb = F.place; vk = g } }
    // from one game to another, or back to the start of a long road: one flight, never a jump
    if (this.frame && this.frame !== this.seen) { if (this.f > .02 && this.s && !this.still && this.s.at.distanceTo(S.at) > 8) this.trip = { s: { ...this.s, at: this.s.at.clone() }, v: this.pace.clone(), w: [...this.rate], lift: this.up, day: this.today, t: 0, r: .3, age: 0, d: Math.min(2, 1.1 + this.s.at.distanceTo(S.at) * .006) }; this.seen = this.frame } else if (!this.f) this.seen = null
    const pos = raw, rush = this.pos < 0 ? 0 : Math.abs(pos - this.pos) / Math.max(dt, .001); if (this.pos >= 0 && (Math.abs(pos - this.pos) > 1.2 || gap > 1.2 || gap > .3 && rush > 6) && !this.trip && this.s && !this.still && !this.frame && !this.f) this.trip = { s: { ...this.s, at: this.s.at.clone() }, v: this.pace.clone(), w: [...this.rate], lift: this.up, day: this.today, t: 0, r: .3, age: 0, d: Math.min(3, 1.5 + Math.max(gap, Math.abs(pos - this.pos)) * .09) }; this.pos = pos
    // a link jumped far across the page: fly there
    if (this.trip) { const q = this.trip; q.age += dt; const z = q.to ??= { ...S, at: S.at.clone() }, n = 1 - Math.exp(-dt * (4 + 50 * (q.t / q.d) ** 2)); z.at.lerp(S.at, n); z.turn = turnMix(z.turn, S.turn, n); z.up = mix(z.up, S.up, n); z.far = mix(z.far, S.far, n); const live = S; S = z; const c = .28 * (1 - Math.exp(-q.age / .28)); q.r += ((rush > 1.5 && q.t < .6 ? .3 : 1) - q.r) * (1 - Math.exp(-dt * 4)); q.t += dt * q.r; /* while the page is still rushing by, the flight waits to see where it ends */ const g = soft(clamp(q.t / q.d, 0, 1)), d = q.s.at.distanceTo(S.at), e = Math.sin(g * Math.PI); lift = mix(Math.max(0, q.lift + q.w[3] * c), lift, g) + e * Math.min(16, 3 + d * .12); S = { at: q.s.at.clone().addScaledVector(q.v, c).lerp(z.at, g), turn: turnMix(q.s.turn + q.w[0] * c, S.turn, g), up: mix(q.s.up + q.w[1] * c, S.up, g) + e * .22, far: mix(q.s.far + q.w[2] * c, S.far, g) + e * 9, cx: mix(q.s.cx, live.cx, g), cy: mix(q.s.cy, live.cy, g) }; day = mix(q.day, day, g); if (q.t >= q.d) this.trip = null }
    if (this.opening) { this.run += dt; const was = this.opening; this.opening = Math.max(0, Math.min(was, 1 - this.run / 6.5)); if (i + k > .25) this.opening = Math.max(0, this.opening - dt * 2); if (!this.opening) emit('opened', { on: false }) } this.today = day
    // the opening: in over the trees, past the temple, down to the builder
    const o = this.opening; if (o > 0) { const q = soft(o); S.at.lerp(new THREE.Vector3(ALL.top.x - 9 * q, 3 + 2 * q, ALL.top.z - 22 * q), q); S.turn += q * 1.5; S.up = mix(S.up, .36, q); S.far = mix(S.far, 46, q); day = mix(day, .0, q) }
    const e = this.still || this.k < 0 || !this.s || this.trip || this.opening ? 1 : 1 - Math.exp(-dt * (9 + this.s.at.distanceTo(S.at) * 1.5)), s = this.s ??= { ...S, at: S.at.clone() }, was = { ...s, at: s.at.clone() }; this.k = k; s.at.lerp(S.at, e); if (dt > 0) this.pace.copy(s.at).sub(was.at).divideScalar(dt); const up0 = this.up; this.up = lift; s.turn = turnMix(s.turn, S.turn, e); s.up = mix(s.up, S.up, e); s.far = mix(s.far, S.far, e); s.cx = mix(s.cx, S.cx, e); s.cy = S.cy; if (dt > 0) this.rate = [Math.atan2(Math.sin(s.turn - was.turn), Math.cos(s.turn - was.turn)) / dt, (s.up - was.up) / dt, (s.far - was.far) / dt, (lift - up0) / dt]
    const P = this.w.pointer, l = 1 - Math.exp(-dt * 2.2); this.lean.x = mix(this.lean.x, this.still || !P.on ? 0 : P.x, l); this.lean.y = mix(this.lean.y, this.still || !P.on ? 0 : P.y, l); this.shake *= Math.exp(-dt * 6)
    const turn = s.turn + this.lean.x * .055 + (this.still ? 0 : Math.sin(this.t * .22) * .018), up = clamp(s.up - this.lean.y * .025, .03, 1.2), far = s.far; c.position.set(s.at.x + Math.sin(turn) * Math.cos(up) * far, s.at.y + Math.sin(up) * far + lift, s.at.z + Math.cos(turn) * Math.cos(up) * far); c.position.y = Math.max(c.position.y, height(c.position.x, c.position.z) + .7)
    c.lookAt(s.at.x, s.at.y + lift * .35, s.at.z); if (this.shake > .002) { c.position.y += Math.sin(this.t * 57) * this.shake; c.position.x += Math.sin(this.t * 43) * this.shake * .6 } c.setViewOffset(this.W, H, -s.cx, -s.cy, this.W, H); c.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
    return { a: va, b: vb, k: vk, day, at: s.at, turn: s.turn }
  }
}
