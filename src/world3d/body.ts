import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { AUTHORED } from './moves'

/** The joints that move. Hair, sash and fingers are handled by `Someone`. */
export const JOINTS = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'shoulderL', 'upperArmL', 'lowerArmL', 'handL', 'shoulderR', 'upperArmR', 'lowerArmR', 'handR', 'upperLegL', 'lowerLegL', 'footL', 'toesL', 'upperLegR', 'lowerLegR', 'footR', 'toesR'] as const
export type Joint = (typeof JOINTS)[number]
const N = JOINTS.length, HZ = 30, INDEX = Object.fromEntries(JOINTS.map((j, i) => [j, i])) as Record<Joint, number>, UP: Record<Joint, Joint | null> = { hips: null, spine: 'hips', chest: 'spine', upperChest: 'chest', neck: 'upperChest', head: 'neck', shoulderL: 'upperChest', upperArmL: 'shoulderL', lowerArmL: 'upperArmL', handL: 'lowerArmL', shoulderR: 'upperChest', upperArmR: 'shoulderR', lowerArmR: 'upperArmR', handR: 'lowerArmR', upperLegL: 'hips', lowerLegL: 'upperLegL', footL: 'lowerLegL', toesL: 'footL', upperLegR: 'hips', lowerLegR: 'upperLegR', footR: 'lowerLegR', toesR: 'footR' }
const { clamp } = THREE.MathUtils, Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUP = V(0, 1, 0)
/** One moment of a body: a turn for every joint, and where the hips are. */
export class Pose { q = new Float32Array(N * 4); p = new Float32Array(3) }

/** A move: poses at an even rate, so that any moment can be read directly. */
export class Move {
  n: number; /** The body ends further forward than it began: the person is moved there when the move is over. */ step = false
  constructor(public name: string, public length: number, public q: Float32Array, public p: Float32Array) { this.n = p.length / 3 - 1 }
  at(t: number, loop: boolean, out: Pose) {
    const f = (loop ? ((t % this.length) + this.length) % this.length : clamp(t, 0, this.length)) / this.length * this.n, i = Math.min(this.n - 1, Math.floor(f)), k = f - i, a = this.q, A = i * N * 4, B = A + N * 4
    for (let j = 0; j < N * 4; j += 4) { const s = a[A + j] * a[B + j] + a[A + j + 1] * a[B + j + 1] + a[A + j + 2] * a[B + j + 2] + a[A + j + 3] * a[B + j + 3] < 0 ? -k : k, r = 1 - k; let x = a[A + j] * r + a[B + j] * s, y = a[A + j + 1] * r + a[B + j + 1] * s, z = a[A + j + 2] * r + a[B + j + 2] * s, w = a[A + j + 3] * r + a[B + j + 3] * s; const l = 1 / Math.hypot(x, y, z, w); x *= l; y *= l; z *= l; w *= l; out.q[j] = x; out.q[j + 1] = y; out.q[j + 2] = z; out.q[j + 3] = w }
    for (let j = 0; j < 3; j++) out.p[j] = this.p[i * 3 + j] * (1 - k) + this.p[i * 3 + 3 + j] * k; return out
  }
}

// ---- making moves from a few key poses
/** A key pose, as an animator would describe it. Everything left out stays as in the key before.
    `hips`: how far they leave the standing place (metres), then pitch, yaw and roll. `back`: pitch, yaw, roll of the whole spine. `head`: pitch, yaw, roll.
    `L`/`R`: where the hand is, seen from its shoulder, in arm lengths: x to the person's left, y up, z forward. `wL`/`wR`: bend of the wrist. `eL`/`eR`: where the elbow points.
    `fL`/`fR`: how far the ankle leaves its standing place (metres), then pitch (toes down) and yaw. */
