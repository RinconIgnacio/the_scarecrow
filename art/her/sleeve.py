"""The left sleeve, by cloth simulation: a tube of NS rings of NT points over her arm, cut too long, so it buckles where a real one does.   art/b.sh her/sleeve.py
Writes out/sleeve.npz: high (NS,NT,3), s (metres along), line (centre line). Ring 0 is at the shoulder, the last one is the cuff."""
import sys, os, time; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.abspath(__file__)) + '/..']
from kit import *
from human import human
from mathutils.bvhtree import BVHTree
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); NT, NS = 64, 112
def frames(h):
    """Centre line of the arm from inside the shoulder to the wrist, with a ring frame at every point: t along, a up and out (back of the elbow side), b = t x a."""
    B = h['bone']; S, E, W = (np.array(B[k][0]) for k in ('upperarm_l', 'lowerarm_l', 'hand_l')); C = np.array(B['clavicle_l'][0]); a0 = S + (C - S) / np.linalg.norm(C - S) * .045 + [0, 0, -.004]
    W = W + (W - E) / np.linalg.norm(W - E) * .004; pts = [a0, S, S * .6 + E * .4, S * .22 + E * .78, E + [0, .004, 0], E * .8 + W * .2, E * .4 + W * .6, W]; P = np.array([tuple(p) for p in path(pts, 600)]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    s = np.linspace(0, d[-1], NS); L = np.stack([np.interp(s, d, P[:, i]) for i in range(3)], 1); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    n = np.cross(E - S, W - E); n /= np.linalg.norm(n); A = np.cross(n, T); A /= np.linalg.norm(A, axis=1)[:, None]; return L, T, A, np.cross(T, A), s
def smooth(r, k, n):
    for _ in range(n): p = np.pad(np.pad(r, ((0, 0), (1, 1)), 'wrap'), ((1, 1), (0, 0)), 'edge'); r = r * (1 - k) + k * .25 * (p[2:, 1:-1] + p[:-2, 1:-1] + p[1:-1, 2:] + p[1:-1, :-2])
    return r
if __name__ == '__main__':
    t0 = time.time(); reset(); h = human(); F = [f[1] for f in h['faces'] if f[0] == 'body']; bvh = BVHTree.FromPolygons([tuple(p) for p in h['v']], F); L, T, A, Bn, s = frames(h); th = np.arange(NT) / NT * math.tau
    D = A[:, None] * np.cos(th)[None, :, None] + Bn[:, None] * np.sin(th)[None, :, None]; r = np.zeros((NS, NT))
    for i in range(NS):
        for j in range(NT):
            hit = bvh.ray_cast(Vector(L[i]), Vector(D[i, j]), .11); r[i, j] = hit[3] if hit[0] else .075
    r = np.minimum(r, .062 + .02 * (s[:, None] < .06)); r = smooth(r, .6, 30); u = s / s[-1]; ease = np.interp(u, [0, .12, .5, .8, .93, .955, 1], [.014, .028, .031, .027, .024, .0095, .008]); r = r + ease[:, None]; X = L[:, None] + D * r[..., None]
    long = np.interp(u, [0, .1, .3, .5, .62, .8, .93, .95, 1], [1.0, 1.05, 1.14, 1.34, 1.24, 1.12, 1.30, 1.0, 1.0]); y = np.r_[0, np.cumsum(np.diff(s) * long[1:])]; R = r.mean(1) * np.interp(u, [0, .9, .95, 1], [1.05, 1.06, 1, 1]); print('cut', y[-1], 'for', s[-1])
    idx = lambda i, j: i * NT + j % NT; o = obj('sleeve', X.reshape(-1, 3), [(idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)) for i in range(NS - 1) for j in range(NT)])
    skin = obj('skin', h['v'], F); keep = {i for i in h['group']['body'] if h['v'][i][0] > .02 and h['v'][i][2] > .85}; bm = bmesh.new(); bm.from_mesh(skin.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context='VERTS'); bm.to_mesh(skin.data); bm.free()
    skin.modifiers.new('c', 'COLLISION'); skin.collision.thickness_outer = .003; skin.collision.cloth_friction = 8
    o.shape_key_add(name='Basis'); k = o.shape_key_add(name='cut'); k.value = 0
    for i in range(NS):
        for j in range(NT): k.data[idx(i, j)].co = (R[i] * math.cos(th[j]), y[i], R[i] * math.sin(th[j]))
    g = o.vertex_groups.new(name='pin'); g.add([idx(i, j) for i in range(2) for j in range(NT)], 1, 'REPLACE'); g.add([idx(i, j) for i in range(NS) if u[i] > .95 for j in range(NT)], 1, 'REPLACE')
    noise_dir = random.Random(3); 
    for v in o.data.shape_keys.key_blocks['Basis'].data[3 * NT:int(NS * .94) * NT]: v.co += Vector([noise_dir.uniform(-.0012, .0012) for _ in 'xyz'])
    m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = .35; c.tension_stiffness = 40; c.compression_stiffness = 40; c.shear_stiffness = 14; c.bending_stiffness = float(os.environ.get('BEND', 50)); c.bending_damping = 2; c.air_damping = 3; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1; c.rest_shape_key = k; c.effector_weights.gravity = .25
    q = m.collision_settings; q.collision_quality = 3; q.distance_min = .002; q.use_self_collision = True; q.self_distance_min = .0025; sc = bpy.context.scene; N = 60; sc.frame_end = N; m.point_cache.frame_end = N
    for f in range(1, N + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(NS, NT, 3); np.savez_compressed(HERE + '/out/sleeve.npz', high=V, s=s, line=L, T=T, A=A, B=Bn); print('sim', round(time.time() - t0, 1), flush=True)
    bpy.data.objects.remove(o); o = obj('s', V.reshape(-1, 3), [(idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)) for i in range(NS - 1) for j in range(NT)], None, material('m', color=(.35, .22, .08), rough=.8)); o.modifiers.new('s', 'SUBSURF').render_levels = 2
    E = Vector(h['bone']['lowerarm_l'][0]); shot(HERE + '/out/sleeve.jpg', E + Vector((.55, -1.0, .45)), E, (700, 700), 60, ((-.9, -.5, .6), 22), fill=.08, samples=8); shot(HERE + '/out/sleeve2.jpg', E + Vector((-.75, -.75, .3)), E, (700, 700), 60, ((.6, -.7, .8), 22), fill=.08, samples=8)
