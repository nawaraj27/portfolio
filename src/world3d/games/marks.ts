import * as THREE from 'three'
import { glow } from '../Spot'

const up = new THREE.Vector3(), way = new THREE.Vector3(), out = new THREE.Vector3()
/** A streak of air behind something fast: the way of the last moments, widest and brightest at its head. */
export class Streak {
  mesh: THREE.Mesh; private at: THREE.Vector3[] = []
  constructor(private n = 16, private wide = .11, color = '#FFF9EE') { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8), 4)); g.setIndex(Array.from({ length: n - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.visible = false }
  clear() { this.at = []; this.mesh.visible = false }
  /** One step: `p` is where the thing is now, `eye` the camera in the same space, `v` how strong the streak is, 0 to 1. */
  step(p: THREE.Vector3, eye: THREE.Vector3, v: number) {
    if (v > .02) this.at.unshift(p.clone()); else this.at.pop(); if (this.at.length > this.n) this.at.pop(); const m = this.at.length; this.mesh.visible = m > 2; if (m < 3) return
    const q = this.mesh.geometry.attributes.position, c = this.mesh.geometry.attributes.color; for (let i = 0; i < this.n; i++) { const a = this.at[Math.min(i, m - 1)], b = this.at[Math.min(i + 1, m - 1)], k = 1 - Math.min(i, m - 1) / (m - 1); if (i < m - 1) { way.subVectors(a, b); out.crossVectors(way, up.subVectors(eye, a)).normalize() } const r = this.wide * k; q.setXYZ(i * 2, a.x - out.x * r, a.y - out.y * r, a.z - out.z * r); q.setXYZ(i * 2 + 1, a.x + out.x * r, a.y + out.y * r, a.z + out.z * r); for (const j of [0, 1]) c.setXYZW(i * 2 + j, 1, 1, 1, k * k * .75 * Math.max(.25, v)) } q.needsUpdate = c.needsUpdate = true
  }
}
/** Dark tyre marks that stay on the road. The oldest make room for new ones. */
export class Skids {
  mesh: THREE.InstancedMesh; n = 0; private o = new THREE.Object3D()
  constructor(private max = 320) { this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, 1).rotateX(-Math.PI / 2), glow(null, '#3A2A22', { transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), max); this.mesh.count = 0; this.mesh.frustumCulled = false }
  /** One piece, `long` metres from end to end. */
  add(p: { x: number; y: number; z: number }, turn: number, tip: number, long: number) { const o = this.o; o.position.set(p.x, p.y + .035, p.z); o.rotation.set(tip, turn, 0, 'YXZ'); o.scale.z = long; o.updateMatrix(); this.mesh.setMatrixAt(this.n++ % this.max, o.matrix); this.mesh.count = Math.min(this.n, this.max); this.mesh.instanceMatrix.needsUpdate = true }
}
