"""Lets the clothes of one child fall and lays their pieces flat: ../b.sh kids/fall.py -- boy|girl [only this piece] [bend=..] [frames=..]. out/<who>-cut.npz -> out/<who>-<piece>.npz: P (fine points at rest), uv (a place for every corner of the coarse mesh, piece by piece, not yet packed). One piece after the other, each lies on the ones before"""
import sys, os, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
OUT = ME + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; who = a[0]; only = [x for x in a[1:] if '=' not in x]; own = {k: float(q) for k, q in (x.split('=') for x in a if '=' in x)}; m = np.load(f'{OUT}{who}-cut.npz'); WEAR = {'boy': ['trousers', 'shirt'], 'girl': ['bodice', 'skirt', 'cardigan']}[who]
# old cotton is thin and creases, brown wool stands by itself, knitted wool rolls
SET = dict(shirt=dict(bend=(12, 5), stiff=40, mass=.30, grav=1.0, frames=(60, 14)), trousers=dict(bend=(14, 7), stiff=90, mass=.45, grav=1.4, frames=(50, 12)), bodice=dict(bend=(12, 5), stiff=40, mass=.3, grav=.8, frames=(40, 10)), skirt=dict(bend=(0, 1.1), stiff=40, mass=.25, grav=1.3, frames=(0, 46)), cardigan=dict(bend=(16, 9), stiff=50, mass=.5, grav=1.4, frames=(60, 14)))
def unwrap(F, p, seams):
    o = obj('u', p, F.tolist()); me = o.data; me.uv_layers.new(name='UVMap'); cut = {tuple(e) for e in seams.tolist()}
    for e in me.edges: e.use_seam = tuple(sorted(e.vertices)) in cut
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.object.mode_set(mode='OBJECT'); uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', uv); lv = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', lv); lv, uv = lv.reshape(-1, 4), uv.reshape(-1, 4, 2)
    for i, (x, y) in enumerate(zip(lv, F)): uv[i] = uv[i][[int(np.nonzero(x == k)[0][0]) for k in y]]
    return uv
for which in WEAR:
    if only and which not in only: continue
    t0 = time.time(); s_ = SET[which] | own; get = lambda k: m[f'{which}.{k}']; solids = [(m['body'], m['bodyF'])] + [(np.load(f'{OUT}{who}-{w}.npz')['P'], m[f'{w}.F']) for w in WEAR[:WEAR.index(which)]]; trees = [BVHTree.FromPolygons(p.tolist(), f.tolist()) for p, f in solids]
    def outside(V, gap): # nothing begins or ends inside
        n = 0
        for tree in trees:
            for i, q in enumerate(V):
                at, nr, _, d = tree.find_nearest(q.tolist(), .05)
                if at is not None and (k := (Vector(q) - at).dot(nr)) < gap and d < .03: V[i] += np.array(nr) * (gap - k); n += k < 0
        return n
    def fall(start, rest, G, pin, L, budget): # what the body keeps away and what the cloth keeps away add up: 3.5 mm. Nothing may begin nearer than that, or every point is kicked in every step
        reset(); T = int(s_['frames'][L]); r = np.random.default_rng(5); start = start + r.normal(0, .0004 / (L + 1), start.shape) * (pin < .4)[:, None]; n0 = outside(start, .0055); o = obj('c', start, G.tolist()); put = lambda n, q: (lambda k: (k.data.foreach_set('co', q.astype('f').ravel()), k)[1])(o.shape_key_add(name=n)); put('Basis', start); k = put('rest', rest); k.value = 0
        for i, (p, f) in enumerate(solids): b = obj(f'solid{i}', p, f.tolist()); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .0015; b.collision.cloth_friction = 6
        g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'REPLACE') for i in np.nonzero(pin > .02)[0]]
        c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = s_['mass'] / 4 ** L if which != 'skirt' else s_['mass']; s.tension_stiffness = s.compression_stiffness = s_['stiff']; s.shear_stiffness = s_['stiff'] * .35; s.bending_stiffness = s_['bend'][L]; s.bending_damping = 2; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.effector_weights.gravity = s_['grav']; s.rest_shape_key = k; q = c.collision_settings; q.collision_quality = 3; q.distance_min = .002; q.use_self_collision = True; q.self_distance_min = .0015; sc = bpy.context.scene; sc.frame_end = T; c.point_cache.frame_end = T; t1 = time.time()
        for f in range(1, T + 1):
            sc.frame_set(f)
            if time.time() - t1 > budget: print('stopped at', f); break
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); n1 = outside(V, .003); print(who, which, 'level', L + 1, 'frames', f, 'seconds', round(time.time() - t0, 1), 'moved', round(float(np.linalg.norm(V - start, axis=1).mean()), 4), 'inside', n0, n1, 'low', V[:, 2].min().round(3), flush=True); return V
    if which == 'skirt': V = fall(get('start'), get('rest'), get('F'), get('pin'), 1, 45)
    else:
        V = fall(get('start'), get('rest1'), get('F1'), get('pin1'), 0, 24); r, c = get('up'); w = get('upw'); V = np.stack([np.bincount(r, w * V[c, i], r.max() + 1) for i in range(3)], 1); V = fall(V, get('rest'), get('F'), get('pin'), 1, 24)
    uv = unwrap(get('F0'), get('p0'), get('seams')) if which != 'skirt' else np.zeros((1, 4, 2)); np.savez_compressed(f'{OUT}{who}-{which}.npz', P=V, uv=uv)
