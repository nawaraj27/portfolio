import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { bend, Body, type Move, movesOf } from './body'
import { dress, type Tints } from './look'
import type { Stories, Story } from './story'

/** The longest piece of time worked out at once. A slow screen gets more pieces per picture, never a slower story. */
export const STEP = 1 / 60
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, CURL = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3()
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI }
export type Gait = 'walk' | 'run' | 'sneak'
type Play = { loop?: boolean; fade?: number; speed?: number; from?: number }
type Pace = { mean: number; curve: number[]; /** When each foot comes down, 0 to 1. */ falls: number[] }
/** How fast the planted foot moves back through a move, so that feet do not slide. */
function pace(root: THREE.Object3D, body: Body, move: Move, lift: number): Pace {
  const feet = ['toesL', 'toesR'].map((n) => root.getObjectByName(n)!), p = new THREE.Vector3(), N = 40, at: [number, number][][] = [[], []]
  for (let i = 0; i <= N; i++) { body.pose(move, move.length * i / N * .999, true, 0); root.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(p); at[k].push([p.z, p.y]) }) }
  const low = Math.min(...at.flat().map((q) => q[1])), raw: (number | null)[] = []
  for (let i = 1; i <= N; i++) { const back = at.filter((t) => t[i][1] < low + lift).map((t) => (t[i - 1][0] - t[i][0]) * N / move.length).filter((v) => v > 0); raw.push(back.length ? Math.max(...back) : null) }
  const down = raw.filter((v) => v !== null), mean = down.reduce((a, b) => a + b, 0) / down.length, full = raw.map((v) => v ?? mean)
  const falls = at.map((t) => { let b = 0, most = 0; for (let i = 1; i <= N; i++) if (t[i - 1][1] >= low + lift && t[i][1] < low + lift && t[i][0] > most - 9) { b = i; most = t[i][0] } return b / N })
  return { falls, mean, curve: full.map((_, i) => .2 * mean + .8 * ([-1, 0, 1].reduce((a, k) => a + full[(i + k + N) % N], 0) / 3)) }
}
const RATE: Record<Gait, number> = { walk: 1.25, run: 1, sneak: 1.5 }
let speeds: Record<Gait, Pace> | null = null
/** Clips that are made for another ground height: the lowest part of the body is kept on the floor. */
const DOWN = /^(lie|getup|fallA|fallB|sit|pushups|diveL|diveR|roll|tumble)$/, SEATED = /^(drive|sit|type|lie)$/
export type Mood = 'joy' | 'browUp'
export type Look = Tints & { size?: number; extras?: (o: { head: THREE.Object3D; chest: THREE.Object3D; hips: THREE.Object3D }) => void; pace?: number }

/** One person of the valley: a mesh on a skeleton, a mood, and a routine. Time passes in small steps; the pose itself is worked out once per picture, or when a story needs to know where a hand is. */
export class Someone {
  static ground = (g: Gait) => speeds?.[g].mean ?? 2
  root = new THREE.Group(); body: THREE.Object3D; bones: Record<string, THREE.Object3D> = {}; lines: THREE.Object3D[]; inked = true; casts = true; name: string; size: number
  clip = 'idle'; look: THREE.Vector3 | (() => THREE.Vector3) | null = null; y = 0; rush: number; /** A point in the world that the arms, or one of them, stretch towards, and how much. */ reach: { to: THREE.Vector3; k: number; side?: 'L' | 'R' } | null = null; /** Where a palm belongs, for as long as it holds something: world points. */ grip: { L?: () => THREE.Vector3; R?: () => THREE.Vector3 } = {}; /** Extra bend of the back: forward, turned, sideways. */ tilt = { x: 0, y: 0, z: 0 }; /** Feet stay where they stand. */ stand = true; /** A foot comes down. */ onStep: (() => void) | null = null; fistTo = { L: .12, R: .12 }
  private fist = { L: .12, R: .12 }; private moves: Map<string, Move>; private now!: Move; private bones2: Body; private held = { L: 0, R: 0 }; private go2 = 1; private time = 0; private length = 1; private speed = 1; private loop = true; private due = 0
  private faces: THREE.SkinnedMesh[] = []; private mood = { joy: 0, browUp: 0 }; private moodTo = { joy: 0, browUp: 0 }; private heading = 0; private turnTo = 0; private trip: { x: number; z: number; gait: Gait } | null = null; private lean = 0
  private fingers: { o: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3; k: number; side: 'L' | 'R' }[] = []; private blink = 1 + Math.random() * 3; private lift = 0; private t = Math.random() * 9; private sash = { a: 0, v: 0, h: 0 }

