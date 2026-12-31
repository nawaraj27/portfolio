import { asset } from '../../lib/asset'
import data from './rig.json'

/**
 * Draws the character as a jointed puppet. Each pose from the character sheet is stretched over a fine mesh, and bones bend that mesh
 * at the shoulder, elbow, wrist, neck, hip, knee and ankle. Eyelids, eyebrows, smile and head turns move the drawing itself.
 * One hidden WebGL canvas draws every copy of him, so all sections share the same pictures and memory.
 */
export type Pose = keyof typeof data
type P2 = [number, number]
/** a: joint, b: far end of the bone, r: how far around the bone its influence reaches, p: parent bone. */
type Bone = { a: P2; b: P2; r: number; p?: string }
type Rig = { bones: Record<string, Bone>; layers?: Record<string, string[]>; order?: string[]; noBlink?: boolean }
type Face = { eyes: { o: number[]; i: number[]; t: number[]; b: number[] }[]; mouth: number[][]; brows: number[][]; chin: number[]; nose: number[]; top: number[]; ears: number[][] }
/** Joint angles are in degrees, clockwise. dx and dy move the bone, in picture pixels. */
export type Moves = Record<string, { r?: number; dx?: number; dy?: number; sx?: number; sy?: number }>
export type Frame = { bones: Moves; blink?: number; smile?: number; brow?: number; turn?: number; nod?: number; hide?: string[]; glow?: number }

