"""The mill's van with its back open. Its old closed skin (out/van.glb, from van.mjs) is cut along the doors, everything behind and around them is new.   art/b.sh cargo/build.py
Metres, y up, nose to +z, its own left (the driver's side) is +x. Writes out/van.bin and out/van.json for pack.mjs"""
import sys, os; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A + '/../cab')
from shape import *; import time
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
WORK = A + '/out'; T0 = time.time(); g = random.Random(5); reset()
KIND = ['skin', 'paint', 'steel', 'ply', 'black', 'wood', 'parcel', 'paper', 'thread', 'rust', 'oilskin', 'amber', 'red', 'head', 'bulb', 'tyre', 'tread', 'pit', 'gap']  # src/cargo.js counts them the same way
GROUPS = {}; seen = set(); Z0_ = .60
def take(name):
    """Whatever was built since the last call belongs to this part."""
    new = [o for o in bpy.data.objects if o.name not in seen]; GROUPS.setdefault(name, []).extend(new); seen.update(o.name for o in new); return new

# ---- the old skin
bpy.ops.import_scene.gltf(filepath=WORK + '/van.glb'); o = next(o for o in bpy.data.objects if o.type == 'MESH'); bm = bmesh.new(); bm.from_mesh(o.data)
for v in bm.verts: w = o.matrix_world @ v.co; v.co = (w.x, w.z, -w.y)
for q in list(bpy.data.objects): bpy.data.objects.remove(q)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
old = BVHTree.FromBMesh(bm); ray = lambda p, d: old.ray_cast(Vector(p), Vector(d))[0]
def back(x, y):  # the rear wall, as if no belt and no handle were on it
    x = abs(x)
    if 1.085 < y < 1.185: a, b = back(x, 1.08), back(x, 1.19); return a + (b - a) * (y - 1.085) / .10
    h = ray((max(x, .20), y, -4), (0, 0, 1)); return h.z if h is not None else -2.05
def top(x, z): h = ray((x, 4, z), (0, -1, 0)); return h.y if h is not None else 2.0
def side(y, z):  # the left wall
    if 1.085 < y < 1.185: a, b = side(1.08, z), side(1.19, z); return a + (b - a) * (y - 1.085) / .10
    h = ray((3, y, z), (-1, 0, 0)); return h.x if h is not None else .9
KZ = [(.35, -2.285), (.52, -2.297), (.90, -2.308), (1.05, -2.316), (1.20, -2.308), (1.275, -2.297), (1.35, -2.259), (1.425, -2.217), (1.65, -2.170), (1.95, -2.107), (2.05, -2.082)]
prof = lambda y: float(np.interp(y, [a for a, _ in KZ], [b for _, b in KZ]))  # the same, flat from left to right

def smooth_poly(P, R, step=.07):
    """Corners rounded, long sides in steps."""
    P = [np.array(p, float) for p in P]; o = []; n = len(P)
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; r = R[i] if hasattr(R, '__len__') else R
        if r: u, w = unit(a - b) * r, unit(c - b) * r; o += [(1 - t) ** 2 * (b + u) + 2 * t * (1 - t) * b + t * t * (b + w) for t in np.linspace(0, 1, 5)]
        else: o.append(b)
    q = []
    for i, a in enumerate(o):
        b = o[(i + 1) % len(o)]; k = max(1, int(np.linalg.norm(b - a) / step)); q += [a + (b - a) * j / k for j in range(k)]
    return np.array(q)
def inside(p, poly):
    x, y = p; c = False; n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i], poly[i - 1]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c
def cut(bm, poly, ok, ax):
    """Splits the faces that pass ok() along a line drawn on them. ax: the two axes it is drawn in."""
    n = len(poly); k = 3 - ax[0] - ax[1]
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]; lo, hi = np.minimum(a, b) - 1e-4, np.maximum(a, b) + 1e-4; F = []
        for f in bm.faces:
            if not ok(f): continue
            c = [(v.co[ax[0]], v.co[ax[1]]) for v in f.verts]
            if min(q[0] for q in c) < hi[0] and max(q[0] for q in c) > lo[0] and min(q[1] for q in c) < hi[1] and max(q[1] for q in c) > lo[1]: F.append(f)
        if not F: continue
        co, no = [0, 0, 0], [0, 0, 0]; co[ax[0]], co[ax[1]] = a; no[ax[0]], no[ax[1]] = b[1] - a[1], a[0] - b[0]
        E = {e for f in F for e in f.edges}; V = {v for f in F for v in f.verts}; bmesh.ops.bisect_plane(bm, geom=[*V, *E, *F], dist=2e-5, plane_co=co, plane_no=no)
mid = lambda f, ax: (lambda c: (c[ax[0]], c[ax[1]]))(f.calc_center_median())

def flank(s, y, z):  # a front door as if its handle had never been melted into it
    a, b = (ray((3 * s, y, q), (-s, 0, 0)).x for q in (.62, 1.02)); return a + (b - a) * (z - .62) / .40
for v in bm.verts:
    if .66 < v.co.z < .97 and 1.235 < v.co.y < 1.335 and abs(v.co.x) > .9: v.co.x = flank(math.copysign(1, v.co.x), v.co.y, v.co.z)
bm.normal_update(); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv.active; plain = {}  # its pixels are black: these faces take the colour of the clean sheet beside them
for s in (1, -1): l = bm.faces[old.ray_cast(Vector((3 * s, 1.36, .60)), Vector((-s, 0, 0)))[2]].loops; plain[s] = sum((q[uv].uv for q in l), Vector((0, 0))) / len(l)
for f in bm.faces:
    c = f.calc_center_median()
    if .66 < c.z < .97 and 1.235 < c.y < 1.335 and abs(c.x) > .9:
        for l in f.loops: l[uv].uv = plain[1 if c.x > 0 else -1]
        if f.normal.x * c.x < 0: f.normal_flip()
bm.normal_update(); old = BVHTree.FromBMesh(bm)

# a kernel as wide as a hand over the old skin: big sheets become smooth sheets again, edges stay
KD_N = []; KD_P = []
for f in bm.faces:
    a, b, c = (v.co for v in f.verts); k = max(1, int(f.calc_area() / .0005)); r = random.Random(f.index)
    for _ in range(min(k, 400)): u, w = r.random(), r.random(); (u, w) = (1 - u, 1 - w) if u + w > 1 else (u, w); KD_P.append(a + (b - a) * u + (c - a) * w); KD_N.append(f.normal.copy())
kd = KDTree(len(KD_P)); [kd.insert(p, i) for i, p in enumerate(KD_P)]; kd.balance(); LONG, TALL = Vector((1 / .04, 1 / .028, 1 / .16)), Vector((1 / .05, 1 / .10, 1 / .05)); far, high = KDTree(len(KD_P)), KDTree(len(KD_P)); [(far.insert(p * LONG, i), high.insert(p * TALL, i)) for i, p in enumerate(KD_P)]; far.balance(); high.balance(); print('samples', len(KD_P), round(time.time() - T0, 1))
def calm(p, n):
    s = Vector()
    for q, i, d in kd.find_range(p, .075):
        k = KD_N[i].dot(n)
        if k > .60: s += KD_N[i] * (math.exp(-d * d / .0022) * min(1, (k - .60) / .25))
    m = (s.normalized() * .82 + n * .18).normalized() if s.length > 1e-6 else n; ramp = lambda x, a, b: min(1, max(0, (x - a) / (b - a)))
    # the flanks are pressed along the van: a crease, the strip and the gutter keep one normal from end to end, whatever the triangles do. Not round the corners and not round the glass of the doors
    k = (abs(p.x) > .7 and abs(n.x) > .3) * ramp(p.z, -2.02, -1.80) * ramp(p.z, 1.72, 1.50) * ramp(p.y, .80, .90) * (1 - ramp(p.y, 1.39, 1.42) * ramp(p.y, 1.96, 1.93) * ramp(p.z, .64, .69))
    c = (abs(n.y) < .75) * ramp(abs(p.x), .60, .68) * ramp(p.z, -1.80, -1.95) * ramp(p.y, .60, .70) * ramp(p.y, 1.96, 1.92)  # and the two rear corners are round from top to bottom
    for w, tree, S in ((k, far, LONG), (c, high, TALL)):
        if w:
            s = Vector()
            for q, i, d in tree.find_range(p * S, 2.2): s += KD_N[i] * (math.exp(-d * d) * ramp(KD_N[i].dot(n), .15, .5))
            if s.length > 1e-6: m = m.lerp(s.normalized(), w).normalized()
    return m

