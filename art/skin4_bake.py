"""Step 4. Carry the original paint across to the new skin, one kind at a time.   ./b.sh skin4_bake.py -- color|hit|normal|pos|ao"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
kind = sys.argv[-1]; bpy.ops.wm.open_mainfile(filepath=OUT + '/him-mesh.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 20 if kind == 'ao' else 1; s.cycles.use_denoising = False
him = bpy.data.objects['Him']; SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../parts/source-art/Originals/creeper.glb'); imgs = {}
for m in him.data.materials:
    size = {'skin': 2048, 'cloth': 4096, 'mouth': 16}[m.name]; m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; im = bpy.data.images.new(m.name, size, size, float_buffer=True, is_data=True); t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t; imgs[m.name] = im
    if kind == 'pos': e = N.new('ShaderNodeEmission'); g = N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], e.inputs[0]); L.new(e.outputs[0], next(x for x in N if x.type == 'OUTPUT_MATERIAL').inputs[0])
if kind in ('color', 'hit', 'normal'):
    bpy.ops.import_scene.gltf(filepath=SRC); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); src = next(o for o in bpy.data.objects if o.type == 'MESH' and o.parent == arm)
    for o in bpy.data.objects:
        if o.name.startswith('Ico'): o.hide_render = True
    for m in src.data.materials:
        N, L = m.node_tree.nodes, m.node_tree.links; out = next(x for x in N if x.type == 'OUTPUT_MATERIAL'); p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); m.use_backface_culling = False
        if kind == 'normal': continue
        e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], out.inputs[0])
        if kind == 'hit': g = N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], e.inputs[0]); continue
        tex = p.inputs['Base Color'].links[0].from_node
        while tex.type != 'TEX_IMAGE': tex = next(i.links[0].from_node for i in tex.inputs if i.links)
        v = N.new('ShaderNodeVertexColor'); v.layer_name = src.data.color_attributes[0].name; mx = N.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; L.new(tex.outputs[0], mx.inputs[0]); L.new(v.outputs[0], mx.inputs[1]); L.new(mx.outputs[0], e.inputs[0])
    for o in bpy.context.selected_objects: o.select_set(False)
    src.select_set(True)
him.select_set(True); bpy.context.view_layer.objects.active = him; b = s.render.bake; b.margin = 0; b.use_clear = True; t = time.time()
if kind == 'ao':
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = .22; bpy.ops.object.bake(type='AO')
elif kind == 'pos': bpy.ops.object.bake(type='EMIT')
else: bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', use_selected_to_active=True, cage_extrusion=.005, max_ray_distance=.012, normal_space='TANGENT')
for n, im in imgs.items():
    if n == 'mouth': continue
    a = np.empty(im.size[0] ** 2 * 4, 'f'); im.pixels.foreach_get(a); np.save(f'{OUT}/bake-{n}-{kind}.npy', a.reshape(im.size[0], -1, 4)[..., :3].astype('f4' if kind in ('hit', 'pos') else 'f2')); print(n, kind, float(a.mean()), round(time.time() - t, 1))
