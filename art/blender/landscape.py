"""Models and renders the mountain landscape as separate transparent layers, so the site can move them at different speeds.
   python landscape.py <out folder> <scale 0-1> [layers...]   Needs Blender as a Python module (pip install bpy)."""
import os, sys, math, bpy, numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; Q = float(sys.argv[2]); WANT = sys.argv[3:]; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- terrain: gradient noise whose octaves fade on steep slopes, which carves ridges and valleys the way erosion does
PERM = rng.permutation(4096); G = rng.normal(size=(4096, 2)); G /= np.linalg.norm(G, axis=1, keepdims=True)
def noise(x, y, s=0):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; g = lambda a, b: G[PERM[(PERM[(a + s * 57) & 4095] + b) & 4095]]
    d = [g(i + a, j + b) for a in (0, 1) for b in (0, 1)]; n = [d[k][..., 0] * (u - a) + d[k][..., 1] * (v - b) for k, (a, b) in enumerate(((0, 0), (0, 1), (1, 0), (1, 1)))]
    U, V = u ** 3 * (u * (u * 6 - 15) + 10), v ** 3 * (v * (v * 6 - 15) + 10); return (n[0] * (1 - V) + n[1] * V) * (1 - U) + (n[2] * (1 - V) + n[3] * V) * U
def fbm(x, y, o=6, s=0):
    r, a = 0, .5
    for k in range(o): r = r + a * noise(x, y, s + k); x, y, a = (x * 1.6 + y * 1.2), (y * 1.6 - x * 1.2), a * .5
    return r
def mountains(x, y, o=11, s=0, sharp=1.):
    """Ridged noise; each octave is damped where the slope so far is steep."""
    h, a, dx, dy = 0, .5, 0, 0; wx, wy = fbm(x * .7, y * .7, 3, s + 40) * .6, fbm(x * .7 + 9, y * .7, 3, s + 50) * .6; x, y = x + wx, y + wy; f = 1.; e = 2e-3
    for k in range(o):
        c, t = math.cos(k * 1.1), math.sin(k * 1.1); X, Y = (x * c - y * t) * f, (x * t + y * c) * f; q = lambda X, Y: 1 - np.sqrt((noise(X, Y, s + k) * 1.6) ** 2 + .010 * sharp)
        n = q(X, Y); gx, gy = (q(X + e, Y) - n) / e, (q(X, Y + e) - n) / e; w = 1 / (1 + (dx * dx + dy * dy) * .55); dx, dy = dx + gx * a * w, dy + gy * a * w; h = h + a * n * n * w; a *= .47; f *= 2.03
    return h
def erode(h, cell, drops=90000, steps=70, seed=0):
    """Lets rain run downhill: drops pick up soil on steep ground and leave it where they slow down."""
    r = np.random.default_rng(seed); h = h / cell; h0 = h.copy(); ny, nx = h.shape; flow = np.zeros_like(h)
    for b in range(14):
        n = drops // 14; p = np.c_[r.uniform(2, nx - 3, n), r.uniform(2, ny - 3, n)]; d = np.zeros((n, 2)); v = np.ones(n); w = np.ones(n); sed = np.zeros(n)
        def look(p):
            i = np.clip(p.astype(int), [0, 0], [nx - 2, ny - 2]); f = p - i; a, b_, c, e = h[i[:, 1], i[:, 0]], h[i[:, 1], i[:, 0] + 1], h[i[:, 1] + 1, i[:, 0]], h[i[:, 1] + 1, i[:, 0] + 1]; u, t = f[:, 0], f[:, 1]
            return (a * (1 - u) + b_ * u) * (1 - t) + (c * (1 - u) + e * u) * t, np.c_[(b_ - a) * (1 - t) + (e - c) * t, (c - a) * (1 - u) + (e - b_) * u], i, f
        for s in range(steps):
            z, g, i, f = look(p); d = d * .12 - g * .88; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; q = np.clip(p + d, 1, [nx - 3, ny - 3]); z2 = look(q)[0]; dz = z2 - z; cap = np.maximum(-dz, .01) * v * w * 3.2; up = dz > 0
            dep = np.where(up, np.minimum(dz, sed), np.maximum(sed - cap, 0) * .28); ero = np.where(up | (sed > cap), 0, np.minimum((cap - sed) * .30, np.maximum(-dz, 0))); ch = np.clip(dep - ero, -.25, .12); sed = sed - ch
            u, t = f[:, 0], f[:, 1]
            for ox, oy, k in ((0, 0, (1 - u) * (1 - t)), (1, 0, u * (1 - t)), (0, 1, (1 - u) * t), (1, 1, u * t)): np.add.at(h, (i[:, 1] + oy, i[:, 0] + ox), ch * k); np.add.at(flow, (i[:, 1] + oy, i[:, 0] + ox), w * k)
            v = np.sqrt(np.maximum(v * v - dz * .4, .02)); v = np.minimum(v, 3); w *= .985; p = q
        h = np.clip(h, h0 - 9, h0 + .8)
    return h * cell, flow
