"""Writes the shapes for pack.mjs.   art/b.sh cab/dump.py   gives out/cab.bin and out/cab.json"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; import json
bpy.ops.wm.open_mainfile(filepath=WORK + '/still.blend'); o = bpy.data.objects['still']; P, N, U, L, K = corners(o.data); names = np.array([m.name for m in o.data.materials]); k = names[K]
for g, set_ in dict(still=IDS, glass=['glass'], pane=['glass2'], mirror=['silver'], outside=['silver2'], window=['window']).items(): s = np.isin(k, set_); put_out(g, P[s], N[s], U[s], L[s], np.array([IDS.index(n) if n in IDS else 0 for n in names])[K[s]])
bpy.ops.wm.open_mainfile(filepath=WORK + '/cab.blend'); T = {}
for o in bpy.data.objects:
    if 'thing' in o: p = corners(o.data); T.setdefault(o['thing'], []).append((*p[:4], np.full(len(p[0]), IDS.index(o['surface']))))
for n, l in T.items(): put_out(n, *[np.concatenate(a) for a in zip(*l)])
L_ = json.load(open(WORK + '/layout.json'))['move']
for n in T: q = L_[n]; meta[n]['place'] = [*q['F'][0], 0, *q['F'][1], 0, *q['F'][2], 0, *q['at'], 1]
write('cab')
