"""One body from all the parts that stand still, without the faces no driver can see, laid out flat for the light.   art/b.sh cab/join.py   gives out/still.blend"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; from mathutils.bvhtree import BVHTree; from mathutils.geometry import tessellate_polygon; import time
bpy.ops.wm.open_mainfile(filepath=WORK + '/cab.blend'); GLASS = ('glass', 'glass2', 'window', 'silver', 'silver2')  # and the shell outside, which only shows through gaps
T0 = time.time(); down = Matrix.Rotation(-math.pi / 2, 4, 'X')
V, F, S, U, N, SH, O = [], [], [], [], [], [], []; base = 0; names = []; rest = []
for o in [o for o in bpy.data.objects if 'thing' not in o]:
    me = o.data; M = np.array(down @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)); flip = np.linalg.det(M[:3, :3]) < 0; P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    lay = me.uv_layers['UVMap'].data; uv = np.empty(len(me.loops) * 2); lay.foreach_get('uv', uv); uv = uv.reshape(-1, 2); cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3) @ M[:3, :3].T
    for p in me.polygons:
        l = list(p.loop_indices); l = l[::-1] if flip else l; F.append([base + me.loops[i].vertex_index for i in l]); U.append(uv[l]); N.append(cn[l]); S.append(o['surface']); O.append(o.name)
    V.append(P); base += len(P)
V = np.concatenate(V); print('faces', len(F), round(time.time() - T0, 1))
solidf = [i for i, s in enumerate(S) if s not in GLASS]; tree = BVHTree.FromPolygons(V.tolist(), [F[i] for i in solidf]); r = np.random.default_rng(3)
eyes = [Vector(e) for e in [(0, 0, 0), (0, .06, -.1), (.12, 0, -.05), (-.12, 0, -.05), (0, -.08, -.1), (0, 0, -.28), (.25, .02, -.02), (-.2, .02, -.25), (.10, -.12, .1), (.3, .1, -.3), (0, .12, .05), (.2, -.2, -.2)]]; keep = np.zeros(len(F), bool)
def look(P): q = P - P[0]; return Vector(np.cross(q, np.roll(q, -1, 0)).sum(0))  # where a face of any number of corners looks
def middle(P):  # a point on the face: with a hole in it the mean of the corners can lie in the hole, so take its largest triangle
    if len(P) < 5: return P.mean(0)
    return max((P[list(t)] for t in tessellate_polygon([[Vector(p) for p in P]])), key=lambda q: np.linalg.norm(np.cross(q[1] - q[0], q[2] - q[0]))).mean(0)
# a part whose back is what the eyes see is inside out: turn it round
sides = {}
for i in solidf:
    P = V[F[i]]; c = Vector(middle(P)); n = look(P); a = n.length; e = eyes[i % len(eyes)]
    for e in (eyes[0], e):
        d = c - e; q = d.length; h = tree.ray_cast(e, d / q, q + .01)
        if h[0] is None or h[3] >= q - .0015: sides.setdefault(O[i], [0, 0])[int(d.dot(n) > 0)] += a * abs(d.dot(n)) / (q * a + 1e-12)
turned = {k for k, (f_, b_) in sides.items() if b_ > f_}; print('turned round:', *sorted(turned))
for i in range(len(F)):
    if O[i] in turned: F[i] = F[i][::-1]; U[i] = U[i][::-1]; N[i] = -N[i][::-1]
for i, f in enumerate(F):
    if S[i] in GLASS or O[i].startswith('shell'): keep[i] = True; continue
    P = V[f]; c = middle(P); n = look(P); pts = [Vector(c)] + [Vector(c + (p - c) * .82) for p in P]
    for e in eyes:
        if keep[i]: break
        for p in pts:
            d = p - e
            if d.dot(n) >= 0: continue
            q = d.length; h = tree.ray_cast(e, d / q, q + .01)
            if h[0] is None or h[3] >= q - .0025: keep[i] = True; break
print('seen', keep.sum(), round(time.time() - T0, 1))
vf = {}
for i, f in enumerate(F):
    for v in f: vf.setdefault(v, []).append(i)
grown = keep.copy()
for i in np.nonzero(keep)[0]:
    for v in F[i]: grown[vf[v]] = True
big = np.array([np.linalg.norm(np.ptp(V[f], axis=0)) > .15 for f in F]); keep = keep | (grown & ~big); print('kept', keep.sum(), 'triangles', sum(len(F[i]) - 2 for i in np.nonzero(keep)[0]))
def mesh(name, idx):
    used = np.unique(np.concatenate([F[i] for i in idx])); new = np.full(len(V), -1); new[used] = np.arange(len(used)); me = bpy.data.meshes.new(name); me.from_pydata(V[used].tolist(), [], [[int(new[v]) for v in F[i]] for i in idx]); kinds = sorted({S[i] for i in idx}); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.concatenate([U[i] for i in idx]).ravel())
    for k in kinds: me.materials.append(bpy.data.materials.get(k) or bpy.data.materials.new(k))
    me.polygons.foreach_set('material_index', [kinds.index(S[i]) for i in idx]); me.shade_smooth(); me.normals_split_custom_set(np.concatenate([N[i] for i in idx]).tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
for o in list(bpy.data.objects):
    if 'thing' not in o: bpy.data.objects.remove(o)
K = np.nonzero(keep)[0]; still = mesh('still', K); mesh('rest', np.nonzero(~keep)[0])
# flat layout: more room for what is near and matters
bpy.context.view_layer.objects.active = still; still.select_set(True); lay = still.data.uv_layers.new(name='Light'); still.data.uv_layers.active = lay; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); lay = still.data.uv_layers['Light']
A = dict(crackle=2.2, dials=.12, lamp=.1, glass=.1, glass2=.1, window=.1, silver=.1, silver2=.1, rubber=.4, ply=.5, pit=.4, steel=.45, black=.7, bone=1.3, cloth=.8, vinyl=.8, paper=1.3); w = []; c = {}
for i in K: c.setdefault(O[i], []).append(V[F[i]].mean(0))
c = {k: max(.35, np.linalg.norm(np.array(v), axis=1).min()) for k, v in c.items()}
for i in K: w += [(.01 if O[i].startswith('shell') else A.get(S[i], 1)) * (.6 / c[O[i]]) ** .7] * len(F[i])
uv = np.empty(len(still.data.loops) * 2); lay.data.foreach_get('uv', uv); lay.data.foreach_set('uv', (uv.reshape(-1, 2) * np.array(w)[:, None]).ravel()); print('flat', round(time.time() - T0, 1))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0012, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.empty(len(still.data.loops) * 2); still.data.uv_layers['Light'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); ls = np.array([p.loop_start for p in still.data.polygons]); area = 0; real = {}
for p in still.data.polygons: q = uv[p.loop_indices]; a = abs(sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q)))) / 2; area += a; k = still.data.materials[p.material_index].name; e = real.setdefault(k, [0, 0]); e[0] += a; e[1] += p.area
print('filled', round(area, 3), 'mm a texel at 1024', {k: round(1000 * math.sqrt(b / max(a, 1e-9)) / 1024, 1) for k, (a, b) in real.items()}, round(time.time() - T0, 1)); bpy.ops.wm.save_as_mainfile(filepath=WORK + '/still.blend')
