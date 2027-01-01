import * as THREE from 'three'
import { paint } from './look'
import type { Look } from './Someone'

/** Who lives in the valley. All share one skeleton; hair, clothes, size, accessories and habits differ. */
const P = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(g, paint(c, { soft: true, ...o })); m.position.set(x, y, z); m.castShadow = true; return m }
const V2 = (l: number[][]) => l.map(([x, y]) => new THREE.Vector2(x, y))
/** Positions are measured from the head bone. */
export const HAT = { y: .215, z: .0 }
/** The Dhaka topi, the Nepali cap, with its woven pattern. */
export function topi() { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#C2502C'; x.fillRect(0, 0, 256, 64); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = ['#F7F0E3', '#282019', '#E2A94A'][(i + j) % 3]; x.save(); x.translate(i * 16 + 8, j * 16 + 8); x.rotate(Math.PI / 4); x.fillRect(-3.5, -3.5, 7, 7); x.restore() } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry(V2([[.136, 0], [.137, .03], [.122, .105], [.098, .125], [0, .13]]), 28), new THREE.MeshToonMaterial({ map: t, side: THREE.DoubleSide })); m.castShadow = true; m.scale.set(1, 1, 1.1); g.add(m); g.rotation.set(-.1, 0, .05); g.scale.setScalar(1.24); g.position.set(0, HAT.y, HAT.z - .01); return g }
export function gradCap() { const g = new THREE.Group(), t = P(new THREE.CylinderGeometry(.006, .006, .12, 5), '#E2A94A', .15, .04, .15); g.add(P(new THREE.CylinderGeometry(.128, .137, .08, 24), '#3A2A22', 0, .03), P(new THREE.BoxGeometry(.33, .014, .33).rotateY(Math.PI / 4), '#3A2A22', 0, .085), P(new THREE.SphereGeometry(.014, 8, 6), '#E2A94A', 0, .096), t, P(new THREE.ConeGeometry(.018, .05, 6), '#E2A94A', .15, -.03, .15)); g.position.set(0, HAT.y, HAT.z); g.rotation.x = -.08; g.scale.setScalar(1.24); return g }
export function wizardHat() { const g = new THREE.Group(); g.add(P(new THREE.CylinderGeometry(.255, .265, .014, 32), '#3F5A66', 0, 0), P(new THREE.LatheGeometry(V2([[.14, 0], [.125, .09], [.085, .21], [.05, .31], [.02, .39], [0, .42]]), 24), '#3F5A66'), P(new THREE.TorusGeometry(.137, .016, 8, 28).rotateX(Math.PI / 2), '#E2A94A', 0, .03)); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = .09 + (i % 4) * .06, r = .128 - h * .24; g.add(P(new THREE.OctahedronGeometry(.016, 0), '#FFD98A', Math.cos(a) * r, h, Math.sin(a) * r)) } g.position.set(0, HAT.y, HAT.z); g.rotation.x = -.12; g.scale.setScalar(1.24); return g }
export function glasses() { const g = new THREE.Group(), ring = (x: number) => P(new THREE.TorusGeometry(.036, .0045, 8, 24), '#3A2A22', x, 0, 0); g.add(ring(-.046), ring(.046), P(new THREE.CylinderGeometry(.004, .004, .022, 6).rotateZ(Math.PI / 2), '#3A2A22')); for (const s of [-1, 1]) g.add(P(new THREE.CylinderGeometry(.0035, .0035, .11, 6).rotateX(Math.PI / 2), '#3A2A22', s * .083, .004, -.055)); g.scale.setScalar(1.12); g.position.set(0, .085, .194); return g }
export function cap(color: string) { const g = new THREE.Group(), dome = P(new THREE.SphereGeometry(.142, 24, 12, 0, 7, 0, Math.PI / 2), color), bill = P(new THREE.CylinderGeometry(.11, .115, .012, 24, 1, false, -1.3, 2.6), color, 0, .01, .09); dome.scale.set(1.02, .95, 1.12); g.add(dome, bill, P(new THREE.SphereGeometry(.014, 8, 6), '#F7F0E3', 0, .122)); g.position.set(0, HAT.y - .03, HAT.z); g.rotation.x = -.1; g.scale.setScalar(1.24); return g }
export function pack(color: string) { const g = new THREE.Group(); g.add(P(new THREE.CapsuleGeometry(.105, .13, 6, 14).scale(1.15, 1, .62), color, 0, 0, -.16), P(new THREE.CapsuleGeometry(.06, .06, 5, 10).rotateZ(Math.PI / 2).scale(1, .8, .5), '#E2A94A', 0, -.05, -.232)); for (const s of [-1, 1]) g.add(P(new THREE.TorusGeometry(.10, .013, 6, 16, Math.PI).rotateY(Math.PI / 2), '#49372D', s * .085, .045, -.02)); return g }
export function satchel(color = '#9A5B34') { const g = new THREE.Group(); g.add(P(new THREE.BoxGeometry(.09, .17, .22), color, .20, -.06, 0), P(new THREE.BoxGeometry(.012, .09, .225), '#7A4326', .25, -.02, 0), P(new THREE.BoxGeometry(.014, .03, .03), '#E2A94A', .256, -.06, 0)); return g }

