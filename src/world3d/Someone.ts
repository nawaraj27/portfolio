import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { dress, type Tints } from './look'
import type { Stories, Story } from './story'

/** The longest piece of time worked out at once. A slow screen gets more pieces per picture, never a slower story. */
export const STEP = 1 / 60
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, CURL = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3()
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI }
export type Gait = 'walk' | 'run' | 'sneak'
type Play = { loop?: boolean; fade?: number; speed?: number; from?: number }
type Pace = { mean: number; curve: number[] }
/** How fast the planted foot moves back through a clip, so that feet do not slide. */
function pace(root: THREE.Object3D, clip: THREE.AnimationClip, lift: number): Pace {
  const m = new THREE.AnimationMixer(root), feet = ['toesL', 'toesR'].map((n) => root.getObjectByName(n)!), p = new THREE.Vector3(), N = 40, at: [number, number][][] = [[], []]
  m.clipAction(clip).play(); for (let i = 0; i <= N; i++) { m.setTime(clip.duration * i / N * .999); root.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(p); at[k].push([p.z, p.y]) }) }
  m.stopAllAction(); m.uncacheRoot(root); const low = Math.min(...at.flat().map((q) => q[1])), raw: (number | null)[] = []
  for (let i = 1; i <= N; i++) { const back = at.filter((t) => t[i][1] < low + lift).map((t) => (t[i - 1][0] - t[i][0]) * N / clip.duration).filter((v) => v > 0); raw.push(back.length ? Math.max(...back) : null) }
  const down = raw.filter((v) => v !== null), mean = down.reduce((a, b) => a + b, 0) / down.length, full = raw.map((v) => v ?? mean)
  return { mean, curve: full.map((_, i) => .2 * mean + .8 * ([-1, 0, 1].reduce((a, k) => a + full[(i + k + N) % N], 0) / 3)) }
}
const RATE: Record<Gait, number> = { walk: 1.25, run: 1, sneak: 1.5 }
let speeds: Record<Gait, Pace> | null = null
/** Clips that are made for another ground height: the lowest part of the body is kept on the floor. */
const DOWN = /^(lie|getup|fallA|fallB|sit|pushups|diveL|diveR)$/
export type Mood = 'joy' | 'browUp'
export type Look = Tints & { size?: number; extras?: (o: { head: THREE.Object3D; chest: THREE.Object3D; hips: THREE.Object3D }) => void; pace?: number }

/** One person of the valley: a mesh on a skeleton, a mood, and a routine. Time passes in small steps; the pose itself is worked out once per picture, or when a story needs to know where a hand is. */
export class Someone {
  root = new THREE.Group(); body: THREE.Object3D; bones: Record<string, THREE.Object3D> = {}; lines: THREE.Object3D[]; inked = true; casts = true; name: string; size: number
  clip = 'idle'; look: THREE.Vector3 | (() => THREE.Vector3) | null = null; y = 0; rush: number; /** A point in the world that both arms stretch towards, and how much. */ reach: { to: THREE.Vector3; k: number } | null = null; fistTo = { L: .12, R: .12 }
  private fist = { L: .12, R: .12 }; private mixer: THREE.AnimationMixer; private clips: Map<string, THREE.AnimationClip>; private now: THREE.AnimationAction | null = null; private time = 0; private length = 1; private speed = 1; private loop = true; private due = 0
  private faces: THREE.SkinnedMesh[] = []; private mood = { joy: 0, browUp: 0 }; private moodTo = { joy: 0, browUp: 0 }; private heading = 0; private turnTo = 0; private trip: { x: number; z: number; gait: Gait } | null = null; private lean = 0
  private fingers: { o: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3; k: number; side: 'L' | 'R' }[] = []; private blink = 1 + Math.random() * 3; private gaze = { x: 0, y: 0 }; private lift = 0; private t = Math.random() * 9; private sash = { a: 0, v: 0, h: 0 }

