"""Cuts the poses out of the character sheet. Nothing is redrawn: only the background is made transparent and the captions are trimmed off.
   python cut_poses.py <sheet.png> <folder with mask_<model>_<pose>.png from make_masks.py>"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import label, gaussian_filter, zoom, minimum_filter, binary_fill_holes
from pymatting import estimate_foreground_ml
from make_masks import BOXES, SHOES
im = Image.open(sys.argv[1]).convert('RGB'); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'character')
CUT = dict(hello=436, think=436, wink=436, excited=436, you=768, peek=770, magic=770)      # last sheet row above each caption; the page hides this edge
for k, (x0, y0, x1, y1) in BOXES.items():
    m = np.asarray(Image.open(os.path.join(sys.argv[2], f'mask_isnet-general-use_{k}.png'))).astype(float) / 255; c = np.asarray(im.crop((x0, y0, x1, y1))).astype(float) / 255
    if k == 'hero':
        sm = np.asarray(Image.open(os.path.join(sys.argv[2], 'mask_isnet-general-use_shoes.png'))).astype(float) / 255; X0, Y0, X1, Y1 = SHOES; m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] = np.maximum(m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0], sm); m = np.where(minimum_filter(binary_fill_holes(m > .5), 5), 1, m)
    if k in CUT: h = CUT[k] - y0; m, c = m[:h], c[:h]
    a = np.clip((m - .42) / .46, 0, 1)
    if k == 'magic':                                             # the hologram is light, so its rings become as opaque as they are bright
        Y, X = np.mgrid[y0:y0 + m.shape[0], x0:x0 + m.shape[1]]; r = np.hypot(X - 1311, Y - 632); lum = c.max(-1); out = (r > 42) & (X > 1264) & (Y > 572) & (Y < 670) & ~((X < 1292) & (Y > 640)); a = np.where(out, np.clip((lum - .26) / .45, 0, 1) * (np.hypot((X - 1313) / 62, (Y - 628) / 58) < 1), np.where(r <= 42, 1, a))
    L, n = label(a > .5); big = max(range(1, n + 1), key=lambda i: (L == i).sum()); near = gaussian_filter((L == big).astype(float), 2) > .01
    if k != 'magic': a = a * near
    F = estimate_foreground_ml(c, a); S = 1 if k == 'hero' else 2; h, w = a.shape
    rgba = Image.fromarray((np.clip(np.dstack([F, a]), 0, 1) * 255).astype('uint8'), 'RGBA'); b = rgba.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    if k in CUT: b = (b[0], b[1], b[2], h)
    rgba = rgba.crop(b)
    if S > 1: rgba = rgba.resize((rgba.width * S, rgba.height * S), Image.LANCZOS)
    rgba.save(os.path.join(OUT, k + '.webp'), quality=92, alpha_quality=95, method=6); print(k, rgba.width // S, rgba.height // S, os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024, 'KB')
