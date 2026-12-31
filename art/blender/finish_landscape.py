"""Adds morning haze to the rendered layers, paints soft clouds and writes the pictures the site uses.   python finish_landscape.py <render folder>"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'landscape'); os.makedirs(OUT, exist_ok=True)
lin = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
HAZE = dict(far=.40, mid=.33, hill=.20, near=.07, front=0.); AIR = lin('#f6d9b4')
def layer(v, k):
    a = np.asarray(Image.open(os.path.join(D, f'{v}_{k}.png')).convert('RGBA')).astype('f') / 255; h = a.shape[0]; y = np.linspace(0, 1, h)[:, None, None]
    # haze gathers in the valley floor, so summits stay clear
    t = HAZE[k] * (.62 + .75 * np.clip((y - .12) / .38, 0, 1)) if k in ('far', 'mid') else HAZE[k]; c = a[..., :3]; g = c.mean(-1, keepdims=True); c = g + (c - g) * (1.0 if k == 'front' else .86); c = np.clip((c * .97 + .025) ** .94, 0, 1); return np.dstack([c * (1 - t) + AIR * t, a[..., 3:]])
save = lambda a, n, w=None, q=80: (lambda i: (i if w is None else i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)).save(os.path.join(OUT, n + '.webp'), quality=q, alpha_quality=88, method=6))(Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')))
def sky(h, w):
    y = np.linspace(0, 1, h)[:, None, None]; s = lin('#f9efdd') + (lin('#f8d5a4') - lin('#f9efdd')) * np.clip(y * 1.9, 0, 1); x = np.linspace(0, 1, w)[None, :, None]; g = np.exp(-(((x - .22) * w / h) ** 2 + (y - .40) ** 2) / .09); return np.broadcast_to(s, (h, w, 3)) + (lin('#fff6dd') - s) * g * .9
def flat(v):
    o = None
    for k in HAZE: a = layer(v, k); o = sky(*a.shape[:2]) if o is None else o; o = o * (1 - a[..., 3:]) + a[..., :3] * a[..., 3:]
    return o
for k in HAZE: a = layer('wide', k); save(a, k, None, 76); save(a, k + '-s', 1400, 74)
w = flat('wide'); H, W = w.shape[:2]; save(w[int(H * .10):int(H * .968), int(W * .18):], 'temple-wide', 1900, 78); save(flat('meadow'), 'meadow', None, 80); save(flat('temple'), 'temple', None, 80)
def cloud(seed, w=1200, h=420):
    r = np.random.default_rng(seed); n = sum(zoom(r.normal(size=(int(3 * 2 ** o) + 1, int(7 * 2 ** o) + 1)), (h / (3 * 2 ** o + 1), w / (7 * 2 ** o + 1)), order=3)[:h, :w] * .56 ** o for o in range(6)); n = (n - n.mean()) / n.std()
    y, x = np.mgrid[0:h, 0:w]; e = np.exp(-(((x - w / 2) / (w * .30)) ** 2) - np.where(y < h * .58, ((y - h * .58) / (h * .24)) ** 2, ((y - h * .58) / (h * .10)) ** 2)); d = np.clip(e * 1.5 + n * .30 * e ** .5 - .42, 0, 1); a = 1 - np.exp(-d * 2.6); a *= np.clip(np.minimum(np.minimum(x, w - x) / 90, np.minimum(y, h - y) / 40), 0, 1)
    lit = np.clip(.5 + (gaussian_filter(d, 14) - gaussian_filter(np.roll(d, (26, 34), (0, 1)), 14)) * 2.2, 0, 1)[..., None]; return np.dstack([lin('#efcfa6') * (1 - lit) + lin('#fffaf0') * lit, a * .92])
save(cloud(4), 'cloud-a'); save(cloud(9), 'cloud-b')