OPEN = lambda e: smooth_poly([(-.815 - e, .600 - e), (.815 + e, .600 - e), (.815 + e, 1.135), (.674 + e, 1.944 + e), (-.674 - e, 1.944 + e), (-.815 - e, 1.135)], [.03, .03, 0, .07, .07, 0])
LEAF = smooth_poly([(.004, .604), (.811, .604), (.811, 1.135), (.671, 1.940), (.004, 1.940)], [0, .03, 0, .07, .012])
WIN = np.array([(x + .355, y + 1.655) for x, y in rounded(.40, .30, .045, 5)])
SIDE = smooth_poly([(.672, .50), (.955, .50), (1.02, .66), (1.13, .80), (1.28, .885), (1.655, .895), (1.632, 1.40), (1.345, 1.935), (.672, 1.945)], [.03, .02, 0, 0, .03, .03, 0, .06, .03])
rear_ = lambda f: f.calc_center_median().z < -1.9 and f.normal.z < -.25 and f.calc_center_median().y > .515
left_ = lambda f: f.calc_center_median().x > .5 and f.normal.x > .25 and .6 < f.calc_center_median().z < 1.8
for v in bm.verts:  # the lump that was its handle
    if abs(v.co.x) < .17 and 1.19 < v.co.y < 1.37 and v.co.z < -2.1: v.co.z = prof(v.co.y)
GLASS = lambda x, y: 1.763 - .63 * (y - 1.6) - .185 * x * x - .13 * x ** 6; NOSE = lambda x: float(np.interp(abs(x), [0, .5, .6, .7, .8, .9, .95, 1.0], [2.292, 2.268, 2.25, 2.225, 2.187, 2.09, 1.935, 1.75])); GRILLE = np.array([(x - .02, y + .792) for x, y in rounded(1.12, .385, .10, 5)]); HEADS = ((-.735, .925), (.688, .925))
for v in bm.verts:  # the windscreen had its wipers melted into it
    if v.co.z > 1.3 and 1.425 < v.co.y < 1.955 and abs(v.co.x + .012) < .875 - .175 * (v.co.y - 1.445): v.co.z = min(v.co.z, GLASS(v.co.x, v.co.y))
dead = []
cut(bm, GRILLE, lambda f: f.calc_center_median().z > 2.1, (0, 1)); F = [f for f in bm.faces if f.calc_center_median().z > 1.80 and min(v.co.y for v in f.verts) < .535 < max(v.co.y for v in f.verts)]; bmesh.ops.bisect_plane(bm, geom=[*{v for f in F for v in f.verts}, *{e for f in F for e in f.edges}, *F], dist=2e-5, plane_co=(0, .535, 0), plane_no=(0, 1, 0))
for f in bm.faces:  # its fused wheels, its bumpers and its grille are made anew
    c = f.calc_center_median(); r = min(math.hypot(c.y - .335, c.z - 1.41), math.hypot(c.y - .335, c.z + 1.36))
    if abs(c.x) > .60 and r < (.44 if c.y < .355 else .355) and abs(c.x) < .97 or c.y < .52 and c.z < -2.20 and f.normal.z < .4 or abs(c.x) > 1.004 and c.y > 1.4 or c.y < .535 and c.z > 1.87 or c.y < .66 and abs(c.x) < .925 and c.z > NOSE(c.x) + .012 or c.z > 2.05 and inside((c.x, c.y), GRILLE) or c.z > 2.1 and min(math.hypot(c.x - x, c.y - y) for x, y in HEADS) < .105: dead.append(f)
bmesh.ops.delete(bm, geom=dead, context='FACES')
for f, ax, p in ((rear_, (0, 1), OPEN(.004)), (rear_, (0, 1), LEAF), (rear_, (0, 1), LEAF * [-1, 1]), (rear_, (0, 1), WIN), (rear_, (0, 1), WIN * [-1, 1]), (left_, (2, 1), SIDE)): cut(bm, p, f, ax)
bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); uv = bm.loops.layers.uv.active; HOLE = OPEN(.004); SKIN = {k: ([], [], []) for k in ('body', 'rear0', 'rear1', 'drive')}; memo = {}
for f in bm.faces:
    if f.calc_area() < 1e-9: continue
    to = 'body'; m = f.calc_center_median()
    if -2.15 < m.z < Z0_ and .56 < m.y < 1.95 and abs(m.x) < float(np.interp(m.y, [1.36, 1.95], [.905, .782])) - .012 and abs(m.x) > .5 and abs(f.normal.y) < .9 and m.z > prof(m.y) + .10 and not (abs(m.x) > .7 and f.normal.x * m.x > .3): continue  # a splinter of it would stand in the room; what looks outwards is the van's own round corner
    if rear_(f):
        p = mid(f, (0, 1)); q = (abs(p[0]), p[1])
        if inside(q, LEAF):
            if inside(q, WIN): continue
            to = 'rear0' if p[0] > 0 else 'rear1'
        elif inside(p, HOLE): continue
    elif left_(f) and inside(mid(f, (2, 1)), SIDE): to = 'drive'
    P, N, U = SKIN[to]
    for l in f.loops:
        k = (l.vert.index, tuple(int(v * 9) for v in f.normal)); n = memo.get(k)
        if n is None: n = memo[k] = calm(l.vert.co, f.normal)
        P.append(tuple(l.vert.co)); N.append(tuple(n)); U.append(tuple(l[uv].uv))
print('skin', {k: len(v[0]) // 3 for k, v in SKIN.items()}, round(time.time() - T0, 1))

# ---- helpers in the van's space
lathe_ = lathe
def lathe(name, surface, prof, at, F, k=24, sharp=40): return lathe_(name, surface, prof, at, F, k, sharp, prof[-1][1] > prof[0][1])  # whichever way it was drawn, its outside is outside
def strip(name, surface, rings, flip=False, sharp=40, closed=True): return grid(name, surface, np.stack([np.asarray(r, float) for r in rings], 1), closed, False, flip=flip, sharp=sharp)
def sheet(name, surface, poly, holes, depth, step=.10, flip=False):
    """A flat outline with holes in x and y, laid at depth(x, y)."""
    b = bmesh.new(); E = []
    for l in (poly, *holes): v = [b.verts.new((x, y, 0)) for x, y in l]; E += [b.edges.new((v[i], v[(i + 1) % len(v)])) for i in range(len(v))]
    bmesh.ops.triangle_fill(b, use_beauty=True, use_dissolve=False, edges=E); lo, hi = np.min(poly, 0), np.max(poly, 0)
    for ax in (0, 1):
        for t in np.arange(math.ceil(lo[ax] / step) * step, hi[ax], step): bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], dist=1e-4, plane_co=(t, 0, 0) if ax == 0 else (0, t, 0), plane_no=(1, 0, 0) if ax == 0 else (0, 1, 0))
    for f in b.faces:
        if (f.normal.z > 0) == flip: f.normal_flip()
    for v in b.verts: v.co = depth(v.co.x, v.co.y)
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35)); return put(name, me, surface)
def disc_uv(o, at, F, r):  # a lens: its middle is 0 0, its rim 1
    F = np.asarray(F); lay = o.data.uv_layers['UVMap'].data; r = np.broadcast_to(r, 2)
    for l in o.data.loops: d = (np.array(o.data.vertices[l.vertex_index].co) - at) @ F; lay[l.index].uv = d[0] / r[0], d[1] / r[1]
