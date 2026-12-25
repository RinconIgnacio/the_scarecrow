"""Bakes one light after the other into the flat layout.   art/b.sh cab/bake.py -- size name...   names: dash radio sky road shade edge place   gives out/l-name.npy"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; import time
a = sys.argv[sys.argv.index('--') + 1:]; size, names = int(a[0]), a[1:]; bpy.ops.wm.open_mainfile(filepath=WORK + '/still.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 16; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2; s.cycles.sample_clamp_indirect = 3; s.cycles.use_adaptive_sampling = False
GREY = dict(paint=.46, cloth=.38, black=.04, vinyl=.10, rubber=.06, steel=.45, ply=.24, crackle=.03, paper=.62, bone=.45, pit=.01, wood=.2, milk=.6, lamp=.2, dials=.3, silver=.05, silver2=.05, window=.02, glass=0, glass2=0)
still, rest = bpy.data.objects['still'], bpy.data.objects['rest']
for o in (still, rest):  # glass lets the light through
    bm = bmesh.new(); bm.from_mesh(o.data); clear = [i for i, m in enumerate(o.data.materials) if m.name.split('.')[0] in ('glass', 'glass2')]; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in clear], context='FACES'); bm.to_mesh(o.data); bm.free()
im = bpy.data.images.new('flat', size, size, alpha=False, float_buffer=True, is_data=True)
still.data.materials.append(bpy.data.materials.new('dash')); still.data.materials.append(bpy.data.materials.new('radio')); kinds = [m.name for m in still.data.materials]
for p in still.data.polygons:
    if kinds[p.material_index] == 'dials': p.material_index = kinds.index('dash' if p.center.x < .2 else 'radio')
def nodes(m):
    m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); t = n.new('ShaderNodeTexImage'); t.image = im; n.active = t; t.select = True; return n, l, out
def paint_all(name):
    for m in bpy.data.materials:
        n, l, out = nodes(m); k = m.name.split('.')[0]
        if name in ('dash', 'radio') and k == name: e = n.new('ShaderNodeEmission'); e.inputs[1].default_value = 10; l.new(e.outputs[0], out.inputs[0]); continue
        if name == 'place': e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'], e.inputs[0]); l.new(e.outputs[0], out.inputs[0]); continue
        if name == 'edge': e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeNewGeometry'); b = n.new('ShaderNodeBevel'); b.samples = 8; b.inputs[0].default_value = .0045; d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(g.outputs['True Normal'], d.inputs[0]); l.new(b.outputs[0], d.inputs[1]); l.new(d.outputs['Value'], e.inputs[0]); l.new(e.outputs[0], out.inputs[0]); continue
        d = n.new('ShaderNodeBsdfDiffuse'); v = GREY.get(k, .3); d.inputs[0].default_value = (v, v, v, 1); l.new(d.outputs[0], out.inputs[0])
wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; wn, wl = wo.node_tree.nodes, wo.node_tree.links; bg = next(n for n in wn if n.type == 'BACKGROUND'); bg.inputs[1].default_value = 0
def light(name):
    [wl.remove(k) for k in list(bg.inputs[1].links)]; bg.inputs[1].default_value = 0; [setattr(o, 'hide_render', o.name.startswith('road')) for o in bpy.data.objects]
    if name == 'sky':  # moon low in front on the right behind haze, the rest nearly even, darker at the ground
        g = wn.new('ShaderNodeTexCoord'); n = wn.new('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'; n.inputs[1].default_value = unit((.632, .163, -.758)); wl.new(g.outputs['Generated'], n.inputs[0]); p = wn.new('ShaderNodeMath'); p.operation = 'POWER'; c = wn.new('ShaderNodeMath'); c.operation = 'MAXIMUM'; c.inputs[1].default_value = 0; wl.new(n.outputs['Value'], c.inputs[0]); wl.new(c.outputs[0], p.inputs[0]); p.inputs[1].default_value = 420  # a small bright moon: it throws the shape of the windscreen on the door
        x = wn.new('ShaderNodeSeparateXYZ'); wl.new(g.outputs['Generated'], x.inputs[0]); r = wn.new('ShaderNodeMapRange'); r.inputs[1].default_value = -.06; r.inputs[2].default_value = .10; r.inputs[3].default_value = .05; r.inputs[4].default_value = 1; wl.new(x.outputs[1], r.inputs[0]); m = wn.new('ShaderNodeMath'); m.operation = 'MULTIPLY_ADD'; m.inputs[1].default_value = 150; m.inputs[2].default_value = .8; wl.new(p.outputs[0], m.inputs[0]); q = wn.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; wl.new(m.outputs[0], q.inputs[0]); wl.new(r.outputs[0], q.inputs[1]); wl.new(q.outputs[0], bg.inputs[1]); bg.inputs[0].default_value = (1, 1, 1, 1)
        s.cycles.sample_clamp_indirect = 6; wo.cycles.sampling_method = 'MANUAL'; wo.cycles.sample_map_resolution = 1024
    if name == 'road':  # the piece of road in the headlights throws light up through the windscreen
        me = bpy.data.meshes.new('road'); me.from_pydata([(-4, -1.68, -3), (5, -1.68, -3), (5, -1.68, -26), (-4, -1.68, -26)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('road'); n, l, out = nodes(m); e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], x.inputs[0]); r = n.new('ShaderNodeValToRGB'); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -3; mr.inputs[2].default_value = -26; l.new(x.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0]); el = r.color_ramp.elements; el[0].position = 0; el[0].color = (.25, .25, .25, 1); el[1].position = 1; el[1].color = (0, 0, 0, 1); k = el.new(.22); k.color = (1, 1, 1, 1); k = el.new(.5); k.color = (.35, .35, .35, 1); e.inputs[1].default_value = 6; l.new(r.outputs[0], e.inputs[0]); l.new(e.outputs[0], out.inputs[0]); me.materials.append(m); o = bpy.data.objects.new('road', me); bpy.context.collection.objects.link(o)
bpy.context.view_layer.objects.active = still; [o.select_set(o is still) for o in bpy.data.objects]; still.data.uv_layers.active = still.data.uv_layers['Light']; s.render.bake.margin = 0; s.render.bake.use_clear = True; s.render.bake.target = 'IMAGE_TEXTURES'
def run(kind, **k): t = time.time(); bpy.ops.object.bake(type=kind, **k); p = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(p); print('BAKED', kind, round(time.time() - t, 1), 's'); return p.reshape(size, size, 4)[:, :, :3].copy()
for name in names:
    paint_all(name); light(name)
    if name == 'place':
        s.cycles.samples = 1; p = run('EMIT'); [setattr(o, 'hide_render', o is not still) for o in bpy.data.objects]; n = run('NORMAL', normal_space='OBJECT'); s.cycles.samples = 16; np.save(WORK + '/l-place.npy', np.concatenate([p, n * 2 - 1], 2)); continue
    if name == 'edge': p = run('EMIT')
    elif name == 'shade': wo.light_settings.distance = .11; p = run('AO')
    else: p = run('DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    p = p.mean(2); np.save(f'{WORK}/l-{name}.npy', p); v = p[p > 1e-6]; print(name, 'mean', v.mean(), 'top', np.percentile(v, [50, 90, 99, 99.9]))
