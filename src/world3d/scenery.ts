import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { asset } from '../lib/asset'
import { paint, toon } from './look'

/** A small repeatable random source, so the valley looks the same on every visit. */
export const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const mesh = (g: THREE.BufferGeometry, color: string, o = {}) => { const m = new THREE.Mesh(g, paint(color, o)); m.castShadow = m.receiveShadow = true; return m }
export const POND = { x: 5.1, z: .15, rx: 2.0, rz: 1.15 }
const wave = (x: number, z: number) => Math.sin(x * .45 + 1) * .16 * THREE.MathUtils.smoothstep(-z, 2, 7) + THREE.MathUtils.smoothstep(-z, 3, 13) * 1.15

function ground() {
  const g = new THREE.PlaneGeometry(60, 26, 150, 78); g.rotateX(-Math.PI / 2); g.translate(0, 0, -7)
  const p = g.attributes.position, c = new Float32Array(p.count * 3), rnd = seeded(7), a = new THREE.Color('#7F8544'), b = new THREE.Color('#A29A55'), path = new THREE.Color('#CDB082'), mud = new THREE.Color('#8B7145'), k = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz); let y = wave(x, z); if (d < 1.12) y -= .34 * (1 - THREE.MathUtils.smoothstep(d, .72, 1.12)); p.setY(i, y)
    const way = Math.abs(z - 1.75 - Math.sin(x * .5) * .22), n = Math.sin(x * 1.3 + z * 2.1) * .5 + .5
    k.copy(a).lerp(b, n * .5 + rnd() * .25 + THREE.MathUtils.smoothstep(-z, 2, 12) * .35).lerp(path, 1 - THREE.MathUtils.smoothstep(way, .26, .52)).lerp(mud, d < 1.25 ? 1 - THREE.MathUtils.smoothstep(d, .95, 1.25) : 0); k.toArray(c, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, toon({ color: new THREE.Color('#fff'), vertexColors: true }, { soft: true, rim: 0, shade: '#8a7a4a' })); m.receiveShadow = true; return m
}
function grass(count: number) {
  const blade = mergeGeometries([0, 1, 2].map((i) => { const b = new THREE.ConeGeometry(.018, .19, 3); b.translate(0, .09, 0); b.rotateZ((i - 1) * .38); b.rotateY(i * 2.1); return b }))!
  const m = new THREE.InstancedMesh(blade, paint('#ffffff', { rim: 0, soft: true }), count), o = new THREE.Object3D(), rnd = seeded(21), c = new THREE.Color(), tones = ['#7F8C41', '#98A04C', '#B6AE5B', '#A8934A']; m.receiveShadow = true
  for (let i = 0; i < count; i++) {
    let x = 0, z = 0; do { x = (rnd() - .5) * 26; z = 3.6 - rnd() ** 1.4 * 9.5 } while (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1.1 || Math.abs(z - 1.75 - Math.sin(x * .5) * .22) < .42)
    o.position.set(x, wave(x, z), z); o.rotation.y = rnd() * 6; o.scale.setScalar(.6 + rnd() * .9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(tones[Math.floor(rnd() * 4)]))
  }
  return m
}
function flowers() {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.035, 0), paint('#ffffff', { rim: 0, soft: true }), 90), o = new THREE.Object3D(), rnd = seeded(5), c = new THREE.Color()
  for (let i = 0; i < 90; i++) { let x = 0, z = 0; do { x = (rnd() - .5) * 24; z = 3.2 - rnd() * 7 } while (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1.15 || Math.abs(z - 1.75) < .6); o.position.set(x, wave(x, z) + .16, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#F7F0E3', '#F4B477', '#D9743A'][i % 3])) }
  return m
}
function blob(r: number, seed: number, detail = 3) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, r * .01); const p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.addScaledVector(n, r * .13 * (Math.sin(n.x * 7 + seed) * Math.sin(n.y * 6 + seed * 2) + Math.sin(n.z * 8 + seed) * .6)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g
}
/** A round valley tree. Its origin is the cut: everything above the stump tips over together. */
export function tree(seed: number, leaf = '#C77A2E', leaf2 = '#DE9A44', scale = 1) {
  const g = new THREE.Group(), top = new THREE.Group(), rnd = seeded(seed * 97 + 3)
  const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(.06, .55, 0), new THREE.Vector3(-.04, 1.1, .03), new THREE.Vector3(.02, 1.7, 0)]), t = new THREE.TubeGeometry(trunk, 8, .12, 8), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), c = trunk.getPoint(THREE.MathUtils.clamp(y / 1.7, 0, 1)), k = 1.15 - .45 * y / 1.7; p.setX(i, c.x + (p.getX(i) - c.x) * k); p.setZ(i, c.z + (p.getZ(i) - c.z) * k) } t.computeVertexNormals(); top.add(mesh(t, '#6B4630'))
  const spots = [[0, 2.15, 0, .74], [-.55, 1.85, .1, .50], [.58, 1.9, -.05, .52], [.1, 1.8, .42, .44], [-.15, 2.55, -.1, .46]]
  const dark = mergeGeometries(spots.map(([x, y, z, r], i) => blob(r, seed + i).translate(x, y, z)))!, light = mergeGeometries(spots.map(([x, y, z, r], i) => blob(r * .62, seed + i + 9).translate(x - .13 - rnd() * .05, y + r * .42, z + r * .34)))!
  top.add(mesh(dark, leaf, { soft: true, shade: '#8a4a2a' }), mesh(light, leaf2, { soft: true, shade: '#a5642f' })); top.position.y = .24; const stump = mesh(new THREE.CylinderGeometry(.125, .19, .26, 9), '#5E3D2A'); stump.position.y = .12
  const cut = mesh(new THREE.CylinderGeometry(.118, .118, .02, 9), '#E0B780'); cut.position.y = .25; g.add(stump, cut, top); g.scale.setScalar(scale); return { group: g, top }
}
function pagoda() {
  const g = new THREE.Group(), brick = '#A9644A', roof = '#54382E', gold = '#D99A43'
  const box = (w: number, h: number, y: number, c: string) => { const m = mesh(new THREE.BoxGeometry(w, h, w), c); m.position.y = y; g.add(m) }
  box(3.6, .3, .15, '#B98064'); box(3.0, .3, .45, '#A9644A')
  for (const [w, h, y] of [[1.7, 1.15, 1.15], [1.2, .8, 2.35], [.8, .62, 3.25]]) {
    box(w, h, y, brick); const r = new THREE.ConeGeometry(w * 1.25, .55, 4, 3, false, Math.PI / 4), p = r.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + .275) / .55; p.setY(i, p.getY(i) + (1 - k) ** 3 * .14) } r.computeVertexNormals(); const m = mesh(r, roof, { double: true }); m.position.y = y + h / 2 + .24; g.add(m)
    const d = mesh(new THREE.BoxGeometry(w * .28, h * .5, .05), '#3A2620'); d.position.set(0, y - h * .1, w / 2 + .01); g.add(d); for (const s of [-1, 1]) { const q = mesh(new THREE.BoxGeometry(w * .14, h * .28, .05), '#F4C27A'); q.position.set(s * w * .32, y, w / 2 + .01); g.add(q) }
  }
  const tip = mesh(new THREE.ConeGeometry(.12, .5, 8), gold); tip.position.y = 4.25; g.add(tip); return g
}
export type Scenery = { root: THREE.Group; chop: ReturnType<typeof tree>; update: (t: number, dt: number) => void; grass: THREE.InstancedMesh; motes: THREE.Points; cam: (x: number) => void }

