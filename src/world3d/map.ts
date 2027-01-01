/** Where every place stands. The page is a walk through these places, in this order, across one continuous valley. */
export type PlaceId = 'top' | 'about' | 'pitch' | 'agents' | 'skills' | 'forest' | 'careerai' | 'skill-analyzer' | 'invoice-extractor' | 'studio' | 'wedding' | 'press' | 'college' | 'lake' | 'experience' | 'education' | 'contact' | 'end' | 'road'
export type Place = { x: number; z: number; turn: number; /** what must fit in view, in metres */ w: number; h: number; /** height looked at */ y: number; /** camera elevation, in radians */ up: number; /** time of day, 0 sunrise to 1 night */ day: number; swing?: number }
const G = 38, at = (c: number, r: number) => ({ x: (c - 2) * G + Math.sin(r * 2.1 + c) * 3, z: -r * G + Math.cos(c * 1.7 + r) * 3 })
export const PLACES: Record<Exclude<PlaceId, 'road'>, Place> = {
  top: { ...at(2, 0), turn: 0, w: 17, h: 7.2, y: 2.2, up: .10, day: .10, swing: .25 },
  about: { ...at(3, 0), turn: -.35, w: 6.2, h: 4.4, y: 1.35, up: .20, day: .16 },
  pitch: { ...at(4, 0), turn: -.5, w: 15, h: 6.4, y: 1.5, up: .20, day: .20, swing: .6 },
  agents: { ...at(4, 1), turn: -.9, w: 8, h: 4.6, y: 1.9, up: .12, day: .26, swing: .6 },
  skills: { ...at(3, 1), turn: -.25, w: 11, h: 4.6, y: 1.5, up: .22, day: .32, swing: .5 },
  forest: { ...at(2, 1), turn: .35, w: 12, h: 6, y: 1.9, up: .12, day: .36, swing: .6 },
  careerai: { ...at(1, 1), turn: .5, w: 8.4, h: 4.2, y: 1.45, up: .18, day: .40, swing: .5 },
  'skill-analyzer': { ...at(0, 1), turn: .7, w: 8, h: 4.3, y: 1.55, up: .16, day: .43, swing: .5 },
  'invoice-extractor': { ...at(0, 2), turn: .9, w: 8, h: 4.2, y: 1.45, up: .18, day: .46, swing: .5 },
  studio: { ...at(1, 2), turn: .2, w: 6.6, h: 4, y: 1.5, up: .12, day: .50, swing: .6 },
  wedding: { ...at(2, 2), turn: -.2, w: 7.4, h: 4.2, y: 1.6, up: .12, day: .56, swing: .5 },
  press: { ...at(3, 2), turn: -.5, w: 7, h: 3.9, y: 1.3, up: .18, day: .60, swing: .5 },
  college: { ...at(4, 2), turn: -.8, w: 10.5, h: 5.4, y: 2, up: .16, day: .64, swing: .5 },
  lake: { ...at(4, 3), turn: -.4, w: 13, h: 5.6, y: 1.1, up: .17, day: .69, swing: .6 },
  experience: { ...at(3, 3), turn: .15, w: 7, h: 4.6, y: 1.6, up: .16, day: .75, swing: .5 },
  education: { ...at(2, 3), turn: -.1, w: 13, h: 6, y: 2.2, up: .12, day: .80, swing: .5 },
  contact: { ...at(1, 3), turn: .3, w: 6.6, h: 4, y: 1.45, up: .15, day: .86, swing: .4 },
  end: { ...at(0, 3), turn: .55, w: 13, h: 5.8, y: 1.6, up: .15, day: 1, swing: .5 },
}
/** Places for games only; the page does not stop here. */
export const ALL: Record<string, Place> = { ...PLACES, road: { x: 0, z: 0, turn: 0, w: 8, h: 5, y: 1, up: .25, day: .34 } }
export const ORDER = Object.keys(PLACES) as PlaceId[]
export const FLAT = 13
/** The ring road around the third row, for the run and the race. Nothing grows on it. */
export const LOOP = { x: 84, z: -G * 2, r: G / 2 }
export const loopAt = (s: number) => { const { x: L, z, r } = LOOP, a = 2 * L, c = Math.PI * r, T = 2 * a + 2 * c; s = ((s % T) + T) % T; if (s < a) return { x: -L + s, z: z + r, dir: Math.PI / 2, T }; s -= a; if (s < c) { const q = s / r; return { x: L + Math.sin(q) * r, z: z + Math.cos(q) * r, dir: Math.PI / 2 + q, T } } s -= c; if (s < a) return { x: L - s, z: z - r, dir: -Math.PI / 2, T }; const q = (s - a) / r; return { x: -L - Math.sin(q) * r, z: z - Math.cos(q) * r, dir: -Math.PI / 2 + q, T } }
export const onTrack = (x: number, z: number) => { const d = Math.abs(x) <= LOOP.x ? Math.abs(Math.abs(z - LOOP.z) - LOOP.r) : Math.abs(Math.hypot(Math.abs(x) - LOOP.x, z - LOOP.z) - LOOP.r); return d }
/** A point on the road: metres along it, and metres to the right of its middle. */
export const road = (s: number, side = 0) => { const p = loopAt(s); const x = p.x - Math.cos(p.dir) * side, z = p.z + Math.sin(p.dir) * side; return { x, z, y: height(x, z), dir: p.dir } }
const LIST = Object.values(PLACES)
export const LAKE = { x: 0, z: -2.2, rx: 7.6, rz: 4.6 }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Distance to the nearest place, and to the path that joins them. */
export function near(x: number, z: number) {
  let d = 1e9, way = 1e9
  for (let i = 0; i < LIST.length; i++) {
    const p = LIST[i]; d = Math.min(d, Math.hypot(x - p.x, z - p.z)); const q = LIST[i + 1]; if (!q) continue
    const dx = q.x - p.x, dz = q.z - p.z, k = Math.min(1, Math.max(0, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), bend = Math.sin(k * Math.PI * 2) * 2.2, L = Math.hypot(dx, dz)
    way = Math.min(way, Math.hypot(x - p.x - dx * k + dz / L * bend, z - p.z - dz * k - dx / L * bend))
  }
  return { d, way }
}
export const toLocal = (p: Place, x: number, z: number) => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.turn), s = Math.sin(p.turn); return { x: dx * c - dz * s, z: dx * s + dz * c } }
/** Height of the ground. Places are level; the land rolls between them and climbs to hills at the edge. */
export function height(x: number, z: number, n = near(x, z)) {
  const roll = (Math.sin(x * .11 + 1) * Math.cos(z * .09) * .9 + Math.sin(x * .23 - z * .17) * .45 + .5) * smooth(FLAT, FLAT + 9, n.d) * smooth(2, 7, n.way) * smooth(3, 9, onTrack(x, z))
  const ex = Math.max(0, Math.abs(x) - G * 2.5), ez = Math.max(0, Math.max(z - 17, -z - G * 3.75)), e = Math.hypot(ex, ez), hill = smooth(0, 60, e) * (7 + 4 * Math.sin(x * .05 + z * .04) + 3 * Math.sin(x * .13 - z * .1))
  let y = roll + hill; const q = toLocal(PLACES.lake, x, z), l = Math.hypot((q.x - LAKE.x) / LAKE.rx, (q.z - LAKE.z) / LAKE.rz); if (l < 1.15) y -= 1.1 * (1 - smooth(.7, 1.12, l)); return y
}
