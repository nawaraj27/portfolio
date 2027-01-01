import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { dress, type Tints } from './look'

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp
const wrap = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI }
const CURL = new THREE.Quaternion()
type Play = { loop?: boolean; fade?: number; speed?: number; from?: number }
type Gait = 'walk' | 'run'

/** How fast the planted foot moves back through a clip: an average, and its curve over one cycle, so feet do not slide. */
type Pace = { mean: number; curve: number[] }
function pace(root: THREE.Object3D, clip: THREE.AnimationClip, lift: number): Pace {
  const m = new THREE.AnimationMixer(root), feet = ['toesL', 'toesR'].map((n) => root.getObjectByName(n)!), p = new THREE.Vector3(), N = 40, at: [number, number][][] = [[], []]
  m.clipAction(clip).play(); for (let i = 0; i <= N; i++) { m.setTime(clip.duration * i / N * .999); root.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(p); at[k].push([p.z, p.y]) }) }
  m.stopAllAction(); m.uncacheRoot(root); const low = Math.min(...at.flat().map((q) => q[1])), raw: (number | null)[] = []
  for (let i = 1; i <= N; i++) { const back = at.filter((t) => t[i][1] < low + lift).map((t) => (t[i - 1][0] - t[i][0]) * N / clip.duration).filter((v) => v > 0); raw.push(back.length ? Math.max(...back) : null) }
  const down = raw.filter((v) => v !== null), mean = down.reduce((a, b) => a + b, 0) / down.length, full = raw.map((v) => v ?? mean)
  return { mean, curve: full.map((_, i) => .2 * mean + .8 * ([-1, 0, 1].reduce((a, k) => a + full[(i + k + N) % N], 0) / 3)) }
}
const RATE: Record<Gait, number> = { walk: 1.3, run: 1 }
let speeds: Record<Gait, Pace> | null = null

/** One builder: a real mesh on a real skeleton. He blends between clips, walks at the speed of his feet, blinks and looks at things. */
export class Person {
  root = new THREE.Group(); body: THREE.Object3D; bones: Record<string, THREE.Object3D> = {}
  lines: THREE.Object3D[]; busy = false; still = 0; name: string; size: number; speeds: Record<Gait, Pace>
  look: THREE.Vector3 | null = null
  private mixer: THREE.AnimationMixer; private clips: Map<string, THREE.AnimationClip>; private now: THREE.AnimationAction | null = null; clip = ''
  private faces: THREE.SkinnedMesh[] = []; private mood: Record<string, number> = {}; private moodTo: Record<string, number> = {}
  private heading = 0; private turnTo = 0; private trip: { x: number; z: number; gait: Gait; done: () => void } | null = null
  private fingers: { o: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3; k: number }[] = []; private fist = 0; private fistTo = 0
  private blink = 1 + Math.random() * 3; private gaze = { x: 0, y: 0 }; private lift = 0; private tag = new THREE.Vector3(); private t = Math.random() * 9

