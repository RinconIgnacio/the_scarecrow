"""How much light gets to every corner of him in his chair: art/b.sh don/ao.py -> out/ao.npz (skin, cloth)."""
import sys, os, pickle, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..', ME]
from kit import *
import numpy as np
OUT = ME + '/out/'; s = reset(); s.cycles.samples = 64; s.cycles.use_denoising = False; s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = .14; w = pickle.load(open(OUT + 'whole.pkl', 'rb')); ch = dict(zip('vF', __import__('chair').chair())); t0 = time.time(); obj('chair', ch['v'], ch['F'].tolist()); out = {}; all_ = {}
for n in ('skin', 'cloth'): o = all_[n] = obj(n, w[n]['pos'], w[n]['tri'].tolist(), None, material(n)); o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0; o.data.attributes.default_color_name = 'ao'; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
for n, o in all_.items(): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); c = np.empty(len(o.data.vertices) * 4, 'f'); o.data.color_attributes['ao'].data.foreach_get('color', c); out[n] = c.reshape(-1, 4)[:, 0]; print('ao', n, len(out[n]), np.percentile(out[n], [1, 10, 50, 90]).round(2), round(time.time() - t0, 1))
np.savez(OUT + 'ao.npz', **out)