export type Key = { t: number; hips?: number[]; back?: number[]; head?: number[]; L?: number[]; R?: number[]; wL?: number[]; wR?: number[]; eL?: number[]; eR?: number[]; fL?: number[]; fR?: number[] }
const PARTS = { hips: 6, back: 3, head: 3, L: 3, R: 3, wL: 2, wR: 2, eL: 3, eR: 3, fL: 5, fR: 5 } as const, STAND: Required<Omit<Key, 't'>> = { hips: [0, -.022, 0, 0, 0, 0], back: [.02, 0, 0], head: [0, 0, 0], L: [.16, -.93, .1], R: [-.16, -.93, .1], wL: [0, 0], wR: [0, 0], eL: [.35, -.5, -.8], eR: [-.35, -.5, -.8], fL: [.01, 0, 0, 0, .12], fR: [-.01, 0, 0, 0, -.12] }
/** A smooth curve through the keys that never swings past them: a held pose stays held. */
function curve(ts: number[], vs: number[], t: number, loop: boolean) {
  const n = ts.length; if (n === 1 || t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]; let i = 0; while (i < n - 2 && t >= ts[i + 1]) i++
  const slope = (a: number) => (vs[a + 1] - vs[a]) / (ts[a + 1] - ts[a] || 1), tan = (a: number) => { const l = a > 0 ? slope(a - 1) : loop ? slope(n - 2) : 0, r = a < n - 1 ? slope(a) : loop ? slope(0) : 0; return l * r <= 0 ? 0 : 2 * l * r / (l + r) }, h = ts[i + 1] - ts[i], k = (t - ts[i]) / h, k2 = k * k, k3 = k2 * k
  return (2 * k3 - 3 * k2 + 1) * vs[i] + (k3 - 2 * k2 + k) * h * tan(i) + (3 * k2 - 2 * k3) * vs[i + 1] + (k3 - k2) * h * tan(i + 1)
}
type Rest = Record<Joint, THREE.Vector3>
/** Two bones that end in a given point: the directions of both, the middle joint on the side of `hint`. */
function solve(a: THREE.Vector3, to: THREE.Vector3, l1: number, l2: number, hint: THREE.Vector3) {
  const d = to.clone().sub(a), l = clamp(d.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .998); d.normalize(); const c = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), side = hint.clone().addScaledVector(d, -hint.dot(d)); if (side.lengthSq() < 1e-6) side.set(0, 0, 1); side.normalize()
  const one = d.clone().multiplyScalar(c).addScaledVector(side, Math.sqrt(1 - c * c)), mid = a.clone().addScaledVector(one, l1), two = a.clone().addScaledVector(d, l).sub(mid).normalize(); return [one, two] as const
}
const swing = (from: THREE.Vector3, to: THREE.Vector3) => Q().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()), turn = (p: number, y: number, r: number) => Q().setFromEuler(new THREE.Euler(p, y, r, 'YXZ'))
function author(name: string, length: number, keys: Key[], rest: Rest, loop: boolean): Move {
  const ts = keys.map((k) => k.t), full: Record<string, number[][]> = {}; for (const part of Object.keys(PARTS) as (keyof typeof PARTS)[]) { let last: number[] = STAND[part]; full[part] = keys.map((k) => { const v = k[part]; if (v) last = Array.from({ length: PARTS[part] }, (_, i) => v[i] ?? 0); return last }) }
  const frames = Math.max(2, Math.round(length * HZ)), q = new Float32Array((frames + 1) * N * 4), p = new Float32Array((frames + 1) * 3), stand = V().add(rest.hips), leg = { L: rest.upperLegL.clone().add(rest.lowerLegL).add(rest.footL).add(stand), R: rest.upperLegR.clone().add(rest.lowerLegR).add(rest.footR).add(stand) }
  for (let f = 0; f <= frames; f++) {
    const at = (part: keyof typeof PARTS) => Array.from({ length: PARTS[part] }, (_, i) => curve(ts, full[part].map((v) => v[i]), f / frames, loop)), R = {} as Record<Joint, THREE.Quaternion>, h = at('hips'), b = at('back'), hd = at('head'), hip = stand.clone().add(V(h[0], h[1], h[2]))
    R.hips = turn(h[3], h[4], h[5]); const third = turn(b[0] / 3, b[1] / 3, b[2] / 3), half = turn(hd[0] / 2, hd[1] / 2, hd[2] / 2); R.spine = R.hips.clone().multiply(third); R.chest = R.spine.clone().multiply(third); R.upperChest = R.chest.clone().multiply(third); R.neck = R.upperChest.clone().multiply(half); R.head = R.neck.clone().multiply(half)
    const put = (o: THREE.Vector3, j: Joint, r: THREE.Quaternion) => o.clone().add(rest[j].clone().applyQuaternion(r)), top = put(put(put(hip, 'spine', R.hips), 'chest', R.spine), 'upperChest', R.chest)
    for (const s of ['L', 'R'] as const) {
      const m = s === 'L' ? 1 : -1, v = at(s), e = at(s === 'L' ? 'eL' : 'eR'), w = at(s === 'L' ? 'wL' : 'wR'), up = clamp(v[1], 0, 1), sh = `shoulder${s}` as Joint, ua = `upperArm${s}` as Joint, la = `lowerArm${s}` as Joint, ha = `hand${s}` as Joint; R[sh] = R.upperChest.clone().multiply(turn(0, -m * v[2] * .16, m * up * .38)); const S = put(put(top, sh, R.upperChest), ua, R[sh]), l1 = rest[la].length(), l2 = rest[ha].length(), to = S.clone().add(V(v[0], v[1], v[2]).multiplyScalar(l1 + l2).applyQuaternion(R.upperChest)), hint = V(e[0] + m * up * .9, e[1] * (1 - up * .8), e[2]).applyQuaternion(R.upperChest), [d1, d2] = solve(S, to, l1, l2, hint)
      R[ua] = R.upperChest.clone().multiply(swing(rest[la], d1.applyQuaternion(R.upperChest.clone().invert()))); R[la] = R[ua].clone().multiply(swing(rest[ha], d2.applyQuaternion(R[ua].clone().invert()))); R[ha] = R[la].clone().multiply(Q().setFromEuler(new THREE.Euler(0, w[1] ?? 0, -m * w[0])))
      const g = at(s === 'L' ? 'fL' : 'fR'), ul = `upperLeg${s}` as Joint, ll = `lowerLeg${s}` as Joint, ft = `foot${s}` as Joint, to2 = leg[s].clone().add(V(g[0], g[1], g[2])), [k1, k2] = solve(put(hip, ul, R.hips), to2, rest[ll].length(), rest[ft].length(), V(m * .12 + Math.sin(g[4]) * .7, 0, 1).applyQuaternion(/^(roll|tumble)$/.test(name) ? R.hips : Q())); R[ul] = R.hips.clone().multiply(swing(rest[ll], k1.applyQuaternion(R.hips.clone().invert()))); R[ll] = R[ul].clone().multiply(swing(rest[ft], k2.applyQuaternion(R[ul].clone().invert()))); R[ft] = turn(g[3], g[4], 0); R[`toes${s}` as Joint] = R[ft].clone().multiply(turn(-Math.max(0, g[3]) * .55, 0, 0))
    }
    JOINTS.forEach((j, i) => { const u = UP[j], l = u ? R[u].clone().invert().multiply(R[j]) : R[j]; l.toArray(q, (f * N + i) * 4) }); hip.toArray(p, f * 3)
  }
  return new Move(name, length, q, p)
}