export function buildScenery(): Scenery {
  const root = new THREE.Group(), rnd = seeded(11); root.add(ground()); const g = grass(1500); root.add(g, flowers())
  // The same painted mountains as the rest of the page, hung far behind the modelled valley.
  const load = new THREE.TextureLoader(), far: [THREE.Mesh, number][] = []
  for (const [name, z, h, y, drift] of [['far-s', -30, 15.2, .1, .92], ['mid-s', -25, 13, -.2, .8], ['hill-s', -19, 8.2, .0, .6]] as const) { const t = load.load(asset(`landscape/${name}.webp`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(3, 1); t.offset.x = -1; const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 1400 / 645 * 3, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(0, y + h * .02, z); m.renderOrder = -5 + far.length; root.add(m); far.push([m, drift]) }
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){float d=length(u);gl_FragColor=vec4(1.,.95,.80,pow(max(0.,1.-d),1.7)*.85);}' })); sun.position.set(-11, 11, -33); sun.renderOrder = -9; root.add(sun)
  const chop = tree(3); chop.group.position.set(-4.5, 0, -.35); root.add(chop.group)
  for (const [x, z, s, a, b] of [[-9.2, -3.2, 1.15, '#6E8040', '#93A04E'], [-2.2, -5.4, 1.2, '#7C8C45', '#A0A956'], [8.8, -3.0, 1.2, '#C77A2E', '#DE9A44'], [-11.5, .2, 1.05, '#C77A2E', '#DE9A44'], [11.4, -5, 1.3, '#6E8040', '#93A04E']] as const) { const t = tree(Math.round(x * 3 + 60), a, b, s); t.group.position.set(x, wave(x, z), z); t.group.rotation.y = rnd() * 6; root.add(t.group) }
  const p = pagoda(); p.scale.setScalar(.82); p.position.set(2.6, wave(2.6, -8.6) - .05, -8.6); p.rotation.y = -.3; root.add(p)
  // Pond: still water with slow rings, stones round the edge.
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t; varying vec2 u; void main(){ float d=length(u); vec3 c=mix(vec3(.42,.60,.60),vec3(.62,.74,.68),d); float w=sin(u.x*14.+sin(u.y*9.+t)*1.2)*sin(u.y*22.-t*1.3); c+=smoothstep(.72,.95,w)*vec3(.30,.27,.20); c=mix(c,vec3(.98,.86,.66),smoothstep(.2,1.,u.y)*.45); gl_FragColor=vec4(c,.94); }` }))
  water.rotation.x = -Math.PI / 2; water.scale.set(POND.rx * 1.06, POND.rz * 1.06, 1); water.position.set(POND.x, -.10, POND.z); root.add(water)
  const stones = Array.from({ length: 21 }, (_, i) => { const a = i / 21 * 6.283 + rnd() * .12, r = .09 + rnd() * .13; return new THREE.IcosahedronGeometry(r, 1).scale(1.25, .75, 1).translate(POND.x + Math.cos(a) * POND.rx * 1.08, r * .25, POND.z + Math.sin(a) * POND.rz * 1.08) }); root.add(mesh(mergeGeometries(stones)!, '#B9A88E'))
  const N = 46, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(rnd() - .5) * 20, .4 + rnd() * 4, 3 - rnd() * 7], i * 3); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#FFF1CF', size: .045, transparent: true, opacity: .75, depthWrite: false })); root.add(motes)
  return {
    root, chop, grass: g, motes, cam: (x) => far.forEach(([m, k]) => { m.position.x = x * k }),
    update: (t) => { (water.material as THREE.ShaderMaterial).uniforms.t.value = t; motes.position.set(Math.sin(t * .11) * .8, Math.sin(t * .23) * .25, 0) },
  }
}
