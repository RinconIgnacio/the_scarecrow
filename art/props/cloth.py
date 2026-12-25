# What needs Blender: the stock made small, sacks and coats by cloth simulation. Everything is kept in out/*.npz, delete one to make it again.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *
from shop import *
from mathutils.bvhtree import BVHTree
STOCK = json.load(open(OUT + 'stock.json')) if os.path.exists(OUT + 'stock.json') else {}
def keep(name, f):
    p = OUT + name + '.npz'
    if not os.path.exists(p): s = f(); np.savez(p, P=s.P, N=s.N, U=s.U, C=s.C, K=s.K, F=s.F); print('made', name, s.tris, flush=True)
    d = np.load(p); return Soup(d['P'], d['N'], d['U'], d['C'], d['K'], d['F'])
def soup(o, lay, col=0xffffff, uvk=None): # from a Blender mesh, one point per corner, then the same ones together
    me = o.data; me.calc_loop_triangles(); W = o.matrix_world; n = len(me.loops); vi = np.zeros(n, int); me.loops.foreach_get('vertex_index', vi); co = np.array([W @ v.co for v in me.vertices]); nn = np.zeros(n * 3); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3) @ np.linalg.inv(np.array(W.to_3x3())); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    uv = np.zeros(n * 2); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1) if uvk is None else uv * uvk
    F = np.array([t.loops[:] for t in me.loop_triangles]); P = co[vi]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); nn = np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1)
    key = np.concatenate([vi[:, None], np.round(uv * 4096), np.round(nn * 12)], 1).astype(np.int64); _, a, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return make(P[a], nn[a], uv[a], inv.reshape(-1)[F], lay, col)
def less(o, tris): # fewer triangles
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); k = tris / max(1, len(o.data.polygons))
    if k < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = k; apply(o)
    return o
def stock(name, tris, drop=()):
    def f():
        reset(); bpy.ops.import_scene.gltf(filepath=STOCK[name]); l = [o for o in bpy.data.objects if o.type == 'MESH' and not any(d in o.name for d in drop)]; bpy.context.view_layer.update()
        for o in l: m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Matrix(); o.modifiers.clear()
        o = join(l, name); o.data.shade_smooth(); s = soup(less(o, tris), name); lo, hi = s.P.min(0), s.P.max(0); s.P = s.P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; return s
    return keep(f'{name}-{tris}', f)