  constructor(name: string, gltf: GLTF, look: Look = {}) {
    this.name = name; this.size = look.size ?? 1; this.rush = look.pace ?? 1; this.body = clone(gltf.scene); this.lines = dress(this.body, look)
    this.body.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.morphTargetDictionary && Object.keys(m.morphTargetDictionary).length) this.faces.push(m) })
    const sk = this.faces[0].skeleton; sk.bones.forEach((o, i) => { const f = /^(index|middle|ring|little)[123]([LR])$/.exec(o.name); if (!f) return; const q = new THREE.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()).invert(); this.fingers.push({ o, rest: o.quaternion.clone(), axis: new THREE.Vector3(0, 0, -1).applyQuaternion(q), k: f[2] === 'L' ? 1 : -1, side: f[2] as 'L' | 'R' }) })
    this.root.add(this.body); this.root.scale.setScalar(this.size); this.clips = new Map(gltf.animations.map((a) => [a.name, a])); this.mixer = new THREE.AnimationMixer(this.body)
    speeds ??= { walk: pace(this.body, this.clips.get('walk')!, .07), run: pace(this.body, this.clips.get('run')!, .08), sneak: pace(this.body, this.clips.get('sneak')!, .05) }
    look.extras?.({ head: this.bones.head, chest: this.bones.upperChest ?? this.bones.chest, hips: this.bones.hips }); this.play('idle', { from: Math.random() })
  }
  get x() { return this.root.position.x } get z() { return this.root.position.z } get angle() { return this.heading } get moving() { return !!this.trip }
  place(x: number, z: number, angle = 0, y = 0) { this.y = y; this.root.position.set(x, y, z); this.heading = this.turnTo = angle; this.root.rotation.y = angle; this.trip = null; return this }
  /** Starts a clip, blending from the current one. Returns its length in seconds. */
  play(name: string, { loop = true, fade = .18, speed = 1, from = 0 }: Play = {}) {
    const clip = this.clips.get(name); if (!clip) throw new Error(`No clip ${name}`); const a = this.mixer.clipAction(clip), old = this.now; this.clip = name; this.speed = speed; this.loop = loop; this.length = clip.duration
    if (old === a && loop && a.isRunning()) { a.timeScale = speed; return clip.duration / speed }
    this.flush(); a.reset(); a.time = this.time = from * clip.duration; a.timeScale = speed; a.loop = loop ? THREE.LoopRepeat : THREE.LoopOnce; a.clampWhenFinished = true; a.setEffectiveWeight(1); a.play(); if (old && old !== a) a.crossFadeFrom(old, fade, false); this.now = a; return (clip.duration * (1 - from)) / speed
  }
  /** Where in its clip this person is, 0 to 1. */
  get beat() { return Math.min(1, this.time / this.length) }
  face(a: number) { this.turnTo = a }
  faceTo(x: number, z: number) { this.turnTo = Math.atan2(x - this.x, z - this.z) }
  feel(k: Mood, v: number) { this.moodTo[k] = v }
  calm() { this.moodTo.joy = this.moodTo.browUp = 0; this.look = null }
  stop() { if (this.trip) { this.trip = null; this.play('idle') } }

  // ---- what stories are made of
  *go(x: number, z: number, gait: Gait = 'walk'): Story { if (Math.hypot(x - this.x, z - this.z) < .05) return; const trip = this.trip = { x, z, gait }; this.faceTo(x, z); this.play(gait, { fade: .16, speed: RATE[gait] * this.rush }); try { yield () => this.trip !== trip } finally { if (this.trip === trip) this.stop() } }
  /** Turns until facing a point. */
  *turn(x: number, z: number): Story { this.faceTo(x, z); yield () => Math.abs(wrap(this.turnTo - this.heading)) < .12 }
  /** Plays a whole move. Each cue is a moment in the move, 0 to 1, and what happens then, in that very step. */
  *act(clip: string, cues: [at: number, f: () => void][] = [], o: Play & { rest?: string | null } = {}): Story { this.play(clip, { loop: false, ...o }); for (const [at, f] of cues) { yield () => this.beat >= at; f() } yield () => this.beat >= .97; if (o.rest !== null) this.play(o.rest ?? 'idle', { fade: .26 }) }
  *hold(clip: string, seconds: number, o: Play = {}): Story { this.play(clip, o); yield seconds }

  // ---- hands
  /** Puts a thing in the hand. `pole`: its long side runs through the fist, as with an axe, a rod or a cup. */
  give(o: THREE.Object3D, side: 'L' | 'R' = 'R', pole = true) { const s = side === 'R' ? -1 : 1; this.bones[`hand${side}`].add(o); if (pole) { const y = new THREE.Vector3(s * .5, 0, .866), z = new THREE.Vector3(s * .866, 0, -.5); o.position.set(s * .072, -.036, 0); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)) } this.fistTo[side] = pole ? 1 : .45; return o }
  empty() { this.fistTo = { L: .12, R: .12 } }
  at(bone: string, out = new THREE.Vector3()) { this.flush(); return this.bones[bone].getWorldPosition(out) }
  /** Halfway between the palms, in the coordinates of `space`. */
  between(space: THREE.Object3D, out = new THREE.Vector3()) { this.flush(); return space.worldToLocal(out.copy(this.bones.handL.localToWorld(A.set(.085, -.03, 0))).add(this.bones.handR.localToWorld(B.set(-.085, -.03, 0))).multiplyScalar(.5)) }
  palm(space: THREE.Object3D, side: 'L' | 'R' = 'R', down = .03, out = new THREE.Vector3()) { this.flush(); return space.worldToLocal(this.bones[`hand${side}`].localToWorld(out.set(side === 'R' ? -.085 : .085, -down, 0))) }

  /** Time passes. Cheap: no bones are touched here. */
  step(dt: number) {
    const r = this.root; this.t += dt; this.due += dt; this.time += dt * this.speed; if (this.loop && this.time >= this.length) this.time %= this.length
    if (this.trip) {
      const k = this.trip, dx = k.x - r.position.x, dz = k.z - r.position.z, d = Math.hypot(dx, dz), c = speeds![k.gait].curve, s = c[Math.floor(this.time / this.length * c.length) % c.length] * RATE[k.gait] * this.rush * this.size * dt; this.turnTo = Math.atan2(dx, dz)
      if (d <= s) { r.position.x = k.x; r.position.z = k.z; this.trip = null; this.play('idle', { fade: k.gait === 'run' ? .2 : .25 }) } else { const f = clamp(1 - Math.abs(wrap(this.turnTo - this.heading)) / 2.2, .12, 1); r.position.x += dx / d * s * f; r.position.z += dz / d * s * f }
    }
    const turn = wrap(this.turnTo - this.heading) * (1 - Math.exp(-dt * 9)); this.heading += turn; r.rotation.y = this.heading; this.lean += ((this.trip ? clamp(-turn / dt * .05, -.22, .22) * (this.trip.gait === 'run' ? 1 : .4) : 0) - this.lean) * (1 - Math.exp(-dt * 7)); r.position.y = this.y
    const q = this.sash; q.v += (-q.a * 70 - q.v * 6 - turn / dt * .5 + (this.trip ? Math.sin(this.t * 11) * 4 : Math.sin(this.t * 1.7) * .8)) * dt; q.a = clamp(q.a + q.v * dt, -1, 1)
  }
  /** Works out the pose for the time that has passed. */
  flush() {
    const dt = this.due; if (dt <= 0) { this.root.updateWorldMatrix(true, true); return } this.due = 0; const B = this.bones; this.mixer.update(dt); this.body.rotation.z = this.lean
    const down = DOWN.test(this.clip); let want = 0
    if (down && !(this.clip === 'fallA' && this.beat < .5)) { this.body.updateWorldMatrix(true, true); const base = this.root.getWorldPosition(A).y, low = Math.min(...(['hips', 'head', 'footL', 'footR', 'handL', 'handR', 'lowerLegL', 'lowerLegR'] as const).map((n) => (this.bones[n]?.getWorldPosition(new THREE.Vector3()).y - base) / this.size - this.lift - (n === 'hips' ? .11 : n === 'head' ? .10 : n[0] === 'f' ? .085 : n[0] === 'l' ? .06 : .03))); want = -low }
    this.lift += (want - this.lift) * (1 - Math.exp(-dt * 16)); this.body.position.y = this.lift
    let gx = 0, gy = 0; const at = typeof this.look === 'function' ? this.look() : this.look
    if (at && !down) { B.head.getWorldPosition(A); const world = this.root.getWorldQuaternion(CURL), front = new THREE.Vector3(0, 0, 1).applyQuaternion(world), yaw = wrap(Math.atan2(at.x - A.x, at.z - A.z) - Math.atan2(front.x, front.z)), up = Math.atan2(at.y - A.y, Math.hypot(at.x - A.x, at.z - A.z)); if (Math.abs(yaw) < 2) { gx = clamp(yaw, -.8, .8); gy = clamp(up, -.4, .6) } }
    const e = 1 - Math.exp(-dt * 6); this.gaze.x += (gx - this.gaze.x) * e; this.gaze.y += (gy - this.gaze.y) * e; B.head.rotateY(this.gaze.x * .55); B.head.rotateX(-this.gaze.y * .65); B.neck.rotateY(this.gaze.x * .22); (B.upperChest ?? B.chest).rotateY(this.gaze.x * .18)
    for (const s of ['L', 'R'] as const) this.fist[s] += (this.fistTo[s] - this.fist[s]) * (1 - Math.exp(-dt * 16)); for (const f of this.fingers) f.o.quaternion.copy(f.rest).multiply(CURL.setFromAxisAngle(f.axis, f.k * this.fist[f.side] * .95))
    if (this.reach && this.reach.k > .01) this.stretch(this.reach.to, this.reach.k)
    for (const [n, k] of [['sashL1', .5], ['sashL2', .7], ['sashR1', .4], ['sashR2', .8]] as const) if (B[n]) B[n].rotation.z = this.sash.a * k * .4
    this.blink -= dt; const shut = this.blink < .15 ? Math.sin(Math.PI * Math.max(0, this.blink) / .15) : 0; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4; for (const k of ['joy', 'browUp'] as const) this.mood[k] += (this.moodTo[k] - this.mood[k]) * (1 - Math.exp(-dt * 13))
    const dizzy = /^(fallA|lie)$/.test(this.clip) && this.beat > .5 ? 1 : shut; for (const m of this.faces) for (const [k, i] of Object.entries(m.morphTargetDictionary!)) m.morphTargetInfluences![i] = k.startsWith('blink') ? dizzy : k === 'joy' ? this.mood.joy : k === 'browUp' ? this.mood.browUp : 0
    this.root.updateWorldMatrix(true, true)
  }

  /** Turns shoulder, then elbow, so that the arms point at something. */
  private stretch(to: THREE.Vector3, k: number) { const B = this.bones; for (const s of ['L', 'R']) for (const [a, b] of [[`upperArm${s}`, `lowerArm${s}`], [`lowerArm${s}`, `hand${s}`]]) { const o = B[a], tip = B[b]; if (!o || !tip) continue; o.updateWorldMatrix(true, true); const from = o.getWorldPosition(new THREE.Vector3()), have = tip.getWorldPosition(new THREE.Vector3()).sub(from).normalize(), want = to.clone().sub(from).normalize(), turn = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(have, want), k), up = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(up.clone().invert().multiply(turn).multiply(up)) } }

  // ---- a life of their own
  mind: (() => Story) | null = null; private stopNow: (() => void) | null = null; busy = false; /** How many shared stories hold this person now: a show that ends late must not send somebody home who already plays in a game. */ private lent = 0
  /** Their everyday routine: it starts again whenever they have nothing else to do. */
  live(st: Stories, mind: () => Story) { this.mind = mind; this.rest(st) }
  private rest(st: Stories) { this.stopNow?.(); this.stopNow = this.mind ? st.start(loop(this.mind)) : null }
  /** Something happens to them: they drop what they are doing, and go back to their routine afterwards. */
  interrupt(st: Stories, s: Story) { this.stopNow?.(); this.busy = true; const me = this; this.stopNow = st.start((function* (): Story { try { yield s } finally { me.busy = me.lent > 0; me.empty(); me.calm() } me.stopNow = null; if (!me.lent) me.rest(st) })()) }
  /** Takes part in a shared story: the routine rests until it is given back. */
  *lend(st: Stories, s: Story): Story { this.stopNow?.(); this.stopNow = null; this.busy = true; this.lent++; try { yield s } finally { if (!--this.lent) { this.busy = false; this.calm(); this.empty(); this.rest(st) } } }
}
function* loop(mind: () => Story): Story { for (;;) { yield mind(); yield .05 } }