/** Some of the recorded moves turn an arm or leg around its own length by a quarter within one picture. The direction of the limb was right, so only the twist is taken out. */
function untwist(m: Move, rest: Rest) {
  const a = Q(), b = Q(); let worst = 0; for (let f = 0; f < m.n; f++) for (const j of ['upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'] as const) { a.fromArray(m.q, (f * N + INDEX[j]) * 4); b.fromArray(m.q, ((f + 1) * N + INDEX[j]) * 4); worst = Math.max(worst, a.angleTo(b)) } if (worst < .9) return
  for (let f = 0; f <= m.n; f++) for (const s of ['L', 'R'] as const) for (const [u, l, e] of [[`upperArm${s}`, `lowerArm${s}`, `hand${s}`], [`upperLeg${s}`, `lowerLeg${s}`, `foot${s}`]] as [Joint, Joint, Joint][]) { const get = (j: Joint) => Q().fromArray(m.q, (f * N + INDEX[j]) * 4), put = (j: Joint, v: THREE.Quaternion) => v.toArray(m.q, (f * N + INDEX[j]) * 4), U = get(u), L = get(l), E = get(e), all = U.clone().multiply(L), d1 = rest[l].clone().applyQuaternion(U), d2 = rest[e].clone().applyQuaternion(all), U2 = swing(rest[l], d1), L2 = swing(rest[e], d2.applyQuaternion(U2.clone().invert())); put(u, U2); put(l, L2); const E2 = U2.clone().multiply(L2).invert().multiply(all.multiply(E)); if (u.startsWith('upperArm') && E2.angleTo(Q()) > 1.1) E2.slerp(Q(), 1 - 1.1 / E2.angleTo(Q())); put(e, E2) }
}

