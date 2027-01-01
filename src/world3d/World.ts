import * as THREE from 'three'
import { Director } from './Director'
import { Fauna } from './fauna'
import { Kit, type Files } from './kit'
import { Land } from './land'
import { AIR } from './look'
import { ORDER, type PlaceId } from './map'
import { Bits } from './props'
import { Sky } from './sky'
import type { Spot } from './Spot'
import { makeSpot } from './spots'

/** The whole valley: land, sky, creatures, and the places along the way. Only the places near the visitor are built, shown and moving. */
export class World {
  scene = new THREE.Group(); kit: Kit; sky: Sky; land: Land; fauna: Fauna; bits: Bits; spots = new Map<PlaceId, Spot>(); dir: Director; t = 0; here: PlaceId = 'top'; level: number
  private pushes: { x: number; z: number; r: number; w: number }[] = []; private queue: PlaceId[] = []; pointer = { x: 0, y: 0, on: false }; private ray = new THREE.Raycaster(); px = 800; renderer: THREE.WebGLRenderer | null = null
  constructor(public files: Files, public camera: THREE.PerspectiveCamera, level: number) {
    this.level = level; this.kit = new Kit(files.kit); this.sky = new Sky([2048, 2048, 1024, 512][level]); this.land = new Land(level); this.fauna = new Fauna(level); this.bits = new Bits(260); this.dir = new Director(this); this.scene.add(this.sky.root, this.land.root, this.fauna.root, this.bits.mesh)
  }
  spot(id: PlaceId) { let s = this.spots.get(id); if (!s) { s = makeSpot(this, id); this.spots.set(id, s); this.scene.add(s.root); s.build(); this.polish(s.root) } return s }
  /** Quality steps, from 0 (everything) to 3 (bare). Nothing disappears from the story, only from its finish. */
  quality(l: number) { this.level = l; this.sky.sun.castShadow = l < 3; this.bits.amount = [1, .8, .55, .35][l]; const n = this.land.grass; n.count = Math.min(n.count, [9000, 5200, 2400, 900][l]); for (const s of this.spots.values()) this.polish(s.root) }
  private polish(o: THREE.Object3D) { o.traverse((e) => { const m = e as THREE.SkinnedMesh; if (m.isSkinnedMesh && !Array.isArray(m.material) && m.material.side === THREE.BackSide) m.visible = this.level < 2 }) }
  push(x: number, z: number, r: number, w: number) { this.pushes.push({ x, z, r, w }); if (this.pushes.length > 4) this.pushes.shift() }
  /** Where a point on the screen (-1 to 1) meets the ground. */
  ground(x: number, y: number, h = 0) { this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction; if (d.y > -.02) return null; const k = (h - o.y) / d.y; return k > 90 ? null : o.clone().addScaledVector(d, k) }
  /** Where a point on the screen meets an upright plane z = d of a place, in that place's coordinates. */
  plane(s: Spot, x: number, y: number, d: number) { this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera); const r = this.ray.ray.clone().applyMatrix4(s.root.matrixWorld.clone().invert()), k = (d - r.origin.z) / r.direction.z; return k > 0 ? r.origin.addScaledVector(r.direction, k) : null }
  /** The touchable thing under the pointer, if any. */
  pick(x: number, y: number, W: number, H: number) { const s = this.spots.get(this.here); if (!s) return null; let best: { f: () => void; hint?: string } | null = null, d = 1; const v = new THREE.Vector3(), c = this.camera; for (const h of s.hot) { v.copy(h.at()); const z = v.distanceTo(c.position); v.project(c); if (v.z > 1) continue; const r = h.r * H / (2 * z * Math.tan(c.fov * Math.PI / 360)) + 6, e = Math.hypot((v.x - x) * W / 2, (v.y - y) * H / 2) / r; if (e < d) { d = e; best = h } } return best }
  update(dt: number) {
    dt = Math.min(dt, .25); this.t += dt; const view = this.dir.update(dt), near = [view.a, view.b].filter((v, i, l) => l.indexOf(v) === i); this.here = view.k > .5 ? view.b : view.a
    for (const id of near) this.spot(id).step(dt)
    for (const [id, s] of this.spots) { const on = near.includes(id) || this.dir.sees(s.p); if (s.root.visible !== on) s.root.visible = on }
    // one more place is built ahead in quiet moments, so that arriving never stutters
    const i = ORDER.indexOf(this.here); this.queue = [ORDER[i + 1], ORDER[i - 1], ORDER[i + 2]].filter((q) => q && !this.spots.has(q)); if (this.queue.length && this.t > this.calm) { this.calm = this.t + .35; this.spot(this.queue[0]) }
    const P = AIR.uPush.value, s = this.spots.get(this.here); let n = 0; if (s) for (const p of s.people) if (p.moving && n < 2) { const v = s.out(p.x, 0, p.z); P[n++].set(v.x, v.z, .75, .9) } for (const q of this.pushes) { if (n < 5) P[n++].set(q.x, q.z, q.r, q.w); q.w *= Math.exp(-dt * 2.6); q.r += dt * 1.4 } this.pushes = this.pushes.filter((q) => q.w > .05); const m = this.pointer.on ? this.ground(this.pointer.x, this.pointer.y) : null; if (m && n < 6) P[n++].set(m.x, m.z, .8, .55); for (; n < 6; n++) P[n].w = 0
    this.sky.set(view.day); this.sky.follow(view.at, this.camera.position, view.turn, this.t); AIR.uEye.value.copy(this.camera.position); AIR.uAim.value.copy(view.at); this.land.update(view.at, this.t); this.fauna.update(dt, view.at, this.sky.night, this.px); this.bits.update(dt); (this.land.water.uniforms.sky.value as THREE.Color).copy(this.sky.fog.color)
  }
  private calm = 1.5
  /** Frees the memory of the graphics card. */
  dispose() { for (const q of this.spots.values()) { q.st.stop(); q.off.forEach((f) => f()) } this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); for (const k of [m.material].flat()) { if (!k) continue; (k as THREE.MeshToonMaterial).map?.dispose(); k.dispose() } }) }
}
