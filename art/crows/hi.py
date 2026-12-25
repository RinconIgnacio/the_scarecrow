"""Step 3. The fine scarecrow, in his coat or in a driver's jacket, and the sheets round it.   ../b.sh crows/hi.py -- coat|driver"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grid import *
KIND = sys.argv[-1]; COAT = KIND == 'coat'
bpy.ops.wm.open_mainfile(filepath=W + '/cut.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 8; s.cycles.use_denoising = True; random.seed(5); np.random.seed(5); rnd = random.uniform
G = {} # name: sheet, rect, closed, near rows and columns, far rows and columns, which quads hold cloth
CM = material('coat', OUT + '/cloth-color.png', OUT + '/cloth-normal.png'); N, L = CM.node_tree.nodes, CM.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(OUT + '/cloth-orm.png'); t.image.colorspace_settings.name = 'Non-Color'; q = N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0], q.inputs[0]); L.new(q.outputs[1], next(x for x in N if x.type == 'BSDF_PRINCIPLED').inputs['Roughness'])
sack_ = lambda name, col, seed, low=None, amt=.6: dirt(material(name, W + '/burlap.png', W + '/burlap_n.png', col, .97), amt, 7, (.22, .17, .12), seed, low)
BURLAP = sack_('burlap', (.60, .50, .38), 1, (.86, 1.05), .8); HEAD = sack_('sack', (.74, .62, .47), 4, amt=.8); OLD = sack_('patch', (.30, .25, .2), 9)
YARN = material('yarn', color=(.012, .011, .012), rough=.8); DARK = material('dark', color=(.004, .0035, .003), rough=1); STRAW = dirt(material('straw', color=(.56, .42, .2), rough=.75), .8, 30, (.35, .27, .18)); ROPE = material('rope', STAGE + '/Rope001/Rope001_1K-JPG_Color.jpg', STAGE + '/Rope001/Rope001_1K-JPG_NormalGL.jpg', (.75, .66, .52)); WOOD = material('wood', STAGE + '/dark_wooden_planks/dark_wooden_planks_diff_1k.jpg', STAGE + '/dark_wooden_planks/dark_wooden_planks_nor_gl_1k.jpg', (1.25, 1.12, .92), .85); LINEN = sack_('linen', (1.15, 1.08, .95), 3, amt=.45); WEB = material('web', color=(.16, .125, .085), rough=.9)

# ---- the coat, without his own back and belly -----------------------------------------------------------------------
img = bpy.data.images.load(OUT + '/cloth-color.png'); w = img.size[0]; px = np.empty(w * w * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(w, w, 4)[..., :3]
def clean(o, legs=False, least=260):
    """Skin has the colour of ash, cloth is brown: so his belly can be told from his lapels. Wing roots are orange."""
    me = o.data; uv = np.empty(len(me.loops) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); n = len(me.polygons); T3 = np.array([p.vertices[:] for p in me.polygons]); C3 = np.array([p.center[:] for p in me.polygons]); rgb = np.zeros((n, 3)); nv = len(me.vertices)
    c = uv.reshape(n, 3, 2)
    for a_, b_ in ((.6, .2), (.2, .6), (.2, .2), (1 / 3, 1 / 3)): q = np.clip((c[:, 0] * a_ + c[:, 1] * b_ + c[:, 2] * (1 - a_ - b_)) * w, 0, w - 1).astype(int); rgb += px[q[:, 1], q[:, 0]] / 4
    x, y, z = C3.T; r, g, b = rgb.T; bad = (r > .12) & (r > b * 2.2)
    if not legs:
        ash = ((b > r * .80) & (rgb.sum(1) > .10)).astype(float); zone = (y < .08) & (z > .98) & (z < 1.86) & (abs(x) < .23); ash[~zone] = 0
        for _ in range(6): v = np.zeros(nv); k = np.zeros(nv); np.add.at(v, T3, ash[:, None]); np.add.at(k, T3, 1); ash = (v / np.maximum(k, 1))[T3].mean(1); ash[~zone] = 0
        bad |= ash > .42; bad |= (y < .045) & (abs(x) < np.interp(z, [.95, 1.2, 1.32, 1.5, 1.7, 1.8, 1.87, 1.9], [.14, .165, .16, .135, .10, .08, .06, 0])); print('ash', (ash > .42).sum(), 'lapel colour', np.median(rgb[zone & (ash < .2)], 0).round(3), 'skin', np.median(rgb[zone & (ash > .8)], 0).round(3))
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(bad)[0]], context='FACES')
    seen = set() # scraps left alone in the air
    for v0 in list(bm.verts):
        if v0 in seen: continue
        st = [v0]; seen.add(v0); isl = [v0]
        while st:
            for e in st.pop().link_edges:
                for q in e.verts:
                    if q not in seen: seen.add(q); st.append(q); isl.append(q)
        if len(isl) < least: bmesh.ops.delete(bm, geom=isl, context='VERTS')
    bm.to_mesh(me); bm.free(); print(o.name, 'took away', int(bad.sum())); me.materials.clear(); me.materials.append(CM); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); me.shade_smooth()
coat, hat, legs = (bpy.data.objects[k] for k in ('coat', 'hat', 'legs')); clean(coat); clean(legs, True); clean(hat, True, 2000)
UP = .02 # his arms are a finger under the bar
for o in (coat, hat): o.data.transform(Matrix.Translation((0, 0, UP)))
if COAT:
    inner = lambda c: ~((np.abs(c[:, 0]) < .19) & (c[:, 1] < -.0) & (c[:, 1] > -.115 - .02 * (c[:, 2] < 1.5)) & (c[:, 2] > 1.0) & (c[:, 2] < 1.8))
    bt = tree(coat, lambda c: (np.abs(c[:, 0]) < np.where(c[:, 2] > 1.5, .30, 9)) & inner(c))
    ph = np.radians(np.linspace(14, 346, 121)); out = np.stack([np.sin(ph), -np.cos(ph), 0 * ph], 1); at, way = [], []
    for z in np.linspace(.13, 1.56, 53): at.append(np.tile((0, .02, z), (121, 1))); way.append(out)
    for e in np.radians(np.linspace(6, 74, 15)): at.append(np.tile((0, .02, 1.56), (121, 1))); way.append(out * math.cos(e) + np.array((0, 0, math.sin(e))))
    S, ok = wrap(bt, np.array(at)[::-1], np.array(way)[::-1], .75, soft=2, near=.03); G['body'] = dict(S=S, ok=ok, rect=(8, 8, 1192, 1048), near=(21, 36), far=(8, 14))
    at = [np.tile((0, .05, z), (61, 1)) for z in np.linspace(1.98, 1.80, 9)]; ph = np.radians(np.linspace(20, 340, 61)); out = np.stack([np.sin(ph), -np.cos(ph), 0 * ph], 1); ct = tree(coat, lambda c: (np.abs(c[:, 0]) < .2) & (c[:, 2] > 1.74)); S, ok = wrap(ct, np.array(at), np.tile(out, (9, 1, 1)), .3, soft=1, near=.04); G['collar'] = dict(S=S, ok=ok, rect=(8, 1056, 648, 1192), near=(3, 16), far=(1, 6))
else: exec(open(HERE + '/jacket.py').read())
# ---- one sleeve, used on both sides
st = tree(coat, lambda c: (c[:, 0] > .2) & (c[:, 2] > 1.4)); xs = np.linspace(.21, .95 if COAT else .80, 41); a = np.linspace(0, 2 * np.pi, 37) + math.pi * .75; out = np.stack([0 * a, -np.sin(a), np.cos(a)], 1); at = np.array([np.tile((x, .02, 1.775 - .02 * max(0, (x - .3)) - .06 * max(0, x - .74) / .2), (37, 1)) for x in xs]); S, ok = wrap(st, at, np.tile(out, (41, 1, 1)), .34, True, soft=1); G['sleeve'] = dict(S=S, ok=ok, rect=(1200, 8, 1656, 700), near=(12, 10), far=(3, 5), closed=True, flip=True)
if COAT:
    # ---- the hat: over the crown, down its side, out along the brim and back under it
    ht = tree(hat); c0 = np.array((0., -.02)); ph = np.linspace(0, 2 * np.pi, 73); rows, okr = [], []
    def down(r, z0, d): 
        p, k = [], []
        for j, f in enumerate(ph):
            rr = r[j] if hasattr(r, '__len__') else r; h = ht.ray_cast(Vector((c0[0] + math.sin(f) * rr, c0[1] - math.cos(f) * rr, z0)), Vector((0, 0, d)), .5)[0]; k.append(h is not None); p.append((c0[0] + math.sin(f) * rr, c0[1] - math.cos(f) * rr, h.z if h else np.nan))
        return np.array(p), np.array(k)
    edge = np.zeros(73)
    for j, f in enumerate(ph):
        for r in np.arange(.34, .15, -.002):
            if ht.ray_cast(Vector((c0[0] + math.sin(f) * r, c0[1] - math.cos(f) * r, 2.6)), Vector((0, 0, -1)), .7)[0]: edge[j] = r - .003; break
    edge[-1] = edge[0]; print('brim', edge.min(), edge.max())
    for r in (.004, .03, .055, .08): rows.append(down(r, 2.6, -1)[0])
    top = np.nanmean(rows[-1][:, 2]); brim = np.nanmean(down(.15, 2.6, -1)[0][:, 2]); print('crown', top, 'brim', brim)
    for z in np.linspace(top - .015, brim + .012, 7):
        p = []
        for f in ph: d = Vector((math.sin(f), -math.cos(f), 0)); h = ht.ray_cast(Vector((*c0, z)) + d * .2, -d, .2)[0]; p.append(tuple(h) if h and (h - Vector((*c0, z))).length > .05 else (np.nan,) * 3)
        rows.append(np.array(p))
    for k in (.13, .35, .6, .85, 1): rows.append(down(.125 + (edge - .125) * k, 2.6, -1)[0])
    for k in (.99, .8, .55, .3, 0): rows.append(down(.115 + (edge - .115) * k, 1.95, 1)[0])
    S = np.array(rows); 
    for i in range(len(S)):
        for a in range(3):
            g = np.isnan(S[i, :, a]); S[i, g, a] = np.interp(ph[g], ph[~g], S[i, ~g, a], period=2 * np.pi) if (~g).any() else 0
    S[-5:, :, 2] = np.minimum(S[-5:, :, 2], np.array([S[-6 - k, :, 2] for k in range(5)]) - .002); S[:, -1] = S[:, 0]; G['hat'] = dict(S=S, ok=np.ones(S.shape[:2], bool), rect=(1200, 712, 1880, 1048), near=(20, 30), far=(5, 9), closed=True)
    hat.data.materials.clear(); hat.data.materials.append(CM); hat.data.polygons.foreach_set('material_index', [0] * len(hat.data.polygons)); hat.data.shade_smooth()
# ---- one trouser leg, hanging empty: pressed flat, drawn in and shorter
co = np.empty(len(legs.data.vertices) * 3); legs.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); k = np.clip((1.02 - co[:, 2]) / .9, 0, 1); co[:, 0] -= np.sign(co[:, 0]) * .165 * k; co[:, 1] = co[:, 1] * (.8 - .3 * k) + .02; co[:, 2] = 1.03 - (1.03 - co[:, 2]) * .80; legs.data.vertices.foreach_set('co', co.ravel()); legs.data.update()
lt = tree(legs, lambda c: c[:, 0] > .0); z = np.linspace(.98, .28, 31); a = np.linspace(0, 2 * np.pi, 33) + math.pi; out = np.stack([np.sin(a), -np.cos(a), 0 * a], 1); mid = []
for zz in z: q = co[(abs(co[:, 2] - zz) < .03) & (co[:, 0] > .01)]; mid.append((np.median(q[:, 0]) if len(q) else .1, np.median(q[:, 1]) if len(q) else .02, zz))
mid = np.array(mid); mid[:, 0] = np.convolve(np.pad(mid[:, 0], 3, 'edge'), np.ones(7) / 7, 'valid'); S, ok = wrap(lt, np.repeat(mid[:, None], 33, 1), np.tile(out, (31, 1, 1)), .3, True, soft=1); G['leg'] = dict(S=S, ok=ok, rect=(1200, 1056, 1560, 1640), near=(8, 8), far=(2, 4), closed=True)

# ---- the stuffed sack inside ------------------------------------------------------------------------------------------
def lump(f, z, fine=True):
    """How far the sack stands out: a full belly, tied at the waist, tied shut below, creased where it is tied."""
    r = np.interp(z, [.80, .86, .90, .95, 1.05, 1.13, 1.17, 1.21, 1.32, 1.45, 1.62, 1.74, 1.82], [.06, .05, .032, .09, .150, .158, .140, .160, .186, .180, .165, .125, .075]); x, y = math.sin(f), -math.cos(f); e = 1 / math.hypot(x / 1.22, y / .92); n = noise.noise(Vector((x * 1.6, y * 1.6, z * 5))) * .018
    if fine:
        tie = math.exp(-((z - .90) / .07) ** 2) * .9 + math.exp(-((z - 1.17) / .06) ** 2) * .5 + math.exp(-((z - 1.80) / .10) ** 2) * .5; n += tie * .012 * (math.sin(f * 17 + noise.noise(Vector((f * 2, z * 3, 1))) * 5) + .5 * math.sin(f * 31 + z * 9)); n += noise.noise(Vector((x * 6, y * 6, z * 7))) * .006 + abs(noise.noise(Vector((f * 3 + z * 6, z * 3 - f, 4)))) * .010
    return Vector((x * r * e, y * r * e + .02 - .02 * math.exp(-((z - 1.3) / .2) ** 2), z + (0 if not fine else noise.noise(Vector((f, z * 4, 9))) * .004)))
fs = np.radians(np.linspace(-115, 115, 24 * 8 + 1)); zs = np.linspace(1.82, .80, 24 * 9 + 1); V = [lump(f, z) for z in zs for f in fs]; m = len(fs); U = [(f * .18 * 3.2, z * 3.2) for z in zs for f in fs]; F = [((i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1, i * m + j) for i in range(len(zs) - 1) for j in range(m - 1)]; torso = obj('torso', V, F, U, BURLAP); tt = tree(torso)
S = np.array([[lump(f, z, False) for f in np.radians(np.linspace(-115, 115, 25))] for z in np.linspace(1.82, .80, 25)]); TORSO = dict(S=S, ok=np.ones(S.shape[:2], bool), rect=(1568, 1056, 1888, 1560), near=(12, 10), far=(3, 4))
on = {k: [] for k in ('body', 'collar', 'sleeve', 'hat', 'leg', 'torso', 'head0', 'head1', 'head2', 'head3')} | ({} if COAT else {'peak': [], 'lash': ropes})
if COAT: G['torso'] = TORSO
on['torso'] += [thread(f'seam{i}', tt, [(.012 + rnd(-.004, .004), z), (.045 + rnd(-.01, .01), z - .012 + rnd(-.01, .01))], .0028, YARN) for i, z in enumerate(np.arange(1.70, 1.22, -.034))]
def ring(name, c, r, z, tilt=0, rr=.008, mat=ROPE, axis='z', wob=.004, squash=1): 
    P = []
    for i in range(49): f = i / 48 * math.tau; q = Vector((math.cos(f) * r, math.sin(f) * r * squash, math.sin(f + 1) * tilt + noise.noise(Vector((math.cos(f) * 2, math.sin(f) * 2, r * 40 + z * 9))) * wob)); P.append(Vector((c[0], c[1], z)) + (q if axis == 'z' else Vector((q.z, q.x, q.y))))
    return tube(name, P, [rr] * 49, 8, mat, 12, caps=False)
def tight(name, bvh, z, rr, mat, tilt=0, c=(0, .02)): # a rope pulled round something
    P = []
    for i in range(65): f = i / 64 * math.tau * .64 - math.tau * .32; d = Vector((math.sin(f), -math.cos(f), 0)); h = bvh.ray_cast(Vector((*c, z + tilt * math.sin(f))) + d * .5, -d, .5)[0]; P += [h + d * rr * .7] if h else []
    return tube(name, P, [rr] * len(P), 8, mat, 12, caps=False)
def lash(name, pts): # he is tied to his bar: rope across the chest
    P = []
    for q in path([(p[0], 0, p[1]) for p in pts], 30): h = tt.ray_cast(Vector((q.x, -.6, q.z)), Vector((0, 1, 0)), 1)[0]; P += [h + Vector((0, -.005, 0))] if h else []
    return tube(name, P, [.0085] * len(P), 8, ROPE, 12)
on['torso'] += [lash('lash0', [(-.115, 1.77), (-.03, 1.55), (.08, 1.36), (.16, 1.24)]), lash('lash1', [(.115, 1.765), (.04, 1.58), (-.06, 1.38), (-.16, 1.22)]), tight('lash2', tt, 1.41, .0085, ROPE, .02), tight('lash3', tt, 1.392, .0085, ROPE, .012)]
on['torso'] += [tight('belt', tt, 1.172, .009, ROPE, .012), tight('belt2', tt, 1.156, .009, ROPE, -.008), tight('tie', tt, .902, .007, ROPE), tight('tie2', tt, .892, .007, ROPE, .004)]

if COAT:
    # ---- a square of sacking sewn over his back, where the wings came through, and ropes on the sleeve
    B = G['body']['S']; cx = lambda f, z: None; bodyT = BVHTree.FromPolygons([tuple(p) for p in B.reshape(-1, 3)], [(i * 121 + j, i * 121 + j + 1, (i + 1) * 121 + j + 1, (i + 1) * 121 + j) for i in range(len(B) - 1) for j in range(120)])
    nx, nz = 90, 84; V, U, ij, F = [], [], {}, []
    for i in range(nz + 1):
        for j in range(nx + 1):
            x = (j / nx - .5) * (.42 + .10 * i / nz) + .02; z = 1.27 + i / nz * .49 + .03 * (j / nx - .5); h = bodyT.ray_cast(Vector((x, .9, z)), Vector((0, -1, 0)), 1.2)[0]; e = min(j, nx - j, i * .9, (nz - i) * .9) / 3 + noise.noise(Vector((x * 14, z * 14, 2))) * 1.7
            if h is None or e < 0: continue
            ij[i, j] = len(V); n = noise.noise(Vector((x * 9, z * 9, 7))) * .004 + noise.noise(Vector((x * 30, z * 24, 3))) * .0016; V.append(h + Vector((0, .013 + n - (.006 if e < .5 else 0), 0))); U.append((x * 3.2 + 3, z * 3.2))
    for (i, j) in ij:
        q = [ij.get(k) for k in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]
        if None not in q: F.append(q[::-1])
    patch = obj('patch', V, F, U, OLD); pt = tree(patch); on['body'] += [patch]; back = Vector((0, 1, 0))
    def sew(a, b, n, r=.0028, l=.036):
        for i in range(n): t = (i + .5) / n; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; d = Vector((-(b[1] - a[1]), b[0] - a[0])).normalized() * l / 2; k = rnd(-.007, .007); on['body'].append(thread(f'sew{len(on["body"])}', BOTH, [(x - d.x + k, z - d.y), (x + d.x - k, z + d.y + rnd(-.005, .005))], r, YARN, frm=back))
    BOTH = BVHTree.FromPolygons([tuple(p) for p in B.reshape(-1, 3)] + [tuple(v.co) for v in patch.data.vertices], [(i * 121 + j, i * 121 + j + 1, (i + 1) * 121 + j + 1, (i + 1) * 121 + j) for i in range(len(B) - 1) for j in range(120)] + [tuple(k + B.shape[0] * 121 for k in p.vertices) for p in patch.data.polygons])
    sew((-.18, 1.26), (-.23, 1.73), 13); sew((.22, 1.30), (.27, 1.76), 12); sew((-.17, 1.265), (.21, 1.29), 11); sew((-.2, 1.735), (.24, 1.765), 10)
sl = lambda x, k: float(np.median(np.linalg.norm(G['sleeve']['S'][np.argmin(abs(xs - x)), :, 1:] - np.array((.02, 1.775 - .02 * max(0, x - .3))), axis=1))) + k
def cinch(x, rr=.0075, turns=2):
    for t in range(turns): 
        P = []
        for i in range(49): f = i / 48 * math.tau; d = Vector((0, math.cos(f), math.sin(f))); c = Vector((x + (t - turns / 2) * rr * 2.1 + .006 * math.sin(f + t), .02, 1.775 - .02 * max(0, x - .3))); h = st.ray_cast(c + d * .3, -d, .28)[0]; P.append(h + d * rr * .4 if h else P[-1] if P else c + d * .07)
        P = [sum((P[(i + k) % 48] for k in range(-2, 3)), Vector()) / 5 for i in range(49)]; on['sleeve'].append(tube(f'cinch{x}{t}', P, [rr] * 49, 8, ROPE, 12, caps=False))
cinch(.67 if COAT else .60)
if COAT: cinch(.505, .009, 3)
else: on['body'] += extra; on['sleeve'].append(cuff); on['peak'].append(peak); on['lash'] = ropes; on['hat'].append(badge); on['body'].append(torso)
if not COAT: # his stuffing sits inside the jacket and shows only where it is torn
    for v in torso.data.vertices: v.co.x *= .80; v.co.y = .02 + (v.co.y - .02) * .72

# ---- heads ---------------------------------------------------------------------------------------------------------------
HZ = 1.845 + UP # where the sack is tied
def face(i, holes, cuts, yarn):
    with bpy.data.libraries.load(W + f'/head{i}.blend') as (a, b): b.objects = [f'head{i}']
    o = b.objects[0]; bpy.context.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(HEAD)
    for l in o.data.uv_layers[0].data: l.uv = l.uv * 3.6
    bv = tree(o); bm = bmesh.new(); bm.from_mesh(o.data); kill = []; near_ = lambda c, m: c.y < -.02 and any(math.hypot((c.x - q[0]) / q[2], (c.z - q[1]) / q[3]) < m for q in holes)
    bmesh.ops.subdivide_edges(bm, edges=list({e for f in bm.faces if near_(f.calc_center_median(), 1.6) for e in f.edges}), cuts=2, use_grid_fill=True)
    for f in bm.faces:
        c = f.calc_center_median()
        if c.y > -.02: continue
        for x, z, a, b_, tilt in holes:
            u, v = c.x - x, c.z - z; u, v = u * math.cos(tilt) + v * math.sin(tilt), v * math.cos(tilt) - u * math.sin(tilt); g = math.atan2(v, u)
            if math.hypot(u / a, v / b_) < 1 + .30 * noise.noise(Vector((math.cos(g) * 2.2, math.sin(g) * 2.2, x * 50 + i))) + .22 * noise.noise(Vector((c.x * 260, c.z * 260, i))): kill.append(f); break
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); parts = [o]
    for k, (x, z, a, b_, tilt) in enumerate(holes): # night behind the hole, loose threads round it
        h = bv.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0)), 1)[0]; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1, location=h + Vector((0, .036, 0))); d = bpy.context.object; d.scale = (a * 1.7, .030, b_ * 1.7); d.data.materials.append(DARK); d.data.shade_smooth(); parts.append(d)
        for j in range(9): g = rnd(0, math.tau); p = Vector((x + math.cos(g) * a, h.y - .001, z + math.sin(g) * b_)); q = p + Vector((-math.cos(g) * a * rnd(.3, .8), rnd(-.006, .004), -math.sin(g) * b_ * rnd(.2, .7) - rnd(0, .008))); parts.append(tube(f'fray{i}{k}{j}', path([p, (p + q) / 2 + Vector((rnd(-.003, .003), -.003, 0)), q], 5), [.0011, .001, .0009, .0008, .0005], 5, HEAD, 30))
        if k == 0:
            for j in range(4): p = Vector((x + rnd(-.4, .4) * a, h.y + .012, z - b_ * .5)); parts.append(tube(f'poke{i}{j}', [p, p + Vector((rnd(-.02, .02), -.02, -.012)), p + Vector((rnd(-.035, .035), rnd(-.045, -.03), rnd(-.05, -.02)))], [.0015, .0014, .0010], 5, STRAW, 30))
    for k, c in enumerate(cuts): parts.append(thread(f'cut{i}{k}', bv, c, .0021, YARN, dip=False))
    for k, c in enumerate(yarn): parts.append(thread(f'yarn{i}{k}', bv, c, .0030, YARN))
    parts = [p for p in parts if p]
    bpy.context.view_layer.update()
    for p in parts: p.matrix_world = Matrix.Translation((0, 0, HZ)) @ p.matrix_world
    bpy.context.view_layer.update()
    for p in parts: p.data.transform(p.matrix_world); p.matrix_world = Matrix()
    rope = [ring(f'neck{i}{k}', (0, -.004), .050, HZ - .012 + k * .013, .006, .0068) for k in range(2)]; hv = tree(o); z = np.linspace(HZ + .275, HZ - .085, 37); a = np.linspace(-math.pi, math.pi, 65); a = a - .42 * np.sin(a) # more of the picture for the face
    out = np.stack([np.sin(a), -np.cos(a), 0 * a], 1); at = np.array([np.tile((0, -.012, zz), (65, 1)) for zz in z]); way = np.tile(out, (37, 1, 1)); zc = HZ + .20
    for r in range(37): # over the top the rays come from above
        e = max(0, (z[r] - zc) / (z[0] - zc)) * 1.35
        if e > 0: at[r, :, 2] = zc; way[r] = out * math.cos(e) + np.array((0, 0, math.sin(e)))
    S, ok = wrap(hv, at, way, .3, True, soft=1); x0 = [8, 520, 1032, 1544][i]; G[f'head{i}'] = dict(S=S, ok=np.ones_like(ok), rect=(x0, 1656 if i > 1 else 1200, x0 + 496, 2040 if i > 1 else 1640), near=(16, 18), far=(5, 7), closed=True); on[f'head{i}'] += parts + rope
def cross(x, z, r=.02): return [[(x - r, z - r * 1.1), (x + r, z + r)], [(x - r * .9, z + r), (x + r * 1.1, z - r * .9)]]
def bars(line, n, l, lean=.004): 
    P = path([(p[0], 0, p[1]) for p in line], n); return [[(p.x + rnd(-lean, lean), p.z - l * rnd(.35, .62)), (p.x + rnd(-lean, lean), p.z + l * rnd(.35, .62))] for p in P]
m0 = [(-.062, .106), (-.03, .088), (.01, .090), (.045, .107), (.075, .142)]; m1 = [(-.058, .082), (0, .096), (.056, .080)]; seam = [(-.062, .235), (-.03, .19), (-.012, .13), (.012, .09), (.05, .055)]
face(0, [(-.036, .176, .021, .026, .2)], [m0], cross(.040, .180) + bars(m0, 10, .034))
face(1, [(.004, .108, .017, .027, .1)], [[(-.062, .165), (-.02, .158)], [(.022, .160), (.064, .170)]], bars([(-.06, .165), (-.02, .158)], 5, .03) + bars([(.024, .16), (.062, .17)], 5, .03))
face(2, [(.038, .170, .018, .021, 0), (-.045, .125, .011, .013, 0)], [seam], bars(seam, 12, .03, .012)); face(3, [(-.034, .160, .016, .019, 0), (.036, .163, .019, .015, .3)], [m1], bars(m1, 8, .036))

# ---- straw, bar, strap, rag: pictures of their own -----------------------------------------------------------------------
def flat(name, rect, objs, size, z0=0): # a card at y = 10 for everything that is painted on a flat piece
    w_, h_ = size; S = np.array([[(x, 10., z) for x in np.linspace(-w_ / 2, w_ / 2, 3)] for z in (h_, h_ / 2, 0)]); G[name] = dict(S=S, ok=np.ones((3, 3), bool), rect=rect, near=(1, 1), far=(1, 1)); on[name] = objs
def tuft(name, n, w_, h_, spread, seed):
    random.seed(seed); T_ = []
    for i in range(n):
        x = rnd(-.25, .25) * w_; a = (x / w_ * 2.4 + rnd(-.5, .5)) * spread; l = h_ * rnd(.45, .97); b_ = rnd(-.5, .5); y = 10 + rnd(-.012, .012); P = [Vector((x + math.sin(a + b_ * t * t) * l * t, y + .01 * math.sin(t * 3 + i), math.cos(a + b_ * t * t) * l * t)) for t in np.linspace(0, 1, 6)]; P = [Vector((max(-w_ * .49, min(w_ * .49, p.x)), p.y, max(0, p.z))) for p in P]; r = rnd(.0016, .0031); T_.append(tube(f'{name}{i}', P, [r, r, r * .95, r * .9, r * .8, r * .4], 5, STRAW, 20))
    return T_
flat('straw0', (1896, 8, 2040, 300), tuft('sa', 60, .13, .26, .55, 1), (.13, .26)); flat('straw1', (1896, 308, 2040, 600), tuft('sb', 40, .13, .26, .9, 2), (.13, .26))
def plank(): 
    P = [Vector((0, 10.03 + .003 * math.sin(i * .5), i / 30 * 1.6)) for i in range(31)]; o = tube('plank', P, [.030 * (1 + .12 * noise.noise(Vector((i * .4, 0, 0)))) for i in range(31)], 14, WOOD, 2.2, wob=.12, lump=.05); 
    for l in o.data.uv_layers[0].data: l.uv = (l.uv.y * .5, l.uv.x * .3 + .03)
    return o
flat('bar', (1896, 608, 1960, 1560), [plank()], (.05, 1.6)); strap = []
V = [(x + .0008 * math.sin(z * 300), 10.02 - .0025 * (abs(math.sin(z * 620 + (x > 0) * 1.5))) - .002 * (abs(abs(x) - .017) < .003), z) for z in np.linspace(-.01, 1.31, 1100) for x in np.linspace(-.022, .022, 13)]; strap = obj('strap', V, [(i * 13 + j, i * 13 + j + 1, (i + 1) * 13 + j + 1, (i + 1) * 13 + j) for i in range(1099) for j in range(12)], [(v[0] * 9, v[2] * 9) for v in V], dirt(WEB, .7, 9, (.4, .35, .3))); flat('strap', (1968, 608, 2040, 1560), [strap], (.046, 1.3))
def rag(x, t): # over the bar and down on both sides
    f = noise.noise(Vector((x * 7, t * 2, 3))) * .02 + .018 * math.sin(x * 34 + t * 2.4) * abs(t); r = .034; l = t * .52 if t > 0 else t * .36
    if abs(l) < .05: a = l / .05 * 1.57; return Vector((x * (1 - .25 * math.cos(a)), math.sin(a) * -r, 1.785 + math.cos(a) * r))
    return Vector((x * (.8 + .25 * abs(t)) + .012 * math.sin(t * 5), -math.copysign(r + abs(f) * 1.1, l), 1.785 - abs(l) + .05))
def torn(x, t): e = .97 - .10 * abs(noise.noise(Vector((x * 22, math.copysign(3, t), 1)))) - .30 * max(0, noise.noise(Vector((x * 30, math.copysign(8, t), 5)))); return abs(t) < e and abs(x) < .118 + .02 * noise.noise(Vector((t * 9, x > 0, 2)))
n, m = 200, 60; X = np.linspace(-.13, .13, m + 1); Tt = np.linspace(-1, 1, n + 1); V = [rag(x, t) for t in Tt for x in X]; F = [((i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1, i * (m + 1) + j) for i in range(n) for j in range(m) if torn(X[j], Tt[i])]; ro = obj('ragHi', V, F, [(x * 3.4, t * 1.5) for t in Tt for x in X], LINEN); G['rag'] = dict(S=np.array([[rag(x, t) for x in np.linspace(-.13, .13, 9)] for t in np.linspace(-1, 1, 25)]), ok=np.ones((25, 9), bool), rect=(656, 1056, 1192, 1192) , near=(12, 4), far=(6, 2)); on['rag'] = [ro]
on['body'].append(coat); on['collar'].append(coat if COAT else collar); on['sleeve'].append(coat); on['hat'].append(hat); on['leg'].append(legs); on['torso'].append(torso)

import pickle, json
for k, g in G.items(): # low models for the baking
    n, m = g['near']; a, b = g['S'].shape[0] - 1, g['S'].shape[1] - 1; i = np.round(np.linspace(0, a, n + 1)).astype(int); j = np.round(np.linspace(0, b, m + 1)).astype(int); keep = np.array([[g['ok'][max(0, i[r] - 3):i[r + 1] + 4, max(0, j[c] - 2):j[c + 1] + 3].any() for c in range(m)] for r in range(n)]) # not what never holds cloth
    o = sheet('low_' + k, g['S'][np.ix_(i, j)], g['rect'], g.get('closed', False), keep, None, not g.get('flip', False), (i / a, j / b)); o.hide_render = True
pickle.dump({k: {**g} for k, g in G.items()}, open(W + f'/{KIND}.pkl', 'wb')); json.dump({k: [o.name for o in on[k] if o] for k in G}, open(W + f'/{KIND}-on.json', 'w'))
for k in ('body', 'sleeve', 'head0', 'leg'):
    o = bpy.data.objects['low_' + k]; c = np.array([p.normal[:] for p in o.data.polygons]); q = np.array([p.center[:] for p in o.data.polygons]); mid = np.array((0, .02, 0)) if k != 'sleeve' else np.array((0, .02, 1.775)); d = q - mid; d[:, 0 if k == 'sleeve' else 2] = 0; print(k, len(o.data.polygons), 'outwards', round(float(((c * d).sum(1) > 0).mean()), 2))
bpy.ops.wm.save_as_mainfile(filepath=W + f'/{KIND}-hi.blend', copy=True)