def grid(name, xs, ys, H, col, mat):
    ny, nx = H.shape; V = np.c_[np.repeat(xs[None], ny, 0).ravel() if xs.ndim == 1 else xs.ravel(), np.repeat(ys[:, None], nx, 1).ravel(), H.ravel()]; i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel(); F = np.c_[i, i + 1, i + nx + 1, i + nx]
    return mesh(name, V, F, col.reshape(-1, 3), mat, True)
def mesh(name, V, F, C, mat, sm=False):
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, 'f').ravel()); n = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, n, 'i')); me.polygons.foreach_set('use_smooth', np.full(len(F), sm)); me.update(calc_edges=True)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f').ravel()); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def slope(H, dx, dy): gy, gx = np.gradient(H, dy, dx); return 1 / np.sqrt(1 + gx * gx + gy * gy)
def mix(a, b, t): return a + (b - a) * t[..., None]
def material(name, bump=0., scale=8., rough=.95, trans=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .15; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; nt.links.new(v.outputs['Color'], b.inputs['Base Color'])
    if bump:
        t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 12; t.inputs['Roughness'].default_value = .65; c = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'], t.inputs['Vector']); p = nt.nodes.new('ShaderNodeBump'); p.inputs['Strength'].default_value = bump; p.inputs['Distance'].default_value = .4 / scale * 4; nt.links.new(t.outputs['Fac'], p.inputs['Height']); nt.links.new(p.outputs['Normal'], b.inputs['Normal'])
    if trans:
        t = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; nt.links.new(v.outputs['Color'], t.inputs['Color']); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m

# ---------- plants
def conifer(seed, mat, h=1.):
    r = np.random.default_rng(seed); V, F, C = [], [], []; dark, light = lin('#3f4a2c'), lin('#7d8447'); n = 1100
    for k in range(n):
        t = r.random() ** .8; z = h * (.10 + .90 * t); R = h * .20 * (1 - t) ** .85 * (.72 + .28 * math.sin(t * 46)) + .008; a = r.random() * 6.283; rr = R * (.35 + .65 * r.random()); c = np.array([math.cos(a) * rr, math.sin(a) * rr, z - rr * .55]); d = np.array([math.cos(a), math.sin(a), -.55]) * h * .055; s = np.array([-math.sin(a), math.cos(a), r.normal() * .4]) * h * .020; i = len(V)
        V += [c - s - d * .4, c + s - d * .4, c + s * .5 + d, c - s * .5 + d]; F.append((i, i + 1, i + 2, i + 3)); C += [dark + (light - dark) * min(1, .15 + .75 * rr / (h * .2) + .25 * r.random() * t)] * 4
    for q in range(5):
        a, b = q * 1.2566, (q + 1) * 1.2566; i = len(V); V += [np.array([math.cos(a) * .014 * h, math.sin(a) * .014 * h, 0]), np.array([math.cos(b) * .014 * h, math.sin(b) * .014 * h, 0]), np.array([0, 0, h * .6]), np.array([0, 0, h * .6])]; F.append((i, i + 1, i + 2, i + 3)); C += [lin('#4b3426')] * 4
    o = mesh('con', np.array(V), np.array(F), np.array(C), mat); return o
def leafy(seed, mat, h=2.6, n=26000, cols=('#5d6a30', '#a9a850'), spread=1.):
    """Broad-leaved tree: a branching skeleton with small leaves gathered round the twigs."""
    r = np.random.default_rng(seed); V, F, C, tips = [], [], [], []
    def limb(p, d, l, w, k):
        P, W = [p], [w]
        for s in range(6): d = d + r.normal(size=3) * .13 + np.array([0, 0, .05 if k else 0]); d /= np.linalg.norm(d); p = p + d * l / 6; P.append(p); W.append(w * (1 - .09 * (s + 1)))
        b = len(V); up = np.array([.3, .9, .2])
        for q, ww in zip(P, W):
            u = np.cross(d, up); u /= np.linalg.norm(u); v = np.cross(d, u)
            for a in range(8): V.append(q + (u * math.cos(a * .7854) + v * math.sin(a * .7854)) * ww); C.append(lin('#5a4030') * (.8 + .4 * r.random()))
        for s in range(6):
            for a in range(8): F.append((b + s * 8 + a, b + s * 8 + (a + 1) % 8, b + s * 8 + 8 + (a + 1) % 8, b + s * 8 + 8 + a))
        if k >= 2: tips.extend(P[2:])
        if k < 4:
            for _ in range(3 if k else 5):
                a = r.random() * 6.283; t = P[-1] if r.random() < .6 or not k else P[4]; nd = d * .75 + np.array([math.cos(a) * spread, math.sin(a) * spread, .18 + .3 * r.random()]) * .85; limb(t, nd / np.linalg.norm(nd), l * (.62 + .16 * r.random()), W[-1] * .68, k + 1)
    limb(np.zeros(3), np.array([.06, 0, 1.]), h * .36, h * .034, 0); T = np.array(tips); c0 = T.mean(0); a, b = lin(cols[0]), lin(cols[1]); zmin, zmax = T[:, 2].min(), T[:, 2].max()
    q = T[r.integers(0, len(T), n)] + r.normal(size=(n, 3)) * h * .045; N = r.normal(size=(n, 3)) + (q - c0) / h * 2 + [0, 0, .7]; N /= np.linalg.norm(N, axis=1, keepdims=True); u = np.cross(N, r.normal(size=(n, 3))); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(N, u); s = h * .0078 * (.7 + .7 * r.random((n, 1))); i = len(V)
    L = np.stack([q - u * s * 1.5, q + v * s * .8, q + u * s * 1.5, q - v * s * .8], 1).reshape(-1, 3); t = np.clip((q[:, 2] - zmin) / (zmax - zmin) * .6 + r.random(n) * .5, 0, 1); V = np.vstack([np.array(V), L]); C = np.vstack([np.array(C), np.repeat(a + (b - a) * t[:, None], 4, 0)]); F = np.vstack([np.array(F), (np.arange(n * 4).reshape(n, 4) + i)])
    return mesh('leafy', V, F, C, mat)
def tuft(seed, mat, n=46, h=.10, flower=None):
    r = np.random.default_rng(seed); V, F, C = [], [], []; a0, a1 = lin('#6f7336'), lin('#c9b765')
    for k in range(n):
        p = np.array([*(r.normal(size=2) * .055), 0]); a = r.random() * 6.283; hh = h * (.45 + .75 * r.random()); s = np.array([math.cos(a), math.sin(a), 0]) * .0035; b = np.array([math.cos(a + 1.5), math.sin(a + 1.5), 0]) * hh * .45 * r.random(); i = len(V); V += [p - s, p + s, p + b * .4 + s * .7 + [0, 0, hh * .6], p + b * .4 - s * .7 + [0, 0, hh * .6], p + b + [0, 0, hh], p + b + [0, 0, hh]]; F += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4, i + 5)]; t = r.random() * .4; C += [a0 * .6 + a1 * t * .3] * 2 + [a0 + (a1 - a0) * (t + .25)] * 2 + [a0 + (a1 - a0) * (t + .6)] * 2
        if flower is not None and k % 4 == 0:
            q = p + b + np.array([0, 0, hh]); c = lin(flower) * (.8 + .4 * r.random())
            for z in range(3): e, f = r.normal(size=3), r.normal(size=3); e *= .014 / np.linalg.norm(e); f *= .014 / np.linalg.norm(f); i = len(V); V += [q - e, q + f, q + e, q - f]; F.append((i, i + 1, i + 2, i + 3)); C += [c] * 4
    return mesh('tuft', np.array(V), np.array(F), np.array(C), mat)