/** Knees that pop from one picture to the next in a recorded walk are evened out over their neighbours. */
function soften(m: Move) { const old = m.q.slice(), a = Q(), b = Q(), c = Q(); for (const j of JOINTS) { if (!/Leg|foot|toes/.test(j)) continue; for (let f = 0; f <= m.n; f++) { const g = f % m.n, at = (k: number, o: THREE.Quaternion) => o.fromArray(old, (((g + k + m.n) % m.n) * N + INDEX[j]) * 4); at(0, a).slerp(at(-1, b).slerp(at(1, c), .5), .5).toArray(m.q, (f * N + INDEX[j]) * 4) } } }

const books = new WeakMap<GLTF, Map<string, Move>>()
/** Every move of the valley, read once: the recorded ones and those made here. */
export function movesOf(gltf: GLTF) {
  let all = books.get(gltf); if (all) return all; books.set(gltf, all = new Map()); const rest = {} as Rest; gltf.scene.traverse((o) => { if ((o as THREE.Bone).isBone && o.name in INDEX) rest[o.name as Joint] = o.position.clone() }); rest.hips.add(gltf.scene.getObjectByName('root')!.position)
  for (const c of gltf.animations) { const n = Math.max(2, Math.round(c.duration * HZ)), q = new Float32Array((n + 1) * N * 4), p = new Float32Array((n + 1) * 3); for (let f = 0; f <= n; f++) JOINTS.forEach((_, i) => { q[(f * N + i) * 4 + 3] = 1 }); for (const t of c.tracks) { const [bone, what] = t.name.split('.'), i = INDEX[bone as Joint]; if (i === undefined) continue; const g = (t as THREE.KeyframeTrack & { createInterpolant: (r?: unknown) => THREE.Interpolant }).createInterpolant(undefined); for (let f = 0; f <= n; f++) { const v = g.evaluate(Math.min(c.duration, f / n * c.duration)) as unknown as number[]; if (what === 'quaternion') for (let k = 0; k < 4; k++) q[(f * N + i) * 4 + k] = v[k]; else if (what === 'position' && bone === 'hips') for (let k = 0; k < 3; k++) p[f * 3 + k] = v[k] } } const m = new Move(c.name, c.duration, q, p); untwist(m, rest); if (/^(walk|run|sneak)$/.test(c.name)) for (let k = c.name === 'run' ? 1 : 3; k--;) soften(m); all.set(c.name, m) }
  for (const [name, a] of Object.entries(AUTHORED)) { const m = author(name, a.length, a.keys, rest, !!a.loop); const r = gltf.scene.getObjectByName('root')!.position; for (let f = 0; f <= m.n; f++) { m.p[f * 3] -= r.x; m.p[f * 3 + 1] -= r.y; m.p[f * 3 + 2] -= r.z } m.step = !!a.step; all.set(name, m) } return all
}

