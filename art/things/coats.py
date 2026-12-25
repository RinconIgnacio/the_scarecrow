"""Four coats on their hooks: sewn from a grid, hung up and left to fall. Blender does the falling, bake.py the rest.
dev/blender.sh things/coats.py -- rain|dark|jacket|long     gives out/NAME.npz: the grids of the body and the two sleeves, both sides shaded, and a picture
A coat's own room: x to its left, y up, z away from the wall, the hook at 0 0 0. Metres."""
import bpy, bmesh, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
T0 = time.time(); HERE = os.path.dirname(os.path.abspath(__file__)); what = sys.argv[sys.argv.index('--') + 1]
# neck: where the neckline sits. on: 'hanger' or 'loop'. tail: rings from the armpit to the hem (y under the neck, half width, half depth). gap: how far the front stands open, degrees, below 0 it laps over. wall: how far behind the hook. sleeve: length, radius at the shoulder and at the cuff
P = dict(
    rain=dict(on='hanger', neck=(0, -.075, .035), wide=1.0, tail=[(-.20, .228, .112), (-.36, .232, .124), (-.62, .254, .138), (-.86, .282, .150), (-1.10, .312, .166)], gap=-9, wall=-.05, sleeve=(.60, .086, .066), mass=.5, bend=1.2, grow=.02, buttons=(-.10, -.25, -.41, -.57), collar=.074),
    dark=dict(on='loop', neck=(0, -.03, .045), wide=.98, tail=[(-.20, .232, .118), (-.36, .238, .130), (-.62, .262, .146), (-.86, .300, .162), (-1.02, .322, .174)], gap=10, wall=-.05, sleeve=(.58, .088, .070), mass=.45, bend=.7, grow=.02, buttons=(), collar=.070),
    jacket=dict(on='hanger', slump=1.75, neck=(0, -.055, .045), wide=.92, tail=[(-.24, .210, .116), (-.38, .222, .126), (-.52, .222, .128), (-.61, .204, .116), (-.665, .196, .110)], gap=6, wall=-.05, sleeve=(.57, .084, .052), mass=.35, bend=.8, grow=.03, buttons=(), collar=.0),
    long=dict(on='hanger', neck=(0, -.17, .06), wide=1.14, tail=[(-.24, .258, .125), (-.45, .262, .138), (-.80, .29, .16), (-1.2, .345, .19), (-1.62, .40, .22)], gap=30, wall=-.24, sleeve=(.68, .098, .080), mass=.6, bend=2.2, grow=.035, buttons=(), collar=.105),
)[what]
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; S = bpy.context.scene; rng = np.random.default_rng(len(what))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def make(name, V, F, E=()):
    me = D.meshes.new(name); me.from_pydata([tuple(v) for v in V], [tuple(e) for e in E], [tuple(f) for f in F]); me.update(); o = D.objects.new(name, me); bpy.context.collection.objects.link(o); return o