def screws(P, n, r=.006): [lathe('screw', 'steel', [(r, 0), (0, r * .6)], p, frame(n, (0, 1, .01)), 6) for p in P]

# ---- the two rear doors
THICK = .044; HINGE = (.836, -2.352); wall = lambda y: prof(y) + THICK
for i, s in ((0, 1), (1, -1)):
    L = LEAF * [s, 1]; Wn = WIN * [s, 1]; w3 = lambda P, d=0: [(x, y, back(x, y) + d) for x, y in P]; fl = s < 0
    strip('edge', 'gap', [w3(L), [(x, y, max(back(x, y) + .012, wall(y))) for x, y in L]], flip=not fl); sheet('inner', 'paint', L, [Wn], lambda x, y: (x, y, max(back(x, y) + .012, wall(y))), .11)
    # the small window: one thick rubber round a pane
    Wc = np.array([(x * s, y) for x, y in rounded(.404, .304, .047, 5)]) + [.355 * s, 1.655]; sweep('gum', 'black', [(x, y, prof(y) + .020) for x, y in Wc], [(-.012, -.032), (.010, -.036), (.017, -.024), (.004, -.012), (.004, .014), (.017, .028), (.010, .038), (-.012, .034)], (0, -.21, .98), closed=True, flip=True, sharp=50)
    rib = lambda P, w=.028, h=.013, k='paint': sweep('rib', k, P, [(-w, -.001), (-w * .72, h), (w * .72, h), (w, -.001)], (0, 0, 1), closed_profile=False, flip=False, sharp=30)
    for x in (.050, .752): ys = np.linspace(.64, 1.12 if x > .7 else 1.90, 5 if x > .7 else 14); rib([(s * x, y, wall(y)) for y in ys])
    ys = np.linspace(1.12, 1.90, 9); rib([(s * float(np.interp(y, [1.12, 1.90], [.752, .625])), y, wall(y)) for y in ys])
    for y, a, b in ((.650, .075, .730), (1.160, .075, .725), (1.435, .075, .680), (1.880, .075, .606)): rib([(s * x, y, wall(y)) for x in np.linspace(a, b, 4)], .024)
    # a sheet of ply where the load rubs, with its screws and what is left of an old label
    slab('lining', 'ply', rounded(.60, .425, .012, 2), .006, (s * .402, .905, wall(.905) + .009), np.eye(3), bevel=.0015); screws([(s * .402 + a * .28, .905 + b * .19, wall(.905 + b * .19) + .0085) for a in (-1, 0, 1) for b in (-1, 1)], (0, 0, 1))
    # hinges: a long strap on the leaf, the pin outside, a short one on the post
    for y in (.735, 1.232):
        z = back(.74, y); box('strap', 'steel', (s * .745, y, z - .003), (.165, .046, .006), .002, seg=1); box('strap', 'steel', (s * .833, y, (z + HINGE[1]) / 2 - .003), (.016, .046, abs(z - HINGE[1]) + .006), 0); rod('pin', 'steel', [(s * HINGE[0], y - .042, HINGE[1]), (s * HINGE[0], y + .042, HINGE[1])], .0095, 9); screws([(s * x, y, z - .0055) for x in (.695, .735, .775)], (0, 0, -1), .007)
    rod('bolt', 'steel', [(s * .030, .615, wall(.615) + .012), (s * .030, 1.27, wall(1.10) + .012), (s * .030, 1.36, wall(1.36) + .014), (s * .030, 1.925, wall(1.925) + .012)], .0065, 7); [box('guide', 'steel', (s * .030, y, wall(y) + .012), (.034, .022, .022), 0) for y in (.70, 1.05, 1.50, 1.86)]
    if i:  # the right leaf has the lock
        box('lock', 'black', (-.080, 1.235, wall(1.235) + .020), (.115, .150, .036), .006); rod('lever', 'steel', [(-.085, 1.250, wall(1.25) + .036), (-.085, 1.250, wall(1.25) + .062), (-.105, 1.240, wall(1.25) + .070), (-.205, 1.222, wall(1.25) + .066)], [.011, .009, .009, .007], 7, n=8); z = prof(1.24)
        slab('plate', 'steel', rounded(.075, .150, .02, 4), .006, (-.062, 1.232, z - .006), frame((0, 0, -1)), bevel=.002); lathe('boss', 'steel', [(.024, 0), (.022, .016), (.014, .022), (.012, .042), (.0, .044)], (-.062, 1.252, z - .006), frame((0, 0, -1)), 16); rod('grip', 'steel', [(-.050, 1.252, z - .046), (-.075, 1.251, z - .052), (-.120, 1.247, z - .054), (-.185, 1.240, z - .050)], [.010, .011, .010, .008], 7, n=8); lathe('key', 'steel', [(.011, 0), (.011, .005), (.0, .006)], (-.062, 1.192, z - .006), frame((0, 0, -1)), 12)
    else: grid('lap', 'black', np.array([[(x, y, prof(y) + d) for x, d in ((.010, .004), (-.012, .003), (-.018, .010), (-.012, .017), (.010, .018))] for y in np.linspace(.612, 1.932, 11)])); [slab('foot', 'steel', rounded(.026, .055, .010, 3), .005, (x, 1.045, wall(1.045) + .013), np.eye(3), bevel=.001, seg=1) for x in (.13, .27)]; rod('pull', 'steel', [(x, 1.045, wall(1.045) + d) for x, d in ((.13, .010), (.13, .042), (.145, .052), (.255, .052), (.27, .042), (.27, .010))], .0065, 6)
    take(f'rear{i}')

# ---- the opening: a lip, a step for the rubber, a post behind it
smoothstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def grow(P, e): t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); return P + np.stack([t[:, 1], -t[:, 0]], 1) * e
hole = OPEN(.004); lip = grow(hole, -.030); W = [(.40, .905), (1.36, .905), (1.95, .782), (2.03, .760), (2.3, .74)]; wide = lambda y, z=0: min(float(np.interp(y, [a for a, _ in W], [b for _, b in W])), min([q for q in (side(y + a, max(z + b, prof(y + a) + .07)) for a in (-.08, 0, .08) for b in (-.12, -.06, 0, .06, .12)) if q > .70] or [9]) - .020 if z < -1.3 else 9); roof = lambda x: 2.155 - .125 * min(1, abs(x) / .76) ** 5; FLOOR = .535
def room_edge(x, y):
    if y > 1.90 and abs(x) < .70: return x, min(roof(x), top(x, prof(y) + .10) - .035)
    if y < .62 and abs(x) < .80: return x, FLOOR
    y = max(FLOOR, min(2.03, y + (.05 if y > 1.85 else -.06 if y < .68 else 0))); return math.copysign(wide(y, prof(y) + .09), x), y