// ---- springs
/** How fast a difference fades: half of it is gone after `half` seconds, without a jerk at the start. */
export const fading = (half: number, dt: number) => { const y = 1.3863 / (half + 1e-5); return [y, Math.exp(-y * dt)] as const }
export class Spring { x = 0; v = 0; constructor(public half = .1) {} to(goal: number, dt: number) { const [y, e] = fading(this.half, dt), d = this.x - goal, j = this.v + d * y; this.x = goal + e * (d + j * dt); this.v = e * (this.v - j * y * dt); return this.x } }

const log = (q: THREE.Quaternion, out: Float32Array, i: number) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, q.w) / s; out[i] = q.x * k; out[i + 1] = q.y * k; out[i + 2] = q.z * k }
const exp = (x: number, y: number, z: number, out: THREE.Quaternion) => { const a = Math.hypot(x, y, z), k = a < 1e-6 ? .5 : Math.sin(a / 2) / a; return out.set(x * k, y * k, z * k, Math.cos(a / 2)) }
const q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), q5 = Q(), m4 = new THREE.Matrix4(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), one = Q(), S = new Pose(), S2 = new Pose(), l3 = new Float32Array(3), m3 = new Float32Array(3)
const facing = (o: THREE.Object3D, out: THREE.Quaternion) => out.setFromRotationMatrix(m4.extractRotation(o.matrixWorld))
/** Bends two bones so that the third ends at a point, in the plane they already bend in. Matrices must be up to date; they are not updated here. */
export function bend(up: THREE.Object3D, low: THREE.Object3D, end: THREE.Object3D, to: THREE.Vector3, hint: THREE.Vector3, keep: boolean) {
  const a = a1.setFromMatrixPosition(up.matrixWorld), b = a2.setFromMatrixPosition(low.matrixWorld), c = a3.setFromMatrixPosition(end.matrixWorld), l1 = a.distanceTo(b), l2 = b.distanceTo(c), L = l1 + l2, want = a.distanceTo(to), at = clamp(keep && want > L * .95 ? L * (.95 + .047 * (1 - Math.exp(-(want / L - .95) / .047))) : want, Math.abs(l1 - l2) + .005, L * .9985) /* a leg never snaps straight */, cos = (x: number) => Math.acos(clamp(x, -1, 1)), ac = a4.copy(c).sub(a), ab = a5.copy(b).sub(a), l = ac.length(), was = cos(ac.dot(ab) / (l * l1)), now = cos((l1 * l1 + at * at - l2 * l2) / (2 * l1 * at)), was2 = cos((l1 * l1 + l2 * l2 - l * l) / (2 * l1 * l2)), now2 = cos((l1 * l1 + l2 * l2 - at * at) / (2 * l1 * l2)), axis = a6.copy(ac).cross(ab)
  // a leg that is almost straight has no clear plane: the knee then points forward, and a knee that is bent a little the wrong way comes round without a flip
  let side = 1; if (keep) { const h = hint.cross(ac).negate().normalize(), k = clamp(axis.length() / (.14 * l * l1), 0, 1); axis.normalize(); if (axis.dot(h) < 0) { side = -1; axis.negate() } axis.lerp(h, 1 - k) } else if (axis.length() < .02 * l * l1) axis.copy(ac).cross(hint); axis.normalize(); const bent = was * side, knee = side < 0 ? Math.PI * 2 - was2 : was2
  facing(up.parent!, q1); facing(up, q2); facing(low, q3); facing(end, q4); q2.premultiply(q5.setFromAxisAngle(axis, now - bent)); q3.premultiply(q5).premultiply(one.setFromAxisAngle(axis, now2 - knee)); q5.setFromUnitVectors(ac.normalize(), a5.copy(to).sub(a).normalize()); q2.premultiply(q5); q3.premultiply(q5); if (!keep) { const e = q4.clone(); facing(low, one); one.invert().multiply(e); q4.copy(q3).multiply(one) }
  up.quaternion.copy(q1.invert()).multiply(q2); low.quaternion.copy(q2.invert()).multiply(q3); end.quaternion.copy(q3.invert()).multiply(q4)
}

