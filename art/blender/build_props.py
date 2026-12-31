"""A small, original brick-square world inspired by Bhaktapur. Writes the raw props GLB with ambient occlusion baked into vertex colours."""
import os, sys, bpy, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = os.path.join(HERE, '..', 'build'); os.makedirs(OUT, exist_ok=True)
from geo import *; import scene
C = {k: srgb(v) for k, v in dict(brick='#b8674a', brick2='#a4553c', brickL='#cc8263', wood='#5d3b28', woodD='#3f281c', roof='#8a4a34', roofD='#6d3828', gold='#d99a43', cream='#f7f0e3', stone='#d9c6a8', stone2='#c4ac8a',
     leaf='#7f8f4e', leaf2='#98a55e', leafD='#66753f', mari='#ef9a2f', mari2='#e07a1f', red='#b81f24', metal='#4a4744', metalL='#b9b2a6', screen='#2d2620', glow='#f4b477', white='#fbf7ef', soil='#4b3122').items()}
def box(c, s, col, bev=.012, rz=0.):
    x, y, z = np.array(s, float) / 2; b = min(bev, x * .9, y * .9, z * .9); V = []
    for sz, i in ((-1, b), (-1, 0), (1, 0), (1, b)):
        zz = sz * (z if i else z - b)
        for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            for k in ((0, 1) if sx * sy > 0 else (1, 0)): V.append([sx * (x - i - (b if k else 0)), sy * (y - i - (0 if k else b)), zz])
    V = np.array(V); F = grid_faces(8, 4, True) + [tuple(range(8))[::-1], tuple(range(24, 32))]
    if rz: V = V @ np.array([[np.cos(rz), np.sin(rz), 0], [-np.sin(rz), np.cos(rz), 0], [0, 0, 1]])
    return Part(V + np.array(c), F, C[col] if isinstance(col, str) else col, smooth=False)
