import { apply, matrices, RIGS, sizeOf, type Frame, type Moves, type Pose } from './Puppet'

/** How each pose moves. t: seconds since the pose began. look: where he is looking, -1 to 1. energy: how lively, 0 to 1. */
export type Mood = { look: number; tilt: number; smile: number; greet: number; gait: number; land: number; sway: number; boop: number; spark: number }
const S = Math.sin, PI2 = Math.PI * 2
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
/** Rises past 1 a little, then settles: how a relaxed arm arrives. */
const settle = (x: number) => { const t = clamp(x); return 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2 }

/** The greeting, in seconds: the arm comes up, waves from the elbow and wrist, then goes down again. */
export const GREET = { up: .62, wave: 2.6, down: .6 }
export const greetLength = GREET.up + GREET.wave + GREET.down
export function wave(t: number) {
  if (t < 0 || t >= greetLength) return { on: false, lift: 0, fore: 0, hand: 0, fingers: 0 }
  const lift = t < GREET.up ? settle(t / GREET.up) : t < GREET.up + GREET.wave ? 1 : 1 - ease((t - GREET.up - GREET.wave) / GREET.down)
  const w = t - GREET.up * .7, k = ease(w / .35) * (1 - ease((w - GREET.wave + .25) / .4)), a = w * PI2 * 1.55
  // The elbow leads, the wrist follows an eighth of a beat later, and the fingers trail last.
  return { on: true, lift, fore: k * 4.5 * S(a), hand: k * 10 * S(a - .8), fingers: k * 5 * S(a - 1.5) }
}

/** One leg of a walk or run. Angles are the leg's real angles from straight down, forwards positive; the picture's own angles are taken away. */
type Gait = { swing: number; mid: number; bend: number; carry: number; lean: number; arm: number; hop: number; rate: number; art: Record<string, number> }
const GAITS: Record<'walk' | 'run', Gait> = {
  walk: { swing: 23, mid: 3, bend: 46, carry: 6, lean: 1.5, arm: 17, hop: 0, rate: 1.05, art: { nThigh: 26, nShin: 31, nFoot: 25, fThigh: -23, fShin: -25, fFoot: -42 } },
  run: { swing: 36, mid: 8, bend: 82, carry: 16, lean: 4, arm: 26, hop: 15, rate: 1.55, art: { nThigh: 27, nShin: 29.5, nFoot: 24, fThigh: 1, fShin: -83, fFoot: -78 } },
}
const bell = (x: number, c: number, w: number) => { let d = Math.abs(x - c); d = Math.min(d, 1 - d); return Math.exp(-((d / w) ** 2)) }
function leg(g: Gait, u: number) {
  u = ((u % 1) + 1) % 1                                       // 0: heel lands in front, .5: toe leaves the ground behind
  const thigh = g.mid + g.swing * Math.cos(u * PI2) + g.carry * bell(u, .82, .14), knee = 5 + g.bend * bell(u, .70, .14) + g.carry * .9 * bell(u, .12, .09)
  const foot = 20 * bell(u, 0, .09) - 34 * bell(u, .56, .12) + 6 * bell(u, .85, .10); return { thigh, shin: thigh - knee, foot }
}
export function step(p: 'walk' | 'run', u: number): Moves {
  const g = GAITS[p], m: Moves = {}
  for (const [k, at] of [['n', 0], ['f', .5]] as const) { const l = leg(g, u + at), a = g.art, th = a[`${k}Thigh`] - l.thigh, sh = a[`${k}Shin`] - l.shin, ft = a[`${k}Foot`] - l.foot; m[`${k}Thigh`] = { r: th }; m[`${k}Shin`] = { r: sh - th }; m[`${k}Foot`] = { r: ft - sh } }
  const c = Math.cos(u * PI2); m.torso = { r: g.lean + .8 * S(u * PI2 * 2) }; m.head = { r: -g.lean * .7 - .7 * S(u * PI2 * 2 - .5) }
  m.nArm = { r: -g.arm * .55 + g.arm * .55 * c }; m.nFore = { r: -5 + 6 * c }; m.fArm = { r: g.arm * .75 - g.arm * .75 * c }; m.fFore = { r: 5 - 7 * c }
  // The lower foot always rests on the ground, so the body rises and falls the way a real walk does.
  const y = lowest(p, m), hop = g.hop * Math.max(0, S(u * PI2 * 2 - 2.2)); m.root = { dy: sizeOf(p).h - 4 - y - hop }; return m
}
const SOLES: Record<'walk' | 'run', Record<string, [number, number][]>> = { walk: { nFoot: [[278, 656], [350, 640], [395, 598]], fFoot: [[26, 582], [55, 625], [105, 650]] }, run: { nFoot: [[293, 638], [355, 622], [410, 585]], fFoot: [[14, 482], [4, 520], [22, 568]] } }
function lowest(p: 'walk' | 'run', m: Moves) { const M = matrices(p, m); return Math.max(...Object.entries(SOLES[p]).flatMap(([b, q]) => q.map((s) => apply(M[b], s)[1]))) }
/** Distance covered by one full cycle, in picture pixels, measured from the planted foot so it does not slide. */
export const stride = (() => { const c: Record<string, number> = {}; return (p: 'walk' | 'run') => c[p] ??= (() => { const at = (u: number) => apply(matrices(p, step(p, u)).nFoot, SOLES[p].nFoot[1])[0]; return ((at(.10) - at(.40)) / .30) * (p === 'run' ? 1.15 : 1) })() })()
export const cadence = (p: 'walk' | 'run') => GAITS[p].rate

