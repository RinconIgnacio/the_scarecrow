"""The sack pulled over her own head, with art/sack.py.   art/b.sh her/sackon.py   Writes out/sackon.npz: v, uv (metres of cloth, front and back), tri"""
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.abspath(__file__)) + '/..']
from kit import *
import sack as S, numpy as np
from human import human
HERE = os.path.dirname(os.path.abspath(__file__)); reset(); h = human(); TIE = Vector((0, -.022, 1.452))
def head(form):
    v = h['v']; keep = set(i for i in h['group']['body'] if v[i][2] > 1.482 and abs(v[i][0]) < .11); o = obj('skull', [Vector(p) - TIE for p in v], [f[1] for f in h['faces'] if f[0] == 'body' and all(i in keep for i in f[1])])
    for p in o.data.vertices: # the hair fills it out at the back and on top
        k = max(0, min(1, (p.co.z - .10) / .05)) * max(0, min(1, (p.co.y + .075) / .04)); n = p.normal; p.co += n * .016 * k
    return o
S.skull = head; o = S.sack(4, 'plain', width=.37, height=.46, res=.0098, frames=46)
me = o.data; me.calc_loop_triangles(); v = np.array([tuple(p.co + TIE) for p in me.vertices]); li = np.array([t.loops[:] for t in me.loop_triangles]); lv = np.array([l.vertex_index for l in me.loops]); lu = np.array([d.uv[:] for d in me.uv_layers[0].data])
key = {}; tri = [[key.setdefault((lv[l], round(lu[l][0], 5), round(lu[l][1], 5)), len(key)) for l in t] for t in li]; np.savez_compressed(HERE + '/out/sackon.npz', v=np.array([v[k[0]] for k in key]), uv=np.array([k[1:] for k in key]), tri=np.array(tri)); print('sack', len(tri))
me.materials.append(material('m', color=(.4, .3, .18), rough=.9)); shot(HERE + '/out/sackon.jpg', (.35, -1.2, .1), (0, 0, .1), (600, 700), 70, ((-1.1, -.7, .7), 12), samples=6)
