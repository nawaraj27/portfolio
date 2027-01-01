import * as THREE from 'three'
import { paint } from './look'

const part = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, paint(c)); m.position.set(x, y, z); m.castShadow = true; return m }
/** Things the builders use. Handles run along y, gripped at the origin. */
export function axe() { const g = new THREE.Group(), b = part(new THREE.CylinderGeometry(.085, .085, .035, 20, 1, false, 0, Math.PI), '#D5CDBF', 0, .40, 0); b.rotation.set(Math.PI / 2, 0, 0); g.add(part(new THREE.CylinderGeometry(.016, .02, .66, 8), '#8A5A36', 0, .14), part(new THREE.BoxGeometry(.10, .07, .05), '#5A5048', .01, .40), b); b.position.x = .045; return g }
export function rod() { const g = new THREE.Group(), tip = new THREE.Object3D(); const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.14, 0), new THREE.Vector3(0, .5, 0), new THREE.Vector3(0, 1.25, .05)]); g.add(part(new THREE.TubeGeometry(c, 12, .011, 6), '#8A5A36'), part(new THREE.CylinderGeometry(.018, .018, .2, 8), '#49372D', 0, -.06), part(new THREE.CylinderGeometry(.035, .035, .035, 12).rotateZ(Math.PI / 2), '#D99A43', .03, .08)); tip.position.set(0, 1.25, .05); g.add(tip); return { group: g, tip } }
export function log() { const g = new THREE.Group(); g.add(part(new THREE.CylinderGeometry(.09, .09, .6, 10), '#6B4630')); for (const s of [-1, 1]) g.add(part(new THREE.CylinderGeometry(.08, .08, .012, 10), '#E0B780', 0, s * .303)); return g }
export function fish() { const g = new THREE.Group(); g.add(part(new THREE.SphereGeometry(.1, 14, 10).scale(1.7, .85, .55), '#E58A3C'), part(new THREE.SphereGeometry(.085, 12, 8).scale(1.6, .6, .56), '#FBE3BE', 0, -.022), part(new THREE.ConeGeometry(.075, .13, 4).rotateZ(-Math.PI / 2).scale(1, 1, .3), '#D9743A', -.2), part(new THREE.SphereGeometry(.014, 6, 6), '#282019', .11, .02, .04), part(new THREE.SphereGeometry(.014, 6, 6), '#282019', .11, .02, -.04)); return g }
export function ball() {
  const g = new THREE.IcosahedronGeometry(.13, 3), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), spots = new THREE.IcosahedronGeometry(1, 0).attributes.position, s = new THREE.Vector3(), a = new THREE.Color('#FBF6EA'), b = new THREE.Color('#3A2A22')
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let d = 9; for (let k = 0; k < spots.count; k++) d = Math.min(d, v.distanceTo(s.fromBufferAttribute(spots, k).normalize())); (d < .36 ? b : a).toArray(c, i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true })); m.castShadow = true; return m
}
export function bobber() { const g = new THREE.Group(); g.add(part(new THREE.SphereGeometry(.045, 10, 8), '#D9512C'), part(new THREE.SphereGeometry(.046, 10, 8, 0, 7, Math.PI / 2), '#FBF6EA')); return g }
/** A paper sky lantern, glowing from inside. */
export function lantern() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry([[.10, -.16], [.15, -.02], [.17, .10], [.12, .20], [0, .22]].map(([x, y]) => new THREE.Vector2(x, y)), 14), new THREE.MeshBasicMaterial({ color: '#FFC46B', side: THREE.DoubleSide })); g.add(m, part(new THREE.TorusGeometry(.1, .01, 6, 16).rotateX(Math.PI / 2), '#8A5A36', 0, -.16)); return g }
/** The spell: a circle of light drawn on the ground, and stones that wake up. */
export function rune() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.translate(256, 256); x.strokeStyle = x.fillStyle = '#FFC56B'; x.lineCap = 'round'
  for (const [r, w] of [[240, 7], [206, 3], [120, 4]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke() }
  x.lineWidth = 4; for (const o of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 5; i++) { const a = o + i * Math.PI / 2; x.lineTo(Math.cos(a) * 206, Math.sin(a) * 206) } x.stroke() }
  x.font = '600 30px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['</>', '{ }', '( )', '=>', '[ ]', '#', '&&', '01'].forEach((t, i) => { x.save(); x.rotate(i * Math.PI / 4 + .39); x.translate(0, -164); x.fillText(t, 0, 0); x.restore() })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));  m.renderOrder = 2; m.visible = false; return m
}

type Bit = { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; size: number; g: number; spin: number; grow: number }
/** Chips, dust, splashes and sparks: one pool, one draw call. */
export class Bits {
  mesh: THREE.InstancedMesh; private list: (Bit | null)[]; private next = 0; private o = new THREE.Object3D(); private c = new THREE.Color(); amount = 1
  constructor(n = 160) { this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }), n); this.mesh.frustumCulled = false; this.list = Array(n).fill(null); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.setColorAt(i, this.c) } }
  burst(at: THREE.Vector3, n: number, colors: string[], { speed = 2, up = 2, size = .035, life = .8, g = 9, grow = 0, spread = .08, dir = new THREE.Vector3() } = {}) {
    for (let k = 0; k < Math.ceil(n * this.amount); k++) {
      const i = this.next; this.next = (i + 1) % this.list.length; const a = Math.random() * 6.283, s = speed * (.3 + Math.random() * .7)
      this.list[i] = { p: at.clone().add(new THREE.Vector3((Math.random() - .5) * spread, (Math.random() - .5) * spread, (Math.random() - .5) * spread)), v: new THREE.Vector3(Math.cos(a) * s, up * (.4 + Math.random() * .8), Math.sin(a) * s).add(dir), age: 0, life: life * (.6 + Math.random() * .6), size: size * (.6 + Math.random() * .8), g, spin: Math.random() * 9, grow }; this.mesh.setColorAt(i, this.c.set(colors[k % colors.length]))
    }
    this.mesh.instanceColor!.needsUpdate = true
  }
  update(dt: number) {
    this.list.forEach((b, i) => { if (!b) return; b.age += dt; const k = b.age / b.life; if (k >= 1) { this.list[i] = null; this.o.scale.setScalar(0) } else { b.v.y -= b.g * dt; b.v.multiplyScalar(1 - dt * (b.grow ? 2.4 : .4)); b.p.addScaledVector(b.v, dt); if (b.g > 0 && b.p.y < .03) { b.p.y = .03; b.v.set(b.v.x * .5, -b.v.y * .3, b.v.z * .5) } this.o.position.copy(b.p); this.o.rotation.set(b.spin * b.age, b.spin, b.age * 4); this.o.scale.setScalar(b.size * (b.grow ? (1 + b.grow * k) * (1 - k * k) : 1 - k ** 3)) } this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix) }); this.mesh.instanceMatrix.needsUpdate = true
  }
}