export function animate(p: Pose, t: number, m: Mood): Frame {
  const b = S(t * 1.55), slow = S(t * .62), drift = S(t * .37 + 1), look = m.look, nod = m.tilt
  const breath: Moves = { chest: { sy: 1 + .006 * b, sx: 1 + .003 * b }, head: { r: look * 1.6 + .7 * slow, dy: -1.4 * b } }
  const f: Frame = { bones: breath, turn: look * .8 + .18 * drift, nod: nod * .7 + .10 * slow, smile: m.smile, brow: .12 * drift }
  const B = f.bones
  switch (p) {
    case 'hello': {
      const w = wave(m.greet); if (!w.on) f.hide = ['arm']
      // Lowered, the forearm hangs below the edge he stands behind.
      B.fore = { r: -(1 - w.lift) * 150 + w.fore, dy: (1 - w.lift) * 95 }; B.hand = { r: w.hand - (1 - w.lift) * 14 }; B.fingers = { r: w.fingers }
      if (w.on) { B.head.r! += 2.2 * w.lift + .35 * w.fore * .4; f.smile = Math.max(f.smile!, .9 * w.lift); f.brow = .55 * w.lift * bellTime(m.greet, .5, .5) + .12; f.nod! += .5 * bellTime(m.greet, .75, .28) }
      break
    }
    case 'think': B.fore = { r: .8 * S(t * .9) }; B.head.r = 1.2 * slow + look * .8; f.brow = .5 * ease((t - .3) / .6) * (.6 + .4 * drift); f.nod! -= .25; break
    case 'wink': B.hand = { r: 3.2 * S(t * 2.1) * Math.exp(-t * .35), dy: -2 * b }; break
    case 'excited': { const k = Math.exp(-t * .45), q = S(t * PI2 * 1.5); B.left = { r: 3 * q * k, dy: -11 * Math.max(0, q) * k }; B.right = { r: -3 * q * k, dy: -11 * Math.max(0, q) * k }; B.chest.dy = -4 * Math.max(0, q) * k; f.smile = .7; break }
    case 'you': { const k = settle(t / .5) - 1; B.arm = { r: 6 * (1 - ease(t / .4)) + 1.1 * b, sx: 1 + .05 * k }; B.hand = { r: 2 * S(t * 2.4) * Math.exp(-t * .5), sx: 1 + .10 * k, sy: 1 + .10 * k }; break }
    case 'peek': B.chest = {}; B.head = { r: -3.2 + 3.2 * settle(t / .9) + 1.4 * slow + look * 1.3, dy: -1.2 * b }; B.hand = { r: 0 }; f.turn = look * .8; break
    case 'magic': B.hand = { r: 1.1 * b }; B.globe = { dy: -5 - 5 * S(t * 1.3), r: 2.5 * S(t * .8), sx: 1 + .012 * b, sy: 1 + .012 * b }; f.glow = .22 + .16 * S(t * 1.7); break
    case 'code': B.hips = {}; B.lap = { r: .25 * S(t * 9) * (S(t * .9) > -.2 ? 1 : 0) }; B.chest = { sy: 1 + .006 * b }; B.head = { r: 1.4 * slow + look, dy: 1.2 * b }; f.glow = .25 + .12 * S(t * 2.3); break
    case 'relax': B.torso = { sy: 1 + .012 * S(t * 1.1) }; B.head = { r: 2.2 * S(t * .55), dy: -1.5 * S(t * 1.1) }; B.foot = { r: 5 * Math.max(0, S(t * PI2 * .8)) }; f.smile = .3; break
    case 'jump': { const u = clamp(t / .62); B.torso = { r: 5 - 8 * u }; B.head = { r: -4 + 7 * u }; B.left = { r: 14 - 26 * u }; B.right = { r: 14 - 26 * S(u * Math.PI) }; B.knee = { r: 10 - 22 * S(u * Math.PI) + 22 * ease((u - .6) / .4) }; B.shin = { r: -8 + 14 * u }; B.stand = { r: 8 - 12 * u }; break }
    case 'celebrate': { const q = S(t * PI2 * 1.35); B.torso = { r: 1.6 * q }; B.head = { r: 2.2 * S(t * PI2 * 1.35 - .5) }; B.left = { r: 6 * q }; B.right = { r: -6 * q }; B.lLeg = { r: 3 * S(t * 4) }; B.rLeg = { r: -2 * S(t * 4) }; f.smile = .5; break }
    case 'hero': { const l = m.land; B.legs = { sy: 1 - .045 * l }; B.hips = { r: .25 * drift, dx: 1.6 * drift, dy: 5 * l }; B.chest = { sy: 1 + .007 * b, r: .4 * drift + look * .3 }; B.head = { r: look * 1.8 + .8 * slow, dy: -1.6 * b + 6 * l }; break }
    case 'walk': case 'run': f.bones = step(p, m.gait); f.turn = .12 * S(t); f.nod = 0; break
  }
  // Scrolling carries his head along for a moment, a tap makes him glance up, and a spark brightens what he works on.
  if (p !== 'walk' && p !== 'run' && B.head) { B.head.r = (B.head.r ?? 0) + m.sway * 2.6; f.nod = (f.nod ?? 0) - m.sway * .55 - m.boop * .5 }
  if (f.glow !== undefined) f.glow += m.spark * .5
  return f
}
const bellTime = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2))
export const poses = Object.keys(RIGS) as Pose[]
