import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { AIR, paint, toon } from './look'
import { FLAT, height, LAKE, near, onTrack, PLACES, toLocal, type PlaceId } from './map'
import { seeded } from './story'

const C = (c: string) => new THREE.Color(c), S = THREE.MathUtils.smoothstep
export const shade = (g: THREE.BufferGeometry, c: string, o = {}) => { const m = new THREE.Mesh(g, paint(c, o)); m.castShadow = m.receiveShadow = true; return m }
/** Places with a paved floor, and how wide it is. Nothing grows there. */
const PAVED: Partial<Record<PlaceId, number>> = { about: 3.6, agents: 4.4, skills: 6.4, careerai: 4.6, 'skill-analyzer': 4.4, 'invoice-extractor': 4.5, studio: 3.9, wedding: 4.2, press: 4.1, experience: 4.1, education: 5.6, contact: 3.6 }
const SPAN = 300, MID = { x: 0, z: -57 }

function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, r = seeded(5); x.translate(64, 64)
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 42; x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + r()); const v = 205 + r() * 50; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(0, 0, 15 + r() * 5, 7 + r() * 3, 0, 0, 7); x.fill(); x.restore() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
/** A crown of leaves: many small cards around a few soft balls, lit as if it were one round shape. */
function crown(balls: number[][], cards: number, size: number, seed: number) {
  const r = seeded(seed), P: number[] = [], N: number[] = [], U: number[] = [], K: number[] = [], I: number[] = [], q = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), total = balls.reduce((a, b) => a + b[3] ** 2, 0), low = Math.min(...balls.map((b) => b[1] - b[3])), top = Math.max(...balls.map((b) => b[1] + b[3]))
  for (const [bx, by, bz, br] of balls) for (let i = 0; i < Math.ceil(cards * br * br / total); i++) {
    const h = r() * 1.75 - .75, a = r() * 6.283, w = Math.sqrt(Math.max(0, 1 - h * h)); n.set(Math.cos(a) * w, h, Math.sin(a) * w); const s = size * (.75 + r() * .6), b = P.length / 3, R = br * (.72 + r() * .30), cx = bx + n.x * R, cy = by + n.y * R * .9, cz = bz + n.z * R; v.copy(n).add(new THREE.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(1.1)).normalize(); q.setFromUnitVectors(z, v).multiply(new THREE.Quaternion().setFromAxisAngle(z, r() * 6.283))
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * s, y * s, 0).applyQuaternion(q); P.push(cx + v.x, cy + v.y, cz + v.z); N.push(n.x, n.y * .8 + .25, n.z); U.push((x + 1) / 2, (y + 1) / 2); const l = .55 + .45 * (cy - low) / (top - low) + (r() - .5) * .08; K.push(l, l, l) }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g
}
const BALLS = [[0, 2.55, 0, .82], [-.68, 2.15, .12, .58], [.70, 2.2, -.06, .60], [.12, 2.05, .55, .52], [-.18, 3.05, -.1, .55], [.1, 2.1, -.55, .55]]
const PINE = [[0, 1.15, 0, .80], [0, 1.75, 0, .66], [0, 2.3, 0, .5], [0, 2.8, 0, .36], [0, 3.2, 0, .2]]
function trunkOf(h: number, r: number, seg = 7) { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [.07, .6, 0], [-.05, 1.2, .03], [.03, h, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), t = new THREE.TubeGeometry(c, 6, r, seg), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp(p.getY(i) / h, 0, 1), q = c.getPoint(k), s = 1.35 - .75 * k + .8 * Math.max(0, .12 - k) * 6; p.setX(i, q.x + (p.getX(i) - q.x) * s); p.setZ(i, q.z + (p.getZ(i) - q.z) * s) } t.computeVertexNormals(); return t }
let parts: { leaf: THREE.Texture; round: THREE.BufferGeometry; near: THREE.BufferGeometry; pine: THREE.BufferGeometry; trunk: THREE.BufferGeometry; pole: THREE.BufferGeometry; mat: THREE.Material } | null = null
const kit = () => { if (parts) return parts; const leaf = leafTexture(); parts = { leaf, round: crown(BALLS, 120, .36, 3), near: crown(BALLS, 330, .26, 4), pine: crown(PINE, 120, .30, 8), trunk: trunkOf(2.2, .12), pole: new THREE.CylinderGeometry(.05, .13, 2.6, 6).translate(0, 1.3, 0), mat: toon({ map: leaf, color: C('#ffffff'), vertexColors: true }, { soft: true, rim: 0, shade: '#8a7a5a', wind: .05, card: true }) }; return parts }