Z = lambda x, y, d: max(back(x, y) + min(d, .012), prof(y) + d); R0 = [(x, y, back(x, y)) for x, y in hole]; R1 = [(x, y, Z(x, y, .050)) for x, y in hole]; R2 = [(x, y, Z(x, y, .050)) for x, y in lip]; R3 = [(x, y, Z(x, y, .086)) for x, y in lip]; R4 = [(*room_edge(x, y), Z(x, y, .092)) for x, y in lip]
strip('frame', 'gap', [R0, R1, R2], sharp=35); strip('frame', 'paint', [R2, R3, R4], sharp=35)
sweep('seal', 'black', [(x, y, Z(x, y, .050) - .004) for x, y in grow(hole, -.014)], ring(.0095, 4), (0, 0, -1), closed=True, flip=True, sharp=100)
# the sill: a tread plate bent over the edge, worn bright in the middle
sweep('sill', 'tread', [(x, .604, prof(.6) + .05) for x in np.linspace(-.785, .785, 15)], [(-.052, -.030), (-.052, .0), (.055, .0), (.110, -.002), (.112, -.012)], (0, 1, 0), closed_profile=False, sharp=30); screws([(x, .6045, prof(.6) + .075) for x in np.linspace(-.72, .72, 9)], (0, 1, 0), .008)
# bumper with a step in it, on two irons
u = np.linspace(-1, 1, 19); bx = .955 * np.sin(u * 1.20) / math.sin(1.20); bz = -2.372 + .30 * np.maximum(0, (np.abs(bx) - .70) / .255) ** 2.6; P = np.stack([bx, np.full(19, .445), bz], 1)[::-1]
sweep('bumper', 'rust', P, [(-.050, .050), (.028, .056), (.040, .048), (.044, .030), (.036, .010), (.036, -.010), (.044, -.030), (.040, -.048), (.028, -.056), (-.050, -.050), (.020, -.040), (.020, .040)], (0, 1, 0), closed=False, caps=True, sharp=50, flip=False)
slab('step', 'tread', rounded(.74, .165, .018, 4), .007, (0, .506, -2.386), np.stack([(1, 0, 0), (0, 0, -1), (0, 1, 0)], 1), bevel=.002); [box('iron', 'rust', (x, .425, -2.31), (.045, .10, .10), .006) for x in (-.52, .52)]; screws([(x, .507, -2.386 + d) for x in (-.33, .33) for d in (-.055, .055)], (0, 1, 0), .009)
xs = np.linspace(-1, 1, 17); vx = .905 * np.sin(xs * 1.25) / math.sin(1.25); grid('valance', 'rust', np.array([[(x * (1 if y > .45 else .985), y, max(prof(.55) + .010, back(x, .56) + .012) if abs(x) < .86 else -2.12) for y in (.34, .42, .50, .604)] for x in vx]))
# hinge posts and the lamps of the corners
for s in (1, -1):
    for y in (.735, 1.232): z = back(.88, y); box('post', 'steel', (s * .872, y, (z + HINGE[1]) / 2 + .006), (.060, .046, .006), .002, rot=turn('Y', s * 38))
    d = unit((s * math.sin(.50), 0, -math.cos(.50))); F = frame(d); c = np.array([s * .884, .935, back(.884, .935) - .004]); slab('base', 'black', rounded(.092, .222, .020, 3), .040, c + d * .010, F, bevel=.004, seg=1); slab('ring', 'steel', rounded(.086, .214, .018, 3), .010, c + d * .019, F, holes=[rounded(.070, .198, .012, 3)[::-1]], bevel=.002, seg=1)
    for k, y, h in (('amber', .038, .116), ('red', -.062, .076)): o = slab('lens', k, rounded(.068, h, .010, 2), .020, c + d * .030 + F[:, 1] * y, F, bevel=.007, seg=2); disc_uv(o, c + F[:, 1] * y, F, (.034, h / 2))
    d = unit((s * .30, .05, 1)); F = frame(d); c = np.array([s * .775, 1.118, 2.192]); lathe('boot', 'black', [(.070, -.045), (.068, .004), (.060, .012), (.058, .0)], c, F, 20); lathe('pod', 'steel', [(.057, .0), (.0585, .022), (.0600, .026), (.0600, .034), (.0560, .040), (.0500, .0405), (.0485, .034)], c, F, 22)
    o = lathe('lens', 'amber', [(.0490, .034), (.0465, .042), (.038, .0475), (.026, .0510), (.013, .0528), (0, .0533)], c, F, 20); disc_uv(o, c, F, .049)
    x, y = HEADS[s > 0]; F = frame((0, .0, 1)); c = np.array([x, y, 2.262]); lathe('rim', 'steel', [(.139, -.045), (.141, .010), (.135, .026), (.121, .034), (.1115, .031), (.110, .020)], c, F, 26); o = lathe('glass', 'head', [(.111, .022), (.104, .030), (.085, .0375), (.055, .043), (0, .046)], c, F, 26); disc_uv(o, c, F, .111)
    c = np.array([x - s * .004, .664, 2.243]); lathe('rim', 'steel', [(.055, -.03), (.056, .006), (.047, .012)], c, F, 16); o = lathe('glass', 'head', [(.048, .008), (.036, .020), (0, .027)], c, F, 16); disc_uv(o, c, F, .048)
    for a in (1.41, -1.36): t = np.linspace(-.06, math.pi + .06, 13); grid('arch', 'pit', np.array([[(s * x, .335 + .372 * math.sin(q), a + .372 * math.cos(q)) for x in (.60, .935)] for q in t]), flip=s > 0); o = slab('arch', 'pit', [(.372 * math.cos(q), .372 * math.sin(q)) for q in np.linspace(-.35, math.pi + .35, 13)], .004, (s * .60, .335, a), np.stack([(0, 0, -s), (0, 1, 0), (s, 0, 0)], 1), bevel=0)
    t = np.linspace(.50, math.pi - .50, 9); arch = [(.335 + .380 * math.sin(q), -1.36 + .380 * math.cos(q)) for q in t]; grid('box', 'paint', np.array([[(s * x, y, z) for x in (.592, .90)] for y, z in arch]), flip=s < 0); grid('box', 'paint', np.array([[(s * .592, y, z), (s * .592, .53, z)] for y, z in arch]), flip=s < 0)  # and what of it stands in the room

# the nose: bars in a frame, a bumper with two horns, rubber round the glass, wipers of which one stopped half way
face = lambda x, y: 2.291 - .085 * (x + .02) ** 2 - .10 * max(0, abs(x + .02) - .40) ** 2 * 4; sweep('frame', 'steel', [(x, y, face(x, y)) for x, y in GRILLE], [(.022, -.030), (.024, .004), (.012, .016), (-.008, .010), (-.012, -.020)], (0, 0, 1), closed=True, closed_profile=False, flip=True, sharp=45); sheet('dark', 'pit', GRILLE, [], lambda x, y: (x, y, 2.165), .6)
for i, y in enumerate(np.linspace(.640, .944, 8)):
    e = .555 - (.030 if i in (0, 7) else 0); t = np.linspace(-e, e, 9); sag = [0, 0, .004, 0, -.010, -.002, 0, 0][i]; sweep('bar', 'steel', [(x - .02, y - sag * (1 - (x / e) ** 2) - (.022 if i == 4 else 0) * smoothstep(.1, .5, x), face(x, y) - .012 - (.012 if i == 4 else 0) * smoothstep(.1, .5, x)) for x in t], [(-.011, -.012), (-.012, .004), (.0, .013), (.012, .006), (.011, -.012)], (0, 0, 1), closed_profile=False, sharp=40)