const bust = (neck: P2, head: P2, chest: P2, base: P2, hr = 150): Record<string, Bone> => ({ chest: { a: base, b: chest, r: 170 }, head: { a: neck, b: head, r: hr, p: 'chest' } })
export const RIGS: Record<Pose, Rig> = {
  hello: { bones: { ...bust([478, 560], [530, 200], [470, 640], [470, 785]), fore: { a: [112, 748], b: [160, 610], r: 60 }, hand: { a: [160, 586], b: [175, 440], r: 70, p: 'fore' }, fingers: { a: [170, 410], b: [178, 300], r: 60, p: 'hand' } }, layers: { body: ['chest', 'head'], arm: ['fore', 'hand', 'fingers'] } },
  think: { bones: { ...bust([330, 560], [375, 200], [350, 640], [350, 776]), fore: { a: [215, 776], b: [325, 560], r: 60, p: 'head' } } },
  wink: { bones: { ...bust([330, 590], [385, 220], [330, 660], [330, 771]), hand: { a: [215, 720], b: [250, 520], r: 62, p: 'chest' } } },
  excited: { bones: { ...bust([385, 530], [420, 190], [390, 640], [390, 778]), left: { a: [140, 740], b: [195, 560], r: 60, p: 'chest' }, right: { a: [650, 760], b: [640, 560], r: 70, p: 'chest' } } },
  you: { bones: { ...bust([300, 450], [360, 170], [290, 560], [270, 821], 125), arm: { a: [70, 480], b: [260, 420], r: 55, p: 'chest' }, hand: { a: [215, 430], b: [300, 395], r: 45, p: 'arm' } } },
  peek: { bones: { chest: { a: [130, 705], b: [140, 600], r: 80 }, head: { a: [150, 520], b: [270, 190], r: 150, p: 'chest' }, hand: { a: [50, 640], b: [30, 470], r: 52 } } },
  magic: { bones: { ...bust([215, 420], [235, 160], [190, 560], [190, 824], 130), hand: { a: [290, 660], b: [480, 560], r: 60, p: 'chest' }, globe: { a: [500, 520], b: [505, 400], r: 92, p: 'hand' } } },
  code: { bones: { hips: { a: [380, 936], b: [380, 800], r: 330 }, chest: { a: [370, 640], b: [380, 470], r: 170, p: 'hips' }, head: { a: [370, 400], b: [470, 160], r: 145, p: 'chest' }, lap: { a: [380, 690], b: [560, 560], r: 160, p: 'hips' } } },
  walk: { bones: { torso: { a: [172, 350], b: [180, 220], r: 90 }, head: { a: [190, 190], b: [205, 70], r: 72, p: 'torso' }, nThigh: { a: [178, 372], b: [235, 488], r: 48, p: 'root' }, nShin: { a: [235, 488], b: [296, 588], r: 34, p: 'nThigh' }, nFoot: { a: [292, 596], b: [350, 610], r: 40, p: 'nShin' }, fThigh: { a: [172, 372], b: [128, 474], r: 52, p: 'root' }, fShin: { a: [128, 474], b: [84, 566], r: 34, p: 'fThigh' }, fFoot: { a: [80, 572], b: [85, 625], r: 40, p: 'fShin' }, nArm: { a: [126, 222], b: [66, 284], r: 42, p: 'torso' }, nFore: { a: [66, 288], b: [24, 372], r: 30, p: 'nArm' }, fArm: { a: [218, 222], b: [252, 300], r: 34, p: 'torso' }, fFore: { a: [252, 304], b: [296, 362], r: 30, p: 'fArm' } },
    layers: { farArm: ['fArm', 'fFore'], farLeg: ['fThigh', 'fShin', 'fFoot'], nearLeg: ['nThigh', 'nShin', 'nFoot'], torso: ['torso', 'head'], nearArm: ['nArm', 'nFore'] } },
  run: { bones: { torso: { a: [185, 340], b: [195, 210], r: 90 }, head: { a: [220, 185], b: [245, 65], r: 72, p: 'torso' }, nThigh: { a: [190, 362], b: [250, 478], r: 48, p: 'root' }, nShin: { a: [250, 478], b: [302, 570], r: 34, p: 'nThigh' }, nFoot: { a: [300, 584], b: [360, 592], r: 40, p: 'nShin' }, fThigh: { a: [184, 362], b: [186, 474], r: 52, p: 'root' }, fShin: { a: [186, 474], b: [72, 488], r: 34, p: 'fThigh' }, fFoot: { a: [62, 492], b: [32, 524], r: 40, p: 'fShin' }, nArm: { a: [165, 206], b: [84, 248], r: 42, p: 'torso' }, nFore: { a: [78, 254], b: [30, 332], r: 30, p: 'nArm' }, fArm: { a: [232, 212], b: [284, 306], r: 34, p: 'torso' }, fFore: { a: [286, 304], b: [356, 254], r: 30, p: 'fArm' } },
    layers: { farArm: ['fArm', 'fFore'], farLeg: ['fThigh', 'fShin', 'fFoot'], nearLeg: ['nThigh', 'nShin', 'nFoot'], torso: ['torso', 'head'], nearArm: ['nArm', 'nFore'] } },
  jump: { bones: { torso: { a: [150, 300], b: [150, 190], r: 70 }, head: { a: [150, 165], b: [165, 60], r: 66, p: 'torso' }, left: { a: [95, 190], b: [18, 330], r: 30, p: 'torso' }, right: { a: [215, 210], b: [335, 165], r: 32, p: 'torso' }, knee: { a: [170, 315], b: [260, 320], r: 42, p: 'root' }, shin: { a: [260, 330], b: [215, 470], r: 42, p: 'knee' }, stand: { a: [130, 330], b: [90, 580], r: 44, p: 'root' } } },
  celebrate: { bones: { torso: { a: [235, 330], b: [230, 210], r: 72 }, head: { a: [240, 170], b: [265, 65], r: 66, p: 'torso' }, left: { a: [165, 170], b: [35, 65], r: 38, p: 'torso' }, right: { a: [315, 175], b: [415, 95], r: 36, p: 'torso' }, lLeg: { a: [185, 340], b: [60, 540], r: 44, p: 'root' }, rLeg: { a: [265, 340], b: [285, 600], r: 44, p: 'root' } } },
  relax: { bones: { torso: { a: [210, 330], b: [230, 210], r: 90 }, head: { a: [250, 165], b: [265, 60], r: 70, p: 'torso' }, legs: { a: [150, 400], b: [300, 400], r: 110 }, foot: { a: [140, 490], b: [50, 470], r: 34, p: 'legs' } }, noBlink: true },
  hero: { bones: { legs: { a: [170, 985], b: [170, 620], r: 150 }, hips: { a: [160, 560], b: [160, 470], r: 120, p: 'legs' }, chest: { a: [160, 440], b: [160, 270], r: 130, p: 'hips' }, head: { a: [170, 205], b: [160, 70], r: 90, p: 'chest' } } },
}

