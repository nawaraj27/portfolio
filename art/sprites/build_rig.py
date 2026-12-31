"""Prepares the poses for the joint rig: puts limbs that pass in front of the body on their own layer, fills the clothing behind them,
   and writes the joint positions the site needs.   python build_rig.py <cut poses folder> <landmarks.json> <hero.png>"""
import sys, os, json, numpy as np, cv2
np.seterr(all='ignore')
from PIL import Image, ImageDraw
CUT, LM, HERO = sys.argv[1:4]; lm = json.load(open(LM)); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'public', 'character')
# layer: name, outline of the part, outline of the hidden cloth to fill in behind it. Drawn back to front; 'rest' is whatever is left over.
SPLIT = {
 'hello': [('body', None, [(292, 484), (262, 540), (205, 578), (140, 612), (75, 645), (30, 672), (12, 720), (0, 785), (190, 785), (215, 700), (300, 560)]),
           ('arm', [(60, 340), (110, 280), (175, 255), (250, 280), (262, 400), (318, 405), (318, 440), (262, 530), (222, 562), (196, 618), (184, 690), (180, 742), (140, 785), (70, 785), (38, 740), (46, 690), (82, 620), (122, 555), (95, 500)], None)],
 'walk': [('farArm', [(233, 222), (262, 246), (277, 300), (325, 345), (325, 395), (268, 395), (240, 330), (234, 300)], None),
          ('farLeg', [(60, 352), (402, 352), (402, 666), (0, 666), (0, 480)], [(128, 352), (214, 352), (204, 440), (158, 500), (118, 505)]),
          ('nearLeg', [(108, 340), (262, 340), (275, 420), (330, 540), (402, 540), (402, 666), (262, 666), (262, 612), (234, 582), (209, 522), (183, 491), (150, 442), (112, 385)], None),
          ('torso', None, [(92, 200), (170, 195), (170, 345), (108, 362), (106, 300)]),
          ('nearArm', [(0, 402), (0, 320), (26, 268), (42, 232), (74, 202), (122, 188), (158, 210), (160, 246), (124, 292), (98, 318), (62, 334), (52, 402)], None)],
 'run': [('farArm', [(248, 214), (275, 243), (330, 226), (392, 222), (392, 292), (312, 334), (262, 330), (246, 300)], None),
         ('farLeg', [(90, 344), (416, 344), (416, 646), (0, 646), (0, 430)], [(140, 344), (228, 344), (224, 420), (200, 478), (150, 470)]),
         ('nearLeg', [(122, 334), (275, 334), (290, 400), (320, 470), (350, 540), (416, 535), (416, 646), (283, 646), (281, 598), (252, 576), (222, 492), (195, 442), (160, 402), (126, 372)], None),
         ('torso', None, [(128, 185), (200, 180), (200, 338), (124, 348), (130, 262)]),
         ('nearArm', [(0, 364), (0, 295), (42, 232), (72, 194), (128, 174), (178, 178), (196, 212), (166, 250), (112, 274), (78, 268), (58, 312), (58, 364)], None)],
}
def snap(rgb, al, m, name):
    """Moves a hand-drawn outline to the real edge: skin against cloth for the waving arm, dark trousers against the pale hem for legs."""
    if name == 'arm':
        g = np.where(m > .5, cv2.GC_PR_FGD, cv2.GC_BGD).astype('uint8'); g[(cv2.erode(m, np.ones((25, 25))) > .9)] = cv2.GC_FGD; r, gr, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        cloth = ((gr / r > .74) | ((b / r < .26) & (gr / r < .62)) | (r < .42)) & (al > .5); g[cloth & (m > .5) & (g != cv2.GC_FGD)] = cv2.GC_BGD; g[700:, 66:172][m[700:, 66:172] > .9] = cv2.GC_FGD; cv2.grabCut((rgb * 255).astype('uint8'), g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
        k = ((g == 1) | (g == 3)).astype('uint8'); _, L, st, _ = cv2.connectedComponentsWithStats(k); k = (L == 1 + st[1:, 4].argmax()).astype('uint8'); k = cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((7, 7))); return m * cv2.GaussianBlur(k.astype('f'), (0, 0), 1.1)
    if name.endswith('Leg'): y = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]][0]; pale = ((rgb.max(-1) > .45) & (y < 400)).astype('uint8'); return m * (1 - cv2.GaussianBlur(cv2.dilate(pale, np.ones((3, 3))).astype('f'), (0, 0), .8))
    return m