for x in (-.30, -.02, .26): sweep('bar', 'steel', [(x, y, face(x, y) - .026) for y in (.605, .79, .98)], [(-.008, .0), (0, .010), (.008, .0)], (0, 0, 1), closed_profile=False)
bx = .950 * np.sin(u * 1.20) / math.sin(1.20); bz = 2.382 - .36 * np.maximum(0, (np.abs(bx) - .66) / .29) ** 2.4; P = np.stack([bx, np.full(19, .445), bz], 1); sweep('bumper', 'rust', P, [(-.030, .050), (.028, .056), (.040, .048), (.044, .030), (.038, .010), (.038, -.010), (.044, -.030), (.040, -.048), (.028, -.056), (-.030, -.050)], (0, 1, 0), closed=False, caps=False, closed_profile=False, sharp=50)
for x in (-.41, .37): sweep('horn', 'rust', [(x, y, z) for y, z in ((.335, 2.385), (.365, 2.418), (.44, 2.432), (.53, 2.428), (.595, 2.410), (.622, 2.380))], ring(.026, 6), (0, 0, 1), closed=False, caps=True, flip=True, sharp=70)
vx = [(-.972, 1.85), (-.968, 1.90), *[(x, NOSE(x)) for x in np.linspace(-.95, .95, 15)], (.968, 1.90), (.972, 1.85)]; grid('valance', 'rust', np.array([[(x, .54, z - .002), (x * .995, .46, z - .006), (x * .985, .385, z - .03)] for x, z in vx]))
gw = [(q * w - .012, y) for q, w, y in ((1, .852, 1.4445), (1, .762, 1.9405), (-1, .762, 1.9405), (-1, .852, 1.4445))]; gw = smooth_poly(gw, .06, .16); sweep('gum', 'black', [(x, y, GLASS(x, y)) for x, y in gw], [(-.016, -.004), (-.010, .013), (.006, .016), (.018, .004), (.020, -.012)], (0, .53, .85), closed=True, closed_profile=False, sharp=60)
def wiper(px, a, l):  # its foot under the glass, its angle from lying flat, its length
    f = lambda d, h, x=0: (lambda X, Y: (X, Y, GLASS(X, Y) + h))(px + d * math.cos(a) - x * math.sin(a), 1.432 + d * math.sin(a) + x * math.cos(a)); lathe('foot', 'steel', [(.018, -.02), (.017, .022), (.0, .026)], f(0, .0), frame((0, .3, .95)), 10); rod('arm', 'steel', [f(0, .024), f(l * .3, .030), f(l * .62, .022)], [.006, .005, .004], 5, n=5); rod('blade', 'black', [f(l * d, .010, .012) for d in (.24, .5, .75, 1)], .0055, 5)
wiper(-.10, math.pi - .07, .56); wiper(.52, math.pi - .62, .56); take('body')
for s in (1, -1): z0 = .80; x = s * (side(1.285, z0 + .07) + .004); y = 1.285; (slab('plate', 'steel', rounded(.185, .038, .015, 3), .006, (x, y, z0 + .065), np.stack([(0, 0, -s), (0, 1, 0), (s, 0, 0)], 1), bevel=.002, seg=1), rod('grip', 'steel', [(x + s * .006, y, z0 + .135), (x + s * .036, y, z0 + .125), (x + s * .040, y, z0 + .06), (x + s * .036, y - .002, z0 - .015)], [.009, .009, .010, .007], 6, n=7)); s > 0 and take('drive'); s < 0 and take('body')

# ---- the cargo room, as the mirror shows it: plywood, hoops, shelves, two rails, a caged bulb
Z0 = .68; END = {1: -.91, -1: -.41}; BULB = np.array([.17, 1.965, -.47]); rear_z = lambda y: prof(y) + .092
fx = wide(.56, -2.215); sheet('floor', 'ply', [(-fx, -2.215), (fx, -2.215), *[(s * x, z) for s, l in ((1, ((.905, -2.0), (.905, -1.684), (.594, -1.684), (.594, -1.036), (.905, -1.036), (.905, Z0))), (-1, ((.905, Z0), (.905, -1.036), (.594, -1.036), (.594, -1.684), (.905, -1.684), (.905, -2.0)))) for x, z in l]], [], lambda x, z: (x, FLOOR, z), .30, flip=True)
flat = lambda y, z: (lambda c: float(np.interp(z, c, [wide(y, q) for q in c])))([rear_z(y), -1.1125, -.2025, Z0])  # a sheet of ply knows nothing of the dents outside
foot = lambda y, z: max(y, .335 + math.sqrt(max(0, .376 ** 2 - (z + 1.36) ** 2)))  # over a wheel the wall stands on its box
for s in (1, -1):
    for a, b, T in ((Z0, -.200, np.linspace(0, 1, 5)), (-.205, -1.110, (0, .25, .5, .75, .92, 1)), (-1.115, None, (0, .07, .15, .23, .31, .39, .47, .522, .75, .88, 1))):
        Y = [FLOOR, .78, 1.05, 1.36, 1.55, 1.75, 1.95]; P = np.array([[(lambda z: (s * flat(foot(y, z), z), foot(y, z), z))(a + ((rear_z(y) if b is None else b) - a) * t) for y in Y] for t in T]); grid('wall', 'ply', P, uv=lambda i, j, P=P: (P[i, j, 2] + 2.3, P[i, j, 1]), flip=s < 0, sharp=70)
    for z in (.655, -.2025, -1.1125, -2.0): Y = [FLOOR, .9, 1.36, 1.66, 1.95, 2.0]; sweep('rib', 'paint', [(lambda z: (s * flat(foot(y, z), z), foot(y, z), z))(z if z > -1.9 else max(z, rear_z(y) + .03)) for y in Y], [(-.024, -.002), (-.018, .026), (.018, .026), (.024, -.002)], (-s, .12, 0), closed_profile=False, sharp=30)
    grid('rail', 'paint', np.array([[(s * flat(y, z), y, z) for y in (1.93, 1.98, 2.03)] for z in np.linspace(Z0, -2.02, 9)]), flip=s < 0)
    m, d = (.495 + END[s]) / 2, .495 - END[s]
    for y in (1.24, 1.735): w = wide(y) - .555; box('shelf', 'wood', (s * (.555 + w / 2), y, m), (w, .022, d), 0); box('lip', 'steel', (s * .553, y + .008, m), (.006, .045, d), 0)
    for z in (.45, END[s] + .04): rod('upright', 'steel', [(s * .560, FLOOR, z), (s * .560, roof(.56) + .005, z)], .011, 6); lathe('foot', 'steel', [(.028, 0), (.026, .004), (.012, .006)], (s * .560, FLOOR, z), frame((0, 1, 0), (0, 0, 1)), 12)
