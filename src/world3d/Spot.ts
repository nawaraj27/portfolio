import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CREW, type Who } from './crew'
import { paint } from './look'
import { ALL, type Place, type PlaceId } from './map'
import { Physics } from './physics'
import { Someone, STEP } from './Someone'
import { pick, rand, Stories, type Story } from './story'
import type { World } from './World'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const WOOD = ['#E0B780', '#C9935A', '#8A5A36'], DUST = ['#E6D2A6', '#D9BE8C', '#F1E3C4'], WATER = ['#DCEBE4', '#A9CBC6', '#FFFFFF'], LIGHT = ['#FFD58A', '#FFF1CF', '#F4B477']
type O = Parameters<typeof paint>[1]
export const solid = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, o?: O) => { const m = new THREE.Mesh(g, paint(c, { soft: true, ...o })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m }
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
export const tube = (r: number, h: number, r2 = r, seg = 20) => new THREE.CylinderGeometry(r, r2, h, seg)
/** A box with soft edges. */
export const block = (w: number, h: number, d: number, r = .04) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 1.2, bevelEnabled: true, bevelSize: r * .6, bevelThickness: r * .6, bevelSegments: 2, curveSegments: 4 }); return g.translate(0, 0, -(d - r * 1.2) / 2) }
/** A picture drawn by code, used on screens, papers and signs. */
export function draw(w: number, h: number, f: (x: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; f(x); const t = new THREE.CanvasTexture(c) as THREE.CanvasTexture & { again: (f: (x: CanvasRenderingContext2D) => void) => void }; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.again = (g) => { g(x); t.needsUpdate = true }; return t }
const plain = new Map<string, THREE.MeshBasicMaterial>()
/** A surface that shines by itself: screens, lit windows, signs. */
export const glow = (map: THREE.Texture | null, color = '#ffffff', o: THREE.MeshBasicMaterialParameters = {}) => { const make = () => new THREE.MeshBasicMaterial({ map, color, toneMapped: false, ...o }); if (map || Object.keys(o).length) return make(); if (!plain.has(color)) plain.set(color, make()); return plain.get(color)! }
/** Joins everything in a group that never moves, so that a whole building costs a few draw calls instead of a hundred. */
export function freeze<T extends THREE.Object3D>(o: T): T {
  o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), sets = new Map<THREE.Material, { g: THREE.BufferGeometry[]; cast: boolean; get: boolean }>(), gone: THREE.Mesh[] = []
  o.traverse((e) => { const m = e as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return; const g = new THREE.BufferGeometry(), s = m.geometry, n = s.attributes.position.count; for (const [k, d] of [['position', 3], ['normal', 3], ['uv', 2]] as const) g.setAttribute(k, s.attributes[k]?.clone() ?? new THREE.Float32BufferAttribute(new Float32Array(n * d), d)); g.setIndex(s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); const q = sets.get(m.material) ?? { g: [], cast: false, get: false }; q.g.push(g); q.cast ||= m.castShadow; q.get ||= m.receiveShadow; sets.set(m.material, q); gone.push(m) })
  gone.forEach((m) => m.removeFromParent()); for (const [mat, q] of sets) { const m = new THREE.Mesh(mergeGeometries(q.g)!, mat); m.castShadow = q.cast; m.receiveShadow = q.get; o.add(m) } return o
}
export const label = (text: string, { w = 256, h = 64, bg = '#F7F0E3', fg = '#282019', font = '600 34px Mukta, sans-serif' } = {}) => draw(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 3, w - 14) })