def scatter(src, P, S, layer):
    """Repeats one plant on many spots. Each spot is a small square whose turn and size set the plant's, which keeps memory low."""
    P, S = np.asarray(P, float), np.asarray(S, float); n = len(P)
    if not n: return
    a = rng.random(n) * 6.283; c, d = np.cos(a) * S / 2, np.sin(a) * S / 2; q = [np.c_[c * u - d * v, d * u + c * v, np.zeros(n)] + P for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; V = np.stack(q, 1).reshape(-1, 3)
    o = mesh('spots', V, np.arange(n * 4).reshape(n, 4), np.ones((n * 4, 3)), src.data.materials[0]); o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.show_instancer_for_render = False; src.location = (0, 0, 0); src.parent = o; layer += [o, src]

# ---------- scene
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; L = {}
W, H = 2560, 1180; CAMZ = 1.75; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 34; cam.data.sensor_width = 36; cam.location = (0, -9, CAMZ); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.shift_y = -.005; cam.data.clip_end = 500
half = lambda y: (y + 9) * 18 / 34 * 1.08
rock = material('rock', .55, 3.); hill = material('hill', .5, 5.); soil = material('soil', .5, 14.); needles = material('needles', trans=.15); leaves = material('leaves', trans=.35, rough=.6); grass = material('grass', trans=.3)
def on(k): return not WANT or k in WANT
def peaks(key, y0, y1, height, base, freq, seed, nx, ny, snow, shape):
    X = np.linspace(-half(y1), half(y1), int(nx * max(Q, .45))); Y = np.arange(y0, y1, X[1] - X[0]); gx, gy = np.meshgrid(X, Y); m = mountains(gx * freq, gy * freq, 11, seed); env = shape(gx / half((y0 + y1) / 2)) * np.sin(np.clip((gy - y0) / (y1 - y0), 0, 1) * math.pi * .92 + .08) ** .8; h = base + height * env * (.30 + 1.0 * m); st = np.random.default_rng(seed); h, flow = erode(h, X[1] - X[0], int(X.size * Y.size * .16), 80, seed); s = slope(h, X[1] - X[0], Y[1] - Y[0]); n = fbm(gx * 1.3, gy * 1.3, 6, 90); top = height + base
    r = mix(np.broadcast_to(lin('#66564a'), gx.shape + (3,)), lin('#96806c'), np.clip(.5 + n * 1.6, 0, 1)); g = lin('#7c7a4a'); c = mix(r, g, smooth(.62, .85, s) * (1 - smooth(.35, .55, h / top + n * .3))); c = mix(c, lin('#fff8ee'), np.clip(smooth(snow, snow + .16, h / top + n * .22) * smooth(.34, .50, s + n * .16), 0, 1)); L[key] = [grid(key, X, Y, h, c, rock)]
bump = lambda x, c, w, a: a * np.exp(-((x - c) / w) ** 2)
if on('far'): peaks('far', 70, 108, 21, 0, .062, 3, 1500, 1000, .20, lambda u: .40 + bump(u, -.50, .24, .62) + bump(u, .52, .20, .78) + bump(u, .88, .16, .45) + bump(u, -.95, .18, .4) + bump(u, .02, .2, .14))
if on('mid'): peaks('mid', 34, 56, 8.4, -.3, .11, 21, 1500, 900, 9, lambda u: .30 + bump(u, -.78, .30, .75) + bump(u, .80, .26, .85) + bump(u, .30, .18, .22) + bump(u, -.25, .16, .16))
def hills(key, y0, y1, amp, seed, f, n_tree, size, shape, a='#77773f', b='#b7a45c'):
    X = np.linspace(-half(y1), half(y1), int(1500 * max(Q, .5))); Y = np.linspace(y0, y1, int(420 * max(Q, .5))); fx = lambda x, y: amp * shape(x / half((y0 + y1) / 2)) * np.sin(np.clip((y - y0) / (y1 - y0), 0, 1) * 2.7 + .15) * (.75 + .9 * fbm(x * f, y * f, 6, seed)); gx, gy = np.meshgrid(X, Y); h = fx(gx, gy); n = fbm(gx * .9, gy * .9, 6, seed + 7); ter = .5 + .5 * np.sin(h * 26 / amp ** .3); c = mix(np.broadcast_to(lin(a), gx.shape + (3,)), lin(b), np.clip(.45 + n * 1.8, 0, 1)); c = c * (.86 + .14 * smooth(.2, .6, ter))[..., None]; L[key] = [grid(key, X, Y, h - .02 * amp * 0, c, hill)]
    r = np.random.default_rng(seed); k = 0; P, S = [], []
    while len(P) < n_tree and k < n_tree * 30:
        k += 1; x, y = r.uniform(X[0], X[-1]), r.uniform(y0 + 1, y1 - (y1 - y0) * .25); d = fbm(np.array([x * .35]), np.array([y * .35]), 4, seed + 3)[0]
        if d + r.random() * .25 < .12: continue
        P.append((x, y, float(fx(np.array([x]), np.array([y]))[0]) - .02)); S.append(size * (.55 + .8 * r.random()))
    for q in range(4): src = conifer(seed * 10 + q, needles); src.location = (0, 0, -900); scatter(src, P[q::4], S[q::4], L[key])
if on('hill'): hills('hill', 13.5, 31, 4.6, 5, .16, int(2600 * max(Q, .4)), .95, lambda u: .22 + bump(u, -.92, .34, .85) + bump(u, .95, .32, .8) + bump(u, .28, .2, .10))
if on('near'): hills('near', 7, 15, 1.5, 11, .30, int(360 * max(Q, .4)), 1.15, lambda u: .14 + bump(u, -1.0, .30, 1.0) + bump(u, 1.0, .28, 1.0))
if on('front'):
    X, Y = np.linspace(-14, 14, 1400), np.linspace(-4.5, 10, 760); path = lambda x: -.75 + .10 * np.sin(x * .5); fx = lambda x, y: .045 * fbm(x * .9, y * .9, 5, 60) + .16 * smooth(2.5, 9, y) * np.abs(x) / 8 - .7 * smooth(8.6, 10, y); gx, gy = np.meshgrid(X, Y); n = fbm(gx * 1.6, gy * 1.6, 6, 71); w = np.exp(-((gy - path(gx)) / .50) ** 6); c = mix(np.broadcast_to(lin('#7b7639'), gx.shape + (3,)), lin('#b9a453'), np.clip(.5 + n * 1.6, 0, 1)); c = mix(c, mix(np.broadcast_to(lin('#c9a67c'), gx.shape + (3,)), lin('#e2c79c'), np.clip(.5 + 2 * fbm(gx * 7, gy * 7, 4, 80), 0, 1)), np.clip(w + n * .5 * (w > .05), 0, 1)); L['front'] = [grid('front', X, Y, fx(gx, gy) - .035 * w, c, soil)]; F1 = L['front']
    z = lambda x, y: float(fx(np.array([x]), np.array([y]))[0]); tf = [tuft(i, grass, flower=fl) for i, fl in enumerate([None, None, None, '#ef9a2f', '#f6ead0', None])]
    for t in tf: t.location = (0, 0, -900)
    for q, t in enumerate(tf):
        m = int((6500 if q not in (3, 4) else 420) * max(Q, .3)); xs, ys = rng.uniform(-11, 11, m), rng.uniform(-3.4, 4.5, m); keep = (np.abs(ys - path(xs)) > .52) & (rng.random(m) < .35 + 1.6 * np.clip(fbm(xs, ys, 3, 77) + .3, 0, 1)); scatter(t, [(x, y, z(x, y)) for x, y in zip(xs[keep], ys[keep])], rng.uniform(.7, 1.6, keep.sum()), F1)
    st = []
    for k in range(260): x = rng.uniform(-11, 11); y = path(x) + rng.choice([-1, 1]) * rng.uniform(.46, .60); st.append((x, y))
    for x, y in st:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rng.uniform(.03, .075), location=(x, y, z(x, y))); o = bpy.context.object; co = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3) * (1 + .35 * rng.normal(size=3)) * [1, 1, .6]; o.data.vertices.foreach_set('co', co.ravel()); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile([*(lin('#cdb796') * rng.uniform(.7, 1.1)), 1], len(co)).astype('f')); o.data.materials.append(soil); L['front'].append(o)
    # buildings: the Bhaktapur temple and houses, with real brick courses and tiled roofs
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'build', 'props_raw.glb')); props = {o.name: o for o in bpy.context.selected_objects if o.type == 'MESH'}
    m = bpy.data.materials.new('masonry'); m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .25; vc = N.new('ShaderNodeVertexColor'); co = N.new('ShaderNodeTexCoord'); geo = N.new('ShaderNodeNewGeometry'); sx = N.new('ShaderNodeSeparateXYZ'); K.new(co.outputs['Object'], sx.inputs[0]); ad = N.new('ShaderNodeMath'); K.new(sx.outputs[0], ad.inputs[0]); K.new(sx.outputs[1], ad.inputs[1]); cx = N.new('ShaderNodeCombineXYZ'); K.new(ad.outputs[0], cx.inputs[0]); K.new(sx.outputs[2], cx.inputs[1])
    br = N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 9; br.inputs['Mortar Size'].default_value = .035; br.inputs['Color1'].default_value = (1.12, 1.05, 1, 1); br.inputs['Color2'].default_value = (.72, .70, .70, 1); br.inputs['Mortar'].default_value = (1.35, 1.35, 1.3, 1); K.new(cx.outputs[0], br.inputs['Vector']); mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; K.new(vc.outputs[0], mu.inputs[6]); K.new(br.outputs['Color'], mu.inputs[7])
    hs = N.new('ShaderNodeSeparateColor'); K.new(vc.outputs[0], hs.inputs[0]); rg = N.new('ShaderNodeMath'); rg.operation = 'GREATER_THAN'; K.new(hs.outputs[0], rg.inputs[0]); rg.inputs[1].default_value = .20; K.new(rg.outputs[0], mu.inputs[0]); sat = N.new('ShaderNodeHueSaturation'); sat.inputs['Saturation'].default_value = .78; sat.inputs['Value'].default_value = 1.12; sat.inputs['Hue'].default_value = .512; K.new(mu.outputs[2], sat.inputs['Color']); K.new(sat.outputs[0], b.inputs['Base Color']); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 30; no.inputs['Detail'].default_value = 8; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .02; K.new(no.outputs['Fac'], bp.inputs['Height']); K.new(bp.outputs[0], b.inputs['Normal'])
    place = dict(Temple=(4.6, 3.6, 1.0, .30), HouseA=(-5.7, 3.4, 1.0, -.26), HouseB=(-3.95, 4.6, 1.0, .12))
    for k, o in props.items():
        if k not in place: bpy.data.objects.remove(o); continue
        x, y, s, a = place[k]; o.parent = None; o.data.materials.clear(); o.data.materials.append(m); o.rotation_mode = 'XYZ'; o.location = (x, y, z(x, y) - .02); o.scale = (s,) * 3; o.rotation_euler = (o.rotation_euler.x, 0, a); L['front'].append(o)
        if not o.data.color_attributes: print('no colours', k)
        else: vc.layer_name = o.data.color_attributes[0].name
    for i, (x, y, h, cols) in enumerate([(-7.9, 2.6, 3.3, ('#5d6a30', '#a9a850')), (7.2, 2.6, 3.4, ('#66702f', '#b5ab4e')), (-2.5, 5.0, 2.0, ('#59662e', '#9fa04a')), (2.3, 5.2, 2.1, ('#7d6a2c', '#d79a45')), (-9.6, 5.5, 3.8, ('#5d6a30', '#9ba04a')), (8.9, 5.5, 3.9, ('#616a30', '#a9a850'))]):
        o = leafy(100 + i, leaves, h, int(64000 * max(Q, .4)), cols); o.location = (x, y, z(x, y) - .03); L['front'].append(o)
