import * as THREE from 'three'

/** Storybook shading: a clear light side and shade side with a short blend between them, a warm rim and a thin dark outline. */
const ramp = (a: number, b: number, low: number) => {
  const px = new Uint8Array(64 * 4), s = (x: number, p: number, q: number) => { const t = Math.min(1, Math.max(0, (x - p) / (q - p))); return t * t * (3 - 2 * t) }
  for (let i = 0; i < 64; i++) { const t = i / 63, v = (low + (.84 - low) * s(t, a, b) + .16 * s(t, .78, .98)) * 255; px.set([v, v, v, 255], i * 4) }
  const g = new THREE.DataTexture(px, 64, 1); g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; return g
}
const CLOTH = ramp(.46, .60, .34), SOFT = ramp(.34, .72, .48)

type Look = { rim?: number; rimColor?: string; shade?: string; soft?: boolean; double?: boolean; tint?: string }
export function toon(from: Partial<THREE.MeshStandardMaterial>, { rim = .35, rimColor = '#FFE2B8', shade = '#B5654A', soft = false, double = false, tint }: Look = {}) {
  const m = new THREE.MeshToonMaterial({ map: from.map ?? null, color: from.color ?? '#ffffff', vertexColors: from.vertexColors ?? false, gradientMap: soft ? SOFT : CLOTH, side: double ? THREE.DoubleSide : THREE.FrontSide })
  if (tint) m.color = new THREE.Color(tint)
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = { value: new THREE.Color(rimColor).multiplyScalar(rim) }; s.uniforms.uShade = { value: new THREE.Color(shade) }
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uRim; uniform vec3 uShade;\nvoid main() {').replace('#include <opaque_fragment>', `
      float lum = dot(reflectedLight.directDiffuse, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .02);
      outgoingLight = mix(outgoingLight * mix(vec3(1.), uShade * 1.9, .34), outgoingLight, smoothstep(.25, .9, lum));
      float edge = pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 3.2);
      outgoingLight += uRim * edge * smoothstep(-.35, .6, normal.y + normal.x * .45) * (.35 + diffuseColor.rgb);
      #include <opaque_fragment>`)
  }
  return m
}
const shaped = (color: string, o: Look = {}) => toon({ color: new THREE.Color(color) }, { rim: .18, ...o })
const made = new Map<string, THREE.Material>()
/** Scenery materials are shared, so the whole valley needs only a few. */
export const paint = (color: string, o: Look = {}) => { const k = color + JSON.stringify(o); if (!made.has(k)) made.set(k, shaped(color, o)); return made.get(k)! }

const LINE = new THREE.MeshBasicMaterial({ color: '#3A211A', side: THREE.BackSide })
LINE.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * .0045;').replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z += .0011 * gl_Position.w;') }

export type Tints = { tops?: string; trim?: string; hair?: string; bottoms?: string }
/** Dresses a copy of the builder. Returns the outline meshes, so they can be switched off on slow machines. */
export function dress(root: THREE.Object3D, tints: Tints = {}) {
  const lines: THREE.Object3D[] = [], skins: THREE.SkinnedMesh[] = []
  root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh) })
  for (const o of skins) {
    const from = o.material as THREE.MeshStandardMaterial, n = from.name; o.frustumCulled = false
    if (n === 'ink') { o.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); continue }
    o.castShadow = o.receiveShadow = true
    o.material = n === 'skin2' || n === 'body' ? toon(from, { soft: true, rim: .22 }) : n === 'hair2' ? toon(from, { soft: true, rim: .45, rimColor: '#D08A62', shade: '#7A4A48', double: true, tint: tints.hair }) : toon(from, { rim: n === 'trim' ? .3 : .35, double: n !== 'shoes', tint: tints[n as keyof Tints] })
    if (n === 'brow2') continue
    const l = new THREE.SkinnedMesh(o.geometry, LINE); l.bind(o.skeleton, o.bindMatrix); l.frustumCulled = false; o.parent!.add(l); lines.push(l)
  }
  return lines
}