export type LiveTree = { group: THREE.Group; top: THREE.Group; crown: THREE.Mesh; /** how hard it is shaking */ hit: (power: number) => void; update: (dt: number) => void; leaves: string }
/** A tree that takes part in the story. Everything above the cut can shake or fall. */
export function liveTree(color = '#8FA552', scale = 1): LiveTree {
  const k = kit(), group = new THREE.Group(), top = new THREE.Group(), m = (k.mat as THREE.MeshToonMaterial).clone(); m.onBeforeCompile = k.mat.onBeforeCompile; m.customProgramCacheKey = k.mat.customProgramCacheKey; m.color = C(color)
  const crownM = new THREE.Mesh(k.near, m), trunk = shade(k.trunk, '#7A5238'), stump = shade(new THREE.CylinderGeometry(.165, .26, .36, 9), '#6B4630'), cut = shade(new THREE.CylinderGeometry(.155, .155, .02, 12), '#E8C48D'); crownM.castShadow = crownM.receiveShadow = true; stump.position.y = .18; cut.position.y = .365; top.position.y = .34; top.add(trunk, crownM); group.add(stump, cut, top); group.scale.setScalar(scale)
  let a = 0, v = 0, b = 0, w = 0; const hit = (p: number) => { v += p * 9; w += p * 6 }
  return { group, top, crown: crownM, hit, leaves: color, update: (dt) => { v += (-a * 190 - v * 3.6) * dt; a += v * dt; w += (-b * 150 - w * 3) * dt; b += w * dt; crownM.rotation.set(b * .12, a * .05, a * .14); crownM.scale.set(1 + Math.abs(a) * .05, 1 - Math.abs(a) * .04, 1 + Math.abs(b) * .05); trunk.rotation.z = a * .02 } }
}