# light: low morning sun from the left, soft sky fill
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.74, .80, .88, 1); bg.inputs[1].default_value = .46
s = bpy.data.lights.new('sun', 'SUN'); s.energy = 5.4; s.color = (1, .80, .56); s.angle = math.radians(1.6); o = bpy.data.objects.new('sun', s); sc.collection.objects.link(o); o.rotation_euler = (math.radians(66), 0, math.radians(-66))
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48 if Q >= 1 else 14; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; r.resolution_x, r.resolution_y = int(W * Q), int(H * Q); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
# the same place from three viewpoints: the wide opening view, and two closer ones for the framed pictures
VIEWS = dict(wide=((0, -9, CAMZ), 34, -.005, W, H), meadow=((-3.1, -5.6, 1.15), 40, .06, 1200, 1100), temple=((3.2, -5.2, 1.25), 36, .07, 1200, 1100))
for view in os.environ.get('VIEWS', 'wide').split(','):
    loc, lens, sh, rw, rh = VIEWS[view]; cam.location = loc; cam.data.lens = lens; cam.data.shift_y = sh; r.resolution_x, r.resolution_y = int(rw * Q), int(rh * Q)
    for k in L:
        for q in L:
            for o in L[q]: o.hide_render = q != k
        r.filepath = os.path.join(OUT, f'{view}_{k}.png'); bpy.ops.render.render(write_still=True); print('LAYER', view, k, flush=True)