xs = np.array([-.762, -.745, -.72, -.68, -.61, -.5, -.3, 0, .3, .5, .61, .68, .72, .745, .762]); grid('roof', 'paint', np.array([[(x, min(roof(x), top(x, z) - .035), z) for z in (*np.linspace(Z0, -1.55, 10), -1.70, -1.84, -1.94, prof(1.93) + .090)] for x in xs]), flip=False, sharp=70)
for z in (.23, -.68, -1.59): sweep('hoop', 'paint', [(x, roof(x), z) for x in np.linspace(-.755, .755, 17)], [(-.022, -.001), (-.017, .020), (.017, .020), (.022, -.001)], (0, -1, 0), closed_profile=False, sharp=30)
# the wall to the cab with its little window
front = smooth_poly([(-.905, FLOOR), (.905, FLOOR), (.905, 1.36), (.782, 1.95), (.760, 2.03), (.60, roof(.6)), (.3, roof(.3)), (0, roof(0)), (-.3, roof(.3)), (-.60, roof(.6)), (-.760, 2.03), (-.782, 1.95), (-.905, 1.36)], 0, .2); hw = np.array([(x, y + 1.665) for x, y in rounded(.46, .22, .03, 4)]); sheet('front', 'ply', front, [hw], lambda x, y: (x, y, Z0), .22, flip=True); sweep('gum', 'black', [(x, y, Z0) for x, y in hw], ring(.012, 7), (0, 0, -1), closed=True, flip=True); sheet('dark', 'pit', [(-.24, 1.55), (.24, 1.55), (.24, 1.78), (-.24, 1.78)], [], lambda x, y: (x, y, Z0 + .008), .3, flip=True)
for z, hx in ((-.77, -.05), (-1.21, .38)):
    rod('bar', 'steel', [(-.70, 2.060, z), (.70, 2.060, z)], .0125, 7); [box('foot', 'steel', (q * .690, 2.066, z), (.020, .050, .060), .004) for q in (-1, 1)]
    rod('hook', 'steel', [(hx, 2.073, z), (hx, 2.085, z + .008), (hx, 2.070, z + .025), (hx, 2.025, z + .025), (hx, 2.000, z + .015), (hx, 1.990, z), (hx, 2.000, z - .016), (hx, 2.017, z - .02)], .0042, 5, n=14)
lathe('socket', 'black', [(.0, .115), (.03, .11), (.034, .09), (.024, .07), (.02, .045), (.017, .04)], BULB, frame((0, 1, 0), (0, 0, 1)), 16); lathe('bulb', 'bulb', [(0, -.040), (.018, -.036), (.028, -.022), (.030, -.004), (.022, .020), (.014, .038)], BULB, frame((0, 1, 0), (0, 0, 1)), 18)
for i in range(6): a = i * math.tau / 6 + .3; rod('cage', 'steel', [BULB + [.028 * math.cos(a), .06, .028 * math.sin(a)], BULB + [.047 * math.cos(a), .02, .047 * math.sin(a)], BULB + [.047 * math.cos(a), -.03, .047 * math.sin(a)], BULB + [.018 * math.cos(a), -.062, .018 * math.sin(a)]], .0018, 4, n=6)
grid('hoop', 'steel', np.array([[BULB + [r * math.cos(a), y, r * math.sin(a)] for r, y in ((.046, .0), (.0485, .002), (.046, .004), (.0445, .002))] for a in np.linspace(0, math.tau, 18, endpoint=False)]), True, True); rod('flex', 'black', [BULB + [0, .10, 0], [.14, roof(.14) - .012, -.42], [.02, roof(0) - .010, -.05], [-.03, roof(0) - .012, .66]], .0045, 6, n=16)
def parcel(c, s, yaw, label=0, string=True):
    """A box in brown paper: c is the middle of its underside. label: which side its paper is on."""
    R = turn('Y', yaw); w, h, d = s; at = lambda x, y, z: np.array(c) + R @ np.array([x, y, z]); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=s, verts=b.verts); bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=1, use_grid_fill=True); k = g.random() * 50
    for v in b.verts: q = Vector(v.co); v.co += Vector(noise.noise_vector(q * 6 + Vector((k, 0, 0)))) * .007 * (1.2 - abs(2 * q.y / h) ** 8)
    solid('parcel', b, 'parcel', .006, 1, at=at(0, h / 2, 0), rot=R, sharp=40)
    if string:
        for a, b in ((w, d), (d, w)):
            RR = R if a == w else R @ turn('Y', 90); q = np.array([(x * .5 * (a + .007), y, 0) for x, y in ((-1, 0), (-1, h), (1, h), (1, 0))]); [rod('string', 'thread', [np.array(c) + RR @ (q[i] + [0, .003 if i in (1, 2) else 0, .012 * (a == w)]), np.array(c) + RR @ (q[i + 1] + [0, .003 if i + 1 in (1, 2) else 0, .012 * (a == w)])], .0028, 3, caps=False) for i in range(3)]
    if label: Y = R @ turn('Y', label); q = w / 2 if abs(label) == 90 else d / 2; l = min((d if abs(label) == 90 else w) * .5, .14); a = np.array(c) + Y @ np.array([.01, h * .54, q + .0045]); decal(slab('label', 'paper', [(l / 2, l * .31), (-l / 2, l * .31), (-l / 2, -l * .31), (l / 2, -l * .31)], .001, a, Y @ turn('Z', g.uniform(-6, 6)), bevel=0), a, Y, (l * 1.05, l * .66), g.choice([(644, 104, 736, 170), (739, 104, 831, 170), (834, 104, 926, 170)]))
def row(s, y, big):
    deep = wide(y + .05) - .565; z = END[s] + .10
    while z < .44:
        w, h, d = g.uniform(.17, .32), g.uniform(*big), g.uniform(.60, .92) * deep
        if g.random() < .86 and z + w < .47: parcel((s * (.575 + d / 2 + g.uniform(0, deep - d - .01)), y, z + w / 2), (d, h, w), g.uniform(-7, 7), (180 if g.random() < .4 else -90 * s) if g.random() < .75 else 0, g.random() < .8); (g.random() < .3 and h < .2) and parcel((s * (.575 + d / 2), y + h, z + w / 2), (d * .7, g.uniform(.05, .09), w * .7), g.uniform(-30, 30), 0, True)
        z += w + g.uniform(.012, .08)