def cyl(c, r0, r1, h, col, seg=14, sm=True): return tube([np.array(c) + [0, 0, z] for z in np.linspace(0, h, 2)], [r0, r1], seg=seg, up=(1, 0, 0), col=C[col], smooth=sm)
def ball(c, r, col, jit=0., seed=0, seg=12):
    g = np.linspace(.02, np.pi - .02, 8); t = np.linspace(0, 2 * np.pi, seg, endpoint=False); V = np.array([[np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for a in g for b in t]); rng = np.random.default_rng(seed)
    n = 1 + jit * np.sin(V @ rng.normal(0, 4, 3) + 1) + jit * .6 * np.sin(V @ rng.normal(0, 7, 3)); return Part(V * n[:, None] * np.array(r) + c, grid_faces(seg, 8, True, flip=True), C[col])
def roof(z, w, d, h, over, top, col='roof'):
    """Pagoda roof: steep, with a flared eave and slightly lifted corners."""
    P = []; rows = [(w * top, d * top, z + h), (w * .62, d * .62, z + h * .50), (w * .92, d * .92, z + h * .14), (w + over, d + over, z), (w + over, d + over, z - .035), (w * .8, d * .8, z + .0)]
    for a, b, zz in rows:
        ring = []
        for (x0, y0), (x1, y1) in (((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1)), ((-1, -1), (1, -1))):
            for k in np.linspace(0, 1, 7)[:-1]: ring.append([(x0 + (x1 - x0) * k) * a / 2, (y0 + (y1 - y0) * k) * b / 2, zz + (.05 * abs(2 * k - 1) ** 4 if zz <= z + .001 else 0)])
        P.append(ring)
    V = np.array(P).reshape(-1, 3); c = np.repeat([1.08, 1, .96, .9, .55, .45], 24)[:, None] * C[col]; stripe = np.where(np.arange(len(V)) % 2, 1., .88)[:, None]
    return Part(V, grid_faces(24, 6, True, flip=False) + [tuple(range(24))[::-1]], c * stripe, smooth=False)
def window(x, y, z, s=1., lit=True):
    p = [box((x, y, z), (.20 * s, .05, .26 * s), 'woodD'), box((x, y - .02, z), (.13 * s, .04, .18 * s), 'glow' if lit else 'screen', .004), box((x, y - .035, z), (.018, .03, .18 * s), 'wood', .003), box((x, y - .035, z), (.13 * s, .03, .018), 'wood', .003),
         box((x, y - .02, z + .15 * s), (.30 * s, .08, .035), 'wood'), box((x, y - .02, z - .145 * s), (.27 * s, .09, .03), 'wood')]; return p
def temple():
    o = []
    for i, (w, h) in enumerate([(2.5, .20), (2.05, .20), (1.62, .20)]): o.append(box((0, 0, .1 + .2 * i), (w, w * .86, h), 'brick' if i % 2 == 0 else 'brickL', .02)); o.append(box((0, 0, .195 + .2 * i), (w + .05, w * .86 + .05, .03), 'stone', .008))
    for i in range(6): o.append(box((0, -1.12 + .075 * i, .05 + .1 * i - .0), (.52, .12, .1), 'stone', .01))
    for sx in (-1, 1): o += [box((sx * .36, -.92, .30), (.10, .50, .26), 'brick2', .015), cyl((sx * .36, -1.08, .43), .05, .04, .10, 'stone2'), ball((sx * .36, -1.08, .57), .058, 'gold')]
    z = .6
    for k, (w, h) in enumerate([(1.12, .62), (.80, .42), (.52, .32)]):
        o.append(box((0, 0, z + h / 2), (w * .78, w * .78, h), 'brick' if k != 1 else 'brick2', .01))
        for sx in (-1, 1):
            for sy in (-1, 1): o.append(cyl((sx * w * .47, sy * w * .47, z), .032, .026, h, 'wood', 8))
        o += [box((0, 0, z + h - .03), (w * 1.02, w * 1.02, .06), 'woodD', .008)]
        if k == 0: o += [box((0, -w * .40, z + .24), (.26, .05, .44), 'woodD'), box((0, -w * .42, z + .23), (.17, .04, .36), 'gold', .006)] + window(-.32, -.44, z + .30, .7) + window(.32, -.44, z + .30, .7)
        else: o += window(0, -w * .40, z + h * .45, .75 - .12 * k)
        z += h; rh = .40 - .05 * k; o.append(roof(z + .03, w, w, rh, .62 - .10 * k, .34 if k < 2 else .10)); 
        for sx in (-1, 1): o.append(ball((sx * (w + .62 - .1 * k) / 2, -(w + .62 - .1 * k) / 2, z - .02), .030, 'gold', seg=8))
        z += rh - .06
    o += [cyl((0, 0, z), .07, .05, .10, 'gold'), ball((0, 0, z + .16), (.075, .075, .085), 'gold'), cyl((0, 0, z + .20), .035, .004, .22, 'gold')]; return o
def house(w=1.25, floors=3, seed=1, col='brick'):
    o = []; h = .62; d = .9
    for f in range(floors):
        o.append(box((0, 0, h * f + h / 2), (w, d, h), col if f % 2 == 0 else 'brickL', .012)); o.append(box((0, 0, h * (f + 1) - .02), (w + .08, d + .08, .05), 'wood', .01))
        n = 3 if w > 1.1 else 2
        for i, x in enumerate(np.linspace(-w * .32, w * .32, n)):
            if f == 0 and i == n // 2: o += [box((x, -d / 2, .22), (.28, .06, .44), 'woodD'), box((x, -d / 2 - .02, .21), (.19, .05, .37), 'wood', .006), ball((x + .06, -d / 2 - .05, .21), .014, 'gold', seg=6)]
            else: o += window(x, -d / 2, h * f + .33, .92, (i + f + seed) % 2 == 0)
    o.append(roof(h * floors + .02, w, d, .42, .46, .45)); return o
def tree(s=1., seed=0):
    rng = np.random.default_rng(seed); o = [tube(bez([(0, 0, 0), (.02, 0, .4), (-.03, .01, .8), (0, 0, 1.15)], 7), np.linspace(.085, .045, 7), seg=8, up=(1, 0, 0), col=C['wood'])]
    for i, (x, y, z, r, c) in enumerate([(0, 0, 1.45, .44, 'leaf'), (-.30, -.04, 1.22, .30, 'leafD'), (.31, .02, 1.26, .32, 'leaf2'), (.08, -.10, 1.80, .30, 'leaf2'), (-.16, .08, 1.70, .28, 'leaf')]): o.append(ball((x, y, z), (r, r * .9, r * .86), c, .07, seed + i, 14))
    for p in o: p.v = p.v * s
    return o
def marigold(seed=0):
    rng = np.random.default_rng(seed); o = [tube([(0, 0, z) for z in (0, .02, .20, .23, .26, .25)], [.11, .125, .165, .185, .180, .14], seg=16, up=(1, 0, 0), col=C['brick']), cyl((0, 0, .22), .14, .14, .015, 'soil')]
    for i in range(13): a = i * 2.4; r = .035 * np.sqrt(i) * 1.15; z = .36 + .12 * (1 - r / .15) + rng.uniform(-.02, .02); o.append(ball((r * np.cos(a), r * np.sin(a), z), (.058, .058, .045), 'mari' if i % 3 else 'mari2', .12, i, 8))
    for i in range(7): a = i * .9 + .3; o.append(ball((.12 * np.cos(a), .12 * np.sin(a), .30), (.085, .085, .06), 'leaf' if i % 2 else 'leafD', .1, i, 8))
    return o
def desk():                                               # matches the SitCode clip: he sits at the origin facing -Y
    o = [box((0, -.62, .845), (1.30, .56, .05), 'wood', .012)]
    for sx in (-1, 1):
        for y in (-.40, -.84): o.append(box((sx * .57, y, .41), (.06, .06, .82), 'woodD', .01))
    o += [box((0, -.62, .80), (1.16, .44, .05), 'woodD', .01), box((0, -.60, .885), (.46, .30, .022), 'metalL', .008), box((0, -.57, .898), (.38, .15, .006), 'metal', .002)]
    lid = [box((0, 0, .15), (.46, .018, .30), 'metalL', .008), box((0, .011, .155), (.42, .004, .255), 'glow', .001), ball((0, -.012, .16), (.028, .008, .028), 'gold', seg=10)]
    for p in lid: a = np.radians(16); y, z = p.v[:, 1].copy(), p.v[:, 2].copy(); p.v[:, 1] = y * np.cos(a) - z * np.sin(a) - .752; p.v[:, 2] = y * np.sin(a) + z * np.cos(a) + .895
    o += lid + [cyl((.45, -.52, .87), .050, .056, .10, 'red', 14), cyl((.45, -.52, .962), .046, .046, .004, 'soil', 14), box((-.46, -.60, .885), (.24, .30, .035), 'mari2', .006, .15), box((-.45, -.60, .918), (.22, .28, .03), 'cream', .006, -.1)]
    o += [cyl((0, .10, .32), .22, .22, .05, 'wood', 18)] + [cyl((.15 * np.cos(a), .10 + .15 * np.sin(a), 0), .022, .026, .33, 'woodD', 8) for a in (.78, 2.36, 3.93, 5.5)]; return o
def ledge(): return [box((0, .16, .17), (1.7, .62, .34), 'brick', .02), box((0, .15, .345), (1.80, .72, .05), 'stone', .015)] + [box((x, -.156, z), (.24, .012, .075), 'brickL' if i % 2 else 'brick2', .004) for i, (x, z) in enumerate([(-.62, .24), (-.34, .24), (-.06, .24), (.22, .24), (.50, .24), (-.48, .14), (-.20, .14), (.08, .14), (.36, .14), (.64, .14)])]
def ground():
    """Unit paved terrace, 4 wide and 1.9 deep; the site scales it along X."""
    o = [box((0, 0, -.06), (4, 1.9, .12), 'stone', .03), box((0, 0, -.20), (3.92, 1.82, .17), 'brick2', .02)]
    for j in range(5):
        for i in range(12):
            x = -1.83 + i * .333 + (.166 if j % 2 else 0)
            if x < 1.95: o.append(box((min(x, 1.84), -.72 + j * .36, .001), (.31, .335, .02), srgb('#dfcfb4') * (1 + .08 * np.sin(i * 7.1 + j * 3.3)), .008))
    return o
def lamp(): return [cyl((0, 0, 0), .10, .085, .07, 'woodD'), cyl((0, 0, .07), .026, .022, 1.42, 'woodD', 10), box((0, 0, 1.52), (.20, .20, .03), 'wood'), box((0, 0, 1.64), (.15, .15, .22), 'glow', .02), roof(1.77, .17, .17, .12, .10, .1), ball((0, 0, 1.91), .024, 'gold', seg=8)]
def mailbox(): return [cyl((0, 0, 0), .04, .036, .78, 'wood', 10), box((0, 0, .94), (.36, .50, .30), 'red', .05), box((0, -.255, .98), (.24, .02, .04), 'woodD', .004), box((.20, .02, 1.05), (.02, .05, .22), 'gold', .005), box((.21, -.05, 1.13), (.02, .12, .07), 'gold', .005)]
def books(): return [box((0, 0, .05), (.46, .34, .09), 'red', .012, .1), box((.01, 0, .135), (.42, .31, .08), 'gold', .012, -.12), box((-.01, 0, .21), (.38, .29, .07), 'cream', .012, .2)]
def crate(): return [box((0, 0, .24), (.52, .46, .48), 'stone2', .02)] + [box((0, -.235, z), (.52, .02, .035), 'wood', .005) for z in (.06, .24, .42)] + [box((x, -.24, .24), (.04, .02, .48), 'wood', .005) for x in (-.23, .23)]
def kite():
    V = np.array([[0, 0, .5], [.40, 0, .08], [0, 0, -.42], [-.40, 0, .08], [0, -.03, .08]]); f = [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)]; c = np.array([C['red'], C['mari'], C['red'], C['mari'], C['cream']])
    back = Part(V + [0, .012, 0], [q[::-1] for q in f], c, smooth=False); return [Part(V, [q[::-1] for q in f], c, smooth=False), Part(V + [0, .012, 0], f, c, smooth=False), tube([(0, 0, .5), (0, -.03, .08), (0, 0, -.42)], .010, seg=6, col=C['wood'])] + [box((.03 * (-1) ** i, 0, -.52 - .11 * i), (.09, .01, .05), 'gold', .002, .5 * (-1) ** i) for i in range(4)]