# ---- the body: rows from the outer edge of the collar over its fold to the neckline, over the shoulders and down to the hem; columns from the front edge on +x round the back to the other
w = P['wide']; c = P['collar']
if c: top = [(-.022 - .30 * (c - .07), .083 + c, .076 + c * .86, .004), (.008, .078 + c * .55, .070 + c * .5, .002), (.030, .086, .080, 0), (.032, .079, .072, 0), (.018, .074, .067, 0), (0, .074, .068, 0)]
else: top = [(.012, .083, .076, .006), (.044, .0815, .076, .004), (.056, .078, .073, .002), (.050, .0735, .068, 0), (.028, .071, .066, 0), (0, .074, .068, 0)] # a stand-up collar, doubled
sl_ = P.get('slump', 1); rows = [(y, a, b, z) for y, a, b, z in top] + [(-.010 * sl_, .100 * w, .080, 0), (-.034 * sl_, .150 * w, .092, 0), (-.062 * sl_, .192 * w, .100, 0), (-.098 * sl_, .216 * w, .105, 0)] + [(y, a, b, 0) for y, a, b in P['tail']]
neckrow = 5; R = np.array(rows, float); wide = R[:, 1]; step = np.concatenate([[0], np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 1])))]); CELL = dict(long=.0155, jacket=.0125).get(what, .014); NU = int(2 * math.pi * .21 / CELL * (1.25 if what == 'long' else 1.12)); nv = int(step[-1] / CELL); t = np.linspace(0, step[-1], nv); t[np.argmin(abs(t - step[neckrow]))] = step[neckrow]
Q = np.stack([np.interp(t, step, k) for k in R.T], 1)
for _ in range(3): Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
neck = int(np.argmin(abs(t - step[neckrow]))); a0 = math.radians(P['gap'] / 2); ang = np.linspace(a0, 2 * math.pi - a0, NU); lap = .009 * (np.linspace(1, -1, NU)) * (P['gap'] < 0) * (abs(np.linspace(1, -1, NU)) > .9)
sq = lambda v, k=.88: np.sign(v) * np.abs(v) ** k
X = Q[:, 1:2] * sq(np.sin(ang))[None]; Z = Q[:, 3:4] + Q[:, 2:3] * sq(np.cos(ang))[None] + lap[None]; dip = np.exp(-(np.maximum(t - t[neck], 0) / .075) ** 2)[:, None]; Y = Q[:, :1] - dip * (.028 * (np.cos(ang)[None] + .4)) # the neckline is lower in front
A = np.stack([X, Y, Z], -1) + np.array(P['neck']); A += rng.normal(0, .0006, A.shape); m, n = A.shape[:2]; V = [A.reshape(-1, 3)]; quad = lambda m, n, o=0, wrap=False: [(o + i * n + j, o + i * n + (j + 1) % n, o + (i + 1) * n + (j + 1) % n, o + (i + 1) * n + j) for i in range(m - 1) for j in range(n if wrap else n - 1)]; F = quad(m, n); E = []; at = m * n
# ---- the sleeves: tubes that start on the body and are sewn to it
L, r0, r1 = P['sleeve']; ns = 30 if what != 'long' else 28; ms = int(L / CELL); sl = []; body_ = A[neck + 4:].reshape(-1, 3)
for s in (1, -1):
    a = np.array(P['neck']) + [s * .198 * w, -.135 - .05 * (sl_ - 1), 0]; d = unit(np.array([s * .16, -1, .05])); g = np.linspace(0, 2 * math.pi, ns, endpoint=False); side = unit(np.cross(d, (0, 0, 1.))); fro = np.cross(side, d); q = np.linspace(0, 1, ms); rad = np.interp(q, [0, .1, .5, 1], [r0, r0 * .98, (r0 + r1) / 2 + .004, r1]); B = a + d * (q * L)[:, None, None] + (side * np.cos(g)[:, None] * 1.0 + fro * np.sin(g)[:, None] * .86)[None] * rad[:, None, None]
    B[:, :, 1] += (.070 * np.exp(-q / .10))[:, None] * (np.cos(g) * np.sign(side[0] * s))[None] # the crown of the sleeve reaches up to the shoulder
    B[:, :, 2] += (.012 * np.sin(q * math.pi) * rng.uniform(.6, 1.4) + .020 * q ** 2)[:, None]; ring = np.array([body_[int(np.argmin(((body_ - v) ** 2).sum(1)))] for v in B[0]]); ring = (np.roll(ring, 1, 0) + 2 * ring + np.roll(ring, -1, 0)) / 4 + [s * .004, 0, 0]; k = np.clip(1 - np.arange(ms) / 7, 0, 1)[:, None, None]; k = k * k * (3 - 2 * k); B = B * (1 - k) + (ring[None] + d * (q * L)[:, None, None]) * k; sl.append(at); V.append(B.reshape(-1, 3)); F += quad(ms, ns, at, True); at += ms * ns
