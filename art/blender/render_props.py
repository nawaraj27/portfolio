"""Renders each piece of scenery to a transparent picture for the site, plus a JSON of sizes."""
import os, sys, bpy, json, math
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import scene
from PIL import Image
OUT = os.path.join(HERE, '..', '..', 'public', 'scenery'); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'build', 'props_raw.glb'))
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; scene.studio(); s = bpy.context.scene; s.render.film_transparent = True; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'
YAW = dict(Temple=.18, HouseA=-.12, HouseB=.05, Mailbox=.25, Books=-.3, Crate=-.2)
want = [n for n in sys.argv[1:]]; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; s.collection.objects.link(c); s.camera = c; info = {}
for o in obs: o.hide_render = True
for o in obs:
    if want and o.name not in want: continue
    o.hide_render = False; o.rotation_mode = 'XYZ'; o.rotation_euler.z += YAW.get(o.name, 0); bpy.context.view_layer.update(); p = [o.matrix_world @ Vector(b) for b in o.bound_box]; t = math.radians(9)
    f = lambda v: (v.x, v.z * math.cos(t) + -v.y * -math.sin(t)); q = [f(v) for v in p]; x0, x1, z0, z1 = min(a for a, _ in q) - .02, max(a for a, _ in q) + .02, min(b for _, b in q) - .02, max(b for _, b in q) + .02
    w, h = x1 - x0, z1 - z0; ppu = 260; c.data.ortho_scale = max(w, h); s.render.resolution_x, s.render.resolution_y = round(w * ppu), round(h * ppu); R = Vector((1, 0, 0)); U = Vector((0, math.sin(t), math.cos(t))); D = Vector((0, -math.cos(t), math.sin(t)))
    c.location = R * (x0 + x1) / 2 + U * (z0 + z1) / 2 + D * 20; c.rotation_euler = (math.pi / 2 - t, 0, 0); s.render.filepath = f'/tmp/prop_{o.name}.png'; bpy.ops.render.render(write_still=True)
    Image.open(s.render.filepath).save(os.path.join(OUT, o.name.lower() + '.webp'), quality=84, method=6); info[o.name.lower()] = [round(w, 2), round(h, 2), round(-z0, 2)]; o.hide_render = True
print('INFO', json.dumps(info))