for s in (1, -1): row(s, 1.251, (.12, .34)); row(s, 1.746, (.09, .20))
for c, s, yaw, l in (((.695, FLOOR, -1.905), (.34, .50, .34), 5, 180), ((.70, FLOOR + .50, -1.90), (.25, .14, .22), -14, 180), ((-.70, FLOOR, -1.90), (.33, .30, .34), -6, 180), ((.70, FLOOR, -.62), (.36, .44, .40), 4, 180), ((-.70, FLOOR, -.12), (.34, .52, .46), -5, 180), ((-.71, FLOOR, .34), (.36, .38, .34), 6, 0), ((.71, FLOOR, .10), (.34, .56, .60), 0, 0)): parcel(c, s, yaw, l, True)
# straw that came out of one of them
r = np.random.default_rng(4)
for k in range(40): a, z, x = r.uniform(0, 6.28), r.normal(-1.15, .42), np.clip(r.normal(-.05, .30), -.45, .45); l = r.uniform(.05, .13); rod('straw', 'thread', [(x, FLOOR + .002, z), (x + math.cos(a) * l, FLOOR + .003 + r.uniform(0, .014), z + math.sin(a) * l)], .0016, 3, caps=False)
# ---- where the driver sits, only seen while her door is open: black, with a seat and a wheel in it
C = [(Z0 + .02, .50), (1.86, .50), (1.86, 1.30), (1.60, 1.42), (1.27, 1.90), (Z0 + .02, 1.97)]; cw = lambda y: .86 if y < 1.35 else .72
for i in range(6): (z0, y0), (z1, y1) = C[i], C[(i + 1) % 6]; grid('cab', 'pit' if i else 'black', np.array([[(x * cw(y0), y0, z0), (x * cw(y1), y1, z1)] for x in (-1, .94)]), flip=True)
sheet('cab', 'pit', [(z, y) for z, y in C], [], lambda z, y: (-cw(y) + .004, y, z), .5)
for x in (.40, -.42): box('seat', 'black', (x, .88, .98), (.50, .17, .50), .05, seg=1); box('seat', 'black', (x, 1.20, .77), (.50, .58, .13), .05, seg=1, rot=turn('X', -9)); box('foot', 'pit', (x, .66, .98), (.42, .30, .42), .01)
F = frame((0, .80, -.60)); grid('wheel', 'black', np.array([[np.array([.40, 1.33, 1.50]) + F[:, 0] * (.205 + .012 * math.cos(b)) * math.cos(a) + F[:, 1] * (.205 + .012 * math.cos(b)) * math.sin(a) + F[:, 2] * .012 * math.sin(b) for b in np.linspace(0, math.tau, 5, endpoint=False)] for a in np.linspace(0, math.tau, 20, endpoint=False)]), True, True, flip=True); rod('column', 'black', [(.40, 1.33, 1.50), (.40, 1.04, 1.72)], .022, 8); [rod('spoke', 'black', [(.40 - .2 * q, 1.33, 1.50), (.40 + .2 * q, 1.33, 1.50)], .008, 5) for q in (1,)]; box('dash', 'black', (0, 1.22, 1.86), (1.66, .22, .30), .04, seg=1)
e = [(side(y, z), y, z) for z, y in SIDE]; strip('jamb', 'paint', [e, [(x - .055, y, z) for x, y, z in e], [(x - .058, y + (.03 if y < .7 else -.03 if y > 1.8 else 0), z + (.03 if z < .8 else -.03 if z > 1.3 else 0)) for x, y, z in e]], sharp=35)
take('body')
# ---- her door
q = SIDE.mean(0); e = [(side(y, z), y, z) for z, y in (SIDE - q) * .994 + q]; strip('edge', 'paint', [e, [(x - .046, y, z) for x, y, z in e]], flip=True); o = sheet('inner', 'skin', (SIDE - q) * .994 + q, [], lambda z, y: (side(y, z) - .046, y, z), .32, flip=False)  # painted like the outside, with the same window in it
for l in o.data.uv_layers['UVMap'].data: l.uv = plain[1]
sheet('card', 'paint', smooth_poly([(.76, .60), (1.0, .72), (1.2, .95), (1.56, .99), (1.56, 1.30), (.76, 1.30)], .04), [], lambda z, y: (side(y, z) - .056, y, z), .25); rod('winder', 'steel', [(.875, 1.10, 1.10), (.86, 1.10, 1.10), (.855, 1.16, 1.14)], .009, 7); rod('pull', 'black', [(.875, 1.24, .86), (.845, 1.24, .88), (.845, 1.24, 1.06), (.875, 1.24, 1.08)], .012, 7, n=10); take('drive')
# ---- one wheel, its axle along x, its outside to +x
F = np.stack([(0, 0, -1), (0, 1, 0), (1, 0, 0)], 1); lathe('tyre', 'tyre', [(.196, -.062), (.232, -.082), (.284, -.088), (.318, -.076), (.335, -.052), (.335, .052), (.318, .076), (.284, .088), (.232, .082), (.196, .062)], (0, 0, 0), F, 26, sharp=50); lathe('rim', 'rust', [(.200, .058), (.205, .070), (.186, .050), (.170, .022), (.130, .014), (.100, .036), (.076, .042), (.070, .062), (0, .070)], (0, 0, 0), F, 20)
for i in range(5): a = i * math.tau / 5; c = np.array([.030, .118 * math.sin(a), .118 * math.cos(a)]); lathe('nut', 'steel', [(.012, -.012), (.012, .012), (0, .015)], c, F, 5)
for i in range(8): a = i * math.tau / 8 + .2; slab('hole', 'pit', [(.016 * math.cos(b), .011 * math.sin(b)) for b in np.linspace(0, math.tau, 6, endpoint=False)], 0, (.0215, .152 * math.sin(a), .152 * math.cos(a)), F @ turn('Z', math.degrees(a)), bevel=0)
take('wheel'); print('built', {k: len(v) for k, v in GROUPS.items()}, round(time.time() - T0, 1))

# ---- out: corners, then light. Every point gets the shade of its corner, how much of the bulb it sees and what the room throws back of it
def tess(T, most):  # long edges halved, the same on both sides of an edge
    P, N, U, K = T
    while True:
        e = np.stack([np.linalg.norm(P[:, i] - P[:, (i + 1) % 3], axis=1) for i in range(3)], 1); j = e.argmax(1); bad = e.max(1) > most
        if not bad.any(): return P, N, U, K
        i = np.arange(len(P))[bad]; j = j[bad]; a, b, c = j, (j + 1) % 3, (j + 2) % 3
        def two(X): m = (X[i, a] + X[i, b]) / 2; return np.concatenate([X[~bad], np.stack([X[i, a], m, X[i, c]], 1), np.stack([m, X[i, b], X[i, c]], 1)])
        P, N, U, K = two(P), two(N), two(U), np.concatenate([K[~bad], K[i], K[i]])
def tris(name):
    out = []
    for o in GROUPS[name]: P, N, U, _, _ = corners(o.data); n = len(P) // 3; T = (P.reshape(n, 3, 3), N.reshape(n, 3, 3), U.reshape(n, 3, 2), np.full(n, KIND.index(o['surface']))); out.append(tess(T, .26) if name == 'body' and o['surface'] in ('ply', 'paint', 'wood') else T)
    if name in SKIN: P, N, U = (np.array(q, float) for q in SKIN[name]); n = len(P) // 3; out.append((P.reshape(n, 3, 3), N.reshape(n, 3, 3), U.reshape(n, 3, 2), np.zeros(n, int)))
    return [np.concatenate([t[i] for t in out]) for i in range(4)]
rng = np.random.default_rng(1); D = unit(rng.normal(size=(28, 3))); blob = bytearray(); meta = {}; GREY = np.array([.3, .42, .3, .26, .03, .16, .30, .55, .3, .1, .3, .3, .2, .3, .0, .03, .3, .01, .42])
def light(P, N, F, K, bulb):
    tree = BVHTree.FromPolygons(P.tolist(), F.tolist()); n = len(P); ao = np.zeros(n); see = np.ones(n); near = np.zeros(n); stop = [KIND.index('bulb')]; hits = [[] for _ in range(n)]; Pf = P[F].mean(1); Kf = K[F[:, 0]]; Nf = unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]))
    room = (np.abs(P[:, 0]) < .93) & (P[:, 1] > .5) & (P[:, 1] < 2.18) & (P[:, 2] < .72) & (P[:, 2] > -2.36) & (K != 0) if bulb else np.zeros(n, bool)
    for i in range(n):
        p, m = P[i], N[i]; q = Vector(p + m * .004); d = unit(D + m * 1.02); reach = .9 if room[i] else .45; a = 0
        for v in d:
            h = tree.ray_cast(q, Vector(v), 4. if room[i] else reach)
            if h[3] is None: continue
            if h[3] < reach: a += (1 - h[3] / reach) ** 1.5
            if room[i]: hits[i].append(h[2])
        ao[i] = 1 - min(.95, 1.25 * a / len(d))
        if room[i]:
            k = 0; c = unit(BULB - p); x = unit(np.cross(c, (0, .3, 1))); y = np.cross(c, x)
            for e in (0, 0), (1, 0), (-1, 0), (0, 1), (0, -1): t = Vector(BULB + (x * e[0] + y * e[1]) * .035); v = t - q; h = tree.ray_cast(q, v.normalized(), max(.01, v.length - .055)); k += h[3] is None
            see[i] = k / 5
    if bulb:
        see[~room & (P[:, 2] > -2.0)] = 0  # nothing of it comes through the tin, into the cab or to the nose
        def falls(p, m): d = BULB - p; r = (d * d).sum(-1); return np.maximum(0, (m * d).sum(-1) / np.sqrt(r)) / (r + .05)
        E = falls(P, N) * see * room; Ef = E[F].mean(1) * GREY[Kf]; near = np.array([Ef[h].sum() / len(D) if h else 0 for h in hits]); Ef2 = near[F].mean(1) * GREY[Kf]; near = near + np.array([Ef2[h].sum() / len(D) if h else 0 for h in hits]); print('bounce', np.percentile(near[room], [10, 50, 90, 99]).round(3))
    return ao, see, near, room
