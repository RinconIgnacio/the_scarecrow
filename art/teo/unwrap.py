"""Lays the pieces of jacket and trousers flat: art/b.sh teo/unwrap.py. Reads out/<name>1.npz (p, F, seam), writes out/<name>-uv.npy, one place per corner of the coarse mesh"""
import sys, os; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
for which in ('jacket', 'trousers'):
    reset(); m = np.load(f'{ME}/out/{which}1.npz'); o = obj('c', m['p'], m['F'].tolist()); me = o.data; me.uv_layers.new(name='UVMap'); cut = {tuple(e) for e in m['seam'].tolist()}
    for e in me.edges: e.use_seam = tuple(sorted(e.vertices)) in cut
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', uv); lv = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', lv); lv = lv.reshape(-1, 4); uv = uv.reshape(-1, 4, 2)
    for i, (a, b) in enumerate(zip(lv, m['F'])): uv[i] = uv[i][[int(np.nonzero(a == k)[0][0]) for k in b]] # corners in the order of F
    np.save(f'{ME}/out/{which}-uv.npy', uv); print(which, 'islands laid out', uv.min(), uv.max())