  constructor(name: string, gltf: GLTF, size = 1, tints: Tints = {}) {
    this.name = name; this.size = size; this.body = clone(gltf.scene); this.lines = dress(this.body, tints)
    this.body.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.morphTargetDictionary && Object.keys(m.morphTargetDictionary).length) this.faces.push(m) })
    // Fingers bend about the line across the palm, found from the pose the skin was made in.
    const sk = this.faces[0].skeleton; sk.bones.forEach((o, i) => { const f = /^(index|middle|ring|little)[123]([LR])$/.exec(o.name); if (!f) return; const q = new THREE.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()).invert(); this.fingers.push({ o, rest: o.quaternion.clone(), axis: new THREE.Vector3(0, 0, -1).applyQuaternion(q), k: f[2] === 'L' ? 1 : -1 }) })
    this.root.add(this.body); this.root.scale.setScalar(size); this.clips = new Map(gltf.animations.map((a) => [a.name, a])); this.mixer = new THREE.AnimationMixer(this.body)
    speeds ??= { walk: pace(this.body, this.clips.get('walk')!, .07), run: pace(this.body, this.clips.get('run')!, .08) }; this.speeds = speeds
    this.play('idle'); this.mixer.update(Math.random() * 2)
  }
  get x() { return this.root.position.x } get z() { return this.root.position.z }
  place(x: number, z: number, angle = 0) { this.root.position.set(x, 0, z); this.heading = this.turnTo = angle; this.root.rotation.y = angle; this.trip?.done(); this.trip = null }
  /** Starts a clip, blending from the current one. Returns its length in seconds. */
  play(name: string, { loop = true, fade = .16, speed = 1, from = 0 }: Play = {}) {
    const clip = this.clips.get(name); if (!clip) throw new Error(`No clip ${name}`)
    const a = this.mixer.clipAction(clip), old = this.now; this.clip = name
    if (old === a && loop && a.isRunning()) { a.timeScale = speed; return clip.duration / speed }
    a.reset(); a.time = from * clip.duration; a.timeScale = speed; a.loop = loop ? THREE.LoopRepeat : THREE.LoopOnce; a.clampWhenFinished = true; a.enabled = true; a.setEffectiveWeight(1); a.play()
    if (old && old !== a) { a.crossFadeFrom(old, fade, false) } this.now = a; return (clip.duration * (1 - from)) / speed
  }
  /** Where in its clip he is, 0 to 1. */
  get beat() { return this.now ? this.now.time / this.now.getClip().duration : 0 }
  face(angle: number) { this.turnTo = angle }
  turn(by: number) { this.turnTo = by }
  faceTo(x: number, z: number) { this.turnTo = Math.atan2(x - this.x, z - this.z) }
  go(x: number, z: number, gait: Gait = 'walk') {
    this.trip?.done()
    return new Promise<void>((done) => { if (Math.hypot(x - this.x, z - this.z) < .04) { done(); return } this.trip = { x, z, gait, done }; this.faceTo(x, z); this.play(gait, { fade: .14, speed: RATE[gait] }) })
  }
  stop() { const t = this.trip; this.trip = null; t?.done() }
  feel(k: 'joy' | 'browUp', v: number) { this.moodTo[k] = v }
  hold(o: THREE.Object3D, hand: 'handR' | 'handL' = 'handR') { this.bones[hand].add(o); this.fistTo = 1 }
  release() { this.fistTo = 0 }
  at(bone: string, out = this.tag) { return this.bones[bone].getWorldPosition(out) }

  update(dt: number) {
    const r = this.root; this.t += dt; this.still = this.trip ? 0 : this.still + dt
    if (this.trip) {
      const k = this.trip, dx = k.x - r.position.x, dz = k.z - r.position.z, d = Math.hypot(dx, dz), c = this.speeds[k.gait].curve, at = this.now ? this.now.time / this.now.getClip().duration : 0, step = c[Math.floor(at * c.length) % c.length] * RATE[k.gait] * this.size * dt
      this.turnTo = Math.atan2(dx, dz)
      if (d <= step) { r.position.x = k.x; r.position.z = k.z; this.trip = null; this.play('idle', { fade: k.gait === 'run' ? .2 : .25 }); k.done() }
      else { const f = clamp(1 - Math.abs(wrap(this.turnTo - this.heading)) / 2.2, .15, 1); r.position.x += dx / d * step * f; r.position.z += dz / d * step * f }
    }
    this.heading += wrap(this.turnTo - this.heading) * (1 - Math.exp(-dt * 11)); r.rotation.y = this.heading
    this.mixer.update(dt)
    // Lying and falling clips were made for other ground heights: keep the lowest part of him on the grass.
    const B = this.bones, down = /lie|getup|sit/.test(this.clip) || (this.clip === 'fallA' && this.beat > .55); let want = 0
    if (down) { this.body.updateMatrixWorld(true); const low = Math.min(...(['hips', 'head', 'footL', 'footR', 'handL', 'handR'] as const).map((n) => this.at(n).y / this.size - this.lift - (n === 'hips' ? .11 : n === 'head' ? .10 : n[0] === 'f' ? .085 : .03))); want = -low }
    this.lift += (want - this.lift) * (1 - Math.exp(-dt * 16)); this.body.position.y = this.lift
    // Eyes and head follow what interests him, inside a small cone.
    let gx = 0, gy = 0
    if (this.look && !down) { const h = this.at('head'), yaw = wrap(Math.atan2(this.look.x - h.x, this.look.z - h.z) - this.heading), up = Math.atan2(this.look.y - h.y, Math.hypot(this.look.x - h.x, this.look.z - h.z)); if (Math.abs(yaw) < 2) { gx = clamp(yaw, -.75, .75); gy = clamp(up, -.35, .5) } }
    const e = 1 - Math.exp(-dt * 7); this.gaze.x += (gx - this.gaze.x) * e; this.gaze.y += (gy - this.gaze.y) * e
    B.head.rotateY(this.gaze.x * .62); B.head.rotateX(-this.gaze.y * .7); B.neck.rotateY(this.gaze.x * .25)
    this.fist += (this.fistTo - this.fist) * (1 - Math.exp(-dt * 12)); if (this.fist > .01) for (const f of this.fingers) f.o.quaternion.copy(f.rest).multiply(CURL.setFromAxisAngle(f.axis, f.k * this.fist * .95))
    const sway = Math.sin(this.t * (this.trip ? 9 : 1.8)) * (this.trip ? .14 : .05); for (const [n, k] of [['sashL1', 1], ['sashL2', 1.5], ['sashR1', .8], ['sashR2', 1.6]] as const) if (B[n]) B[n].rotation.z = sway * k
    this.blink -= dt; const shut = this.blink < .15 ? Math.sin(Math.PI * Math.max(0, this.blink) / .15) : 0; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4
    for (const k of ['joy', 'browUp']) this.mood[k] = (this.mood[k] ?? 0) + ((this.moodTo[k] ?? 0) - (this.mood[k] ?? 0)) * (1 - Math.exp(-dt * 14))
    const dizzy = /fallA|lie/.test(this.clip) && this.beat > .5 ? 1 : shut
    for (const m of this.faces) for (const [k, i] of Object.entries(m.morphTargetDictionary!)) m.morphTargetInfluences![i] = k.startsWith('blink') ? dizzy : this.mood[k] ?? 0
  }
}