def put_out(name, P, N, U, c, F):
    global total; meta[name] = dict(v=len(P), f=len(F), at=len(blob)); total += len(F) * (4 if name == 'wheel' else 1)
    for a in (P.astype(np.float32), N.astype(np.float32), np.round((U + 3) / 10 * 65535).astype(np.uint16), c, F.astype(np.uint32)): blob.extend(a.tobytes())
total = 0
for name in ('body', 'rear0', 'rear1', 'drive', 'wheel'):
    P, N, U, K = tris(name); n = len(P); P, N, U, K = P.reshape(-1, 3), unit(N.reshape(-1, 3)), U.reshape(-1, 2), np.repeat(K, 3)
    lo = U.min(0), U.max(0); assert lo[0].min() > -3 and lo[1].max() < 7, (name, lo); q = np.concatenate([np.round(P * 2e4), np.round(N * 250), np.round((U + 3) / 10 * 65535), K[:, None]], 1).astype(np.int64); q, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); F = inv.ravel().reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; P, N, U, K = P[first], N[first], U[first], K[first]
    ao, see, near, room = light(P, N, F, K, name == 'body'); see = see * (K != 0) * (name not in ('drive', 'wheel')); put_out(name, P, N, U, np.stack([K, ao * 255, see * 255, np.clip(np.sqrt(near / 1.2), 0, 1) * 255], 1).round().astype(np.uint8), F)
    print(name, len(P), 'points', len(F), 'triangles', {k: int((K[F[:, 0]] == i).sum()) for i, k in enumerate(KIND) if (K[F[:, 0]] == i).any()}, round(time.time() - T0, 1), flush=True)
# ---- the raincoat of the mirror (art/cab/coats.py sewed it), turned with its buttons to the doors. How much of the bulb comes through all the cloth between is counted for every point of it
HANG = (-.05, 2.007, -.77); YAW = turn('Y', -16); known = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=WORK + '/cargo-room.glb'); o = next(o for o in bpy.data.objects if o not in known and o.name.startswith('rain')); me = o.data; me.calc_loop_triangles()
R = o.matrix_world; P = np.array([(lambda w: (w.x, w.z, -w.y))(R @ v.co) for v in me.vertices]); vi = np.array([l.vertex_index for l in me.loops]); T3 = R.to_3x3().inverted().transposed(); N = np.zeros_like(P)
for l, n in zip(me.loops, me.corner_normals): w = (T3 @ n.vector).normalized(); N[l.vertex_index] += (w.x, w.z, -w.y)
A2 = np.zeros((len(P), 2)); lay = me.uv_layers[1].data; A2[vi] = [(q.uv[0], 1 - q.uv[1]) for q in lay]; F = np.array([[me.loops[i].vertex_index for i in t.loops] for t in me.loop_triangles]); N = unit(N)
cloth = BVHTree.FromPolygons(P.tolist(), F.tolist()); c0 = P[P[:, 1] > .0].mean(0); q = P[P[:, 1] > .004]; at = np.arctan2(q[:, 0] - c0[0], -(q[:, 2] - c0[2])); o_ = np.argsort(at); rad = np.hypot(q[:, 0] - c0[0], q[:, 2] - c0[2])[o_]; at = at[o_]; n0 = len(P); C = []; m = 25  # turned down over the shoulders, its points at the front
for t in np.linspace(.13, math.tau - .11, m):
    a = (t + math.pi) % math.tau - math.pi; r0 = float(np.interp(a, at, rad, period=math.tau)); k = abs(math.sin(a)) ** 1.5; f = smooth(.75, .1, min(t, math.tau - t)); d = np.array([math.sin(a), 0, -math.cos(a)])
    for out, y in ((-.004, .012), (.003, .031), (.013, .027), (lerp(.022, .036, k), lerp(-.018, .002, k)), (lerp(.032, .068, k) + .006 * f, lerp(-.052, -.034, k) - .026 * f)):
        p = c0 * [1, 0, 1] + d * (r0 + out) + [0, y, 0]; h, hn, _, _ = cloth.find_nearest(Vector(p)); hn = Vector(hn) * (1 if hn.dot(Vector(d) + Vector((0, .6, 0))) > 0 else -1)
        if out > .01 and (Vector(p) - h).dot(hn) < .010: p = np.array(h + hn * .010)
        C.append(p)
C = np.array(C); G = np.array([[i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5] for i in range(m - 1) for j in range(4)]); G = np.concatenate([G[:, [0, 1, 2]], G[:, [0, 2, 3]]]); fn = np.cross(C[G[:, 1]] - C[G[:, 0]], C[G[:, 2]] - C[G[:, 0]]); up = (fn * (C[G].mean(1) - c0 * [1, 0, 1] + [0, .1, 0])).sum(1).sum()
if up < 0: G = G[:, ::-1]; fn = -fn
cn = np.zeros_like(C); [np.add.at(cn, G[:, i], fn) for i in range(3)]; P = np.concatenate([P, C]); N = np.concatenate([N, unit(cn)]); F = np.concatenate([F, G + n0]); A2 = np.concatenate([A2, np.tile([.92, .30], (len(C), 1))]); A2[n0::5, 0] = .3; UV2 = P[:, :2].copy(); UV2[n0:] = np.stack([.5 + np.repeat(np.arange(m) * .02, 5), np.tile([.20, .22, .23, .26, .30], m)], 1)
W_ = P @ YAW.T + HANG; tree = BVHTree.FromPolygons(W_.tolist(), F.tolist()); thru = np.zeros(len(P))
for i, p in enumerate(W_):
    for e in ((0, 0, 0), (.05, 0, 0), (-.05, 0, 0), (0, .05, 0), (0, -.05, 0), (0, 0, .05)):
        a = Vector(BULB + e); d = Vector(p) - a; L = d.length; d /= L; t = .02; k = 0
        while k < 6:
            h = tree.ray_cast(a + d * t, d, L - .012 - t)
            if h[0] is None: break
            k += 1; t += h[3] + .004
        thru[i] += .46 ** k / 6
print('coat', len(P), 'points', len(F), 'triangles, light through', np.percentile(thru, [5, 25, 50, 75, 95]).round(2), 'shade', A2.mean(0).round(2)); put_out('coat', P @ YAW.T, N @ YAW.T, UV2, np.stack([np.full(len(P), 10), A2[:, 0] * 255, thru * 255, A2[:, 1] * 255], 1).clip(0, 255).round().astype(np.uint8), F)
open(WORK + '/van.bin', 'wb').write(blob); json.dump(meta, open(WORK + '/van.json', 'w')); print('total', total, 'with four wheels', round(time.time() - T0, 1), 's')
