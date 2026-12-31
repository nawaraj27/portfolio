"""Turns Parts into Blender meshes, materials and studio renders."""
import bpy, numpy as np, math
from mathutils import Vector

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, rough=.6, tex=None, spec=.4, coat=0., normal=None, tint=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if tex:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(tex); n.image.name = name
    else:
        n = nt.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'
    out = n.outputs['Color']
    if tex and tint:                                           # texture multiplied by vertex colour, as glTF does
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        nt.links.new(out, mx.inputs[6]); nt.links.new(vc.outputs['Color'], mx.inputs[7]); out = mx.outputs[2]
    if normal:
        q = nt.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(normal); q.image.colorspace_settings.name = 'Non-Color'; q.image.name = name + '_n'; nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(q.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    nt.links.new(out, b.inputs['Base Color']); return m

def build(name, parts, mats, default_bone=None):
    V, F, C, U, MI, SM, off = [], [], [], [], [], [], 0; names = []; keys = sorted({k for p in parts for k in p.keys})
    K = {k: [] for k in keys}; W = {}
    for p in parts:
        if p.mat not in names: names.append(p.mat)
        n = len(p.v); V.append(p.v); C.append(p.c); U.append(p.uv); F += [tuple(i + off for i in q) for q in p.f]
        MI += [names.index(p.mat)] * len(p.f); SM += [p.smooth] * len(p.f)
        for k in keys: K[k].append(p.keys.get(k, np.zeros((n, 3))))
        for b, w in (p.w or {default_bone: np.ones(n)}).items(): W.setdefault(b, []).append((off, w))
        off += n
    V, C, U = np.vstack(V), np.vstack(C), np.vstack(U)
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F); me.validate(clean_customdata=False)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for n in names: me.materials.append(mats[n])
    assert len(me.polygons) == len(F), (name, len(me.polygons), len(F))
    me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', SM)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f').ravel())
    li = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', li)
    uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U[li].astype('f').ravel())
    if keys:
        ob.shape_key_add(name='Basis')
        for k in keys:
            sk = ob.shape_key_add(name=k); sk.data.foreach_set('co', (V + np.vstack(K[k])).astype('f').ravel()); sk.value = 0
    for b, lst in W.items():
        if b is None: continue
        g = ob.vertex_groups.new(name=b)
        for o, w in lst:
            for i in np.nonzero(w > 1e-4)[0]: g.add([int(o + i)], float(w[i]), 'REPLACE')
    return ob

def studio(bg=(.93, .87, .77)):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*bg, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    for loc, e, size, col in [((-3.2, -4.5, 5.2), 330, 3, (1, .95, .88)), ((4.2, -3.2, 2.6), 120, 4, (1, .88, .74)), ((1.5, 4.5, 4.5), 260, 2.5, (1, .92, .82))]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); s.collection.objects.link(o)
        o.location = loc; o.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

def shoot(path, target, yaw, dist, res=(600, 600), lens=70, pitch=4, samples=24):
    s = bpy.context.scene; c = bpy.data.objects.get('cam')
    if not c: c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c
    c.data.lens = lens; a, p = math.radians(yaw), math.radians(pitch); t = Vector(target)
    c.location = t + Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * dist
    c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.view_settings.view_transform = 'AgX' if False else 'Standard'
    s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = path; bpy.ops.render.render(write_still=True)

def stage():
    """Dark studio with warm rim lights, lit like the character sheet."""
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .065, .06, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    s.view_settings.view_transform = 'Standard'
    for loc, e, size, col in [((-1.6, -4.6, 3.4), 175, 2.6, (1, .90, .80)), ((2.6, -3.4, 2.0), 60, 3, (1, .82, .66)), ((-2.6, 2.6, 3.4), 190, 1.2, (1, .55, .28)), ((2.6, 2.6, 3.2), 190, 1.2, (1, .55, .28)), ((0, 3, 5), 90, 1.5, (1, .72, .5))]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); s.collection.objects.link(o)
        o.location = loc; o.rotation_euler = (Vector((0, .1, 1.9)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
