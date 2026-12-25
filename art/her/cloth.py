"""Jacket trunk and jeans over the same body, each a closed grid cut too long and left to fall.   art/b.sh her/cloth.py -- trunk|leg
Writes out/<which>.npz: high (NS,NT,3), row 0 at the top. The leg is the left one: its inner side stops at the middle of the body, like a trouser seam."""
import sys, os, time; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.abspath(__file__)) + '/..']
from kit import *
from human import human
from sleeve import smooth
from mathutils.bvhtree import BVHTree
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); which = sys.argv[-1]; t0 = time.time(); reset(); h = human(); v = h['v']; B = {k: np.array(b[0]) for k, b in h['bone'].items()}
F = [f[1] for f in h['faces'] if f[0] == 'body']; arm = np.zeros(len(v)); 
for k, l in h['w'].items():
    if k.startswith(('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')):
        for i, x in l.items(): arm[i] += x
pts = [tuple(p) for p in v]
if which == 'trunk':
    NT, NS = 104, 84; F2 = [f for f in F if max(arm[i] for i in f) < .72]; bvh = BVHTree.FromPolygons(pts, F2); C = np.array([0, -.012, 1.22]); th = np.arange(NT) / NT * math.tau; u = np.linspace(0, 1, NS); D = np.zeros((NS, NT, 3)); O = np.zeros((NS, NT, 3))
    for i in range(NS): # the top half fans up over the shoulders to the neck, the lower half goes straight down to the hips
        w = u[i] / .46; el = math.radians(74) * (1 - w) ** 1.0 if w < 1 else 0; z = 1.22 if w < 1 else 1.22 - (u[i] - .46) / .54 * .40
        D[i] = np.stack([np.sin(th) * math.cos(el), -np.cos(th) * math.cos(el), np.full(NT, math.sin(el))], 1); O[i] = [0, -.012 + .012 * max(0, (1.22 - z) / .4), z]
    r = np.zeros((NS, NT))
    for i in range(NS):
        for j in range(NT):
            q = bvh.ray_cast(Vector(O[i, j]), Vector(D[i, j]), .4); r[i, j] = q[3] if q[0] else np.nan
    bad = np.isnan(r); r[bad] = .19; lim = .195; r = np.minimum(r, lim / np.maximum(np.abs(D[..., 0]), .3)); r = smooth(r, .7, 14); low = u > .46; col = r[low]; box = np.maximum.accumulate(smooth(col, .6, 40), 0) * .5 + smooth(col, .6, 60).max(0) * .5; r[low] = np.maximum(col, col * .45 + box * .55); r = smooth(r, .6, 6)
    ease = np.interp(u, [0, .06, .2, .5, .8, .935, .95, 1], [.012, .016, .020, .030, .034, .030, .014, .012]); X = O + D * (r + ease[:, None])[..., None]
    neck = np.stack([np.sin(th) * .074, -.022 - np.cos(th) * .070, 1.432 - .022 * np.cos(th)], 1); w = 1 - np.clip(u / .20, 0, 1); w = (w * w * (3 - 2 * w))[:, None, None]; lift = X[..., 2] - .0; X = X * (1 - w) + neck[None] * w # a round neckline, higher at the back
    long = np.interp(u, [0, .3, .5, .75, .92, .95, 1], [1, 1.02, 1.08, 1.14, 1.20, 1, 1]); pin = lambda i: u[i] < .05 or u[i] > .945; bend, frames, grav = 60, 50, .6