const RAD = Math.PI / 180, NX = 26, NY = 34
type Mesh = { bones: string[]; w: Float32Array; rest: Float32Array; uv: Float32Array }
const meshes = new Map<string, Mesh>()
const info = (p: Pose) => data[p] as { w: number; h: number; layers: string[]; face: Face }
export const sizeOf = (p: Pose) => ({ w: info(p).w, h: info(p).h })
export const src = (p: Pose) => asset(`character/${p}.webp`)
/** Middle of the eyes and the distance between them: used to line his faces up when one pose fades into the next. */
export function eyeLine(p: Pose) {
  const [l, r] = info(p).face.eyes, a = [(l.o[0] + l.i[0]) / 2, (l.o[1] + l.i[1]) / 2], b = [(r.o[0] + r.i[0]) / 2, (r.o[1] + r.i[1]) / 2]
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
}
const segment = (x: number, y: number, a: P2, b: P2) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) }

function mesh(p: Pose, layer: number): Mesh {
  const key = `${p}/${layer}`, old = meshes.get(key); if (old) return old
  const d = info(p), rig = RIGS[p], name = d.layers[layer], bones = rig.layers?.[name] ?? Object.keys(rig.bones), n = (NX + 1) * (NY + 1)
  const m: Mesh = { bones, w: new Float32Array(n * bones.length), rest: new Float32Array(n * 2), uv: new Float32Array(n * 2) }
  for (let j = 0, i = 0; j <= NY; j++) for (let k = 0; k <= NX; k++, i++) {
    const x = (k / NX) * d.w, y = (j / NY) * d.h; m.rest[i * 2] = x; m.rest[i * 2 + 1] = y; m.uv[i * 2] = (layer + k / NX) / d.layers.length; m.uv[i * 2 + 1] = j / NY
    let sum = 0
    bones.forEach((b, q) => { const B = rig.bones[b], w = Math.exp(-3 * (segment(x, y, B.a, B.b) / B.r) ** 2) + 1e-9 / (1 + segment(x, y, B.a, B.b)); m.w[i * bones.length + q] = w; sum += w })
    for (let q = 0; q < bones.length; q++) m.w[i * bones.length + q] /= sum
  }
  meshes.set(key, m); return m
}

type M = [number, number, number, number, number, number]
const mul = (p: M, q: M): M => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]]
export function matrices(p: Pose, mv: Moves) {
  const out: Record<string, M> = {}, { bones } = RIGS[p], r0 = mv.root ?? {}, root: M = [1, 0, 0, 1, r0.dx ?? 0, r0.dy ?? 0]
  const get = (n: string): M => {
    if (n === 'root' || !bones[n]) return root
    if (out[n]) return out[n]
    const b = bones[n], m = mv[n] ?? {}, a = (m.r ?? 0) * RAD, c = Math.cos(a), s = Math.sin(a), sx = m.sx ?? 1, sy = m.sy ?? 1, [x, y] = b.a
    const l: M = [c * sx, s * sx, -s * sy, c * sy, 0, 0]; l[4] = x - l[0] * x - l[2] * y + (m.dx ?? 0); l[5] = y - l[1] * x - l[3] * y + (m.dy ?? 0)
    return (out[n] = mul(b.p ? get(b.p) : root, l))
  }
  Object.keys(bones).forEach(get); return out
}
export const apply = (m: M, [x, y]: P2): P2 => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]

