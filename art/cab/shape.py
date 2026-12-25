"""Building blocks for the van. Everything is made in the game's own space: metres, x right, y up, z towards the back, the driver's eyes at 0 0 0. Blender only sees it turned upright (see put)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import *
import numpy as np, json
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = HERE + '/out'
PARTS = {}  # name of a surface: its objects
rnd = random.Random(7)

def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def turn(axis, deg): return np.array(Matrix.Rotation(math.radians(deg), 3, axis))
def frame(z, up=(0, 1, 0)):
    """Columns x, y, z of a thing that looks along z."""
    z = unit(z); x = unit(np.cross(up, z)); return np.stack([x, np.cross(z, x), z], 1)

def put(name, me, surface, flat_uv=True, scale=1):
    """uv in metres. flat_uv: laid on from the side a face looks to."""
    if flat_uv:
        lay = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); n = len(me.loops); vi = np.empty(n, int); me.loops.foreach_get('vertex_index', vi); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        N = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', N); N = np.abs(N.reshape(-1, 3)); t = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', t); ax = np.repeat(N.argmax(1), t); p = P[vi]
        o = (sum(ord(c) for c in name) * .137) % 1; uv = np.where((ax == 0)[:, None], p[:, [2, 1]], np.where((ax == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])) * scale + [o, o * 1.7]; lay.data.foreach_set('uv', uv.ravel())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o['surface'] = surface; PARTS.setdefault(surface, []).append(o); return o

def solid(name, bm, surface, bevel=.004, seg=2, sharp=30, at=None, rot=None, uv=True, wob=0):
    """Closed shape with hard edges: its edges rounded."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if rot is not None: bmesh.ops.transform(bm, matrix=Matrix(rot).to_4x4(), verts=bm.verts)
    if at is not None: bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    if wob:
        for v in bm.verts: v.co += Vector(noise.noise_vector(v.co * 7)) * wob
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.shade_smooth()
    if bevel:
        t = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(t); m = t.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(sharp); m.harden_normals = True; m.use_clamp_overlap = True
        me2 = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); bpy.data.meshes.remove(me); me = me2; me.name = name
    else: me.set_sharp_from_angle(angle=math.radians(sharp))
    return put(name, me, surface, uv)

def box(name, surface, c, s, bevel=.004, rot=None, seg=2, wob=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts); return solid(name, bm, surface, min(bevel, min(s) * .45), seg, at=c, rot=rot, wob=wob)

def rounded(w, h, r, n=6):
    """A rectangle with round corners about 0 0, counter-clockwise from the right side up."""
    out = []; r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out

def slab(name, surface, outline, depth, at, F, holes=(), bevel=.003, seg=2):
    """A flat outline (and holes) made thick: its face lies at `at`, looks along the third column of F and goes back by depth."""
    bm = bmesh.new(); loops = []
    for l in (outline, *holes): v = [bm.verts.new((x, y, 0)) for x, y in l]; loops += [bm.edges.new((v[i], v[(i + 1) % len(v)])) for i in range(len(v))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=True, edges=loops); e = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); bmesh.ops.translate(bm, vec=(0, 0, -depth), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)])
    return solid(name, bm, surface, bevel, seg, at=at, rot=F)

def grid(name, surface, P, closed_u=False, closed_v=False, uv=None, flip=False, caps=False, sharp=60):
    """A smooth skin through an array of points [n, m, 3]. uv in metres along it."""
    P = np.asarray(P, float); n, m = P.shape[:2]; F = []; nu, nv = n if closed_u else n - 1, m if closed_v else m - 1; idx = lambda i, j: (i % n) * m + j % m
    for i in range(nu):
        for j in range(nv): q = (idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)); F.append(q[::-1] if flip else q)
    V = P.reshape(-1, 3).tolist()
    if caps and closed_v:
        for i, r in ((0, not flip), (n - 1, flip)): F.append([idx(i, j) for j in range(m)][::-1] if r else [idx(i, j) for j in range(m)])
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update()
    if uv is None:
        du = np.linalg.norm(np.diff(P, axis=0, append=P[:1]), axis=2).mean(1); dv = np.linalg.norm(np.diff(P, axis=1, append=P[:, :1]), axis=2).mean(0); U = np.concatenate([[0], np.cumsum(du)]); W = np.concatenate([[0], np.cumsum(dv)])
        uv = lambda i, j: (W[j], U[i])
    lay = me.uv_layers.new(name='UVMap'); k = 0; data = np.zeros((len(me.loops), 2)); c = 0
    for i in range(nu):
        for j in range(nv): q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; q = q[::-1] if flip else q; data[c:c + 4] = [uv(a, b) for a, b in q]; c += 4
    lay.data.foreach_set('uv', data.ravel()); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp)); return put(name, me, surface, False)

