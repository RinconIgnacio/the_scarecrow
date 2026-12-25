"""Step 3. Free the coat from the legs, cut a mouth that opens, plant real teeth, lay out the texture space.   ./b.sh skin3_build.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, numpy as np, math, random
from mathutils.bvhtree import BVHTree
reset(); rnd = random.Random(4)
P = np.fromfile(OUT + '/low.pos', '<f4').reshape(-1, 3); T = np.fromfile(OUT + '/low.tri', '<u4').reshape(-1, 3)

PART = np.fromfile(OUT + '/low.part', 'B')
me = bpy.data.meshes.new('Him'); me.from_pydata(P.tolist(), [], T.tolist()); o = bpy.data.objects.new('Him', me); bpy.context.collection.objects.link(o)
b = bmesh.new(); b.from_mesh(me); part = b.verts.layers.int.new('part'); low = b.verts.layers.int.new('low'); bag = b.verts.layers.float.new('bag'); shade = b.loops.layers.float_color.new('Col'); LEGV, COAT = 1, 2; part = b.verts.layers.int['part']; low = b.verts.layers.int['low']
for v in b.verts: v[part] = int(PART[v.index])
cut = [f for f in b.faces if len({v[part] for v in f.verts} & {LEGV, COAT}) == 2 and max(v.co.z for v in f.verts) < .985]
bmesh.ops.delete(b, geom=cut, context='FACES')
for _ in range(20): # holes that touch at a corner: widen until every hole is a plain ring
    bad = [v for v in b.verts if sum(e.is_boundary for e in v.link_edges) > 2 or not v.link_faces]
    if not bad: break
    bmesh.ops.delete(b, geom=bad, context='VERTS')
n = len(b.faces); r = bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(b, faces=r['faces']); print('legs freed: cut', len(cut), 'filled', len(r['faces']), 'open edges', sum(e.is_boundary for e in b.edges))
# Crumbs left by the cut
b.verts.ensure_lookup_table(); seen = set(); drop = []
for v in b.verts:
    if v in seen: continue
    st = [v]; seen.add(v); c = []
    while st:
        x = st.pop(); c.append(x)
        for e in x.link_edges:
            w = e.other_vert(x)
            if w not in seen: seen.add(w); st.append(w)
    if len(c) < 60: drop += c
    else: print('piece', len(c), [round(min(q.co[i] for q in c), 2) for i in range(3)], [round(max(q.co[i] for q in c), 2) for i in range(3)])
bmesh.ops.delete(b, geom=drop, context='VERTS')

# The mouth: the line where the painted teeth meet.
bow = lambda x: .0055 * (x / .041) ** 2; LINE = 1.9717
lips = [f for f in b.faces if f.calc_center_median().y < -.112 and abs(f.calc_center_median().x) < .052 and 1.945 < f.calc_center_median().z < 1.995 and f.normal.y < .2]
bmesh.ops.subdivide_edges(b, edges=list({e for f in lips for e in f.edges if e.calc_length() > .004}), cuts=1, use_grid_fill=False); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
near = [v for v in b.verts if v.co.y < -.112 and abs(v.co.x) < .054 and 1.94 < v.co.z < 2.0]
for v in near: v.co.z += bow(v.co.x)
fs = {f for v in near for f in v.link_faces if all(w in set(near) for w in f.verts)} if False else {f for v in near for f in v.link_faces}; g = list(fs) + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts})
ns = set(near); g = [x for x in g if (isinstance(x, bmesh.types.BMVert) and x in ns) or (not isinstance(x, bmesh.types.BMVert) and all(v in ns for v in x.verts))]
res = bmesh.ops.bisect_plane(b, geom=g, dist=1e-5, plane_co=(0, 0, LINE), plane_no=(0, 0, 1)); on = {v for v in b.verts if v.co.y < -.112 and abs(v.co.x) < .056 and abs(v.co.z - LINE) < 3e-5}; line = [e for e in b.edges if e.verts[0] in on and e.verts[1] in on]; lv = on
for v in set(near) | lv: v.co.z -= bow(v.co.x)
line = [e for e in line if max(abs(v.co.x + .002) for v in e.verts) < .0405 and all(v.co.y < -.118 for v in e.verts)]
bmesh.ops.split_edges(b, edges=line); print('lip joins left', sum(1 for v in {v for e in line if e.is_valid for v in e.verts} if len({(f.calc_center_median().z > v.co.z) for f in v.link_faces}) == 2)); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
rim = [v for v in b.verts if any(e.is_boundary for e in v.link_edges) and v.co.y < -.11 and 1.95 < v.co.z < 1.99]; key = lambda v: (round(v.co.x, 5), round(v.co.y, 5)); pairs = {}
for v in rim: pairs.setdefault(key(v), []).append(v)
for v in b.verts: # which lip a point on the cut belongs to
    if v.co.y < -.112 and abs(v.co.x) < .056 and abs(v.co.z + bow(v.co.x) - LINE) < 5e-5 and v.link_faces: v[low] = int(sum(f.calc_center_median().z for f in v.link_faces) / len(v.link_faces) < v.co.z)
cols = []
for k in sorted(pairs):
    q = pairs[k]
    if len(q) == 1: cols.append((q[0], q[0])); continue
    q.sort(key=lambda v: -sum(f.calc_center_median().z for f in v.link_faces) / len(v.link_faces)); cols.append((q[0], q[-1]))
print('mouth', len(cols), 'columns from', round(cols[0][0].co.x, 4), 'to', round(cols[-1][0].co.x, 4))
# Behind the lips: roof, throat, floor. One bag, shut flat until the jaw drops.
mats = [bpy.data.materials.new(n) for n in ('skin', 'cloth', 'mouth')]
for m in mats: me.materials.append(m)
rows = []; x0, x1 = cols[0][0].co.x, cols[-1][0].co.x
prof = [(.12, .004, 0), (.45, .011, 0), (.8, .010, 0), (1, .0, .5), (.8, -.009, 1), (.45, -.011, 1), (.12, -.004, 1)]
for u, l in cols:
    t = (u.co.x - x0) / (x1 - x0) * 2 - 1; w = math.sqrt(max(0, 1 - t * t)); col = [u]; mid = (u.co + l.co) / 2
    for dy, dz, j in prof:
        v = b.verts.new((mid.x * (1 - .25 * dy), mid.y + .004 + .062 * dy * w, mid.z + dz * w)); v[bag] = 1 + j; col.append(v)
    col.append(l); rows.append(col)
for i in range(len(rows) - 1):
    for j in range(len(prof) + 1):
        q = []; [q.append(v) for v in (rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]) if v not in q]
        if len(q) > 2:
            try: f = b.faces.new(q); f.material_index = 2
            except ValueError: pass
# Needle teeth, planted in the gums and crossing over the line.
tree = BVHTree.FromBMesh(b); white = Vector((1, 1, 1, 1))
for f in b.faces:
    for q in f.loops: q[shade] = (.12, .018, .014, 1) if f.material_index == 2 else white
def tooth(at, down, out, length, r, lower):
    rings = []; bend = rnd.uniform(-.0012, .0012)
    for j in range(5):
        t = j / 4; c = at + down * length * t + out * (.0022 * math.sin(t * 2.2)) + Vector((bend * t * t, 0, 0)); rr = r * (1 - t) ** .75
        if j == 4: rings.append([b.verts.new(c)]); break
        rings.append([b.verts.new(c + Vector((math.cos(a) * rr, 0, 0)) + down.cross(Vector((1, 0, 0))).normalized() * math.sin(a) * rr) for a in [i / 6 * math.tau for i in range(6)]])
    for ring in rings:
        for v in ring: v[bag] = 5 if lower else 4
    c = [(.10, .055, .035, 1), (.34, .24, .14, 1), (.55, .46, .31, 1), (.62, .55, .42, 1), (.70, .65, .54, 1)]
    for j in range(4):
        for i in range(6):
            q = [rings[j][i], rings[j][(i + 1) % 6]] + ([rings[4][0]] if j == 3 else [rings[j + 1][(i + 1) % 6], rings[j + 1][i]]); f = b.faces.new(q); f.material_index = 2; f.smooth = True
            for lp, v in zip(f.loops, q): lp[shade] = c[next(k for k, rg in enumerate(rings) if v in rg)]
for lower, n, z in ((0, 17, 1.9795), (1, 18, 1.9618)):
    for i in range(n):
        x = (i + .5) / n * .073 - .0385 + rnd.uniform(-.0006, .0006); side = abs(x + .002) / .037; hit = tree.ray_cast(Vector((x, -.3, z - bow(x))), Vector((0, 1, 0)))[0]
        if not hit: continue
        L = (rnd.uniform(.0125, .0165) if lower else rnd.uniform(.0135, .0185)) * (1 - .45 * side ** 3); d = Vector((rnd.uniform(-.05, .05) - .12 * x / .037, .16 if not lower else -.28, 1 if lower else -1)).normalized()
        tooth(hit + Vector((0, .0003, 0)), d, Vector((0, -1, 0)), L, .0019, lower)
# A tongue nobody wants to see.
pts = [(0, -.055, 1.962), (0, -.075, 1.9645), (0, -.095, 1.9645), (0, -.112, 1.963), (0, -.124, 1.962)]; wid = [.017, .018, .0165, .012, .004]; prev = None
for j, (p, w) in enumerate(zip(pts, wid)):
    ring = [b.verts.new((p[0] + math.cos(a) * w, p[1], p[2] + math.sin(a) * .0042 - (.002 if abs(math.cos(a)) < .3 and math.sin(a) > 0 else 0))) for a in [i / 10 * math.tau for i in range(10)]]
    for v in ring: v[bag] = 6 + j / 4
    if prev:
        for i in range(10): f = b.faces.new((prev[i], prev[(i + 1) % 10], ring[(i + 1) % 10], ring[i])); f.material_index = 2; f.smooth = True; [lp.__setitem__(shade, (.23, .035, .04, 1)) for lp in f.loops]
    prev = ring
b.faces.new(prev); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
new = [f for f in b.faces if f.material_index == 2]; bmesh.ops.recalc_face_normals(b, faces=[f for f in new if any(v[bag] >= 4 for v in f.verts)])
for f in new: # the bag shows its inside
    if all(v[bag] < 4 for v in f.verts) and f.normal.dot(Vector((0, -.09, 1.967)) - f.calc_center_median()) < 0: f.normal_flip()
# Skin gets its own texture: head, neck, hands, feet. Everything else is cloth.
for f in b.faces:
    f.smooth = True
    if f.material_index == 2: continue
    c = f.calc_center_median(); a = abs(c.x); head = (a < .125 and c.z > 1.87 and c.y < .09 and c.z < 2.105) ; hand = a > .43 and c.z < 1.215 and c.y < .02 and not (a < .505 and c.y > -.03); foot = c.z < .145
    f.material_index = 0 if head or hand or foot else 1
b.normal_update(); b.to_mesh(me); b.free(); print('built', len(me.vertices), 'verts', len(me.polygons), 'tris', np.bincount([p.material_index for p in me.polygons]))
print('repaired', me.validate())
# Texture space: big smooth charts instead of confetti, and the face gets the most.
SMOOTH = float(os.environ.get('SMOOTH', 2.2)); N = len(me.polygons); no = np.empty(N * 3, 'f'); me.polygons.foreach_get('normal', no); no = no.reshape(-1, 3); ce = np.empty(N * 3, 'f'); me.polygons.foreach_get('center', ce); ce = ce.reshape(-1, 3); ar = np.empty(N, 'f'); me.polygons.foreach_get('area', ar); mi = np.empty(N, 'i'); me.polygons.foreach_get('material_index', mi)
ek = np.empty(len(me.loops), 'i'); me.loops.foreach_get('edge_index', ek); lf = np.repeat(np.arange(N), 3); od = np.argsort(ek, kind='stable'); e, f = ek[od], lf[od]; same = e[1:] == e[:-1]; A, B, E = f[:-1][same], f[1:][same], e[1:][same]; ev = np.empty(len(me.edges) * 2, 'i'); me.edges.foreach_get('vertices', ev); vc = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', vc); vc = vc.reshape(-1, 3); ev = ev.reshape(-1, 2); el = np.linalg.norm(vc[ev[:, 0]] - vc[ev[:, 1]], axis=1)
ok = mi[A] == mi[B]; A, B, E = A[ok], B[ok], E[ok]; W = el[E]
D = np.array([(0, -1, 0), (0, 1, 0), (1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (.7, -.7, 0), (-.7, -.7, 0), (.7, .7, 0), (-.7, .7, 0)]); x, y, z = ce.T; head = (mi == 0) & (z > 1.8); fit = no @ D.T; fit0 = fit.copy(); fit[:, 6:] *= .97; fit[head, 0] += np.where(y[head] < -.04, np.where(fit0[head, 0] > .12, .5, -1), 0); fit[head, 6:] -= 1; fit[(mi == 1) & (y > .165) & (z > 1.2)][:, 2:] -= .5
lab = fit.argmax(1); per = np.bincount(A, W, N) + np.bincount(B, W, N) + 1e-9
for i in range(70):
    v = np.zeros((N, len(D))); np.add.at(v, (A, lab[B]), W); np.add.at(v, (B, lab[A]), W); lab = (fit + SMOOTH * v / per[:, None]).argmax(1)
def charts():
    c = np.arange(N); k = lab[A] == lab[B]; a, b = A[k], B[k]
    while True:
        m = np.minimum(c[a], c[b]); n = c.copy(); np.minimum.at(n, a, m); np.minimum.at(n, b, m); n = n[n]
        if (n == c).all(): return np.unique(c, return_inverse=True)[1]
        c = n
for i in range(12): # crumbs join the neighbour they touch most
    c = charts(); size = np.bincount(c, ar); cnt = np.bincount(c); small = (size < .0018) | (cnt < 60); small &= True
    if not small.any(): break
    k = c[A] != c[B]; key = np.concatenate([c[A][k] * len(D) + lab[B][k], c[B][k] * len(D) + lab[A][k]]); w = np.bincount(key, np.concatenate([W[k], W[k]]), len(size) * len(D)).reshape(-1, len(D)); face = np.zeros((len(size), len(D))); np.add.at(face, c, fit0 * ar[:, None]); w = np.where(face / np.maximum(size, 1e-12)[:, None] > .03, w, 0); best = w.argmax(1); go = small & (w.max(1) > 0); lab = np.where(go[c], best[c], lab)
c = charts(); print('charts', [int(len(np.unique(c[mi == k]))) for k in (0, 1, 2)])
seam = np.zeros(len(me.edges), bool); seam[E[c[A] != c[B]]] = 1; me.edges.foreach_set('use_seam', seam); me.uv_layers.new(name='UVMap')
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.context.scene.tool_settings.use_uv_select_sync = True
# Each chart is a flat photograph of its patch, taken straight on.
n = c.max() + 1; axis = np.zeros((n, 3)); np.add.at(axis, c, no * ar[:, None]); axis /= np.linalg.norm(axis, axis=1, keepdims=True) + 1e-9; big = np.zeros(n); big[c[head & (lab == 0)]] = 1; axis[(big > 0) | (np.linalg.norm(axis, axis=1) < .5)] = (0, -1, 0)
up = np.where(abs(axis[:, 2:3]) < .9, [[0, 0, 1.]], [[0, 1., 0]]); U = np.cross(up, axis); U /= np.linalg.norm(U, axis=1, keepdims=True); X = np.cross(axis, U); lv = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', lv); q = vc[lv].reshape(-1, 3, 3); uv = np.stack([np.einsum('nij,nj->ni', q, U[c]), np.einsum('nij,nj->ni', q, X[c])], -1)
print('faces seen edge-on or from behind', int(((no * axis[c]).sum(1) < .1).sum()))
hand = (mi == 0) & (z < 1.3) & (z > .5); inner = (mi == 1) & (z < 1.45) & (abs(x) < .45) & ((no[:, 0] * x + no[:, 1] * (y - .02)) < 0); wing = (mi == 1) & (y > .165) & (z > 1.2) & (abs(x) > .12); hat = (mi == 1) & (z > 2.02) & (abs(x) < .3)
want = np.where(mi == 0, np.where(head, np.where((lab == 0) & (y < .0), 3.0, 1.15), np.where(hand, 1.25, .7)), np.where(inner, .5, np.where(wing, .85, np.where(hat, 1.35, np.where((z < 1.0) & (y > -.1) & (y < .12) & (abs(x) < .3), .7, 1.0)))))
g = np.sqrt(np.bincount(c, ar * want ** 2, n) / np.maximum(np.bincount(c, ar, n), 1e-12)); uv = uv * g[c][:, None, None]
# spread them out so no two start on top of each other
lo = np.full((n, 2), 1e9); hi = -lo; [np.minimum.at(lo, c, uv[:, j]) for j in range(3)]; [np.maximum.at(hi, c, uv[:, j]) for j in range(3)]; w = hi[:, 0] - lo[:, 0]; at = np.concatenate([[0], np.cumsum(w + .01)[:-1]]); uv += (np.c_[at, np.zeros(n)] - lo)[c][:, None]
me.uv_layers[0].data.foreach_set('uv', uv.astype('f').ravel())
bpy.ops.object.mode_set(mode='EDIT')
for k in (0, 1, 2):
    bpy.ops.mesh.select_all(action='DESELECT'); o.active_material_index = k; bpy.ops.object.material_slot_select(); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0022 if k == 0 else .0012, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT'); me.uv_layers[0].data.foreach_get('uv', uv2 := np.empty(len(me.loops) * 2, 'f')); q = uv2.reshape(-1, 3, 2); ua = abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])) / 2
f = head & (lab == 0) & (y < -.05); print('filled', [round(float(ua[mi == k].sum()), 3) for k in (0, 1)], 'face mm per pixel', round(float(np.sqrt(ar[f].sum() / ua[f].sum())) / 2048 * 1000, 3), 'coat', round(float(np.sqrt(ar[mi == 1].sum() / ua[mi == 1].sum())) / 4096 * 1000, 3))
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/him-mesh.blend')
n = len(me.vertices); g = lambda k, t: (lambda a: (me.attributes[k].data.foreach_get('value', a), a)[1])(np.empty(n, t)); cl = np.zeros(n, bool); tr = lv.reshape(-1, 3); cl[tr[mi == 1].ravel()] = 1
np.savez(OUT + '/him-mesh.npz', co=vc, tri=tr, part=g('part', 'i'), low=g('low', 'i'), bag=g('bag', 'f'), cloth=cl)