export class Land {
  root = new THREE.Group(); grass: THREE.InstancedMesh; private focus = { value: new THREE.Vector3() }; private groups: THREE.InstancedMesh[] = []; water: THREE.ShaderMaterial; drops: THREE.Vector4[]; private nextDrop = 0
  constructor(level: number) {
    const M = [176, 150, 120, 100][level], dx = SPAN / M, heights = new Float32Array((M + 1) ** 2), pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { const x = MID.x - SPAN / 2 + i * dx, z = MID.z - SPAN / 2 + j * dx, y = height(x, z); heights[j * (M + 1) + i] = y; pos.push(x, y, z); uv.push(i / M, j / M) }
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = j * (M + 1) + i; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
    const Q = 640, px = new Uint8Array(Q * Q * 4), a = C('#A3B562'), b = C('#CDC878'), c2 = C('#8FA658'), way = C('#DDC294'), paved = C('#D8C3A0'), mud = C('#B79A68'), k = new THREE.Color(), rnd = seeded(3), P = Object.entries(PLACES) as [PlaceId, (typeof PLACES)['top']][]
    // distances are worked out on a coarse grid and blended: the same picture in a tenth of the time
    const N = 201, D = new Float32Array(N * N * 3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = MID.x + (i / (N - 1) - .5) * SPAN, z = MID.z + (j / (N - 1) - .5) * SPAN, n = near(x, z); D.set([n.d, n.way, onTrack(x, z)], (j * N + i) * 3) } const out = { d: 0, way: 0, road: 0 }, field = (u: number, v: number) => { const X = u * (N - 1), Y = v * (N - 1), i = Math.min(N - 2, Math.floor(X)), j = Math.min(N - 2, Math.floor(Y)), fx = X - i, fy = Y - j, o = (j * N + i) * 3, g = (c: number) => (D[o + c] * (1 - fx) + D[o + 3 + c] * fx) * (1 - fy) + (D[o + N * 3 + c] * (1 - fx) + D[o + N * 3 + 3 + c] * fx) * fy; out.d = g(0); out.way = g(1); out.road = g(2); return out }
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) {
      const x = MID.x + (i / (Q - 1) - .5) * SPAN, z = MID.z + (j / (Q - 1) - .5) * SPAN, n = field(i / (Q - 1), j / (Q - 1)), v = Math.sin(x * .31 + Math.sin(z * .22) * 2) * .5 + .5, w = Math.sin(x * .9 - z * .7) * Math.sin(x * .37 + z * 1.1) * .5 + .5
      let grow = 1; k.copy(a).lerp(b, v * .55 + rnd() * .12).lerp(c2, w * .45)
      const edge = Math.sin(x * 2.3) * .16 + Math.sin(z * 2.9) * .16, p = 1 - S(n.way + edge, 1.0, 1.7); k.lerp(way, p); grow *= 1 - p
      if (n.d < 16) for (const [id, pl] of P) {
        const d = Math.hypot(x - pl.x, z - pl.z); if (d > 16) continue; const q = toLocal(pl, x, z)
        if (PAVED[id]) { const e = 1 - S(d + edge * .6, PAVED[id]! - .1, PAVED[id]! + .5); k.lerp(paved, e); grow *= 1 - e }
        if (id === 'lake') { const l = Math.hypot((q.x - LAKE.x) / LAKE.rx, (q.z - LAKE.z) / LAKE.rz); k.lerp(mud, 1 - S(l, .98, 1.2)); grow *= S(l, .98, 1.14) }
        if (id === 'pitch' && Math.abs(q.x) < 8.3 && q.z > -4.6 && q.z < 4.8) { k.set(Math.floor((q.x + 20) / 1.6) % 2 ? '#8DAA52' : '#9DB85E'); grow = .0 }
        if (id === 'top' && Math.abs(q.z - 1.2) < .9 + edge && Math.abs(q.x) < 11) { k.lerp(way, .9); grow *= .05 }
      }
      const tr = n.road; if (tr < 4.2) { const e = 1 - S(tr + edge, 2.9, 3.5); k.lerp(way, e * .8); grow *= 1 - e }
      const o = (j * Q + i) * 4, s = k.clone().convertLinearToSRGB(); px[o] = s.r * 255; px[o + 1] = s.g * 255; px[o + 2] = s.b * 255; px[o + 3] = grow * 255
    }
    const map = new THREE.DataTexture(px, Q, Q); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true
    const mat = toon({ map, color: C('#fff') }, { soft: true, rim: 0, shade: '#8d8a5a' }), ground = new THREE.Mesh(g, mat); ground.receiveShadow = true; this.root.add(ground)
    const half = new Uint16Array(heights.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(heights[i]); const ht = new THREE.DataTexture(half, M + 1, M + 1, THREE.RedFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true
    this.grass = this.blades([7500, 4600, 2200, 800][level], map, ht); this.root.add(this.grass); this.forest(level); this.flowers(level)
    this.drops = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -99, 0)); this.water = waterMaterial(this.drops)
  }
  /** Grass follows the camera: the same blades are used again and again, wherever the visitor is. */
  private blades(count: number, map: THREE.Texture, ht: THREE.Texture) {
    const tile = 34, one = mergeGeometries([0, 1, 2, 3].map((i) => { const h = .20 + .07 * i % .1, g = new THREE.BufferGeometry(), w = .017, l = (i - 1.5) * .05; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * .7 + l * .5, h * .55, .0, w * .7 + l * .5, h * .55, 0, l * 1.5, h, .02], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.rotateY(i * 1.7); g.translate(Math.cos(i * 2.4) * .06, 0, Math.sin(i * 2.4) * .06); return g }))!, n = one.attributes.position.count; one.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3))
    const m = new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(one, m, count), o = new THREE.Object3D(), r = seeded(17)
    for (let i = 0; i < count; i++) { o.position.set(r() * tile, 0, r() * tile); o.rotation.y = r() * 6.28; const s = .65 + r() * .8; o.scale.set(s * 1.25, s, s * 1.25); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix) }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uFocus: this.focus, uMap: { value: map }, uH: { value: ht }, ...AIR })
      s.vertexShader = s.vertexShader.replace('void main() {', `uniform vec3 uFocus; uniform sampler2D uMap; uniform sampler2D uH; uniform float uTime, uGust; uniform vec4 uPush[6]; varying vec3 vG; varying float vT;\nvoid main() {`)
        .replace('#include <project_vertex>', `
          vec2 base = instanceMatrix[3].xz; vec2 wr = mod(base - uFocus.xz + ${tile / 2}., ${tile}.) - ${tile / 2}. + uFocus.xz; vec2 uvw = (wr - vec2(${MID.x}., ${MID.z}.)) / ${SPAN}. + .5;
          vec4 gm = texture2D(uMap, uvw); float far = length(wr - uFocus.xz) / ${tile / 2}.; float keep = step(.5, gm.a) * (1. - smoothstep(.72, 1., far)); float hh = texture2D(uH, uvw).r;
          vec3 lp = mat3(instanceMatrix) * transformed * keep; float tip = position.y * 4.; float ph = wr.x * .5 + wr.y * .35; float sw = sin(uTime * 1.6 + ph) * .5 + sin(uTime * 3.1 + ph * 2.3) * .22 + .25; lp.xz += vec2(sw, sw * .4) * uGust * .055 * tip * tip;
          for (int i = 0; i < 6; i++) { vec2 dd = wr - uPush[i].xy; float l = length(dd); float f = (1. - smoothstep(0., uPush[i].z, l)) * uPush[i].w; lp.xz += dd / max(l, .05) * f * .20 * tip; lp.y *= 1. - .72 * min(f, 1.); }
          vec4 mvPosition = viewMatrix * vec4(wr.x + lp.x, hh + lp.y - .01, wr.y + lp.z, 1.); gl_Position = projectionMatrix * mvPosition; vG = gm.rgb; vT = tip;`)
        .replace('#include <worldpos_vertex>', `vec4 worldPosition = vec4(wr.x + lp.x, hh + lp.y, wr.y + lp.z, 1.);`)
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vG; varying float vT;\nvoid main() {').replace('#include <color_fragment>', 'diffuseColor.rgb = vG * mix(.74, 1.22, smoothstep(0., 1.2, vT));').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'))
    }
    mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh
  }
  private forest(level: number) {
    const k = kit(), shy = toon({ map: k.leaf, color: C('#ffffff'), vertexColors: true }, { soft: true, rim: 0, shade: '#8a7a5a', wind: .05, card: true, shy: true }), r = seeded(41), cells = new Map<string, { m: THREE.Matrix4; c: THREE.Color; pine: boolean }[]>(), want = [430, 330, 210, 110][level], o = new THREE.Object3D(), tones = ['#93AA56', '#7E9A4C', '#A9B45E', '#D9964A', '#C77A3A', '#B7B15C', '#E3AE5C'], list: [number, number][] = []; let tries = 0
    while (list.length < want && tries++ < 9000) {
      const x = (r() - .5) * 236, z = MID.z + (r() - .5) * 190, n = near(x, z); if (n.way < 3.2 || n.d < FLAT - .5 || onTrack(x, z) < 5.4) continue
      // keep the camera's view of each place open
      if (Object.values(PLACES).some((p) => { const q = toLocal(p, x, z), far = Math.max(p.h / .46, p.w / .8) + 8; return q.z > 0 && q.z < far && Math.abs(q.x) < 5 + q.z * .5 })) continue
      if (list.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue; list.push([x, z]); const pine = r() > .62, s = (pine ? 1.15 : 1) * (.95 + r() * .75); o.position.set(x, height(x, z) - .08, z); o.rotation.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08); o.scale.set(s, s * (.9 + r() * .3), s); o.updateMatrix(); const key = `${Math.floor(x / 48)},${Math.floor(z / 48)}`; cells.set(key, [...(cells.get(key) ?? []), { m: o.matrix.clone(), c: C(pine ? ['#5F7F4A', '#4F7350', '#6F8A4E'][Math.floor(r() * 3)] : tones[Math.floor(r() * tones.length)]), pine }])
    }
    for (const cell of cells.values()) for (const pine of [false, true]) { const t = cell.filter((e) => e.pine === pine); if (!t.length) continue
      for (const [g, m, cast] of [[pine ? k.pine : k.round, shy, true], [pine ? k.pole : k.trunk, paint('#7A5238', { shy: true }), level < 2]] as [THREE.BufferGeometry, THREE.Material, boolean][]) { const i = new THREE.InstancedMesh(g, m, t.length); t.forEach((e, n) => { i.setMatrixAt(n, e.m); if (m === shy) i.setColorAt(n, e.c) }); i.castShadow = cast; i.receiveShadow = m !== shy; i.computeBoundingSphere(); this.groups.push(i); this.root.add(i) } }
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.5, 1), paint('#B8AA98', { soft: true }), 90); for (let i = 0; i < 90; i++) { let x = 0, z = 0, n; do { x = (r() - .5) * 200; z = MID.z + (r() - .5) * 170; n = near(x, z) } while (n.way < 2.4 || n.d < 9 || onTrack(x, z) < 5); o.position.set(x, height(x, z), z); o.rotation.set(r() * 3, r() * 6, r() * 3); o.scale.set(.4 + r() * 1.1, .3 + r() * .6, .4 + r() * .9); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix) } rocks.castShadow = rocks.receiveShadow = true; this.root.add(rocks)
  }
  private flowers(level: number) {
    const n = [900, 600, 260, 120][level], petals = mergeGeometries([0, 1, 2, 3, 4].map((i) => new THREE.CircleGeometry(.032, 5).scale(1, 1.3, 1).translate(0, .036, 0).rotateZ(i * 1.257).rotateX(-1.1)))!, stem = new THREE.PlaneGeometry(.012, .2).translate(0, -.1, 0); petals.translate(0, .22, 0); stem.translate(0, .22, 0); const paintC = (g: THREE.BufferGeometry, c: string) => { const k = C(c); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [k.r, k.g, k.b]).flat(), 3)); return g }
    const g = mergeGeometries([paintC(petals, '#fff'), paintC(stem, '#8FA550')])!, m = new THREE.InstancedMesh(g, toon({ color: C('#fff'), vertexColors: true }, { soft: true, rim: 0, double: true, wind: .12 }), n), r = seeded(77), o = new THREE.Object3D()
    for (let i = 0; i < n; i++) { let x = 0, z = 0, q; do { const p = Object.values(PLACES)[Math.floor(r() * 18)], a = r() * 6.28, d = 4.5 + r() * 9; x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; q = near(x, z) } while (q.way < 1.9 || (Math.hypot(x - PLACES.lake.x, z - PLACES.lake.z) < 10) || (Math.hypot(x - PLACES.pitch.x, z - PLACES.pitch.z) < 9.5)); o.position.set(x, height(x, z) - .02, z); o.rotation.y = r() * 6; o.scale.setScalar(.8 + r() * .9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(['#FBF3E2', '#F4B477', '#E8764A', '#E9A3B4', '#F2D06B'][Math.floor(r() * 5)])) }
    this.root.add(m)
  }
  update(at: THREE.Vector3, t: number) { this.focus.value.copy(at); AIR.uTime.value = t; AIR.uGust.value = 1 + .6 * Math.sin(t * .31) * Math.sin(t * .13 + 1); this.water.uniforms.t.value = t }
  /** A ring on the water, in the water's own coordinates. */
  ripple(x: number, z: number, power = 1) { this.drops[this.nextDrop++ % 4].set(x, z, AIR.uTime.value, power) }
}
/** Still, clear water: ripples, glints, a bright edge, and rings where something lands. */
function waterMaterial(drops: THREE.Vector4[]) {
  const m = new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, deep: { value: C('#3E7F8C') }, light: { value: C('#8FC9C4') }, sky: { value: C('#F6DDB6') }, r: { value: new THREE.Vector2(1, 1) } }]),
    vertexShader: '#include <fog_pars_vertex>\nvarying vec2 p; varying vec3 v; void main(){ p=position.xz; vec4 mvPosition=modelViewMatrix*vec4(position,1.); v=-(inverse(viewMatrix)*vec4(mvPosition.xyz,0.)).xyz; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>\nvarying vec2 p; varying vec3 v; uniform float t; uniform vec3 deep, light, sky; uniform vec2 r; uniform vec4 drops[4];
      float wave(vec2 q){ return sin(q.x*2.1+t*.9+sin(q.y*1.3+t*.5)*1.6)*.5+sin(q.y*3.3-t*1.1+sin(q.x*1.9-t*.4)*1.3)*.5; }
      void main(){ float e=length(p/r), ring=0.; for(int i=0;i<4;i++){ float a=t-drops[i].z; if(a>0.&&a<3.2){ float d=length(p-drops[i].xy); ring+=sin((d-a*1.5)*16.)*exp(-abs(d-a*1.5)*3.6)*(1.-a/3.2)*drops[i].w; } }
        vec2 q=p+ring*.06; vec2 g=vec2(wave(q+vec2(.06,0.))-wave(q-vec2(.06,0.)),wave(q+vec2(0.,.06))-wave(q-vec2(0.,.06)))*.9; vec3 n=normalize(vec3(-g.x+ring*.35,1.6,-g.y+ring*.35)); float f=pow(1.-max(dot(normalize(v),n),0.),2.4);
        vec3 c=mix(deep,light,smoothstep(.45,1.,e)); c=mix(c,sky,clamp(f*1.15,0.,.82)); c+=smoothstep(.80,.99,wave(q*2.3+t*.2)*.5+.5)*sky*.30; c+=max(ring,0.)*.35; c=mix(c,vec3(1.,.98,.92),smoothstep(.962,.99,e+wave(p*3.)*.014)*.42);
        gl_FragColor=vec4(c,mix(.95,.78,smoothstep(.7,1.,e)));\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` })
  m.uniforms.drops = { value: drops }; return m
}
