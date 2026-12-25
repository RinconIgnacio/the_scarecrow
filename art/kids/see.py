"""Looks at things in clay or colour, on one sheet: ../b.sh kids/see.py -- sheet.jpg file.npz '[["part,part",az,el,far,cx,cy,cz],...]' [w h] [light]. Parts: <name>v points, <name>F faces (3 or 4 corners), <name>c colour a point (linear), if there."""
import bpy, sys, math, json, os
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; d = np.load(A[1]); views = json.loads(A[2]); W, H = (int(A[3]), int(A[4])) if len(A) > 4 else (420, 520); L = json.loads(A[5]) if len(A) > 5 else [.95, .55, 3.0, .08]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.cycles.use_denoising = True; s.cycles.device = 'CPU'; s.render.resolution_x, s.render.resolution_y = W, H; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (L[3], L[3], L[3] * 1.1, 1)
CLAY = {'': (.62, .50, .42), 'eye': (.75, .73, .70)}
def make(n):
    V, F = d[n + 'v'], d[n + 'F']; me = bpy.data.meshes.new(n); me.from_pydata(V.tolist(), [], F.tolist()); me.shade_smooth(); o = bpy.data.objects.new(n, me); s.collection.objects.link(o); m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*CLAY.get(n, CLAY['']), 1); b.inputs['Roughness'].default_value = .5; me.materials.append(m)
    if n + 'c' in d.files: c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[d[n + 'c'], np.ones(len(V))].ravel()); a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; m.node_tree.links.new(a.outputs[0], b.inputs['Base Color'])
    return o
parts = {n: make(n) for n in sorted({n for v in views for n in v[0].split(',')})}; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 85; cam.data.clip_start = .01; sun = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(sun); sun.data.energy = L[2]; sun.data.angle = .15; tmp = []
for j, (ns, az, el, far, cx, cy, cz) in enumerate(views):
    for n, o in parts.items(): o.hide_render = n not in ns.split(',')
    c = Vector((cx, cy, cz)); a, e = math.radians(az), math.radians(el); k = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); cam.location = c + k * far; cam.rotation_euler = (-k).to_track_quat('-Z', 'Y').to_euler(); l = Vector((math.sin(a + L[0]), -math.cos(a + L[0]), L[1])); sun.rotation_euler = (-l).to_track_quat('-Z', 'Y').to_euler(); f = f'{A[0]}.{j}.png'; s.render.filepath = f; bpy.ops.render.render(write_still=True); tmp.append(f)
im = [bpy.data.images.load(f) for f in tmp]; n = len(im); per = min(n, 6); rows = (n + per - 1) // per; out = np.ones((rows * H, per * W, 4), 'f')
for j, i in enumerate(im): p = np.empty(W * H * 4, 'f'); i.pixels.foreach_get(p); r, q = divmod(j, per); out[(rows - 1 - r) * H:(rows - r) * H, q * W:(q + 1) * W] = p.reshape(H, W, 4)
o = bpy.data.images.new('s', per * W, rows * H); o.pixels.foreach_set(out.ravel()); o.filepath_raw = A[0]; o.file_format = 'JPEG'; o.save(); [os.remove(f) for f in tmp]
