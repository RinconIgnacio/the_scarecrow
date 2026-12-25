"""Step 4. Everything into one picture.   ../b.sh crows/bake.py -- coat body,sleeve   writes out/bake-<kind>-<part>.npz"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grid import *
import json, time
kind, parts = sys.argv[-2:]; bpy.ops.wm.open_mainfile(filepath=W + f'/{kind}-hi.blend'); on = json.load(open(W + f'/{kind}-on.json')); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 6; D = bpy.data
if not s.world: s.world = D.worlds.new('w')
for m in D.materials: # white light from everything: where the picture stays black there is no cloth
    if m.use_nodes:
        for p in m.node_tree.nodes:
            if p.type == 'BSDF_PRINCIPLED': p.inputs['Emission Color'].default_value = (1, 1, 1, 1); p.inputs['Emission Strength'].default_value = 1
b = s.render.bake; b.use_selected_to_active = True; b.margin = 0; b.use_clear = True; b.use_pass_direct = b.use_pass_indirect = False; b.use_pass_color = True
REACH = {'body': (.055, .12), 'collar': (.03, .07), 'sleeve': (.05, .12), 'hat': (.022, .05), 'leg': (.05, .12), 'torso': (.05, .1), 'head': (.03, .07), 'rag': (.012, .03)}; REACH |= {'body': (.03, .07), 'sleeve': (.03, .07), 'collar': (.012, .03), 'peak': (.012, .03)} if kind == 'driver' else {}; ALSO = {'head': ['hat', 'collar'], 'torso': ['body', 'leg'], 'leg': ['body'], 'collar': ['head0'], 'hat': [], 'body': ['leg']}
im = D.images.new('bake', SIZE, SIZE, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; mat = D.materials.new('target'); mat.use_nodes = True; n = mat.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; mat.node_tree.nodes.active = n
for part in parts.split(','):
    t = time.time(); low = D.objects['low_' + part]; low.data.materials.clear(); low.data.materials.append(mat); key = 'head' if part.startswith('head') else part; seen = set(on[part]) | {k for p in ALSO.get(key, []) + (['peak'] if key == 'head' and kind == 'driver' else []) for k in on.get(p, [])}; out = {}; b.cage_extrusion, b.max_ray_distance = REACH.get(key, (.06, .12))
    x0, y0, x1, y1 = [int(round(v)) for v in ((min(l.uv.x for l in low.data.uv_layers[0].data) * SIZE), (1 - max(l.uv.y for l in low.data.uv_layers[0].data)) * SIZE, max(l.uv.x for l in low.data.uv_layers[0].data) * SIZE, (1 - min(l.uv.y for l in low.data.uv_layers[0].data)) * SIZE)]
    for mode, samples in (('EMIT', 1), ('DIFFUSE', 1), ('ROUGHNESS', 1), ('NORMAL', 1), ('AO', 9)):
        for o in D.objects: o.hide_render = not (o.name in seen if mode == 'AO' else o.name in on[part]) and o != low; o.hide_set(False); o.select_set(o.name in on[part])
        low.select_set(True); bpy.context.view_layer.objects.active = low; s.cycles.samples = samples; bpy.ops.object.bake(type=mode); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); out[mode] = a.reshape(SIZE, SIZE, 4)[::-1][y0:y1, x0:x1, :3].astype(np.float16)
    np.savez(W + f'/bake-{kind}-{part}.npz', at=(x0, y0), **out); print(part, (x0, y0, x1, y1), round(time.time() - t, 1), 'cloth', round(float((out['EMIT'][..., 0] > .5).mean()), 2), flush=True)