def sweep(name, surface, path, profile, N, closed=False, flip=False, closed_profile=True, sharp=60, caps=False):
    """A profile [(out, up)] pulled along a path. N: up at each point of the path, out = the path's direction x up."""
    P = np.asarray(path, float); n = len(P); T = unit((np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)); N = np.broadcast_to(np.asarray(N, float), P.shape); N = unit(N - T * (N * T).sum(1, keepdims=True)); O = np.cross(T, N)
    A = np.asarray(profile, float); return grid(name, surface, P[:, None] + O[:, None] * A[None, :, :1] + N[:, None] * A[None, :, 1:2], closed, closed_profile, flip=flip, sharp=sharp, caps=caps)

def ring(r, k=10, sx=1, sy=1): return [(r * sx * math.cos(a), r * sy * math.sin(a)) for a in np.linspace(0, math.tau, k, endpoint=False)]
def rod(name, surface, pts, r, k=10, up=(0, 1, 0.01), caps=True, n=0):
    """A round bar through points. n: smooth curve of n points through them. r one number or one for each point."""
    P = np.array(path([list(p) for p in pts], n)) if n else np.asarray(pts, float); T = unit(np.gradient(P, axis=0)); a = unit(np.cross(T[0], unit(up))); A = []
    for t in T: a = unit(a - t * a.dot(t)); A.append(a)
    A = np.array(A); B = np.cross(T, A); r = np.atleast_1d(np.asarray(r, float)); R = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r); g = np.linspace(0, math.tau, k, endpoint=False); return grid(name, surface, P[:, None] + (A[:, None] * np.cos(g)[None, :, None] + B[:, None] * np.sin(g)[None, :, None]) * R[:, None, None], False, True, caps=caps, sharp=50)
def lathe(name, surface, prof, at, F, k=24, sharp=40, flip=False):
    """prof [(radius, height)] turned about the third column of F."""
    F = np.asarray(F); g = np.linspace(0, math.tau, k, endpoint=False); A = np.asarray(prof, float); P = np.array([[np.asarray(at) + F[:, 0] * r * math.cos(a) + F[:, 1] * r * math.sin(a) + F[:, 2] * h for r, h in A] for a in g]); return grid(name, surface, P, True, False, flip=flip, sharp=sharp)

def cell(rect, u, v): x0, y0, x1, y1 = rect; return (x0 + u * (x1 - x0)) / 1024, 1 - (y0 + (1 - v) * (y1 - y0)) / 512  # a place in the printed sheet v-print
def decal(o, at, F, size, rect):
    """Lays a piece of the printed sheet on a flat part."""
    F = np.asarray(F); lay = o.data.uv_layers['UVMap']
    for l in o.data.loops: d = (np.array(o.data.vertices[l.vertex_index].co) - at) @ F; lay.data[l.index].uv = cell(rect, d[0] / size[0] + .5, d[1] / size[1] + .5)

# ---- out to pack.mjs
IDS = ['paint', 'crackle', 'black', 'vinyl', 'cloth', 'steel', 'ply', 'rubber', 'bone', 'dials', 'paper', 'wood', 'thread', 'pit', 'lamp', 'milk', 'grip', 'parcel', 'pane', 'bulb', 'oilskin', 'felt']; blob = bytearray(); meta = {}
def corners(me, uv2=True):
    """Every corner of every triangle: place, normal, uv, light uv, kind."""
    me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', t); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); N = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', N); U = np.empty(len(me.loops) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', U); L = np.zeros(len(me.loops) * 2)
    if 'Light' in me.uv_layers: me.uv_layers['Light'].data.foreach_get('uv', L)
    mi = np.empty(len(me.loop_triangles), int); me.loop_triangles.foreach_get('material_index', mi); return P.reshape(-1, 3)[vi[t]], N.reshape(-1, 3)[t], U.reshape(-1, 2)[t], L.reshape(-1, 2)[t], np.repeat(mi, 3)
def put_out(name, P, N, U, L, K):
    U = np.clip((U + 2) / 8, 0, 1); assert name == 'x' or (U.min() > 0 and U.max() < 1), (name, U.min(0), U.max(0)); q = np.concatenate([np.round(P * 2e4), np.round(N * 500), np.round(U * 65535), np.round(np.clip(L, 0, 1) * 65535), K[:, None]], 1).astype(np.int64); q, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    c = np.zeros((len(first), 4), np.uint8); c[:, 0] = K[first]; c[:, 3] = 255; meta[name] = dict(v=len(first), f=len(tri), at=len(blob)); [blob.extend(a.tobytes()) for a in (P[first].astype(np.float32), N[first].astype(np.float32), np.round(U[first] * 65535).astype(np.uint16), np.round(np.clip(L[first], 0, 1) * 65535).astype(np.uint16), c, tri.astype(np.uint32))]
def write(name): open(f'{WORK}/{name}.bin', 'wb').write(blob); json.dump(meta, open(f'{WORK}/{name}.json', 'w')); print('DUMP', {n: (m['v'], m['f']) for n, m in meta.items()})
