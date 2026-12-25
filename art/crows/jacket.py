# Part of hi.py: a delivery driver's work jacket over the same stuffing, by cloth simulation, and his peaked cap. Two bands that throw the light back.
import time; t0 = time.time()
def ell(z): return np.interp(z, [.84, .95, 1.05, 1.2, 1.35, 1.5, 1.62, 1.70, 1.76, 1.82], [.175, .19, .200, .206, .200, .200, .195, .165, .115, .070])
def stuffed(name, grow, vox=.011):
    """Trunk and two arms in one skin."""
    V, F = [], []; zs = np.linspace(.84, 1.82, 60); n = 48
    for z in zs:
        for j in range(n): f = j / n * math.tau; r = ell(z) + grow; V.append((math.sin(f) * r, -math.cos(f) * (r * .74 + .012 * math.exp(-((z - 1.3) / .2) ** 2)) + .02, z))
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(59) for j in range(n)] + [tuple(range(n))[::-1], tuple(59 * n + j for j in range(n))]; c = len(V); xs_ = np.linspace(-.84, .84, 85)
    for x in xs_:
        r = np.interp(abs(x), [0, .2, .5, .7, .84], [.09, .092, .078, .066, .062]) + grow
        for j in range(24): f = j / 24 * math.tau; V.append((x, .02 + math.cos(f) * r, 1.755 - .012 * abs(x) + math.sin(f) * r))
    F += [(c + i * 24 + j, c + i * 24 + (j + 1) % 24, c + (i + 1) * 24 + (j + 1) % 24, c + (i + 1) * 24 + j)[::-1] for i in range(84) for j in range(24)] + [tuple(c + j for j in range(24)), tuple(c + 84 * 24 + j for j in range(24))[::-1]]
    o = obj(name, V, F); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 9; m.factor = .6; return apply(o)
