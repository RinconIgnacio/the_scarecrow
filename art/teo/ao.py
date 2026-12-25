"""How much sky every point of the fine cloth sees: art/b.sh teo/ao.py -- jacket trousers ... Reads out/<name>-3.npz, writes out/<name>-ao.npy. All of him is there, so an arm darkens his side."""
import sys, os, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
OUT = ME + '/out/'; s = reset(); s.cycles.samples = 48; s.cycles.use_denoising = False; s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = .10; b = np.load(OUT + 'body.npz'); obj('skin', b['v'], b['F'].tolist()); all_ = {}; t0 = time.time()
for n in ('jacket', 'trousers', 'hood'):
    if os.path.exists(f := f'{OUT}{n}-3.npz'): o = all_[n] = obj(n, np.load(f)['P'], np.load(f'{OUT}{n}0.npz')['G3'].tolist(), None, material(n)); o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0; o.data.attributes.default_color_name = 'ao'
for n in sys.argv[sys.argv.index('--') + 1:]:
    bpy.ops.object.select_all(action='DESELECT'); o = all_[n]; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); c = np.empty(len(o.data.vertices) * 4, 'f'); o.data.color_attributes['ao'].data.foreach_get('color', c); c = c.reshape(-1, 4)[:, 0]; np.save(f'{OUT}{n}-ao.npy', c); print('ao', n, len(c), np.percentile(c, [1, 10, 50, 90]).round(2), round(time.time() - t0, 1))