const VERT = `attribute vec2 p; attribute vec2 uv; attribute vec2 q; uniform vec4 view; varying vec2 v; varying vec2 r; void main() { v = uv; r = q; gl_Position = vec4(p.x * view.x + view.z, -(p.y * view.y + view.w), 0., 1.); }`
// Eyelids are drawn here: skin from just below the eye slides down over it, with a soft lash line along the edge.
const FRAG = `precision highp float; varying vec2 v; varying vec2 r; uniform sampler2D t; uniform vec4 eyeA[2]; uniform vec4 eyeB[2]; uniform vec2 px; uniform float blink; uniform float glow; uniform vec3 globe;
void main() { vec4 c = texture2D(t, v);
  if (blink > .01) for (int i = 0; i < 2; i++) { vec2 d = r - eyeA[i].xy; vec2 ax = eyeA[i].zw; float L = length(ax); ax /= L; vec2 up = vec2(ax.y, -ax.x); float x = dot(d, ax) / L, y = dot(d, up), arch = max(0., 1. - x * x);
    float top = eyeB[i].x * pow(arch, .7), bottom = -eyeB[i].y * pow(arch, .8), lid = mix(top, bottom, blink), soft = eyeB[i].z;
    if (abs(x) < 1.02 && y < top + soft && y > lid - soft * 2.) { float cover = smoothstep(lid - soft, lid + soft * .4, y) * smoothstep(1.02, .9, abs(x)); vec2 from = d - up * (y + eyeB[i].y + soft * 3. + (y - bottom) * .15); vec2 at = eyeA[i].xy + from; vec4 skin = texture2D(t, v + (at - r) * px); c = mix(c, vec4(skin.rgb * (1. - .10 * smoothstep(bottom, top, y)), skin.a), cover * step(y, top + soft));
      float lash = smoothstep(soft * 1.5, 0., abs(y - lid)) * smoothstep(1.02, .75, abs(x)); c.rgb = mix(c.rgb, vec3(.13, .07, .05) * c.a, lash * .85 * blink); } }
  if (glow > 0.) { float d = length(r - globe.xy) / globe.z; c.rgb += c.a * vec3(1., .62, .25) * glow * smoothstep(1.15, .2, d) * c.r; }
  gl_FragColor = c; }`

type GL = { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; pos: WebGLBuffer; uv: WebGLBuffer; rest: WebGLBuffer; u: (n: string) => WebGLUniformLocation | null; tex: Map<Pose, WebGLTexture> }
let shared: GL | null | undefined
function start(): GL | null {
  if (shared !== undefined) return shared
  try {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })!
    const prog = gl.createProgram()!
    for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader'); gl.attachShader(prog, o) }
    gl.linkProgram(prog); gl.useProgram(prog)
    const idx: number[] = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
    const attr = (n: string) => { const b = gl.createBuffer()!, l = gl.getAttribLocation(prog, n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return b }
    const cache = new Map<string, WebGLUniformLocation | null>()
    shared = { gl, canvas, pos: attr('p'), uv: attr('uv'), rest: attr('q'), tex: new Map(), u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n)); return cache.get(n)! } }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    canvas.addEventListener('webglcontextlost', () => { shared = null; document.getElementById('world')?.setAttribute('data-gl', 'off') })
  } catch { shared = null }
  return shared
}
export const canPuppet = () => start() !== null

const images = new Map<Pose, HTMLImageElement>()
export function load(p: Pose) { let i = images.get(p); if (!i) { i = new Image(); i.decoding = 'async'; i.src = src(p); images.set(p, i) } return i }
const ready = (p: Pose) => { const i = load(p); return i.complete && i.naturalWidth > 0 }

