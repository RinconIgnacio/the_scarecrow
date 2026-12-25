"""The blanket over his lap and knees, down to the floor. ../b.sh don/blanket.py -- [frames=70 ...]. Reads out/collide.npz (his legs), cardigan.npz, writes out/blanket.npz: P, F, uv (metres on the flat cloth)"""
import sys, os, time; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
OUT = ME + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); reset(); SET = dict(bend=45, frames=80, stiff=45, give=14, mass=.5, grav=1.5, quality=6, rub=45, step=.0155, pin=1) | {k: float(v) for k, v in (x.split('=') for x in a if '=' in x)}; T = int(SET['frames'])
W, L, s = 1.08, .94, SET['step']; nu, nv = round(W / s) + 1, round(L / s) + 1; u = np.linspace(-1, 1, nu); v = np.linspace(0, L, nv); r = np.random.default_rng(8)
wide_ = lambda y: .60 + (W - .60) * (lambda k: k * k * (3 - 2 * k))(np.clip((y - .13) / .28, 0, 1)) # what of it one sees: beside his legs it is tucked in
# it begins a little above him, in shallow uneven waves
def path(y): # along the lap, over the knees, down, and a little out on the floor -> (place), (which way is up from it), back and up
    R = .07; y0, z0 = -.045, .69; a, b = .335, .335 + R * np.pi / 2
    if y < a: return (y0 - y, z0), (0, 1)
    if y < b: t = (y - a) / R; return (y0 - a - R * np.sin(t), z0 - R + R * np.cos(t)), (-np.sin(t), np.cos(t))
    c = z0 - R - .10; d = min(y - b, c); e = max(0, y - b - c); return (y0 - a - R - .06 * d - e, z0 - R - d + .02 * (e > 0)), (-1 + .5 * min(e / .1, 1), min(e / .1, 1))
def row(j):
    y = v[j]; long = wide_(y); wide = .555 + .30 * np.clip((y - .355) / .10, 0, 1); ph = 1.1 + .55 * np.sin(y * 3.1) + .3 * np.sin(y * 7.7); k = np.linspace(0, 1, 1601); lo, hi = 0., .2
    for _ in range(22): A = (lo + hi) / 2; x = (k - .5) * wide; z = A * np.sin(2 * np.pi * (3.4 * k + .12 * np.sin(5 * k + y * 2)) + ph) * (.6 + .4 * np.sin(k * 9 + 2 * y)); d = np.hypot(np.diff(x), np.diff(z)).sum(); lo, hi = (A, hi) if d < long else (lo, A)
    c = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]; c *= long / c[-1]; q = np.interp((u + 1) / 2 * long, c, k); h = np.interp(q, k, z); (fy, fz), (ny, nz) = path(y); return np.stack([np.interp(q, k, x), fy + ny * h, fz + nz * h], 1)
P = np.concatenate([row(j) for j in range(nv)]) + r.normal(0, .0006, (nu * nv, 3)); g = np.arange(nu * nv).reshape(nv, nu); F = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); uv = np.stack([np.outer(wide_(v) / 2, u), np.outer(v, np.ones(nu))], -1).reshape(-1, 2)
b = np.load(OUT + 'collide.npz'); him = b['way'][-1].astype(float); feet = np.load(OUT + 'feet.npz'); k = np.load(OUT + 'cardigan.npz'); under = BVHTree.FromPolygons(np.r_[him, k['P']].tolist(), np.r_[b['F'], k['F'] + len(him)].tolist())
def lies(x, y): x = np.clip(x, -.20, .20); h = [under.ray_cast((x + e, y + g, .66), (0, 0, -1), .4)[0] for e in (-.02, 0, .02) for g in (-.02, 0, .02)]; return min(max([q.z for q in h if q] + [.47]), .585) + .009
z = np.array([lies(x, y) for x, y, _ in P[:nu]]); z = np.maximum(z, np.convolve(np.pad(z, 3, 'edge'), np.ones(7) / 7, 'valid')); t = np.clip(uv[:, 1] / .40, 0, 1)[:, None]; P[:, 2:] += (np.tile(z, nv)[:, None] - P[:nu, 2].mean() - (P[:, 2:] - P[:nu, 2].mean()) * .9) * (1 - t) ** 2; o = obj('c', P, F.tolist()) # its upper edge lies in his lap already
def solid(o, rub=SET['rub'], off=.006): o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = off; o.collision.cloth_friction = rub; return o
solid(obj('him', him, b['F'].tolist())); solid(obj('feet', feet['v'], feet['F'].tolist())); solid(obj('wool', k['P'], k['F'].tolist()), off=.005)
def box(n, cx, cy, cz, w, d, t, rub=6): c = [(cx + x * w / 2, cy + y * d / 2, cz + z * t / 2) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]; q = obj(n, c, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], smooth=False); md = q.modifiers.new('b', 'BEVEL'); md.width = .02; md.segments = 3; apply(q); return solid(q, rub)
box('floor', 0, 0, -.05, 4, 4, .1, 14); box('seat', 0, -.01, .28, .60, .63, .29)
for s_ in (1, -1): box(f'arm{s_}', s_ * .352, -.05, .34, .125, .72, .58)
vg = o.vertex_groups.new(name='pin'); top = [int(i) for i in g[0]]; vg.add(top, SET['pin'], 'REPLACE'); c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = int(SET['quality']); s.mass = SET['mass']; s.tension_stiffness = SET['stiff']; s.compression_stiffness = SET['give']; s.shear_stiffness = SET['give']; s.bending_stiffness = SET['bend']; s.bending_damping = 4; s.tension_damping = s.compression_damping = 8; s.air_damping = 2; s.vertex_group_mass = 'pin'; s.effector_weights.gravity = SET['grav']
q = c.collision_settings; q.collision_quality = 3; q.distance_min = .006; q.use_self_collision = True; q.self_distance_min = .006; q.self_friction = 6; sc = bpy.context.scene; sc.frame_end = T; c.point_cache.frame_end = T
for f in range(1, T + 1):
    sc.frame_set(f)
    if time.time() - t0 > 57: print('TOO SLOW: stopped at frame', f, 'and wrote nothing', flush=True); os._exit(1)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, k = np.unique(e, axis=0, return_counts=True); deg = np.bincount(E.ravel(), minlength=len(V))[:, None]
for _ in range(3): A = np.stack([np.bincount(np.r_[E[:, 0], E[:, 1]], np.r_[V[E[:, 1], i], V[E[:, 0], i]], len(V)) for i in range(3)], 1) / deg; V = V * .5 + A * .5
V[:, 2] = np.maximum(V[:, 2], .004); np.savez_compressed(OUT + 'blanket.npz', P=V, F=F, uv=uv, n=(nv, nu)); print('blanket', V.shape, 'frames', f, 'seconds', round(time.time() - t0, 1), V.min(0).round(3), V.max(0).round(3), flush=True)