export const CREW = {
  /** The builder: the young developer in the cream and orange hoodie. */
  builder: {} as Look,
  maya: { size: .96, wear: ['HairLong', 'Tunic'], hair: '#3E2A22', tops: '#C95A33', tunic: '#C95A33', trim: '#E9B45C', bottoms: '#F2E2C4', skin: '#FFF6EE', pace: 1.04 },
  sita: { size: .95, wear: ['HairBun', 'Tunic'], hair: '#2F221E', tops: '#5E8B86', tunic: '#5E8B86', trim: '#F2E2C4', bottoms: '#E9D9BB', skin: '#FCE9D8', extras: ({ head }) => { head.add(glasses()) } },
  bikash: { size: 1.02, wear: ['HairCrop'], hair: '#33251F', tops: '#8FA552', trim: '#F7F0E3', bottoms: '#54423A', skin: '#F2D8C0', pace: 1.05 },
  baje: { hat: .225, size: .93, wear: ['HairCrop', 'Beard'], hair: '#EFE8DC', tops: '#B98A55', trim: '#6B4A38', bottoms: '#E3CFAE', skin: '#F5DDC6', pace: .86, extras: ({ head }) => { head.add(topi()) } },
  kid: { size: .74, wear: ['Hair2'], hair: '#8A6450', tops: '#E6A23C', trim: '#F7F0E3', bottoms: '#7C8C5C', pace: 1.12, extras: ({ chest }) => { chest.add(pack('#B5512C')) } },
  wizard: { hat: .225, size: .98, wear: ['HairLong', 'Beard', 'Tunic'], hair: '#E9E2D6', tops: '#3F5A66', tunic: '#3F5A66', trim: '#E2A94A', bottoms: '#3A4A52', skin: '#FCE9D8', extras: ({ head }) => { head.add(wizardHat()) } },
  courier: { hat: .195, size: .97, wear: ['HairCrop'], hair: '#4A342B', tops: '#D9793A', trim: '#FBF3E2', bottoms: '#4A5A5E', skin: '#FFEEDD', pace: 1.1, extras: ({ head, hips }) => { head.add(cap('#D9793A')); hips.add(satchel()) } },
  hari: { size: 1, wear: ['HairCrop'], hair: '#2C2220', tops: '#4D4640', trim: '#E2A94A', bottoms: '#8C7558', skin: '#F2D8C0' },
  grad: { hat: .225, size: .97, wear: ['HairLong', 'Tunic'], hair: '#4A3026', tops: '#3A2F2A', tunic: '#3A2F2A', trim: '#E2A94A', bottoms: '#3A2F2A', skin: '#FFF1E4', extras: ({ head }) => { head.add(gradCap()) } },
} satisfies Record<string, Look>
export type Who = keyof typeof CREW
