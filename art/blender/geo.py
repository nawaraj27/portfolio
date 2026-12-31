"""Small numpy geometry kit used to sculpt the character from signed-distance shapes and lofts."""
import numpy as np

def srgb(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def smax(a, b, k): return -smin(-a, -b, k)
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def ell(p, c, r):
    q = (p - np.array(c)); r = np.array(r)
    k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)

def sph(p, c, r): return np.linalg.norm(p - np.array(c), axis=-1) - r

def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a, b = np.array(a, float), np.array(b, float); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)

class Part:
    """Mesh fragment: verts, faces, linear colours, uvs, bone weights and shape-key offsets."""
    def __init__(s, v, f, col=(1, 1, 1), uv=None, w=None, keys=None, mat='cloth', smooth=True):
        s.v = np.asarray(v, float); s.f = [tuple(int(i) for i in q) for q in f]
        n = len(s.v); col = np.asarray(col, float)
        s.c = np.tile(col, (n, 1)) if col.ndim == 1 else col
        s.uv = np.zeros((n, 2)) if uv is None else uv
        s.w = {} if w is None else {b: np.broadcast_to(np.asarray(x, float), n).copy() for b, x in w.items()}
        s.keys = keys or {}; s.mat = mat; s.smooth = smooth
    def bone(s, b): s.w = {b: np.ones(len(s.v))}; return s
    def move(s, d): s.v = s.v + np.array(d); return s
    def mirror(s, swap=True):
        m = np.array([-1, 1, 1])
        w = {}
        for b, x in s.w.items():
            nb = b[:-2] + ('.R' if b.endswith('.L') else '.L') if b[-2:] in ('.L', '.R') else b
            w[nb] = x.copy()
        return Part(s.v * m, [q[::-1] for q in s.f], s.c.copy(), s.uv.copy(), w,
                    {k: d * m for k, d in s.keys.items()}, s.mat, s.smooth)

def grid_faces(nu, nv, wrap_u=False, flip=False, off=0):
    """Rows are v, columns are u."""
    f = []
    for j in range(nv - 1):
        for i in range(nu if wrap_u else nu - 1):
            a = j * nu + i; b = j * nu + (i + 1) % nu; c = b + nu; d = a + nu
            q = (a, b, c, d); f.append(tuple(off + x for x in (q[::-1] if flip else q)))
    return f

def frames(P, up=(0, 0, 1)):
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    up = np.array(up, float); n = up - T[0] * (up @ T[0])
    if np.linalg.norm(n) < 1e-3: n = np.array([1., 0, 0]) - T[0] * T[0][0]
    n /= np.linalg.norm(n); N = [n]
    for t in T[1:]:
        n = N[-1] - t * (N[-1] @ t); N.append(n / np.linalg.norm(n))
    N = np.array(N); return T, N, np.cross(T, N)

def tube(P, ra, rb=None, seg=16, up=(0, 0, 1), caps=(True, True), power=2.0, **k):
    """Loft an ellipse (or superellipse) along P. ra is the radius along the frame normal, rb along the binormal."""
    P = np.asarray(P, float); n = len(P); ra = np.broadcast_to(ra, n); rb = ra if rb is None else np.broadcast_to(rb, n)
    T, N, B = frames(P, up); t = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    c = np.sign(c) * np.abs(c) ** (2 / power); s = np.sign(s) * np.abs(s) ** (2 / power)
    V = (P[:, None] + (ra[:, None] * c)[..., None] * N[:, None] + (rb[:, None] * s)[..., None] * B[:, None]).reshape(-1, 3)
    F = grid_faces(seg, n, True)
    if caps[0]: V = np.vstack([V, P[0]]); i = len(V) - 1; F += [(j, i, (j + 1) % seg)[::1] for j in range(seg)]
    if caps[1]: V = np.vstack([V, P[-1]]); i = len(V) - 1; o = (n - 1) * seg; F += [(o + (j + 1) % seg, i, o + j) for j in range(seg)]
    return Part(V, F, **k)

def bez(pts, n):
    """Catmull-Rom through pts."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    m = len(p) - 3; out = []
    for x in np.linspace(0, m - 1e-9, n):
        i = int(x); t = x - i; a, b, c, d = p[i:i + 4]
        out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(out)

def iso(sdf, lo, hi, step, **k):
    from skimage.measure import marching_cubes
    ax = [np.arange(l, h + step, step) for l, h in zip(lo, hi)]
    g = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    d = sdf(g.reshape(-1, 3)).reshape(g.shape[:3])
    v, f, _, _ = marching_cubes(d, 0, spacing=(step,) * 3)
    return Part(v + np.array(lo), f[:, ::-1], **k)