def poly(size, p, soft=1.2):
    if p is None: return np.zeros(size[::-1])
    i = Image.new('L', (size[0] * 2, size[1] * 2)); ImageDraw.Draw(i).polygon([(x * 2, y * 2) for x, y in p], fill=255); return cv2.GaussianBlur(np.asarray(i.resize(size)).astype('f') / 255, (0, 0), soft)
info = {}
for k in lm:
    im = Image.open(HERO if k == 'hero' else os.path.join(CUT, k + '.png')).convert('RGBA'); a = np.asarray(im).astype('f') / 255
    if k == 'relax': a = a.copy(); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; a[..., 3] *= ~((a[..., 2] > a[..., 0] * .74) & (x > 124) & (x < 168) & (y > 405))   # leftover floor between the shoes
    w, h = im.size; layers = [('body', a)]
    if k in SPLIT:
        S = SPLIT[k]; claims = {}; left = np.ones((h, w), 'f')
        for n, p, _ in reversed(S):                      # front parts take their pixels first
            m = left if p is None else snap(a[..., :3], a[..., 3], poly((w, h), p), n) * left; claims[n] = m; left = left * (1 - (m if p is not None else 0)) if p is not None else left
        rest = [n for n, p, _ in S if p is None][0]; other = 1 - np.prod([1 - claims[n] for n, p, _ in S if p is not None], axis=0); claims[rest] = 1 - other; layers = []
        for n, p, fill in S:
            m = claims[n]; al = a[..., 3] * m; c = a[..., :3].copy()
            if fill:
                if n == 'body': arm = cv2.dilate((claims['arm'] > .3).astype('uint8'), np.ones((23, 23))) > 0; al = np.where(arm & (poly((w, h), fill) < .5), 0, al); m = np.where(arm, 0, m); c = np.where(((c[..., 1] / c[..., 0] < .70) & arm)[..., None], 0, c)
                f = poly((w, h), fill, 1.0); solid = (al > .97) & (cv2.erode(m, np.ones((5, 5))) > .97); hole = ((f > 0) & ~solid).astype('uint8'); near = cv2.dilate((f > 0).astype('uint8'), np.ones((9, 9)))
                src = np.where(solid[..., None], c, 0).astype('f'); wt = (solid & ((n != 'body') | (c[..., 1] / c[..., 0] > .70))).astype('f'); src = src * wt[..., None]; band = solid & (cv2.dilate((f > 0).astype('uint8'), np.ones((61, 61))) > 0) & ((c.max(-1) < .35) == n.endswith('Leg')) & ((n != 'body') | (c[..., 1] / c[..., 0] > .70)); acc, ws = np.where(solid[..., None], c, c[band].mean(0)).astype('f'), wt.copy()   # grow the cloth colour into the gap, broad to fine
                for sg in (3, 7, 15, 31): g = cv2.GaussianBlur(wt, (0, 0), sg); q = cv2.GaussianBlur(src, (0, 0), sg) / np.maximum(g, 1e-6)[..., None]; use = (ws < .5) & (g > .06); acc[use] = q[use]; ws[use] = 1
                shade = 1 - .16 * cv2.GaussianBlur((f * (np.mgrid[0:h, 0:w][0] > h * .86)).astype('f'), (0, 0), 14)[..., None] * (n == 'body'); soft = cv2.GaussianBlur(acc, (0, 0), 6) * shade; c = np.where((hole > 0)[..., None], soft, c); al = np.maximum(al, f)
            _, L, st, _ = cv2.connectedComponentsWithStats((al > .12).astype('uint8')); al = al * (L == 1 + st[1:, 4].argmax())   # drop stray slivers
            layers.append((n, np.dstack([c, al])))
    W = Image.new('RGBA', (w * len(layers), h))
    for i, (n, l) in enumerate(layers): W.paste(Image.fromarray((l.clip(0, 1) * 255).round().astype('uint8'), 'RGBA'), (i * w, 0))
    W.save(os.path.join(OUT, k + '.webp'), quality=88, alpha_quality=92, method=6); info[k] = dict(w=w, h=h, layers=[n for n, _ in layers], face=lm[k]); print(k, W.size, os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024)
json.dump(info, open(os.path.join(ROOT, 'src', 'components', 'world', 'rig.json'), 'w'), separators=(',', ':'))
