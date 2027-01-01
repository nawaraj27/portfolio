import * as THREE from 'three'

/** Storybook shading: a clear light side and shade side with a short blend between them, a warm rim and a thin dark outline. */
const ramp = (a: number, b: number, low: number) => {
  const px = new Uint8Array(64 * 4), s = (x: number, p: number, q: number) => { const t = Math.min(1, Math.max(0, (x - p) / (q - p))); return t * t * (3 - 2 * t) }
  for (let i = 0; i < 64; i++) { const t = i / 63, v = (low + (.84 - low) * s(t, a, b) + .16 * s(t, .78, .98)) * 255; px.set([v, v, v, 255], i * 4) }
  const g = new THREE.DataTexture(px, 64, 1); g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; return g
}
const CLOTH = ramp(.46, .60, .34), SOFT = ramp(.34, .72, .48)

type Look = { rim?: number; rimColor?: string; shade?: string; soft?: boolean; double?: boolean; tint?: string; wind?: number; card?: boolean; /** Steps aside when it stands between the visitor and what they look at. */ shy?: boolean; dye?: boolean; /** Hair is left out above a hat's rim: height above the head bone, and how to get there from the mesh. */ rim2?: { y: number; m: THREE.Matrix4 } }
/** Shared by everything that moves with the wind. Each push is a place (x, z), a reach and a strength: a runner, a ball, a blast. */
export const AIR = { uTime: { value: 0 }, uGust: { value: 1 }, uEye: { value: new THREE.Vector3() }, uAim: { value: new THREE.Vector3() }, uPush: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 1, 0)) } }
const WIND = (k: number) => `#include <begin_vertex>\n{ vec4 wp = modelMatrix * vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\n wp = modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.);\n#endif\n float ph = wp.x*.35+wp.z*.27; float g = uGust*${k.toFixed(3)}; float s = sin(uTime*1.15+ph)*.6+sin(uTime*2.3+ph*2.1)*.25; transformed.x += s*g*max(position.y-.5,0.); transformed.z += s*g*.45*max(position.y-.5,0.); float f = sin(uTime*5.+position.x*9.+position.y*7.+ph*5.); transformed += normal*f*g*.35; }`
export function toon(from: Partial<THREE.MeshStandardMaterial>, { rim = .35, rimColor = '#FFE2B8', shade = '#B5654A', soft = false, double = false, tint, wind = 0, card = false, shy = false, dye = false, rim2 }: Look = {}) {
  const m = new THREE.MeshToonMaterial({ map: from.map ?? null, color: from.color ?? '#ffffff', vertexColors: from.vertexColors ?? false, gradientMap: soft ? SOFT : CLOTH, side: double ? THREE.DoubleSide : THREE.FrontSide })
  if (tint) m.color = new THREE.Color(tint)
  if (card) { m.alphaTest = .45; m.side = THREE.DoubleSide }
  m.customProgramCacheKey = () => `toon${wind}${card}${shy}${dye}${!!rim2}`
  m.onBeforeCompile = (s) => {
    if (wind) { s.uniforms.uTime = AIR.uTime; s.uniforms.uGust = AIR.uGust; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uTime; uniform float uGust;\nvoid main() {').replace('#include <begin_vertex>', WIND(wind)) }
    if (shy) { s.uniforms.uEye = AIR.uEye; s.uniforms.uAim = AIR.uAim; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uEye, uAim;\nvoid main() {').replace('#include <project_vertex>', `{ vec2 o = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xz, d = uAim.xz - uEye.xz; float k = clamp(dot(o - uEye.xz, d) / dot(d, d), -.15, .82); float e = length(o - uEye.xz - d * k); transformed *= smoothstep(2.1, 3.6, e - k * 1.2); }\n#include <project_vertex>`) }
    if (card) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0'))
    if (rim2) { s.uniforms.uHat = { value: rim2.m }; s.uniforms.uHatY = { value: rim2.y }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform mat4 uHat; varying vec3 vHat;\nvoid main() { vHat = (uHat * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uHatY; varying vec3 vHat;\nvoid main() { if (vHat.y - vHat.z * .1 > uHatY) discard;') }
    if (dye) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 cloth = texture2D(map, vMapUv); diffuseColor.rgb *= clamp(.62 + dot(cloth.rgb, vec3(.333)) * 4.6, .6, 1.25);')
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

export type Tints = { tops?: string; trim?: string; hair?: string; bottoms?: string; tunic?: string; skin?: string; shoes?: string; hat?: number; wear?: ('Hair2' | 'HairLong' | 'HairBun' | 'HairCrop' | 'Beard' | 'Tunic')[] }
/** Dresses a copy of the builder. Returns the outline meshes, so they can be switched off on slow machines. */
export function dress(root: THREE.Object3D, tints: Tints = {}) {
  const lines: THREE.Object3D[] = [], skins: THREE.SkinnedMesh[] = []
  root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh) })
  const wear = tints.wear ?? ['Hair2']
  for (const o of skins) {
    const part = /^(Hair2|HairLong|HairBun|HairCrop|Beard|Tunic)/.exec(o.name)?.[1]; if (part && !wear.includes(part as never)) { o.removeFromParent(); continue }
    const from = o.material as THREE.MeshStandardMaterial, n = from.name; o.frustumCulled = false
    if (n === 'ink') { o.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); continue }
    o.castShadow = o.receiveShadow = true
    o.material = n === 'skin2' || n === 'body' ? toon(from, { soft: true, rim: .22, tint: tints.skin }) : n === 'hair3' ? toon(from, { soft: true, rim: .3, rimColor: '#FFE2B8', shade: '#7A4A48', double: true, tint: tints.hair ?? '#5a3828', rim2: tints.hat ? { y: tints.hat, m: o.skeleton.boneInverses[o.skeleton.bones.findIndex((b) => b.name === 'head')] } : undefined }) : n === 'hair2' ? toon(from, { soft: true, rim: .45, rimColor: '#D08A62', shade: '#7A4A48', double: true, tint: tints.hair }) : toon(from, { rim: n === 'trim' ? .3 : .35, double: n !== 'shoes', tint: tints[n as 'tops'], dye: n === 'bottoms' && !!tints.bottoms })
    if (n === 'brow2' || (tints.hat && n === 'hair3')) continue
    const l = new THREE.SkinnedMesh(o.geometry, LINE); l.bind(o.skeleton, o.bindMatrix); l.frustumCulled = false; o.parent!.add(l); lines.push(l)
  }
  return lines
}