  constructor(name: string, gltf: GLTF, look: Look = {}) {
    this.name = name; this.size = look.size ?? 1; this.rush = look.pace ?? 1; this.body = clone(gltf.scene); this.lines = dress(this.body, look)
    this.body.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.morphTargetDictionary && Object.keys(m.morphTargetDictionary).length) this.faces.push(m) })
    const sk = this.faces[0].skeleton; sk.bones.forEach((o, i) => { const f = /^(index|middle|ring|little)[123]([LR])$/.exec(o.name); if (!f) return; const q = new THREE.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()).invert(); this.fingers.push({ o, rest: o.quaternion.clone(), axis: new THREE.Vector3(0, 0, -1).applyQuaternion(q), k: f[2] === 'L' ? 1 : -1, side: f[2] as 'L' | 'R' }) })
    this.root.add(this.body); this.root.scale.setScalar(this.size); this.moves = movesOf(gltf); this.bones2 = new Body(this.bones)
    if (!speeds) { const b = new Body(this.bones), m = this.moves; this.root.scale.setScalar(1); speeds = { walk: pace(this.body, b, m.get('walk')!, .07), run: pace(this.body, b, m.get('run')!, .08), sneak: pace(this.body, b, m.get('sneak')!, .05) }; this.root.scale.setScalar(this.size) }
    look.extras?.({ head: this.bones.head, chest: this.bones.upperChest ?? this.bones.chest, hips: this.bones.hips }); this.play('idle', { from: Math.random() })
  }
  get x() { return this.root.position.x } get z() { return this.root.position.z } get angle() { return this.heading } get moving() { return !!this.trip }
  place(x: number, z: number, angle = 0, y = 0) { this.y = y; this.root.position.set(x, y, z); this.heading = this.turnTo = angle; this.root.rotation.y = angle; this.trip = null; this.go2 = 1; this.bones2.lost(); return this }
  /** Starts a clip, blending from the current one. Returns its length in seconds. */
  play(name: string, { loop = true, fade = .18, speed = 1, from = 0 }: Play = {}) {
    const m = this.moves.get(name); if (!m) throw new Error(`No move ${name}`); if (/^(lie|sit|pushups)$/.test(name) || /^(lie|sit|pushups)$/.test(this.clip)) fade = Math.max(fade, .45) /* down to the ground and up again takes its time */; this.speed = speed; this.clip = name
    if (this.now === m && loop && this.loop) return m.length / speed
    this.flush(); if (this.now?.step) { const d = this.bones2.forward(this.now) * this.size; this.root.position.x += Math.sin(this.heading) * d; this.root.position.z += Math.cos(this.heading) * d } this.now = m; this.loop = loop; this.length = m.length; this.time = from * m.length; this.bones2.change(m, this.time, loop, speed, fade); return (m.length * (1 - from)) / speed
  }
  /** Where in its clip this person is, 0 to 1. */
  get beat() { return Math.min(1, this.time / this.length) }
  face(a: number) { this.turnTo = a }
  faceTo(x: number, z: number) { this.turnTo = Math.atan2(x - this.x, z - this.z) }
  feel(k: Mood, v: number) { this.moodTo[k] = v }
  calm() { this.moodTo.joy = this.moodTo.browUp = 0; this.look = null; this.tilt.x = this.tilt.y = this.tilt.z = 0 }
  stop() { if (this.trip) { this.trip = null; this.play('idle') } }

  // ---- what stories are made of
  *go(x: number, z: number, gait: Gait = 'walk'): Story { if (Math.hypot(x - this.x, z - this.z) < .05) return; const trip = this.trip = { x, z, gait }; this.faceTo(x, z); this.go2 = .45; this.play(gait, { fade: .16, speed: RATE[gait] * this.rush }); try { yield () => this.trip !== trip } finally { if (this.trip === trip) this.stop() } }
  /** Turns until facing a point. */
  *turn(x: number, z: number): Story { this.faceTo(x, z); yield () => Math.abs(wrap(this.turnTo - this.heading)) < .12 }
  /** Plays a whole move. Each cue is a moment in the move, 0 to 1, and what happens then, in that very step. */
  *act(clip: string, cues: [at: number, f: () => void][] = [], o: Play & { rest?: string | null } = {}): Story { this.play(clip, { loop: false, ...o }); for (const [at, f] of cues) { yield () => this.beat >= at; f() } yield () => this.beat >= .97; if (o.rest !== null) this.play(o.rest ?? 'idle', { fade: .26 }) }
  *hold(clip: string, seconds: number, o: Play = {}): Story { this.play(clip, o); yield seconds }

  // ---- hands
  /** Puts a thing in the hand. `pole`: its long side runs through the fist, as with an axe, a rod or a cup. */
  give(o: THREE.Object3D, side: 'L' | 'R' = 'R', pole = true) { const s = side === 'R' ? -1 : 1; this.bones[`hand${side}`].add(o); if (pole) { const y = new THREE.Vector3(s * .5, 0, .866), z = new THREE.Vector3(s * .866, 0, -.5); o.position.set(s * .072, -.036, 0); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)) } this.fistTo[side] = pole ? 1 : .45; return o }
  empty() { this.fistTo = { L: .12, R: .12 }; this.grip = {} }
  at(bone: string, out = new THREE.Vector3()) { this.flush(); return this.bones[bone].getWorldPosition(out) }
  /** Halfway between the palms, in the coordinates of `space`. */
  between(space: THREE.Object3D, out = new THREE.Vector3()) { this.flush(); return space.worldToLocal(out.copy(this.bones.handL.localToWorld(A.set(.085, -.03, 0))).add(this.bones.handR.localToWorld(B.set(-.085, -.03, 0))).multiplyScalar(.5)) }
  palm(space: THREE.Object3D, side: 'L' | 'R' = 'R', down = .03, out = new THREE.Vector3()) { this.flush(); return space.worldToLocal(this.bones[`hand${side}`].localToWorld(out.set(side === 'R' ? -.085 : .085, -down, 0))) }

  /** Time passes. Cheap: no bones are touched here. */
  step(dt: number) {
    const r = this.root; this.t += dt; this.due += dt
    // a walk gathers pace in its first steps and slows down before the end, and the legs do the same
    if (this.trip) { const d = Math.hypot(this.trip.x - r.position.x, this.trip.z - r.position.z), near = this.trip.gait === 'run' ? .7 : .35; this.go2 = Math.min(1, this.go2 + dt * 3.2, .5 + d / near * .5) }
    const was = this.time / this.length; this.time += dt * this.speed * (this.trip ? this.go2 : 1); if (this.onStep && (this.clip === 'run' || this.clip === 'walk' || this.clip === 'sneak') && this.y < .05) { const q = this.time / this.length; for (const f of speeds![this.clip].falls) if (was < f && q >= f || q >= 1 + f) this.onStep() } if (this.loop && this.time >= this.length) this.time %= this.length
    if (this.trip) {
      const k = this.trip, dx = k.x - r.position.x, dz = k.z - r.position.z, d = Math.hypot(dx, dz), c = speeds![k.gait].curve, s = c[Math.floor(this.time / this.length * c.length) % c.length] * RATE[k.gait] * this.rush * this.size * this.go2 * dt; this.turnTo = Math.atan2(dx, dz)
      if (d <= s) { r.position.x = k.x; r.position.z = k.z; this.trip = null; this.play('idle', { fade: k.gait === 'run' ? .24 : .28 }) } else { const f = clamp(1 - Math.abs(wrap(this.turnTo - this.heading)) / 2.2, .12, 1); r.position.x += dx / d * s * f; r.position.z += dz / d * s * f }
    }
    const turn = wrap(this.turnTo - this.heading) * (1 - Math.exp(-dt * 9)); this.heading += turn; r.rotation.y = this.heading; this.lean += ((this.trip ? clamp(-turn / dt * .05, -.22, .22) * (this.trip.gait === 'run' ? 1 : .4) : 0) - this.lean) * (1 - Math.exp(-dt * 7)); r.position.y = this.y
    const q = this.sash; q.v += (-q.a * 70 - q.v * 6 - turn / dt * .5 + (this.trip ? Math.sin(this.t * 11) * 4 : Math.sin(this.t * 1.7) * .8)) * dt; q.a = clamp(q.a + q.v * dt, -1, 1)
  }
  /** Works out the pose for the time that has passed. */
  flush() {
    const dt = this.due; if (dt <= 0) { this.root.updateWorldMatrix(true, true); return } this.due = 0; const B = this.bones, K = this.bones2; K.pose(this.now, this.time, this.loop, dt); K.tilt(this.tilt, dt); this.body.rotation.z = this.lean
    const down = DOWN.test(this.clip); let want = 0
    if (down && !(this.clip === 'fallA' && this.beat < .5)) { this.body.updateWorldMatrix(true, true); const base = this.root.getWorldPosition(A).y, low = Math.min(...(['hips', 'head', 'footL', 'footR', 'handL', 'handR', 'lowerLegL', 'lowerLegR', 'upperChest'] as const).map((n) => (this.bones[n]?.getWorldPosition(new THREE.Vector3()).y - base) / this.size - this.lift - (n === 'hips' ? .11 : n === 'upperChest' ? .12 : n === 'head' ? .10 : n[0] === 'f' ? .085 : n[0] === 'l' ? .06 : .03))); want = -low }
    this.lift += (want - this.lift) * (1 - Math.exp(-dt * 16)); this.body.position.y = this.lift; this.root.updateWorldMatrix(true, true)
    const at = typeof this.look === 'function' ? this.look() : this.look; K.gaze(down && !this.clip.startsWith('dive') ? null : at, this.root, dt, this.clip === 'roll' || this.clip === 'tumble')
    const floor = this.root.matrixWorld.elements[13] - this.y; K.plant(this.root, floor, this.size, this.stand && !down && this.y < .012 && !SEATED.test(this.clip), this.clip !== 'run', dt); this.body.updateMatrixWorld(true)
    for (const s of ['L', 'R'] as const) this.fist[s] += (this.fistTo[s] - this.fist[s]) * (1 - Math.exp(-dt * 16)); for (const f of this.fingers) f.o.quaternion.copy(f.rest).multiply(CURL.setFromAxisAngle(f.axis, f.k * this.fist[f.side] * .95))
    const go = this.reach ?? this.let; if (this.reach) this.let = { ...this.reach, to: this.reach.to.clone() }; else if (this.let && (this.let.k -= dt * 6) <= 0) this.let = null // arms come back, they do not jump back
    if (go && go.k > .01) for (const s of ['L', 'R'] as const) if (!go.side || go.side === s) this.arm(s, go.to, go.k)
    for (const s of ['L', 'R'] as const) { const g = this.grip[s]; this.held[s] = clamp(this.held[s] + (g ? dt : -dt) * 7, 0, 1); if (g && this.held[s]) this.arm(s, g(), this.held[s]) }
    for (const s of ['L', 'R'] as const) this.settle(s, dt)
    for (const [n, k] of [['sashL1', .5], ['sashL2', .7], ['sashR1', .4], ['sashR2', .8]] as const) if (B[n]) B[n].rotation.z = this.sash.a * k * .4
    this.blink -= dt; const shut = this.blink < .15 ? Math.sin(Math.PI * Math.max(0, this.blink) / .15) : 0; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4; for (const k of ['joy', 'browUp'] as const) this.mood[k] += (this.moodTo[k] - this.mood[k]) * (1 - Math.exp(-dt * 13))
    const dizzy = /^(fallA|lie)$/.test(this.clip) && this.beat > .5 ? 1 : shut; for (const m of this.faces) for (const [k, i] of Object.entries(m.morphTargetDictionary!)) m.morphTargetInfluences![i] = k.startsWith('blink') ? dizzy : k === 'joy' ? this.mood.joy : k === 'browUp' ? this.mood.browUp : 0
    this.root.updateWorldMatrix(true, true)
  }

  /** Shoulder and elbow bend so that the palm comes to a point, as far as the arm reaches. */
  private arm(s: 'L' | 'R', to: THREE.Vector3, k: number) {
    const B = this.bones, three = [B[`upperArm${s}`], B[`lowerArm${s}`], B[`hand${s}`]], was = three.map((o) => o.quaternion.clone()), hand = three[2].getWorldPosition(new THREE.Vector3()), palm = three[2].localToWorld(new THREE.Vector3(s === 'R' ? -.085 : .085, -.03, 0)), side = new THREE.Vector3(s === 'R' ? -.5 : .5, -1, -.4).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()))
    bend(three[0], three[1], three[2], to.clone().sub(palm.sub(hand)), side, false); this.used[s] = true; three.forEach((o, i) => o.quaternion.copy(was[i].slerp(o.quaternion, k))); B[`shoulder${s}`].updateMatrixWorld(true)
  }
  /** An arm that reaches, or has just let go, moves no faster than an arm can, until it has caught up with the move. */
  private settle(s: 'L' | 'R', dt: number) {
    const B = this.bones, three = [B[`upperArm${s}`], B[`lowerArm${s}`], B[`hand${s}`]], last = this.arms[s]; if (this.used[s]) this.late[s] = true; if (this.late[s] && last) { const fast = 15 * dt; let off = 0; three.forEach((o, i) => { off = Math.max(off, last[i].angleTo(o.quaternion)); o.quaternion.copy(last[i].rotateTowards(o.quaternion, fast)) }); if (!this.used[s] && off <= fast) this.late[s] = false; B[`shoulder${s}`].updateMatrixWorld(true) }
    if (last) three.forEach((o, i) => last[i].copy(o.quaternion)); else this.arms[s] = three.map((o) => o.quaternion.clone()); this.used[s] = false
  }
  /** The pose that each arm showed last. */
  private arms: { L: THREE.Quaternion[] | null; R: THREE.Quaternion[] | null } = { L: null, R: null }; private used = { L: false, R: false }; private late = { L: false, R: false }; private let: Someone['reach'] = null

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
