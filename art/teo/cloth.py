"""Lets a shell out of garment.py hang on him: first coarse, then with every face quartered, then once more, each fall beginning where the one before came to rest, so that small folds form in the big ones.
art/b.sh teo/cloth.py -- jacket|trousers level [more] [frames=40 bend=2 ...] [look]     level 1 starts as it was cut, too long, and cuffs and hem are pulled up to where they belong. 'more' goes on with what is there: no run is longer than a minute.
Reads out/<name>0.npz, writes out/<name>-<level>.npz: P, the points where they came to rest."""
import sys, os, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
OUT = ME + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; which, L = a[0], int(a[1]); more = 'more' in a; t0 = time.time(); reset(); m = np.load(f'{OUT}{which}0.npz'); X, G, cut, pin = (m[f'{k}{L}'] for k in ('X', 'G', 'cut', 'pin')); b = np.load(OUT + ('body-trousers.npz' if which == 'trousers' else 'body.npz'))
SET = {'jacket': dict(bend=(9, 4, 2.4), frames=(60, 34, 9)), 'trousers': dict(bend=(8, 3.5, 2), frames=(60, 34, 12))}[which]; SET = {k: v[L - 1] if isinstance(v, tuple) else v for k, v in SET.items()}; SET = {'grav': 2.2, 'mass': .35, 'stiff': 120, 'rub': 3, 'quality': 5, 'off': .002, 'hard': 3, 'thick': .001, **SET, **{k: float(v) for k, v in (x.split('=') for x in a if '=' in x)}}; T = int(SET['frames'])
def lift(P, l): r, c = m[f'up{l}']; w = m[f'upw{l}']; n = r.max() + 1; return np.stack([np.bincount(r, w * P[c, i], n) for i in range(3)], 1)
old = lambda l: np.load(f'{OUT}{which}-{l}.npz')['P'].astype(float); start = old(L) if more else cut if L == 1 else lift(old(L - 1), L); r = np.random.default_rng(5); start = start + r.normal(0, .0004 / L, X.shape) * (pin < .5)[:, None]; fall = L == 1 and not more
from mathutils.bvhtree import BVHTree
skin = BVHTree.FromPolygons(b['v'].tolist(), b['F'].tolist())
def outside(V, gap): # nothing begins or ends inside him
    m = 0
    for i, q in enumerate(V):
        at, n, _, d = skin.find_nearest(q.tolist()); k = (Vector(q) - at).dot(n)
        if k < gap and pin[i] < .9: V[i] += np.array(n) * (gap - k); m += k < 0
    print('inside', m)
outside(start, .0065)
o = obj('c', start, G.tolist()); body = obj('skin', b['v'], b['F'].tolist()); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = SET['off']; body.collision.cloth_friction = SET['rub']
put = lambda n, q: (lambda k: (k.data.foreach_set('co', q.astype('f').ravel()), k)[1])(o.shape_key_add(name=n)); put('Basis', start); worn = put('worn', X); rest = put('rest', cut); worn.value = 0
if fall:
    for f, v in ((1, 0), (T * .55, 1)): worn.value = v; worn.keyframe_insert('value', frame=f)
g = o.vertex_groups.new(name='pin')
for i in np.nonzero(pin > .02)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = int(SET['quality']); s.mass = SET['mass'] / 4 ** (L - 1); s.tension_stiffness = s.compression_stiffness = SET['stiff']; s.shear_stiffness = SET['stiff'] * .35; s.bending_stiffness = SET['bend']; s.bending_damping = 2; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.effector_weights.gravity = SET['grav']; s.rest_shape_key = rest
q = c.collision_settings; q.collision_quality = int(SET['hard']); q.distance_min = SET['off']; q.use_self_collision = True; q.self_distance_min = SET['thick']; sc = bpy.context.scene; sc.frame_end = T; c.point_cache.frame_end = T
for f in range(1, T + 1):
    sc.frame_set(f)
    if time.time() - t0 > 52: print('stopped at', f); break
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); outside(V, .004); np.savez_compressed(f'{OUT}{which}-{L}.npz', P=V); print('sim', which, L, 'frames', f, 'seconds', round(time.time() - t0, 1), 'moved', float(np.linalg.norm(V - start, axis=1).mean()), flush=True)
if 'look' in a:
    bpy.data.objects.remove(o); o = obj('s', V, G.tolist(), None, material('m', color=(.2, .22, .25), rough=.8)); z = {'jacket': 1.17, 'trousers': .52}[which]
    for n, eye in (('a', (.7, -1.9, .3)), ('b', (-1.2, 1.6, .3)), ('c', (2.0, -.3, .1))): shot(f'{OUT}{which}-{n}.jpg', Vector((0, 0, z)) + Vector(eye), (0, 0, z), (420, 560), 58 if which != 'trousers' else 48, ((-1.2, -.6 if n != 'b' else .8, .7), 50), fill=.08, samples=8)
