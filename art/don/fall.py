"""Lets his cardigan fall while he sits down in it, then lets it settle: now it wants the lengths it was knitted to, and what the sleeves have too much of has to fold. ../b.sh don/fall.py -- sit | settle [bend=..]   No run is longer than a minute. Reads out/cardigan0.npz, collide.npz, writes out/cardigan-sit.npz, cardigan.npz: P, F"""
import sys, os, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree; from mathutils import Matrix
OUT = ME + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; fall = a[0] == 'sit'; t0 = time.time(); reset(); m = np.load(OUT + 'cardigan0.npz'); b = np.load(OUT + 'collide.npz'); F, pin, ts = m['F1'], m['pin' if fall else 'hold'], m['ts']
# wool gives way when it is pressed together, and bends in large rolls. In the end it folds sooner than it lets itself be pressed
SET = dict(bend=60, frames=90, stiff=60, give=9, mass=.42, grav=1.6, quality=6, rub=6, soft=3, thick=.004, off=.007) if fall else dict(bend=34, frames=46, stiff=50, give=24, mass=.42, grav=1.4, quality=8, rub=8, soft=2, thick=.007, off=.006); SET |= {k: float(v) for k, v in (x.split('=') for x in a if '=' in x)}; T = int(SET['frames']); SIT = 54
start = m['way1'][0] if fall else np.load(OUT + 'cardigan-sit.npz')['P'].astype(float); start = start + np.random.default_rng(5).normal(0, .0005, start.shape) * (pin < .3)[:, None]
him = b['way'].astype(float); skin = BVHTree.FromPolygons(him[0 if fall else -1].tolist(), b['F'].tolist())
def outside(V, gap): # nothing begins or ends inside him
    k = 0
    for i, q in enumerate(V):
        at, n, _, d = skin.find_nearest(q.tolist()); g = (Vector(q) - at).dot(n)
        if g < gap and d < .05: V[i] += np.array(n) * (gap - g); k += g < 0
    print('inside', k)
outside(start, .006 if fall else .005)
put = lambda o, n, q: (lambda k: (k.data.foreach_set('co', q.astype('f').ravel()), k)[1])(o.shape_key_add(name=n))
def keys(o, P): # goes through the shapes P at the times ts
    ks = [put(o, f'p{i}', p) for i, p in enumerate(P)]
    for i, k in enumerate(ks):
        for j, t in enumerate(ts): k.value = float(i == j); k.keyframe_insert('value', frame=1 + t * (SIT - 1))
    for fc in fcurves(o.data.shape_keys): 
        for p in fc.keyframe_points: p.interpolation = 'LINEAR'
def fcurves(d):
    ac = d.animation_data.action
    try: return list(ac.fcurves)
    except AttributeError: return [f for l in ac.layers for s in l.strips for c in s.channelbags for f in c.fcurves]
o = obj('c', start, F.tolist()); body = obj('skin', him[0 if fall else -1], b['F'].tolist())
if fall: put(body, 'Basis', him[0]); keys(body, him); put(o, 'Basis', start); keys(o, m['way1'])
else: put(o, 'Basis', start); rest = put(o, 'rest', m['pat']); rest.value = 0
def solid(o, rub=SET['rub']): o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = SET['off']; o.collision.cloth_friction = rub; o.collision.thickness_inner = .02; return o
solid(body)
def box(n, cx, cy, cz, w, d, t, away, tilt=0): # a piece of the chair, coming from away while he sits down
    c = [(cx + x * w / 2, cy + y * d / 2, cz + z * t / 2) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]; q = obj(n, c, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], smooth=False); q.data.transform(Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(-tilt, 4, 'X') @ Matrix.Translation((-cx, -cy, -cz))); md = q.modifiers.new('b', 'BEVEL'); md.width = .025; md.segments = 3; apply(q); solid(q, 12)
    if fall: q.location = away; q.keyframe_insert('location', frame=SIT * .55); q.location = (0, 0, 0); q.keyframe_insert('location', frame=SIT + 3)
box('back', 0, .312, .75, .64, .13, .90, (0, .5, 0), .19); box('seat', 0, .0, .335, .56, .62, .10, (0, 0, -.5))
for s in (1, -1): box(f'arm{s}', s * .352, -.02, .335, .125, .72, .46, (0, 0, -.55)) # lower than it is: between arm and wood there is no room for a simulation. The sleeve is pressed flat on it afterwards
g = o.vertex_groups.new(name='pin')
for i in np.nonzero(pin > .02)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = int(SET['quality']); s.mass = SET['mass']; s.tension_stiffness = SET['stiff']; s.compression_stiffness = SET['give']; s.shear_stiffness = SET['give'] * 1.5; s.bending_stiffness = SET['bend']; s.bending_damping = 6; s.tension_damping = s.compression_damping = 8; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1 if fall else .8; s.effector_weights.gravity = SET['grav']; s.use_dynamic_mesh = fall # it grows to the size it was cut
if not fall: s.rest_shape_key = rest

if fall: # the sleeves go with the arms and are let go when he sits
    for f, v in ((1, 1), (SIT + 1, 1), (SIT + 5, .02)): s.pin_stiffness = v; s.keyframe_insert('pin_stiffness', frame=f)
q = c.collision_settings; q.collision_quality = 3; q.distance_min = SET['off']; q.use_self_collision = True; q.self_distance_min = SET['thick']; q.self_friction = 5; sc = bpy.context.scene; sc.frame_end = T; c.point_cache.frame_end = T
for f in range(1, T + 1):
    sc.frame_set(f)
    if time.time() - t0 > 57: print('TOO SLOW: stopped at frame', f, 'of', T, 'and wrote nothing', flush=True); os._exit(1) # half settled it is another cardigan
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, k = np.unique(e, axis=0, return_counts=True); rim = np.zeros(len(V), bool); rim[E[k == 1].ravel()] = True; deg = np.bincount(E.ravel(), minlength=len(V))[:, None]
for _ in range(int(SET['soft'])): # thick wool has no small creases
    A = np.stack([np.bincount(np.r_[E[:, 0], E[:, 1]], np.r_[V[E[:, 1], i], V[E[:, 0], i]], len(V)) for i in range(3)], 1) / deg; V = np.where(rim[:, None], V, V * .5 + A * .5)
skin = BVHTree.FromPolygons(him[-1].tolist(), b['F'].tolist()); outside(V, .003); np.savez_compressed(OUT + ('cardigan-sit.npz' if fall else 'cardigan.npz'), P=V, F=F); print(a[0], 'frames', f, 'seconds', round(time.time() - t0, 1), 'moved', float(np.linalg.norm(V - start, axis=1).mean()), flush=True)