/** A lamp of a place. The two real lights of the valley are lent to the brightest lamps in sight, because a changing number of lights would make the graphics card prepare every material again. */
export class Lamp extends THREE.Object3D { color: THREE.Color; constructor(color: string, public intensity: number, public distance: number, public decay: number) { super(); this.color = new THREE.Color(color) } }
/** Something the visitor can touch: a round area on the picture, and what happens. */
export type Hot = { at: () => THREE.Vector3; r: number; f: () => void; hint?: string }
/** One place of the valley, in its own coordinates: x to the right and z towards the visitor. */
export abstract class Spot {
  root = new THREE.Group(); st = new Stories(); phys = new Physics(); people: Someone[] = []; hot: Hot[] = []; p: Place; t = 0; private left = 0; private ticks: ((dt: number, t: number) => void)[] = []; playing = false; lamps: Lamp[] = []; /** Undone when the valley closes. */ off: (() => void)[] = []
  constructor(public w: World, public id: PlaceId) { this.p = ALL[id]; this.root.position.set(this.p.x, 0, this.p.z); this.root.rotation.y = this.p.turn; this.root.visible = false }
  abstract build(): void
  /** Runs when the visitor arrives here. */
  arrive() {}
  add<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, turn?: number) { o.position.set(x, y, z); if (turn !== undefined) o.rotation.y = turn; this.root.add(o); return o }
  piece(name: string, x: number, z: number, turn = 0, scale = 1, loose?: string, y = 0) { return this.add(this.w.kit.piece(name, scale, loose), x, y, z, turn) as ReturnType<World['kit']['piece']> }
  /** Runs in every step. Returns a way to stop. */
  every(f: (dt: number, t: number) => void) { this.ticks.push(f); return () => { this.ticks = this.ticks.filter((x) => x !== f) } }
  person(who: Who, x: number, z: number, a: number, mind?: (p: Someone) => Story) { const p = new Someone(who, this.w.files.people, CREW[who]); p.place(x, z, a); this.root.add(p.root); this.people.push(p); if (mind) p.live(this.st, () => mind(p)); let n = 0; this.hot.push({ at: () => this.out(p.x, p.y + .85 * p.size, p.z), r: .5, f: () => this.greet(p, n++) }); return p }
  leave(p: Someone) { this.people = this.people.filter((q) => q !== p); p.root.removeFromParent(); p.root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) m.skeleton.dispose() }) }
  // ---- the bigger events of a place, one at a time, in a changing order
  shows: Record<string, () => Story> = {}; show = ''; done: string[] = []; wish = ''; private last = '';
  *perform(first = 1.5, gap: [number, number] = [2.5, 6]): Story { let wait = first; for (;;) { const end = this.t + wait; yield () => this.t >= end || !!this.wish || this.playing; if (this.playing) { yield .5; continue } const names = Object.keys(this.shows), next = this.wish && this.shows[this.wish] ? this.wish : pick(names.length > 1 ? names.filter((n) => n !== this.last) : names); this.wish = ''; this.show = this.last = next; let over = false; const stop = this.st.start((function* (s: Story): Story { yield s; over = true })(this.shows[next]())); try { yield () => over || this.playing } finally { stop(); this.show = '' } if (!over) continue; this.done.push(next); wait = rand(...gap) } }
  /** Borrows people from their routines for a shared story. */
  *with(who: Someone[], s: Story): Story { const free = (): Story => (function* () { yield () => over })(); let over = false; const stops = who.map((p) => this.st.start(p.lend(this.st, free()))); try { yield s } finally { over = true; stops.forEach((f) => f()) } }
  /** A visitor touched somebody: they answer, each time differently. */
  greet(p: Someone, n: number) { if (p.busy) return; const me = this; p.interrupt(this.st, (function* (): Story { p.stop(); p.feel('joy', 1); p.look = me.w.camera.position; yield* p.turn(p.x + Math.sin(me.toCam(p)) * 2, p.z + Math.cos(me.toCam(p)) * 2); me.puff(p.x, 1.75 * p.size, p.z, 12, LIGHT, { speed: 1.3, up: 2, size: .04, life: .9, g: 3 }); yield* p.act(['wave', 'jump', 'dance', 'cheer'][n % 4], [], { speed: 1.15 }) })()) }
  /** The direction from a person to the visitor. */
  toCam(p: { x: number; z: number }) { const c = this.in(this.w.camera.position.clone()); return Math.atan2(c.x - p.x, c.z - p.z) }
  out(x: number, y: number, z: number, to = V()) { return this.root.localToWorld(to.set(x, y, z)) }
  in(v: THREE.Vector3) { return this.root.worldToLocal(v) }
  puff(x: number, y: number, z: number, n: number, colors: string[], o: Parameters<World['bits']['burst']>[3] = {}) { if (o?.dir) o = { ...o, dir: o.dir.clone().applyAxisAngle(V(0, 1, 0), this.p.turn) }; this.w.bits.burst(this.out(x, y, z), n, colors, o) }
  /** Bends the grass and scares the birds here for a moment. */
  push(x: number, z: number, reach = 1, power = 1) { const v = this.out(x, 0, z); this.w.push(v.x, v.z, reach, power) }
  loud(x: number, z: number, r = 7) { const v = this.out(x, 0, z); this.w.fauna.startle(v.x, v.z, r) }
  step(dt: number) { this.left = Math.min(this.left + dt, .25); while (this.left >= STEP - 1e-9) { this.left -= STEP; this.t += STEP; this.st.step(STEP); for (const p of this.people) p.step(STEP); for (const f of this.ticks) f(STEP, this.t); if (this.phys.count) this.phys.step(); this.phys.moved = false; this.fixed(STEP) } for (const p of this.people) if (p.root.visible) p.flush() }
  protected fixed(_: number) {}
}
