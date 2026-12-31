"""Cuts the sharpened poses out of their background. Only the background becomes transparent and the captions are trimmed off.
   python cut_big.py <folder from sharpen.py> <output folder>"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import label, gaussian_filter, zoom, minimum_filter
from pymatting import estimate_foreground_ml
from rembg import remove, new_session
from make_masks import BOXES
CUT = dict(hello=436, think=436, wink=436, excited=436, you=768, peek=770, magic=770); K = 4; S = 3
ses = new_session('isnet-general-use'); os.makedirs(sys.argv[2], exist_ok=True)
for k in sys.argv[3:] or [b for b in BOXES if b != 'hero']:
    x0, y0, x1, y1 = BOXES[k]; im = Image.open(os.path.join(sys.argv[1], k + '.png')).convert('RGB'); m = np.asarray(remove(im, session=ses, only_mask=True)).astype(float) / 255; c = np.asarray(im).astype(float) / 255
    if k in CUT: h = (CUT[k] - y0) * K; m, c = m[:h], c[:h]
    a = np.clip((m - .5) / .42, 0, 1)
    if k == 'magic':
        Y, X = np.mgrid[0:m.shape[0], 0:m.shape[1]] / K; X = X + x0; Y = Y + y0; r = np.hypot(X - 1311, Y - 632); lum = c.max(-1); out = (r > 42) & (X > 1264) & (Y > 572) & (Y < 670) & ~((X < 1292) & (Y > 640))
        a = np.where(out, np.clip((lum - .26) / .45, 0, 1) * (np.hypot((X - 1313) / 62, (Y - 628) / 58) < 1), np.where(r <= 42, 1, a))
    L, n = label(a > .5); big = max(range(1, n + 1), key=lambda i: (L == i).sum()); near = gaussian_filter((L == big).astype(float), 4) > .01
    if k != 'magic': a = a * near
    F = estimate_foreground_ml(c, a); h, w = a.shape; rgba = Image.fromarray((np.clip(np.dstack([F, a]), 0, 1) * 255).astype('uint8'), 'RGBA')
    b = list(rgba.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
    if k in CUT: b[3] = h
    rgba = rgba.crop(b); rgba = rgba.resize((round(rgba.width * S / K), round(rgba.height * S / K)), Image.LANCZOS); rgba.save(os.path.join(sys.argv[2], k + '.png')); print(k, rgba.size, flush=True)