type Foot = { lock: boolean; at: THREE.Vector3; o: THREE.Vector3; v: THREE.Vector3; last: THREE.Vector3; yaw: number; dy: number; step: number; out: THREE.Vector3; fresh: boolean }
/** What moves one person: reads the current move, blends changes the way a body with weight does, turns eyes, head and neck to what matters, and keeps the feet where they stand. */
export class Body {
  private joints: THREE.Object3D[]; private out = new Float32Array(N * 4); private spin = new Float32Array(N * 3); private x = new Float32Array(N * 3); private v = new Float32Array(N * 3); private p = new Float32Array(3); private pv = new Float32Array(3); private px = new Float32Array(3); private pw = new Float32Array(3); private half = .06; private fresh = true; private calm = true
  private yaw = new Spring(.085); private pitch = new Spring(.085); private heed = new Spring(.11); private away = false; private eyes = { x: new Spring(.03), y: new Spring(.03) }; private lean = [new Spring(.07), new Spring(.07), new Spring(.07)]; feet: Record<'L' | 'R', Foot>
  constructor(private b: Record<string, THREE.Object3D>) { this.joints = JOINTS.map((j) => b[j]); const foot = (): Foot => ({ lock: false, at: V(), o: V(), v: V(), last: V(), yaw: 0, dy: 0, step: 0, out: V(), fresh: true }); this.feet = { L: foot(), R: foot() } }
  /** Another move begins. What the body shows now, and how fast it moves, fades into the new move. */
  change(to: Move, t: number, loop: boolean, speed: number, fade: number) {
    if (this.fresh) return; to.at(t, loop, S); to.at(t + speed / 60, loop, S2); this.half = Math.max(.022, fade * .36); this.calm = false
    for (let i = 0; i < N; i++) { const k = i * 4, j = i * 3; q1.fromArray(this.out, k); q2.fromArray(S.q, k); q3.fromArray(S2.q, k); log(q1.multiply(q4.copy(q2).invert()), this.x, j); log(q3.multiply(q4), l3, 0); for (let n = 0; n < 3; n++) this.v[j + n] = clamp(this.spin[j + n] - l3[n] * 60, -9, 9) }
    for (let n = 0; n < 3; n++) { this.px[n] = this.p[n] - S.p[n]; this.pw[n] = clamp(this.pv[n] - (S2.p[n] - S.p[n]) * 60, -2, 2) }
  }
  /** How far the body has moved forward inside its move, taken out of the pose. */
  forward(m: Move) { const d = this.p[2] - m.p[2]; this.p[2] -= d; return d }
  /** Writes the pose of this moment into the joints. */
  pose(m: Move, t: number, loop: boolean, dt: number) {
    m.at(t, loop, S); const [y, e] = fading(this.half, dt); let left = 0
    for (let i = 0; i < N; i++) {
      const k = i * 4, j = i * 3; q1.fromArray(S.q, k); if (!this.calm) { for (let n = j; n < j + 3; n++) { const g = this.v[n] + this.x[n] * y; this.x[n] = e * (this.x[n] + g * dt); this.v[n] = e * (this.v[n] - g * y * dt); left = Math.max(left, Math.abs(this.x[n])) } q1.premultiply(exp(this.x[j], this.x[j + 1], this.x[j + 2], q2)) }
      if (dt > 0 && !this.fresh) { q3.fromArray(this.out, k).invert().premultiply(q1); log(q3, m3, 0); for (let n = 0; n < 3; n++) this.spin[j + n] = m3[n] / dt } q1.toArray(this.out, k); this.joints[i].quaternion.copy(q1)
    }
    for (let n = 0; n < 3; n++) { if (!this.calm) { const g = this.pw[n] + this.px[n] * y; this.px[n] = e * (this.px[n] + g * dt); this.pw[n] = e * (this.pw[n] - g * y * dt) } const v = S.p[n] + (this.calm ? 0 : this.px[n]); if (dt > 0 && !this.fresh) this.pv[n] = (v - this.p[n]) / dt; this.p[n] = v } this.joints[0].position.fromArray(this.p); this.fresh = false; if (left < .0015) this.calm = true
  }
  /** Extra bend of the back, on top of the move: into a curve, against a pull. */
  tilt(t: { x: number; y: number; z: number }, dt: number) { const [x, y, z] = [t.x, t.y, t.z].map((v, i) => this.lean[i].to(v, dt) / 3); if (Math.abs(x) + Math.abs(y) + Math.abs(z) < .0005) return; exp(x, y, z, q1); for (const n of ['spine', 'chest', 'upperChest']) this.b[n].quaternion.multiply(q1) }
  /** Eyes first, then head and neck, and the chest only when it is far to the side. Matrices must be up to date. */
  gaze(to: THREE.Vector3 | null, root: THREE.Object3D, dt: number, over = false) {
    const B = this.b, h = a1.setFromMatrixPosition(B.head.matrixWorld), R = facing(root, q1.clone()); let y = 0, p = 0, see = false
    if (to) { const d = a2.copy(to).sub(h).applyQuaternion(q2.copy(R).invert()), yy = Math.atan2(d.x, d.z), far = Math.hypot(d.x, d.z); this.away = Math.abs(yy) > (this.away ? 1.9 : 2.25) || d.length() < .12; if (!this.away) { see = true; y = clamp(yy, -1.3, 1.3); p = clamp(Math.atan2(d.y, far), -.75, .8) } }
    const w = this.heed.to(see ? 1 : 0, dt) * (over ? clamp((a2.set(0, 1, 0).transformDirection((B.upperChest ?? B.chest).matrixWorld).y - .45) * 2.2, 0, 1) : 1) /* nobody looks around head over heels */, Y = this.yaw.to(see ? y : this.yaw.x * .9, dt), P = this.pitch.to(see ? p : this.pitch.x * .9, dt); let ey = 0, ep = 0
    if (w > .003) {
      const chest = clamp(Math.abs(Y) - .45, 0, 1) * .45 * Math.sign(Y) * w; if (Math.abs(chest) > .002) { q2.setFromAxisAngle(a3.set(0, 1, 0).applyQuaternion(R), chest); const c = B.upperChest ?? B.chest; facing(c.parent!, q3); facing(c, q4).premultiply(q2); c.quaternion.copy(q3.invert()).multiply(q4); c.updateMatrixWorld(true) }
      const H = facing(B.head, q3.clone()), f = a2.set(0, 0, 1).applyQuaternion(H).applyQuaternion(q2.copy(R).invert()), y0 = Math.atan2(f.x, f.z), p0 = Math.asin(clamp(f.y, -1, 1)), dy = clamp((Y - y0) * w * .94, -1.25, 1.25), dp = clamp((P - p0) * w * .9, -.8, .8)
      const full = q4.setFromAxisAngle(a3.set(Math.cos(Y), 0, -Math.sin(Y)).applyQuaternion(R), -dp).multiply(q5.setFromAxisAngle(a4.set(0, 1, 0).applyQuaternion(R), dy)).clone(), part = Q().slerp(full, .42), NW = facing(B.neck, Q()).premultiply(part); facing(B.neck.parent!, q1); B.neck.quaternion.copy(q1.invert()).multiply(NW); B.head.quaternion.copy(NW.invert()).multiply(H.premultiply(full)); ey = clamp(y - Y, -.34, .34) * w; ep = clamp(p - P, -.2, .2) * w
    }
    const ex = this.eyes.x.to(ey, dt), ee = this.eyes.y.to(ep, dt); for (const s of ['eyeL', 'eyeR']) B[s]?.quaternion.setFromEuler(new THREE.Euler(-ee, ex, 0))
  }
  /** Keeps a standing foot on its spot and above the floor, and takes a small step when the body has moved away from it. Matrices must be up to date. */
  plant(root: THREE.Object3D, floor: number, size: number, on: boolean, hold: boolean, dt: number) {
    const B = this.b, [y, e] = fading(.045, dt), head = facing(root, q1), yaw = Math.atan2(2 * (head.w * head.y + head.x * head.z), 1 - 2 * (head.y * head.y + head.x * head.x))
    for (const s of ['L', 'R'] as const) {
      const F = this.feet[s], other = this.feet[s === 'L' ? 'R' : 'L'], foot = B[`foot${s}`], now = V().setFromMatrixPosition(foot.matrixWorld), toe = a2.setFromMatrixPosition(B[`toes${s}`].matrixWorld), low = (toe.y - floor) / size, speed = dt > 0 && !F.fresh ? Math.hypot(now.x - F.last.x, now.z - F.last.z) / dt / size : 9
      if (F.fresh || now.distanceTo(F.last) > 1.2) { F.lock = false; F.o.set(0, 0, 0); F.v.set(0, 0, 0); F.step = 0; F.dy = 0 } F.fresh = false; const goal = now.clone(); let dy = 0
      if (!on) { if (F.lock) { F.lock = false; F.o.copy(F.out).sub(now); F.v.set(0, 0, 0) } }
      else if (!F.lock) { if (hold && low < .078 && speed < .9 && F.step <= 0) { F.lock = true; F.at.copy(F.out.lengthSq() ? a3.copy(now).add(F.o) : now); F.o.set(0, now.y - now.y, 0); F.v.set(0, 0, 0); F.yaw = yaw + F.dy } }
      else { const off = Math.hypot(F.at.x - now.x, F.at.z - now.z) / size, twist = Math.abs(Math.atan2(Math.sin(F.yaw - yaw), Math.cos(F.yaw - yaw))), leave = !hold || low > .125 || speed > 1.7, far = (off > .085 || twist > .55) && other.step <= 0 || off > .2 || twist > 1; if (leave || far) { F.lock = false; F.o.copy(F.at).sub(now); F.o.y = 0; F.v.set(0, 0, 0); if (!leave) F.step = .2 } }
      if (F.lock) { goal.x = F.at.x; goal.z = F.at.z; dy = Math.atan2(Math.sin(F.yaw - yaw), Math.cos(F.yaw - yaw)) } else { for (const k of ['x', 'y', 'z'] as const) { const j = F.v[k] + F.o[k] * y; F.o[k] = e * (F.o[k] + j * dt); F.v[k] = e * (F.v[k] - j * y * dt) } goal.add(F.o); dy = F.dy * e }
      F.dy = dy; if (F.step > 0) { F.step -= dt; goal.y += Math.sin(Math.PI * clamp(F.step / .2, 0, 1)) * .055 * size } goal.y += Math.max(0, .018 * size - (toe.y - floor) - (goal.y - now.y), .085 * size - (goal.y - floor)) * (on ? 1 : 0); F.last.copy(now); F.out.copy(goal)
      if (goal.distanceToSquared(now) > 1e-7) bend(B[`upperLeg${s}`], B[`lowerLeg${s}`], foot, goal, a4.set(Math.sin(yaw), .2, Math.cos(yaw)).clone(), true); if (Math.abs(dy) > .004) { B[`upperLeg${s}`].updateMatrixWorld(true); facing(foot.parent!, q2); facing(foot, q3).premultiply(q4.setFromAxisAngle(YUP, dy)); foot.quaternion.copy(q2.invert()).multiply(q3) }
    }
  }
  /** After a jump to another place the feet start afresh. */
  lost() { this.feet.L.fresh = this.feet.R.fresh = true }
}