ITEMS = dict(Temple=temple(), HouseA=house(1.30, 3, 1), HouseB=house(1.0, 2, 0, 'brick2'), Tree=tree(1, 3), Marigold=marigold(), Desk=desk(), Ledge=ledge(), Ground=ground(), Lamp=lamp(), Mailbox=mailbox(), Books=books(), Crate=crate(), Kite=kite())
scene.reset(); mat = {'cloth': scene.material('props', .85, spec=.2)}; s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; w = bpy.data.worlds.new('w'); s.world = w; total = 0
for name, parts in ITEMS.items():
    for p in parts: p.mat = 'cloth'
    o = scene.build(name, parts, mat); me = o.data; base = np.vstack([p.c for p in parts]); ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    for x in bpy.data.objects: x.hide_render = x is not o
    w.light_settings.distance = .6; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); a = np.empty(len(me.vertices) * 4, 'f'); ca.data.foreach_get('color', a); ao = np.clip(a.reshape(-1, 4)[:, :1], 0, 1)
    ao = .42 + .58 * ao ** .8; warm = base * (ao ** np.array([.85, 1, 1.12])); me.color_attributes['Col'].data.foreach_set('color', np.c_[warm, np.ones(len(warm))].astype('f').ravel()); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color = me.color_attributes['Col']
    me.calc_loop_triangles(); total += len(me.loop_triangles); print(name, len(me.loop_triangles))
print('props triangles', total)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'props_raw.glb'), export_format='GLB', export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=True, export_texcoords=False)
if len(sys.argv) > 1:                                      # contact sheet
    for o in bpy.data.objects: o.hide_render = False
    for i, n in enumerate(ITEMS): bpy.data.objects[n].location = ((i % 5) * 3.0 - 6, (i // 5) * 3.2, 0)
    scene.studio(); bpy.data.lights; scene.shoot(sys.argv[1], (0, 2.6, 1.0), 0, 30, (1500, 900), 60, 24, 24)
