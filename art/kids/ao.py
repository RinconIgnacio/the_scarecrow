"""How much of the sky every corner of a child sees, clothes, hair and mask on: ../b.sh kids/ao.py -- boy|girl. out/<who>-whole.pkl -> out/<who>-ao.npz"""
import sys, os, pickle, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
OUT = ME + '/out/'; who = sys.argv[sys.argv.index('--') + 1]; s = reset(); s.cycles.samples = 48; s.cycles.use_denoising = False; s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = .12; t0 = time.time(); out = {}; all_ = {}
for p in pickle.load(open(OUT + who + '-whole.pkl', 'rb')):
    if p['name'] in ('eyes', 'lash'): continue
    n = p['name']; o = all_[n] = obj(n, p['pos'], p['tri'].tolist(), None, material(n)); o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0; o.data.attributes.default_color_name = 'ao'; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
if 'hair' in all_: all_['hair'].visible_diffuse = all_['hair'].visible_shadow = False # threads would blacken one another; what hair does to the skin under it is painted
for n, o in all_.items(): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); c = np.empty(len(o.data.vertices) * 4, 'f'); o.data.color_attributes['ao'].data.foreach_get('color', c); out[n] = c.reshape(-1, 4)[:, 0]; print('ao', who, n, len(out[n]), np.percentile(out[n], [1, 10, 50, 90]).round(2), round(time.time() - t0, 1), flush=True)
np.savez(OUT + who + '-ao.npz', **out)