def simulate(o, frames, colliders=(), mass=.3, stiff=20, bend=.4, damp=2, pressure=0, pins=None, selfc=True):
    for c in colliders: c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .004; c.collision.cloth_friction = 12
    if pins: g = o.vertex_groups.new(name='pin'); g.add(pins, 1, 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff * .4; c.bending_stiffness = bend; c.air_damping = damp
    if pins: c.vertex_group_mass = 'pin'; c.pin_stiffness = 1
    if pressure: c.use_pressure = True; c.uniform_pressure_force = pressure
    q = m.collision_settings; q.collision_quality = 2; q.distance_min = .003; q.use_self_collision = selfc; q.self_distance_min = .003; s = bpy.context.scene; s.frame_end = frames; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = bpy.data.objects.new(o.name, me); bpy.context.collection.objects.link(n); me.shade_smooth(); return n
def thread(p, q, out, r=.0022, col=0x0c0a0a): # one stitch: up out of the cloth and back
    p, q, out = (np.array(v, float) for v in (p, q, out)); return tube([p - out * .003, p + out * .003, q + out * .003, q - out * .003], r, 3, 'cloth', col, 8, False)
def sack(seed, tris=1100, w=.40, h=.54, res=.011):
    """An empty sack over a round wooden head on the wall, eyes and a sewn mouth. The top is at 0, 0, 0, the wall behind at z = -.13, it looks to +z."""
    def f():
        reset(); r = np.random.default_rng(seed); nx, nz = int(w / res), int(h / res); V = []; U = []; F = []; idx = {}
        for side in (0, 1):
            for j in range(nz + 1):
                for i in range(nx + 1):
                    if side and (i in (0, nx) or j == nz): idx[side, i, j] = idx[0, i, j]; continue
                    x, z = (i / nx - .5) * w, j / nz * h - h; f_ = math.sqrt(max(0, 1 - (abs(x) / (w / 2)) ** 2)); e = math.sqrt(min(1, -z / .10))
                    idx[side, i, j] = len(V); V.append(Vector((x * (.80 - .16 * f_ * 0), (-1 if side == 0 else 1) * (.002 + .118 * f_ * e), z + .012))); U.append((x + side * .6 + seed * .37, z + seed * .21))
        for side in (0, 1):
            for j in range(nz):
                for i in range(nx): q = (idx[side, i, j], idx[side, i + 1, j], idx[side, i + 1, j + 1], idx[side, i, j + 1]); F.append(q if side == 0 else q[::-1])
        o = obj('sack', V, F, U); bpy.ops.mesh.primitive_plane_add(size=3, location=(0, .125, -.3), rotation=(math.pi / 2, 0, 0)); wall = bpy.context.object
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, -.118), segments=32, ring_count=24); head = bpy.context.object; head.scale = (.086, .098, .118); bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
        o = simulate(o, 50, [wall, head], .24, 16, .5, 3); me = o.data; at = lambda x, z: np.array(me.vertices[idx[0, int(np.clip((x / w + .5) * nx, 0, nx)), int(np.clip((z + h) / h * nz, 0, nz))]].co)
        ey = -.150 + r.uniform(-.01, .01); holes = [(-.056 + r.uniform(-.005, .005), ey, .034, .030), (.056 + r.uniform(-.005, .005), ey + r.uniform(-.012, .012), .031, .033)]; g = r.uniform(0, TAU, 6)
        def rho(x, z): # under 1 inside an eye; and the nearest point on its ragged edge
            best = (9, None)
            for k, (a, b, p, q) in enumerate(holes):
                an = math.atan2((z - b) / q, (x - a) / p); e = 1 + .10 * math.sin(3 * an + g[k]) + .07 * math.sin(7 * an + g[k + 2]) + .05 * math.sin(13 * an + g[k + 4]); d = math.hypot((x - a) / p, (z - b) / q) / e
                if d < best[0]: best = (d, (a + math.cos(an) * p * e, b + math.sin(an) * q * e))
            return best
        C = np.array([v.co for v in me.vertices]); inside = lambda x, z: rho(x, z)[0] < 1
        def smooth_at(x, z):
            i, j = np.clip((x / w + .5) * nx, 0, nx - .001), np.clip((z + h) / h * nz, 0, nz - .001); a, b = int(i), int(j); i -= a; j -= b; return (C[idx[0, a, b]] * (1 - i) + C[idx[0, a + 1, b]] * i) * (1 - j) + (C[idx[0, a, b + 1]] * (1 - i) + C[idx[0, a + 1, b + 1]] * i) * j
        st = []; G = lambda v: (v[0], v[2], -v[1])
        for k in range(9): x = (k - 4) * .017; z = -.232 + .016 * (k - 4) ** 2 / 16 + r.uniform(-.004, .004); l = r.uniform(.013, .02); st.append(thread(G(at(x + r.uniform(-.005, .005), z + l)), G(at(x, z - l)), (0, 0, 1), .0026))
        st.append(tube([np.array(G(at(x, -.232 + .016 * (x / .068) ** 2))) + (0, 0, .002) for x in np.linspace(-.078, .078, 12)], .0022, 4, 'cloth', 0x0c0a0a, 8, False))
        for j in range(nz + 1):
            for i in range(nx + 1):
                d, e = rho((i / nx - .5) * w, j / nz * h - h)
                if .62 < d < 1.34: me.vertices[idx[0, i, j]].co = smooth_at(*e)
        for (a, b, p, q) in holes: # loose ends of the weave
            for k in range(9):
                an = r.uniform(0, TAU); d, e = rho(a + math.cos(an) * p, b + math.sin(an) * q); v = G(smooth_at(*e)); l = r.uniform(.006, .016); st.append(tube([v, (v[0] - math.cos(an) * l * .5, v[1] - math.sin(an) * l * .4, v[2] + .004), (v[0] - math.cos(an) * l, v[1] - math.sin(an) * l * .6 - .004, v[2] + .003)], [.0012, .0009, .0004], 3, 'burlap', 0xc0b090, 8, False))
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); kill = []; k = 0
        for j in range(nz):
            for i in range(nx):
                if inside(((i + .5) / nx - .5) * w, (j + .5) / nz * h - h): kill.append(bm.faces[k])
                k += 1
        bmesh.ops.delete(bm, geom=kill, context='FACES'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(me.polygons); d.use_symmetry = False; apply(o)
        s = soup(o, 'burlap', 0xffffff, 2.6); return add([s] + st)
    return keep(f'sack-{seed}-{tris}', f)
FORM_K = .85
def form(tris=1400): return stock('form', tris).at(k=FORM_K)
def coat(seed, hem, tris=2600, lay='cloth', col=0x3a322b, sleeves=(1, 1), gap=.34, lining=0x8a7a5c, stripe=None, neck=None):
    """The start of a coat round the dress form. hem = height over the floor. It opens to +z."""
    def f():
        reset(); r = np.random.default_rng(seed); s = form(6000); bv = BVHTree.FromPolygons([Vector((p[0], -p[2], p[1])) for p in s.P], s.F.tolist()); b = obj('form', [(p[0], -p[2], p[1]) for p in s.P], s.F.tolist())
        c = Vector((0, 0, 1.24)); nu, V, U = 60, [], []; rows = [('a', a) for a in np.radians(np.linspace(66, 4, 9))] + [('y', y) for y in np.linspace(1.22, hem, int((1.22 - hem) / .022))]; last = {}; ln = 0
        for j, (kind, v) in enumerate(rows):
            for i in range(nu + 1):
                t = -math.pi / 2 + gap / 2 + (TAU - gap) * i / nu; d = Vector((math.cos(t), math.sin(t), 0)); o_ = c if kind == 'a' else Vector((0, 0, v)); dd = (d * math.cos(v) + Vector((0, 0, math.sin(v)))) if kind == 'a' else d
                h = bv.ray_cast(o_, dd); rr = h[3] if h[0] else None; prev = last.get(i, .15)
                if kind == 'a': rr = (rr or .16) + .012; p = o_ + dd * rr; last[i] = math.hypot(p.x, p.y)
                else: k = (1.22 - v) / max(.01, 1.22 - hem); rr = max((rr or 0) + .014, prev * .992, .12 + .07 * k) + (.0035 * k if True else 0) + .012 * k * math.sin(t * 7 + seed) ; last[i] = rr; p = o_ + dd * rr
                V.append(p); U.append((i / nu * 1.0, (j * .022)))
        F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(len(rows) - 1) for i in range(nu)]; me = obj('coat', V, [q[::-1] for q in F], U); o = simulate(me, 34, [b], .35, 22, 1.4, 2, 0, [i for i in range((nu + 1) * 3)], False)
        P = np.array([v.co for v in o.data.vertices]); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); at = lambda j, i: P[j * (nu + 1) + i]; ex = []
        # basting: long white stitches down both fronts and round the waist, a raw canvas edge inside
        for i0, sg in ((1, 1), (nu - 1, -1)):
            for j in range(9, len(rows) - 3, 3): p, q = at(j, i0), at(j + 2, i0); ex.append(thread(p, q, (0, 0, 1), .0024, 0xd8d0bc))
        w = 9 + int(.30 / .022)
        if w < len(rows) - 2:
            for i in range(2, nu - 2, 3): p, q = at(w, i), at(w, i + 2); n = np.array([p[0], 0, p[2]]); ex.append(thread(p, q, n / np.linalg.norm(n), .0024, 0xd8d0bc))
        # collar: stands up round the neck and falls over
        nk = [at(0, i) for i in range(0, nu + 1, 3)]; m = len(nk) - 1
        def col_(u, v): p = nk[int(round(u * m))]; n = np.array([p[0], 0, p[2]]); n /= np.linalg.norm(n) + 1e-9; k = [(0, -.004), (.006, .034), (.022, .042), (.045, .022), (.064, -.018)][int(round(v * 4))]; e = 1 + .5 * abs(u * 2 - 1) ** 4; return p + n * k[0] * e + np.array([0, k[1], 0])
        ex.append(grid(col_, m, 4, lay, col if neck is None else neck, 3, (.5, .12)))
        if stripe is not None: # the bright band of a driver's jacket
            j0 = 9 + 4; q = np.array([[at(j, i) for i in range(nu + 1)] for j in range(j0, j0 + 4)]); d = q * [1, 0, 1]; d /= np.linalg.norm(d, axis=2, keepdims=True); q = q + d * .004; ex.append(grid(lambda u, v: q[int(round(v * 3)), int(round(u * nu))], nu // 2, 3, lay, stripe, 3, (1, .07)))
        for sg, on in ((1, sleeves[0]), (-1, sleeves[1])):
            sh = np.array([sg * .165, 1.335, 0.])
            if not on: # an armhole with nothing in it yet, tacked round
                for k in range(9): a = k / 9 * TAU; p = np.array([sg * .178, 1.255 + math.sin(a) * .075, math.cos(a) * .06]); q = p + np.array([0, math.cos(a), -math.sin(a)]) * .03; ex.append(thread(p, q, (sg, 0, 0), .0024, 0xd8d0bc))
                continue
            ln_ = .60 if hem < .9 else .56; ph = r.uniform(0, 6)
            def sl(u, v): g = u * TAU; R_ = (.082 - .026 * v) * (1 + .07 * math.sin(3 * g + v * 9 + ph) * min(1, v * 3)); x = sg * (.012 + .055 * v + .02 * math.sin(v * 3)); y = -v * ln_; cr = .006 * math.sin(v * 38 + math.sin(g) * 2 + ph) * math.exp(-((v - .5) / .22) ** 2); return sh + np.array([x + math.cos(g) * (R_ * .62 + cr), y + (.03 * math.cos(g) * -sg * (1 - v) if v < .3 else 0), math.sin(g) * (R_ + cr) + .02 * v])
            ex.append(grid(sl, 12, 18, lay, col, 2.4, (.45, ln_)))
            if stripe is not None: mid_ = lambda v: sh + np.array([sg * (.012 + .055 * v + .02 * math.sin(v * 3)), -v * ln_, .02 * v]); ex.append(grid(lambda u, v: (lambda p, c: c + (p - c) * 1.06)(sl(u, .60 + .14 * v), mid_(.60 + .14 * v)), 12, 3, lay, stripe, 3, (.4, .08)))
        cs = soup(less(o, tris - sum(e.tris for e in ex if e.K[0] == L[lay] and e.tris > 100)), lay, col, 2.4); return add([cs] + ex)
    return keep(f'coat-{seed}-{hem}-{tris}', f)
