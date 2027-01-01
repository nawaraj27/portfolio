import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { dress, type Tints } from './look'

/** The parts of one action, in clip frames at 30 a second. `contact` is the exact frame the ball leaves or the axe lands. */
export type Move = { clip: string; from: string; length: number; contact: number; phases: [name: string, start: number][] }
export const MOVES = {
  Throw: { clip: 'Throw', from: 'KayKit Throw + added hip and spine twist', length: 56, contact: 27, phases: [['wind-up', 0], ['strike', 23], ['follow-through', 28], ['recovery', 38]] },
  Chop: { clip: 'Chop', from: 'KayKit Chop + added hip and spine twist', length: 54, contact: 27, phases: [['wind-up', 0], ['strike', 21], ['follow-through', 28], ['recovery', 36]] },
  ThrowIn: { clip: 'ThrowIn', from: 'hand-made two-handed throw-in', length: 56, contact: 31, phases: [['wind-up', 0], ['strike', 25], ['follow-through', 32], ['recovery', 39]] },
} satisfies Record<string, Move>
export type MoveName = keyof typeof MOVES
export const FPS = 30
/** The longest piece of time worked out at once. A slow screen gets more pieces per picture, never a slower story. */
export const STEP = 1 / 60

const CURL = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3()
type Running = { move: Move; time: number; hit: boolean; onContact?: () => void; done: () => void }

/** One character: every big movement is a clip on the skeleton. Nothing here turns the head by itself. */
export class Actor {
  root = new THREE.Group(); body: THREE.Object3D; bones: Record<string, THREE.Object3D> = {}; lines: THREE.Object3D[]
  clip = 'idle'; fist = { L: 0, R: 0 }; fistTo = { L: 0, R: 0 }; joy = 0
  run: Running | null = null
  private mixer: THREE.AnimationMixer; private clips: Map<string, THREE.AnimationClip>; private now: THREE.AnimationAction | null = null
  private fingers: { o: THREE.Object3D; rest: THREE.Quaternion; axis: THREE.Vector3; k: number; side: 'L' | 'R' }[] = []; private faces: THREE.SkinnedMesh[] = []
  private blink = 2; private smile = 0; private sash = { a: 0, v: 0, yaw: 0 }

  constructor(gltf: GLTF, tints: Tints = {}) {
    this.body = clone(gltf.scene); this.lines = dress(this.body, tints); this.root.add(this.body)
    this.body.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.morphTargetDictionary && Object.keys(m.morphTargetDictionary).length) this.faces.push(m) })
    const sk = this.faces[0].skeleton; sk.bones.forEach((o, i) => { const f = /^(index|middle|ring|little)[123]([LR])$/.exec(o.name); if (!f) return; const q = new THREE.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()).invert(); this.fingers.push({ o, rest: o.quaternion.clone(), axis: new THREE.Vector3(0, 0, -1).applyQuaternion(q), k: f[2] === 'L' ? 1 : -1, side: f[2] as 'L' | 'R' }) })
    this.clips = new Map(gltf.animations.map((a) => [a.name, a])); this.mixer = new THREE.AnimationMixer(this.body); this.play('idle', true, 0)
  }
  at(bone: string, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out) }
  play(name: string, loop = false, fade = .14) {
    const clip = this.clips.get(name); if (!clip) throw new Error(`No clip ${name}`)
    const a = this.mixer.clipAction(clip), old = this.now; a.reset(); a.loop = loop ? THREE.LoopRepeat : THREE.LoopOnce; a.clampWhenFinished = true; a.setEffectiveWeight(1).play()
    if (old && old !== a && fade) a.crossFadeFrom(old, fade, false); this.now = a; this.clip = name; return clip.duration
  }
  /** Plays a whole move. Both callbacks run inside the step, not later: one picture on a slow screen can hold many steps. `onContact` runs in the step where the contact frame is reached, whatever the screen's frame rate. */
  act(name: MoveName, onContact?: () => void, onDone: () => void = () => {}) { const move = MOVES[name]; this.play(move.clip, false, .1); this.run = { move, time: 0, hit: false, onContact, done: onDone } }
  get frame() { return Math.min(this.now ? this.now.time * FPS : 0, this.length) }
  get length() { return Math.round((this.now?.getClip().duration ?? 0) * FPS) }
  get phase() { const r = this.run; if (!r) return ''; let p = ''; for (const [n, s] of r.move.phases) if (this.frame >= s) p = n; return p }
  /** How far a bone has turned about the upright axis, compared with the character's own front, in degrees. */
  yaw(bone: string) { const o = this.bones[bone], rest = (this.rest[bone] ??= this.restOf(bone)); const q = o.getWorldQuaternion(new THREE.Quaternion()).multiply(rest.clone().invert()); q.premultiply(this.root.getWorldQuaternion(new THREE.Quaternion()).invert()); return new THREE.Euler().setFromQuaternion(q, 'YXZ').y * 180 / Math.PI }
  private rest: Record<string, THREE.Quaternion> = {}
  private restOf(bone: string) { const sk = this.faces[0].skeleton, i = sk.bones.findIndex((b) => b.name === bone); return new THREE.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()) }

  step(dt: number) {
    this.mixer.update(dt); this.body.updateMatrixWorld(true)
    const r = this.run; if (r) { r.time += dt; if (!r.hit && this.frame >= r.move.contact) { r.hit = true; this.hands(0); this.body.updateMatrixWorld(true); r.onContact?.() } if (this.frame >= r.move.length - .01) { this.run = null; r.done() } }
    this.hands(dt)
    // The sash ends are loose cloth: a spring, pulled by how fast the hips turn.
    const s = this.sash, y = this.yaw('hips'), turn = THREE.MathUtils.clamp((y - s.yaw) / dt, -700, 700); s.yaw = y; s.v += (-s.a * 90 - s.v * 7 - turn * .55) * dt; s.a = THREE.MathUtils.clamp(s.a + s.v * dt, -1, 1)
    for (const [n, k] of [['sashL1', .5], ['sashL2', .7], ['sashR1', .4], ['sashR2', .8]] as const) if (this.bones[n]) this.bones[n].rotation.z = s.a * k * .35
    this.blink -= dt; const shut = this.blink < .15 ? Math.sin(Math.PI * Math.max(0, this.blink) / .15) : 0; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3; this.smile += (this.joy - this.smile) * (1 - Math.exp(-dt * 12))
    for (const m of this.faces) for (const [k, i] of Object.entries(m.morphTargetDictionary!)) m.morphTargetInfluences![i] = k.startsWith('blink') ? shut : k === 'joy' ? this.smile : 0
  }
  private hands(dt: number) { for (const s of ['L', 'R'] as const) this.fist[s] += (this.fistTo[s] - this.fist[s]) * (1 - Math.exp(-dt * 18)); for (const f of this.fingers) f.o.quaternion.copy(f.rest).multiply(CURL.setFromAxisAngle(f.axis, f.k * this.fist[f.side] * .95)) }
  /** Halfway between the palms. */
  between(out: THREE.Vector3) { return out.copy(this.bones.handL.localToWorld(A.set(.085, -.03, 0))).add(this.bones.handR.localToWorld(B.set(-.085, -.03, 0))).multiplyScalar(.5) }
}