else:
    NT, NS = 64, 120; F2 = F; bvh = BVHTree.FromPolygons(pts, F2); H, K, A = B['thigh_l'], B['calf_l'], B['foot_l']; top = H + [0, .0, .075]; line = np.array([tuple(p) for p in path([top, H, H * .5 + K * .5 + [0, .008, 0], K + [0, .012, 0], K * .5 + A * .5 + [0, .012, 0], A + [0, -.004, .005]], 500)]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; s = np.linspace(0, d[-1], NS); u = s / s[-1]; L = np.stack([np.interp(s, d, line[:, k]) for k in range(3)], 1); th = np.arange(NT) / NT * math.tau
    D = np.stack([np.sin(th), -np.cos(th), 0 * th], 1)[None].repeat(NS, 0); O = L[:, None].repeat(NT, 1); r = np.zeros((NS, NT))
    for i in range(NS):
        for j in range(NT):
            q = bvh.ray_cast(Vector(L[i]), Vector(D[i, j]), .3); r[i, j] = q[3] if q[0] else .1
    mid = np.where(D[..., 0] < -.02, (L[:, None, 0] - .0015) / np.maximum(-D[..., 0], .02), 9); r = np.minimum(r, mid); r = smooth(r, .6, 8); ease = np.interp(u, [0, .12, .4, .6, .9, 1], [.004, .008, .012, .019, .024, .026]); r = np.minimum(r + ease[:, None], mid); X = O + D * r[..., None]
    long = np.interp(u, [0, .2, .45, .55, .75, .92, 1], [1, 1.03, 1.08, 1.16, 1.12, 1.30, 1.22]); pin = lambda i: u[i] < .10 or i >= NS - 1; bend, frames, grav = 40, 46, .5
idx = lambda i, j: i * NT + j % NT; Q = [(idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)) for i in range(NS - 1) for j in range(NT)]; o = obj('c', X.reshape(-1, 3), Q)
keep = set(i for f in F for i in f if arm[i] < .8 or which == 'trunk' and v[i][2] > 1.05); body = obj('skin', v, [f for f in F if all(i in keep for i in f)]); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .003; body.collision.cloth_friction = 10
o.shape_key_add(name='Basis'); k = o.shape_key_add(name='cut'); k.value = 0; seg = np.linalg.norm(np.diff(X, axis=0), axis=2); y = np.vstack([np.zeros(NT), np.cumsum(seg * long[1:, None], 0)]); 
# The cut: the same rings, further apart. A cone or a tube has no folds of its own, so what buckles is only the spare length
P = X.copy()
for i in range(1, NS): e = X[i] - X[i - 1]; P[i] = P[i - 1] + e * long[i]
P = P if which == 'leg' else np.concatenate([X[:1], X[:1] + np.cumsum(np.diff(X, axis=0) * long[1:, None, None], 0)])
for i in range(NS):
    for j in range(NT): k.data[idx(i, j)].co = P[i, j]
g = o.vertex_groups.new(name='pin'); g.add([idx(i, j) for i in range(NS) if pin(i) for j in range(NT)], 1, 'REPLACE')
if which == 'leg': g.add([idx(i, j) for i in range(NS) for j in range(NT) if X[i, j, 0] < .004], 1, 'REPLACE')
rnd = random.Random(5)
for i in range(NS):
    if not pin(i):
        for j in range(NT): o.data.shape_keys.key_blocks['Basis'].data[idx(i, j)].co += Vector([rnd.uniform(-.001, .001) for _ in 'xyz']) * (0 if X[i, j, 0] < .004 and which == 'leg' else 1)
m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = .35; c.tension_stiffness = 40; c.compression_stiffness = 40; c.shear_stiffness = 14; c.bending_stiffness = bend; c.bending_damping = 2; c.air_damping = 3; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1; c.rest_shape_key = k; c.effector_weights.gravity = grav
q = m.collision_settings; q.collision_quality = 2; q.distance_min = .002; q.use_self_collision = True; q.self_distance_min = .0025; sc = bpy.context.scene; sc.frame_end = frames; m.point_cache.frame_end = frames
for f in range(1, frames + 1): sc.frame_set(f)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(NS, NT, 3); np.savez_compressed(f'{HERE}/out/{which}.npz', high=V, start=X); print('sim', round(time.time() - t0, 1), flush=True)
bpy.data.objects.remove(o); o = obj('s', V.reshape(-1, 3), Q, None, material('m', color=(.2, .22, .25), rough=.8)); o.modifiers.new('s', 'SUBSURF').render_levels = 1; z = 1.12 if which == 'trunk' else .45
for n, eye in (('a', (.7, -1.9, .3)), ('b', (-1.2, 1.6, .3))): shot(f'{HERE}/out/{which}-{n}.jpg', Vector((0, 0, z)) + Vector(eye), (0, 0, z), (600, 800), 60 if which == 'trunk' else 50, ((-1.2, -.6 if n == 'a' else .8, .7), 50), fill=.08, samples=6)