dummy = stuffed('dummy', -.004, .016); dummy.modifiers.new('c', 'COLLISION'); dummy.collision.thickness_outer = .005; dummy.collision.cloth_friction = 25
jk = stuffed('jacket', .026); bm = bmesh.new(); bm.from_mesh(jk.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (lambda c: c.z < .885 or abs(c.x) > .735 or (c.z > 1.795 and math.hypot(c.x, c.y - .02) < .085))(f.calc_center_median())], context='FACES'); bm.to_mesh(jk.data); bm.free()
nv = len(jk.data.vertices); rest = np.empty(nv * 3, np.float32); jk.data.vertices.foreach_get('co', rest); jk.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', rest); R3 = rest.reshape(-1, 3); print('jacket', nv)
pin = jk.vertex_groups.new(name='pin'); wst = R3[:, 2] < .912; cf = abs(R3[:, 0]) > .715; [pin.add([int(i)], 1, 'REPLACE') for i in np.nonzero(wst | cf)[0]]; jk.shape_key_add(name='Basis'); key = jk.shape_key_add(name='tight') # the band at the waist and the cuffs are elastic: drawn in and up, so the rest has to fold
for i in np.nonzero(wst)[0]: x, y, z = R3[i]; key.data[int(i)].co = (x * .84, (y - .02) * .86 + .02, z + .105)
for i in np.nonzero(cf)[0]: x, y, z = R3[i]; c = 1.755 - .012 * abs(x); key.data[int(i)].co = (x - math.copysign(.075, x), .02 + (y - .02) * .74, c + (z - c) * .74)
key.value = 0; key.keyframe_insert('value', frame=1); key.value = 1; key.keyframe_insert('value', frame=26); m = jk.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = .4; c.tension_stiffness = c.compression_stiffness = 22; c.shear_stiffness = 8; c.bending_stiffness = .25; c.air_damping = 2; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1; q = m.collision_settings; q.collision_quality = 2; q.distance_min = .003
m.point_cache.frame_end = 40; s.frame_end = 40
for f in range(1, 41): s.frame_set(f)
me_ = bpy.data.meshes.new_from_object(jk.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(jk); bpy.data.objects.remove(dummy); bpy.data.objects.remove(coat); s.frame_set(1); coat = bpy.data.objects.new('coat', me_); bpy.context.collection.objects.link(coat); m = coat.modifiers.new('u', 'SUBSURF'); m.levels = m.render_levels = 1; apply(coat); coat.data.shade_smooth(); print('sewn', len(coat.data.vertices), round(time.time() - t0, 1))

def canvas(name, col, bands=(), rough=.85, sleeve=None, strength=.25):
    """Work cloth. bands: heights where a grey strip runs round, sleeve: the same along the arm. The strip is written into the blue of the light, for the bake."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = rough; g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeVectorMath'); mp.operation = 'SCALE'; mp.inputs['Scale'].default_value = 8; L.new(g.outputs['Position'], mp.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(W + '/burlap.png', check_existing=True); t.projection = 'BOX'; t.projection_blend = .3; L.new(mp.outputs[0], t.inputs[0])
    bw = N.new('ShaderNodeRGBToBW'); L.new(t.outputs[0], bw.inputs[0]); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = strength; bu.inputs['Distance'].default_value = .002; L.new(bw.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], p.inputs['Normal'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .2; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .72; mr.inputs[4].default_value = 1.12; L.new(bw.outputs[0], mr.inputs[0]); base = N.new('ShaderNodeVectorMath'); base.operation = 'SCALE'; base.inputs[0].default_value = col; L.new(mr.outputs[0], base.inputs['Scale']); out_ = base.outputs[0]
    if bands or sleeve:
        a = N.new('ShaderNodeAttribute'); a.attribute_name = 'rest'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(a.outputs['Vector'], sp.inputs[0]); ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(sp.outputs[0], ab.inputs[0]); tot = None
        def op(o_, x, y): q = N.new('ShaderNodeMath'); q.operation = o_; [L.new(v, q.inputs[i]) if hasattr(v, 'links') or hasattr(v, 'is_linked') else setattr(q.inputs[i], 'default_value', v) for i, v in enumerate((x, y))]; return q.outputs[0]
        for v, at_, w_ in [(sp.outputs[2], z, .025) for z in bands] + [(ab.outputs[0], x, .022) for x in (sleeve or [])]:
            k = op('LESS_THAN', op('ABSOLUTE', op('SUBTRACT', v, at_), 0), w_); k = op('MULTIPLY', k, op('LESS_THAN', ab.outputs[0], .245) if v == sp.outputs[2] else 1.); tot = k if tot is None else op('MAXIMUM', tot, k)
        wear = N.new('ShaderNodeTexNoise'); wear.inputs['Scale'].default_value = 26; wear.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], wear.inputs['Vector']); wr = N.new('ShaderNodeMapRange'); wr.inputs[1].default_value = .30; wr.inputs[2].default_value = .44; L.new(wear.outputs[0], wr.inputs[0]); tot = op('MULTIPLY', tot, wr.outputs[0])
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(tot, x.inputs[0]); L.new(out_, x.inputs[6]); x.inputs[7].default_value = (.40, .41, .39, 1); out_ = x.outputs[2]; e = N.new('ShaderNodeCombineColor'); e.inputs[0].default_value = e.inputs[1].default_value = 1; L.new(tot, e.inputs[2]); L.new(e.outputs[0], p.inputs['Emission Color'])
    L.new(out_, p.inputs['Base Color']); return dirt(m, .75, 5, (.30, .25, .2), 3 + len(name))
BLUE = canvas('jacket', (.060, .076, .094), (1.45, 1.27), sleeve=(.52,)); BAND = canvas('band', (.034, .040, .047), strength=.6); CAPM = canvas('cap', (.045, .055, .068)); BADGE = dirt(material('badge', color=(.42, .30, .10), rough=.9), .8, 40, (.3, .25, .2)); PEAKM = dirt(material('peak', color=(.016, .016, .018), rough=.32), .5, 30, (.5, .45, .4)); ZIP = material('zip', color=(.16, .15, .13), rough=.45)
coat.data.materials.clear(); coat.data.materials.append(BLUE); jt = tree(coat); bm = bmesh.new(); bm.from_mesh(coat.data) # torn where something took hold of him
RIPS = [(-.10, 1.37, .018, .085, .5), (-.055, 1.35, .012, .095, .45), (-.012, 1.33, .013, .07, .5), (.13, 1.12, .022, .04, -.3)]
def torn_(c):
    for x, z, a, b_, t_ in RIPS:
        u, v = c.x - x, c.z - z; u, v = u * math.cos(t_) + v * math.sin(t_), v * math.cos(t_) - u * math.sin(t_)
        if c.y < 0 and (u / a) ** 2 + (v / b_) ** 2 < (1 + .5 * noise.noise(Vector((c.x * 90, c.z * 90, 3)))) ** 2: return True
bmesh.ops.delete(bm, geom=[f for f in bm.faces if torn_(f.calc_center_median())], context='FACES'); bm.to_mesh(coat.data); bm.free()
fr = Vector((0, -1, 0)); extra = []
def strip(name, pts, w_, mat, lift=.003, frm=fr): # a flat piece of cloth sewn on
    P = [];
    for q in path([(p[0], 0, p[1]) for p in pts], len(pts) * 8): h = jt.ray_cast(Vector((q.x, 0, q.z)) + frm * .6, -frm, 1)[0]; P += [h] if h else []
    V = [p + Vector((sx * w_ / 2, 0, 0)) + frm * (lift if abs(sx) < 1 else -.002) for p in P for sx in (-1, -.92, .92, 1)]; return obj(name, V, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(len(P) - 1) for j in range(3)], None, mat)
def tab(name, x, z, w_, h_, mat, lift=.004, n=14, round_=0):
    V, ok_ = [], {}; F = []
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = j / n * 2 - 1, i / n * 2 - 1
            if round_ and math.hypot(u, v) > 1: continue
            h = jt.ray_cast(Vector((x + u * w_ / 2, -.6, z + v * h_ / 2)), Vector((0, 1, 0)), 1)[0]
            if h: ok_[i, j] = len(V); e = max(abs(u), abs(v)) if not round_ else math.hypot(u, v); V.append(h + fr * (lift if e < .97 else -.001))
    for (i, j) in ok_:
        q = [ok_.get(k) for k in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]
        if None not in q: F.append(q)
    return obj(name, V, F, None, mat)
extra += [strip('placket', [(.004, 1.76), (0, 1.5), (.004, 1.25), (0, 1.02)], .030, BAND, .003), strip('zipper', [(.0, 1.76), (0, 1.5), (.0, 1.25), (0, 1.02)], .007, ZIP, .0055), tab('pocketL', -.105, 1.545, .095, .095, BLUE, .004), tab('flapL', -.105, 1.60, .102, .032, BAND, .007), tab('badge', .105, 1.575, .066, .050, BADGE, .004, 18, 1)]
# waist band and cuffs of ribbed knit
def rib(name, c, n_, at_, wide, long, ax):
    V = []; m_ = 160
    for k in range(7):
        for j in range(m_): f = j / m_ * math.tau; d = Vector((math.sin(f), -math.cos(f), 0)) if ax == 'z' else Vector((0, math.cos(f), math.sin(f))); h = jt.ray_cast(Vector(c) + d * .5, -d, .5)[0]; r = ((h - Vector(c)).length if h else .1) + .004 + .0016 * math.sin(f * n_) + .003 * math.sin(k / 6 * math.pi); V.append(Vector(c) + d * r + (Vector((0, 0, (k / 6 - .5) * long)) if ax == 'z' else Vector((math.copysign((k / 6 - .5) * long, c[0]), 0, 0))))
    F = [(k * m_ + j, k * m_ + (j + 1) % m_, (k + 1) * m_ + (j + 1) % m_, (k + 1) * m_ + j) for k in range(6) for j in range(m_)]; return obj(name, V, [f if ax == 'z' or c[0] < 0 else f[::-1] for f in F], None, BAND)
lowz = float(np.percentile(np.array([v.co.z for v in coat.data.vertices]), .5)); extra.append(rib('waist', (0, .02, lowz + .012), 70, 0, 0, .06, 'z')); endx = max(v.co.x for v in coat.data.vertices); cuff = rib('cuff', (endx - .018, .02, 1.747), 30, 0, 0, .05, 'x')
bt = BVHTree.FromPolygons([tuple(v.co) for o in [coat] + extra for v in o.data.vertices], [tuple(i + b_ for i in p.vertices) for b_, o in zip(np.cumsum([0] + [len(o.data.vertices) for o in [coat] + extra[:-1]]), [coat] + extra) for p in o.data.polygons if o.name != 'coat' or abs(p.center.x) < (.29 if p.center.z > 1.5 else 9)])
ph = np.linspace(0, 2 * np.pi, 121) + math.pi; out = np.stack([np.sin(ph), -np.cos(ph), 0 * ph], 1); at, way = [], []
for z in np.linspace(lowz - .03, 1.56, 41): at.append(np.tile((0, .02, z), (121, 1))); way.append(out)
for e in np.radians(np.linspace(6, 74, 15)): at.append(np.tile((0, .02, 1.56), (121, 1))); way.append(out * math.cos(e) + np.array((0, 0, math.sin(e))))
S, ok = wrap(bt, np.array(at)[::-1], np.array(way)[::-1], .75, True, soft=1, near=.03); G['body'] = dict(S=S, ok=ok, rect=(8, 8, 1192, 700), near=(16, 32), far=(6, 12), closed=True)
def neck(u, v): # collar: turned down, points in front
    f = math.radians(18 + 324 * u); lay = v; r = .074 + .010 * v + .030 * max(0, v - .45); z = 1.905 - .012 * math.cos(f) - (.10 if v > .45 else 0) * (v - .45) / .55 * (1.15 - .25 * math.cos(f)) - (0 if v > .45 else (.45 - v) * .06); return Vector((math.sin(f) * r * 1.08, -math.cos(f) * r * (1.12 if math.cos(f) > 0 else 1) + .018, z))
nu, nv_ = 120, 24; V = [neck(i / nu, j / nv_) + Vector((0, 0, noise.noise(Vector((i * .05, j * .1, 3))) * .006)) for j in range(nv_ + 1) for i in range(nu + 1)]; collar = obj('collar', V, [((j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1, j * (nu + 1) + i) for j in range(nv_) for i in range(nu)], None, BAND); G['collar'] = dict(S=np.array([[neck(i / 48, j / 12) for i in range(49)] for j in range(13)]), ok=np.ones((13, 49), bool), rect=(8, 1056, 648, 1192), near=(4, 16), far=(1, 6))
CZ = 1.845 + UP + .200
PROF = [(0, .002, .088), (.30, .085, .090), (.48, .132, .080), (.56, .143, .066), (.62, .138, .055), (.74, .119, .036), (.78, .1175, .034), (1, .1175, 0)]
def dome(f, v, fine=True): # v 0 the button, 1 the lower edge
    r = float(np.interp(v, [p[0] for p in PROF], [p[1] for p in PROF])); z = float(np.interp(v, [p[0] for p in PROF], [p[2] for p in PROF])); x, y = math.sin(f), -math.cos(f); k = min(1, max(0, (.78 - v) / .3)); z += k * (.020 * -y - .026 * math.exp(-((f - 2.2) / .7) ** 2) * min(1, v * 3) + .010 * noise.noise(Vector((x * r * 14, y * r * 14, 5)))); r += k * .010 * noise.noise(Vector((x * 1.5, y * 1.5, 8)))
    if fine: r += .0025 * (v > .79) + .0022 * (abs(v - .56) < .012); z += k * noise.noise(Vector((x * r * 60, y * r * 60, v * 3))) * .0035
    return Vector((x * r, y * r * 1.08 - .012, CZ + z))
nu, nv_ = 192, 60; V = [dome(i / nu * math.tau, max(.002, j / nv_)) for j in range(nv_ + 1) for i in range(nu + 1)]; hat_ = obj('cap', V, [((j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1, j * (nu + 1) + i) for j in range(nv_) for i in range(nu)], None, CAPM); bpy.data.objects.remove(hat); hat = hat_
G['hat'] = dict(S=np.array([[dome(i / 60 * math.tau, max(.002, j / 20), False) for i in range(61)] for j in range(21)]), ok=np.ones((21, 61), bool), rect=(1200, 712, 1880, 1048), near=(12, 22), far=(5, 9), closed=True)
def visor(u, v, k=0): f = math.radians(64) * (u * 2 - 1); r = .118 + .058 * v * math.cos(f * 1.15) ** .5; return Vector((math.sin(f) * (.118 + .020 * v), -math.cos(f) * r * 1.08 - .012 - .012 * v, CZ + .010 - .040 * v ** 1.2 - .030 * v * (1 - math.cos(f)) + k))
nu, nv_ = 80, 24; V = [visor(i / nu, j / nv_, .002 * (j > nv_ - 3)) for j in range(nv_ + 1) for i in range(nu + 1)]; peak = obj('peak', V, [((j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1, j * (nu + 1) + i) for j in range(nv_) for i in range(nu)], None, PEAKM); G['peak'] = dict(S=np.array([[visor(i / 24, j / 6) for i in range(25)] for j in range(7)]), ok=np.ones((7, 25), bool), rect=(8, 712, 600, 900), near=(3, 10), far=(1, 5))
for o in (coat, *extra, cuff, collar, hat, peak): o.data.shade_smooth()

P_ = dome(0, .89); V = [P_ + Vector((math.cos(a) * r * .020, -.004 - .003 * (1 - r), math.sin(a) * r * .016)) for r in (1, .7, .3) for a in np.linspace(0, math.tau, 20, endpoint=False)]; badge = obj('capbadge', V, [(k * 20 + j, k * 20 + (j + 1) % 20, (k + 1) * 20 + (j + 1) % 20, (k + 1) * 20 + j) for k in range(2) for j in range(20)] + [tuple(range(40, 60))], None, BADGE)
# a plain length of rope, two turns side by side, to tie him to his post with
ropes = [tube(f'lash{k}', [Vector((x, -3, .5 + dz)) for x in np.linspace(-.34, .34, 60)], [.0085] * 60, 12, ROPE, 12) for k, dz in enumerate((-.0088, .0088))]
G['lash'] = dict(S=np.array([[(x, -3.004, .5 + z) for x in np.linspace(-.3, .3, 25)] for z in (.017, 0, -.017)]), ok=np.ones((3, 25), bool), rect=(8, 912, 648, 950), near=(2, 4), far=(1, 1))