V = np.concatenate(V); body = V[:m * n]
from mathutils.kdtree import KDTree
tree = KDTree(len(body)); [tree.insert(v, i) for i, v in enumerate(body)]; tree.balance()
for o in sl: E += [(o + j, tree.find(V[o + j])[1]) for j in range(ns)]
colsat = lambda y: int(np.argmin(abs(A[:, 0, 1] - P['neck'][1] - y) + 9 * (np.arange(m) < neck)))
for y in P['buttons']: i = colsat(y); E += [(i * n + k, i * n + n - 7 + k) for k in range(3, 5)]
o = make('coat', V, F, E); pin = np.zeros(len(V)); grid = np.arange(m * n).reshape(m, n); mid = abs(np.linspace(-1, 1, n))
if P['on'] == 'hanger': up = (np.arange(m) >= neck - 3)[:, None] & (Y > -.090 * sl_) & (abs(Z) < .040 + .03 * (abs(X) < .09)); pin[grid[up]] = 1
else: pin[grid[((np.arange(m) >= neck - 2) & (np.arange(m) <= neck + 3))[:, None] & (mid < .17)[None]]] = 1
vg = o.vertex_groups.new(name='pin'); vg.add([int(i) for i in np.nonzero(pin)[0]], 1, 'REPLACE'); print(what, 'body', m, n, 'neck row', neck, 'sleeve', ms, ns, 'pinned', int(pin.sum()))
own = np.full(len(V), .62); own[m * n:] = 0; own[grid[:neck + 2]] = 1; vs = o.vertex_groups.new(name='own'); [vs.add([i], float(k), 'REPLACE') for i, k in enumerate(own)]; vb = o.vertex_groups.new(name='stiff'); vb.add([int(i) for i in grid[:neck + 1].ravel()] + [int(i) for i in grid[:, [0, 1, 2, -3, -2, -1]].ravel()], 1, 'REPLACE')
wall = make('wall', [(-2, -3, P['wall']), (2, -3, P['wall']), (2, 1, P['wall']), (-2, 1, P['wall'])], [(0, 1, 2, 3)]); wall.modifiers.new('c', 'COLLISION'); wall.collision.thickness_outer = .004; wall.collision.cloth_friction = 12
S.gravity = (0, -9.81, -.9); md = o.modifiers.new('c', 'CLOTH'); st = md.settings; st.quality = 4; st.mass = P['mass']; st.tension_stiffness = st.compression_stiffness = 60; st.shear_stiffness = 14; st.bending_stiffness = P['bend']; st.air_damping = 4; md.collision_settings.damping = .3; st.vertex_group_mass = 'pin'; st.use_sewing_springs = True; st.sewing_force_max = 6; REST = V.copy(); fold = int(np.argmax(Q[:neck + 1, 0])); r_ = np.linalg.norm(np.diff(Q[:fold + 1, :2], axis=0), axis=1)[::-1].cumsum(); k = 1 + .22 * r_ / .1
for i, (s_, q) in enumerate(zip(r_, k)): row = grid[fold - 1 - i]; f_ = V[grid[fold]] - P['neck']; REST[row] = np.array(P['neck']) + f_ * [q, 1, q] - [0, s_ * .97, 0] # the collar is cut as a band, not as a disc: it lies on the shoulders without a ruffle
o.shape_key_add(name='Basis'); kb = o.shape_key_add(name='rest'); kb.value = 0; [setattr(kb.data[int(i)], 'co', Vector(REST[i])) for i in grid[:fold].ravel()]; st.rest_shape_key = kb
st.shrink_min = -P['grow'] * 2.6; st.shrink_max = 0; st.vertex_group_shrink = 'own'; st.vertex_group_bending = 'stiff'; st.bending_stiffness_max = max(8, P['bend'] * 5); cs = md.collision_settings; cs.use_collision = True; cs.collision_quality = 3; cs.distance_min = .003; cs.use_self_collision = True; cs.self_distance_min = .0035; cs.self_friction = 8; md.point_cache.frame_end = 200
for f in range(1, 121):
    S.frame_set(f)
    if time.time() - T0 > 50: break
print('fell for', f, 'frames', round(time.time() - T0, 1), 's'); me = D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); N = np.array([v.co for v in me.vertices]); assert len(N) == len(V)
G = N[:m * n].reshape(m, n, 3); SL = [N[k:k + ms * ns].reshape(ms, ns, 3) for k in sl]
# ---- both sides shaded. The wall is there, the light comes from the room
tri = [t for q in F for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]; far = len(N); VV = np.concatenate([N, [(-2, -3, P['wall']), (2, -3, P['wall']), (2, 1, P['wall']), (-2, 1, P['wall'])]]); bv = BVHTree.FromPolygons(VV.tolist(), tri + [(far, far + 1, far + 2), (far, far + 2, far + 3)]); me2 = D.meshes.new('q'); me2.from_pydata(N.tolist(), [], F); me2.update(); no = np.array([v.normal for v in me2.vertices]); dirs = unit(np.random.default_rng(1).normal(size=(30, 3))); ao = np.zeros((len(N), 2))
for i, (v, q) in enumerate(zip(N, no)):
    for s in (0, 1):
        k = q * (1 - 2 * s); d = dirs * np.sign(dirs @ k)[:, None]; wt = d @ k; p = Vector(v + k * .003); hit = 0
        for e, x in zip(d, wt):
            h = bv.ray_cast(p, Vector(e), .22)[3]
            if h is not None: hit += x * (1 - (h / .22) ** .7)
        ao[i, s] = 1 - hit / wt.sum()
np.savez(f'{HERE}/out/{what}.npz', body=G, sleeves=np.array(SL), rest=A, t=t, neck=neck, ao=ao[:m * n].reshape(m, n, 2), aos=np.array([ao[k:k + ms * ns].reshape(ms, ns, 2) for k in sl]), wall=P['wall']); print('reach', N.min(0).round(3), N.max(0).round(3), 'shade', ao.mean(0).round(2), round(time.time() - T0, 1), 's')
# ---- a look
for q in me.polygons: q.use_smooth = True
o.modifiers.clear(); o.data = me; wall.hide_render = False; s = S; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = 1000; s.render.resolution_y = 1000; c = D.objects.new('c', D.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c; c.data.lens = 60; mid_ = (N.min(0) + N.max(0)) / 2; h = (N.max(0) - N.min(0))[1]; e = mid_ + unit(np.array([.55, .12, 1.])) * h * 2.0; c.location = e; z = unit(e - mid_); x = unit(np.cross((0, 1, 0), z)); c.matrix_world = Matrix([[*r, 0] for r in np.stack([x, np.cross(z, x), z], 1).tolist()] + [[0, 0, 0, 1]]); c.location = e; s.display.shading.light = 'STUDIO'; s.display.shading.show_cavity = True; s.display.shading.show_shadows = True; s.render.filepath = f'{HERE}/out/{what}.png'; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