/** Draws one pose. ox, oy: where the picture's corner lands on the target canvas; k: canvas pixels for each picture pixel. */
export function draw(target: HTMLCanvasElement, p: Pose, f: Frame, ox: number, oy: number, k: number, alpha: number, add: boolean) {
  const g = start(), ctx = target.getContext('2d')!
  if (!ready(p)) return false
  const d = info(p), W = target.width, H = target.height
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = add ? 'lighter' : 'source-over'
  if (!g) { d.layers.forEach((_, i) => ctx.drawImage(load(p), i * d.w, 0, d.w, d.h, ox, oy, d.w * k, d.h * k)); return true }
  const { gl, canvas, u } = g
  if (canvas.width < W || canvas.height < H) { canvas.width = Math.max(W, canvas.width); canvas.height = Math.max(H, canvas.height) }
  gl.viewport(0, canvas.height - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  let tex = g.tex.get(p)
  if (!tex) {
    tex = gl.createTexture()!; g.tex.set(p, tex); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, load(p))
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b)
  }
  gl.bindTexture(gl.TEXTURE_2D, tex)
  const F = d.face, eye = F.eyes, dist = Math.hypot(eye[1].o[0] - eye[0].o[0], eye[1].o[1] - eye[0].o[1]) + 1
  gl.uniform4f(u('view'), (2 * k) / W, (2 * k) / H, (2 * ox) / W - 1, (2 * oy) / H - 1); gl.uniform2f(u('px'), 1 / (d.w * d.layers.length), 1 / d.h)
  gl.uniform1f(u('blink'), RIGS[p].noBlink ? 0 : f.blink ?? 0); gl.uniform1f(u('glow'), f.glow ?? 0); const gb = RIGS[p].bones.globe; gl.uniform3f(u('globe'), gb ? 505 : 555, gb ? 440 : 560, gb ? 120 : 110)
  eye.forEach((e, i) => {
    const l = e.o[0] < e.i[0] ? e.o : e.i, r = e.o[0] < e.i[0] ? e.i : e.o, cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2, ax = [(r[0] - l[0]) / 2, (r[1] - l[1]) / 2], n = Math.hypot(ax[0], ax[1]) || 1, up = [ax[1] / n, -ax[0] / n], off = (q: number[]) => (q[0] - cx) * up[0] + (q[1] - cy) * up[1]
    gl.uniform4f(u(`eyeA[${i}]`), cx, cy, ax[0] * 1.16, ax[1] * 1.16); gl.uniform4f(u(`eyeB[${i}]`), Math.max(off(e.t), 1) * 1.3 + n * .06, Math.max(-off(e.b), 1) * 1.05, Math.max(n * .07, .6), 0)
  })
  const mats = matrices(p, f.bones), R = Math.hypot(F.ears[1][0] - F.ears[0][0], F.ears[1][1] - F.ears[0][1]) / 2, c = eyeLine(p), cy = c.y + R * .25, s = dist / 180
  const bumps: number[][] = [], push = (q: number[], r: number, dx: number, dy: number) => (dx || dy) && bumps.push([q[0], q[1], r * s, dx * s, dy * s])
  if (f.smile) { push(F.mouth[0], 26, -5 * f.smile, -6 * f.smile); push(F.mouth[1], 26, 5 * f.smile, -6 * f.smile) }
  if (f.brow) for (const b of F.brows) push(b, 40, 0, -9 * f.brow)
  d.layers.forEach((name, li) => {
    if (f.hide?.includes(name)) return
    const m = mesh(p, li), nb = m.bones.length, n = m.rest.length / 2, out = new Float32Array(n * 2), M = m.bones.map((b) => mats[b]), hi = m.bones.indexOf('head')
    for (let i = 0; i < n; i++) {
      let x = m.rest[i * 2], y = m.rest[i * 2 + 1]; const x0 = x, y0 = y
      if (hi >= 0) {
        const hw = m.w[i * nb + hi], q = Math.exp(-(((x0 - c.x) / R) ** 2 + ((y0 - cy) / R) ** 2) * 1.1) * hw
        x += (f.turn ?? 0) * R * .11 * q; y += (f.nod ?? 0) * R * .10 * q
        for (const b of bumps) { const e = Math.exp(-((x0 - b[0]) ** 2 + (y0 - b[1]) ** 2) / (b[2] * b[2])); x += b[3] * e; y += b[4] * e }
      }
      let X = 0, Y = 0
      for (let b = 0; b < nb; b++) { const w = m.w[i * nb + b]; if (w < .002) continue; const t = M[b]; X += w * (t[0] * x + t[2] * y + t[4]); Y += w * (t[1] * x + t[3] * y + t[5]) }
      out[i * 2] = X; out[i * 2 + 1] = Y
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, g.uv); gl.bufferData(gl.ARRAY_BUFFER, m.uv, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, g.rest); gl.bufferData(gl.ARRAY_BUFFER, m.rest, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, g.pos); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0)
  })
  ctx.drawImage(canvas, 0, 0, W, H, 0, 0, W, H)
  return true
}
