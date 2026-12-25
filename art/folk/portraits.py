"""Photographs the couriers: art/b.sh folk/portraits.py -- n [size] [samples]. Needs out/courier<n>.npz. Writes out/face<n>.png, print.py makes old prints of them."""
import os, sys, time; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/..', HERE + '/../her']
from kit import *
import numpy as np; HERE = os.path.dirname(os.path.abspath(__file__))
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:]; n = int(a[0]); size = int(a[1]) if len(a) > 1 else 512; samples = int(a[2]) if len(a) > 2 else 16; t0 = time.time(); s = reset(); D = np.load(f'{HERE}/out/courier{n}.npz'); I = D['info']; nk, piv, C, up, ax = (I[i:i + 3] for i in range(0, 15, 3)); turn, tilt = I[15:17]; eye = I[18:21]; patch = I[21:24]
FLESH = os.environ.get('FLESH', HERE + '/in/flesh.jpg'); COAT = ['uniform', 'work', 'collar', 'cord', 'wind', 'strip', 'strip'][n]; HAIR = [(.30, .28, .26), (.10, .065, .04), (.085, .05, .035), (.03, .025, .022), (.16, .13, .11), (.012, .01, .009), (.055, .035, .025)][n]; TONE = [(.56, .37, .26), (.62, .42, .30), (.64, .44, .33), (.52, .34, .23), (.63, .44, .34), (.30, .185, .13), (.62, .43, .31)][n]
CLOTH = [((.075, .08, .09), (.075, .08, .09)), ((.20, .19, .16), (.20, .19, .16)), ((.30, .22, .14), (.30, .22, .14)), ((.10, .13, .19), (.10, .13, .19)), ((.42, .40, .36), (.13, .15, .2)), ((.05, .055, .065), (.33, .22, .09)), ((.05, .055, .065), (.40, .25, .08))][n]; CAP = [(.07, .075, .085), (.19, .18, .15), (.34, .26, .16), (.09, .12, .18), (.13, .15, .2), (.05, .055, .065), (.40, .25, .08)][n]
root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(root); add = lambda o: (setattr(o, 'parent', root), o)[1]
def nodes(m): t = m.node_tree; return t.nodes, t.links, next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED')
def mesh(name, P, F, uv=None, luv=None, mat=None, attrs={}):
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype('f4').ravel()); F = np.asarray(F); k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype='i4')); me.update(calc_edges=True)
    if uv is not None: luv = uv[F]
    if luv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(luv, 'f4').ravel())
    for q, v in attrs.items(): v = np.asarray(v, 'f4'); me.attributes.new(q, 'FLOAT' if v.ndim == 1 else 'FLOAT_VECTOR', 'POINT').data.foreach_set('value' if v.ndim == 1 else 'vector', v.ravel())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.shade_smooth()
    if mat: me.materials.append(mat)
    return add(o)
def fuzz(m, scale, strength, dist=.0004, kind='NOISE', detail=4, inp=None):
    N, L, b = nodes(m); t = N.new('ShaderNodeTexNoise' if kind == 'NOISE' else 'ShaderNodeTexWave'); t.inputs['Scale'].default_value = scale
    if 'Detail' in t.inputs: t.inputs['Detail'].default_value = detail
    c = N.new('ShaderNodeTexCoord'); L.new(inp or c.outputs['Object'], t.inputs['Vector']); k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value = strength; k.inputs['Distance'].default_value = dist; L.new(t.outputs[1] if kind == 'NOISE' and len(t.outputs) > 1 and t.outputs[1].name in ('Fac', 'Factor') else t.outputs[0], k.inputs['Height'])
    if b.inputs['Normal'].links: L.new(b.inputs['Normal'].links[0].from_socket, k.inputs['Normal'])
    L.new(k.outputs[0], b.inputs['Normal']); return t
def cloth(name, col, rough=.85, sheen=.25, weave=900): m = material(name, color=col, rough=rough); _, _, b = nodes(m); b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Specular IOR Level'].default_value = .25; fuzz(m, weave, .35, .0005); fuzz(m, 38, .25, .003, detail=3); return m
def strands(name, S, mat, root_r=.00004, tip_r=.000012):
    k, m = S.shape[:2]; h = bpy.data.hair_curves.new(name); h.add_curves([m] * k); h.position_data.foreach_set('vector', S.astype('f4').ravel()); r = np.tile(np.linspace(root_r, tip_r, m), k).astype('f4'); (h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT')).data.foreach_set('value', r); o = bpy.data.objects.new(name, h); bpy.context.collection.objects.link(o); h.materials.append(mat); return add(o)
def hairmat(col, rough=.35):
    m = bpy.data.materials.new('hair'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); h = N.new('ShaderNodeBsdfHairPrincipled'); o = N.new('ShaderNodeOutputMaterial'); h.inputs['Color'].default_value = (*col, 1); h.inputs['Roughness'].default_value = rough; h.inputs['Random Roughness'].default_value = .3; L.new(h.outputs[0], o.inputs[0]); return m

# Skin
m = material('skin', FLESH, color=tuple(np.array(TONE) / (.84, .50, .32)), rough=.44); N, L, b = nodes(m); b.inputs['Subsurface Weight'].default_value = .35; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .005; b.inputs['Specular IOR Level'].default_value = .42
at = N.new('ShaderNodeAttribute'); at.attribute_name = 'd'; r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = -.0012; r.inputs[2].default_value = .0002; r.inputs[3].default_value = .55; r.inputs[4].default_value = 1; L.new(at.outputs['Fac'], r.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; q = b.inputs['Base Color'].links[0].from_socket; L.new(q, mx.inputs[6]); L.new(r.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color']); fuzz(m, 1500, .28, .0002); fuzz(m, 240, .22, .0005)
sk = mesh('skin', D['skin.p'], D['skin.f'], luv=D['skin.luv'], mat=m, attrs={'d': D['skin.d']})
# Eyes
img = bpy.data.images.new('iris', 512, 512, float_buffer=True); px = np.ones((512, 512, 4), 'f4'); px[..., :3] = np.load(HERE + '/out/iris.npy')[::-1]; img.pixels.foreach_set(px.ravel()); m = bpy.data.materials.new('eye'); m.use_nodes = True; N, L, b = nodes(m); t = N.new('ShaderNodeTexImage'); t.image = img; L.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .25; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .01; b.inputs['Subsurface Weight'].default_value = .1; b.inputs['Subsurface Scale'].default_value = .002
for k in 'lr': mesh('eye' + k, D[f'eye{k}.p'], D[f'eye{k}.f'], uv=D[f'eye{k}.uv'], mat=m)
# Hair
hm = hairmat(HAIR); grey = hairmat((.5, .49, .47)); G = [.35, 0, 0, .12, .30, 0, 0][n]; r = np.random.default_rng(3)
for k in [k for k in D.files if k.startswith('strand_')]:
    S = D[k]; g = r.random(len(S)) < G * (0 if 'lash' in k else 1); th = .00013 if 'brow' in k else .00011 if 'beard' in k else .00012 if 'lash' in k else .00014
    for q, mm in ((~g, hairmat((.01, .008, .007)) if 'lash' in k else hm), (g, grey)):
        if q.any(): strands(k, S[q], mm, th, th * .35)
# Cap
CC = cloth('cap', CAP, .9); BL = material('patent', color=(.012, .012, .013), rough=.16); nodes(BL)[2].inputs['Coat Weight'].default_value = .6; CR = cloth('capfront', (.55, .53, .47), .9) if n == 3 else CC
for k in [k[4:-2] for k in D.files if k.startswith('cap_') and k.endswith('.p')]:
    P, F = D[f'cap_{k}.p'], D[f'cap_{k}.f']; o = mesh('cap_' + k, P, F, mat=BL if n == 0 and k in ('bill', 'under') else CC)
    if k == 'dome':
        if n == 3: o.data.materials.append(CR); T = D['cap_dome.uv'][:, 0]; f = ((T < .167) | (T > .833)); o.data.polygons.foreach_set('material_index', f[F].all(1).astype('i4'))
        w = o.modifiers.new('w', 'SOLIDIFY'); w.thickness = .002; w.offset = 1
    u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = 2 if k in ('dome', 'crown') else 1
    if k in ('dome', 'crown'): top = o
def badge(tree, at, nor, w, h, mat, rim, updir=(0, 0, 1), th=.0007): # an oval patch or pin with a parcel on it, laid onto whatever is there
    z = Vector(nor).normalized(); x = Vector(updir).cross(z).normalized(); y = z.cross(x); at = Vector(at); k, m = 40, 7
    def lie(a, b, e): p = at + x * a + y * b; q = tree.ray_cast(p + z * .03, -z, .06); return (q[0] if q[0] else p) + z * e
    def disc(f, e, mm): P = [lie(0, 0, e)] + [lie(w * f * r / m * math.cos(i / k * math.tau), h * f * r / m * math.sin(i / k * math.tau), e if r < m else e - th * 1.2) for r in range(1, m + 1) for i in range(k)]; mesh('badge', np.array(P), [(0, 1 + i, 1 + (i + 1) % k, 1 + (i + 1) % k) for i in range(0)] or np.array([(1 + r * k + i, 1 + r * k + (i + 1) % k, 1 + (r + 1) * k + (i + 1) % k, 1 + (r + 1) * k + i) for r in range(m - 1) for i in range(k)]), mat=mm); mesh('badge', np.array(P), np.array([(0, 1 + i, 1 + (i + 1) % k) for i in range(k)]), mat=mm)
    def patch(x0, y0, x1, y1, e, mm): g = [(a, b) for b in np.linspace(y0, y1, 6) for a in np.linspace(x0, x1, 6)]; mesh('parcel', np.array([lie(w * .8 * a, h * .95 * b, e) for a, b in g]), np.array([(i * 6 + j, i * 6 + j + 1, i * 6 + j + 7, i * 6 + j + 6) for i in range(5) for j in range(5)]), mat=mm)
    disc(1, th, rim); disc(.87, th * 2, mat); patch(-.42, -.40, .42, .34, th * 3, rim); patch(-.42, .02, .42, .10, th * 3.6, mat); patch(-.07, -.40, .07, .34, th * 3.6, mat)
def tree_of(o): bpy.context.view_layer.update(); return BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
pale = cloth('pale', (.62, .60, .53), .8, .1); brass = material('brass', color=(.62, .50, .28), rough=.28, metal=1)
bvc = tree_of(top); f = Vector(C + ax * .3 + up * (.055 if n != 0 else .040)); h = bvc.ray_cast(f, -Vector(ax))
if h[0]: badge(bvc, h[0], h[1] if h[1].dot(Vector(ax)) > 0 else -h[1], *((.021, .017) if n else (.018, .022)), brass if n == 0 else pale, brass if n == 0 else CC if n != 3 else cloth('mark', (.10, .12, .18)), up)

# Jacket: cut a little too big and left to fall
P, F = D['coat.p'], D['coat.f']; z0 = nk[2]; c1, c2 = CLOTH; cm = cloth('coat', c1, .82); o = mesh('coat', P, F, mat=cm, attrs={'rest': P}); g = o.vertex_groups.new(name='pin'); near = np.hypot(P[:, 0], P[:, 1] - nk[1]); w = np.clip(1.25 - (near - .062) / .035, 0, 1) + (P[:, 2] < z0 - .285); [g.add([int(i)], float(min(1, w[i])), 'REPLACE') for i in np.nonzero(w > .02)[0]]
rng = np.random.default_rng(n + 5); sk.modifiers.new('c', 'COLLISION'); sk.collision.thickness_outer = .004; o.shape_key_add(name='Basis'); k = o.shape_key_add(name='cut'); k.value = 0; big = P.copy(); big[:, 0] *= 1.09; big[:, 1] = nk[1] + (big[:, 1] - nk[1]) * 1.08; big[:, 2] = z0 + (big[:, 2] - z0) * 1.20; big += rng.normal(0, .0016, big.shape); k.data.foreach_set('co', big.astype('f4').ravel())
m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 4; c.mass = .4; c.tension_stiffness = 30; c.compression_stiffness = 30; c.shear_stiffness = 10; c.bending_stiffness = {'wind': 1.5, 'strip': 3, 'uniform': 9}.get(COAT, 4); c.bending_damping = 2; c.air_damping = 3; c.vertex_group_mass = 'pin'; c.rest_shape_key = k; c.effector_weights.gravity = .8; m.collision_settings.distance_min = .003; m.collision_settings.use_self_collision = False; s.frame_end = 34; m.point_cache.frame_end = 34
for f in range(1, 35): s.frame_set(f)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(P) * 3, 'f4'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3); bpy.data.objects.remove(o); sk.modifiers.clear(); print('sim', round(time.time() - t0, 1), abs(V - P).max(), flush=True)
o = mesh('coat', V, F, mat=cm, attrs={'rest': P, 'arm': D['coat.arm']}); u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = 2; w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .003; w.offset = -1; bv = tree_of(o)
N, L, b = nodes(cm); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'rest'; sx = N.new('ShaderNodeSeparateXYZ'); L.new(at.outputs['Vector'], sx.inputs[0])
at2 = N.new('ShaderNodeAttribute'); at2.attribute_name = 'arm'
def band(lo, hi, col, into, sock=2, rough=None): # paint everything between two heights
    f = N.new('ShaderNodeMath'); f.operation = 'COMPARE'; f.inputs[1].default_value = (lo + hi) / 2; f.inputs[2].default_value = (hi - lo) / 2; L.new(sx.outputs[sock], f.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(f.outputs[0], mx.inputs[0]); mx.inputs[7].default_value = (*col, 1)
    if into: L.new(into, mx.inputs[6])
    else: mx.inputs[6].default_value = (*c1, 1)
    return mx.outputs[2]
q = None
if COAT == 'strip': q = band(z0 - .115, z0 + .2, c2, None); q = band(z0 - .172, z0 - .135, (.72, .72, .70), q)
if COAT == 'wind': q = band(z0 - .10, z0 + .2, c2, None); q = band(z0 - .112, z0 - .10, (.7, .68, .62), q)
if q: L.new(q, b.inputs['Base Color'])
# Round the neck: 0 is the front
Q = P[D['coat.edge'] > .5]; an = np.arctan2(Q[:, 0], -(Q[:, 1] - nk[1])); od = np.argsort(an); an = an[od]; Q = Q[od]; ring = lambda t: np.stack([np.interp(t, np.r_[an - 2 * np.pi, an, an + 2 * np.pi], np.r_[Q[:, k], Q[:, k], Q[:, k]]) for k in range(3)], -1)
rad = lambda t: np.stack([np.sin(t), -np.cos(t), 0 * t], -1); on = lambda p, e: (lambda h: h[0] + h[1] * e * (1 if h[1].dot(Vector((p[0], p[1] - nk[1], .06))) > 0 else -1))(bv.find_nearest(Vector(p)))
def collar(stand, fall, tip, gap, mat, lift=.005, m=121, k=18, spread=.5, wide=0): # wide: so far outside the neck of the coat, to go round another collar
    t = np.linspace(gap, 2 * np.pi - gap, m); O = rad(t); R = ring(t) + O * wide; fr = np.maximum(0, np.cos(t)) ** 1.5; PP = []; e = np.abs(np.linspace(-1, 1, m)) ** 6
    top = R + np.array([0, 0, 1.]) * (stand * (1 - .35 * fr))[:, None] - O * (.002 + .004 * (1 - fr))[:, None]
    for i in range(m):
        L_ = fall + (tip - fall) * (fr[i] * .4 + e[i] * .6); sd = np.array([np.sign(np.sin(t[i])) * spread, 0, 0]) * fr[i]; go = O[i] * (1 - .55 * fr[i]) + sd + np.array([0, 0, -1.]) * (.35 + .75 * fr[i]); go /= np.linalg.norm(go); E = np.array(on(R[i] + go * L_, lift * 1.6)); A = top[i]; M = (A + E) / 2 + O[i] * .007 + np.array([0, 0, .012 * (1 - .4 * fr[i])]); r_ = [R[i] - O[i] * .001 + (A - R[i]) * u for u in (0, .5)] + [(1 - u) ** 2 * A + 2 * u * (1 - u) * M + u * u * E for u in np.linspace(0, 1, k - 2)]; PP.append(r_)
    PP = np.array(PP); o = mesh('collar', PP.reshape(-1, 3), np.array([(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(m - 1) for j in range(k - 1)]), mat=mat); w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .0022; w.offset = 1; return o
def strip(x0, x1, za, zb, e, mat, m=40, k=5, bend=lambda z: 0): # lies on the coat, seen from the front
    PP = []
    for z in np.linspace(za, zb, m):
        for x in np.linspace(x0, x1, k): h = bv.ray_cast(Vector((x + bend(z), nk[1] - .4, z)), Vector((0, 1, 0))); PP.append((h[0] if h[0] else Vector((x, nk[1] - .1, z))) + Vector((0, -e, 0)))
    o = mesh('strip', np.array(PP), np.array([(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(m - 1) for j in range(k - 1)]), mat=mat); w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .002; return o
def button(x, z, r, mat, e=.003):
    h = bv.ray_cast(Vector((x, nk[1] - .4, z)), Vector((0, 1, 0)))
    if h[0]: badge_ = [h[0] + Vector((r * f * math.cos(i / 20 * math.tau), -e - d, r * f * math.sin(i / 20 * math.tau))) for f, d in ((1, 0), (.95, .002), (.7, .0015)) for i in range(20)] + [h[0] + Vector((0, -e - .0014, 0))]; mesh('button', np.array(badge_), np.array([(a * 20 + i, a * 20 + (i + 1) % 20, a * 20 + 20 + (i + 1) % 20, a * 20 + 20 + i) for a in range(2) for i in range(20)]), mat=mat); mesh('buttontop', np.array(badge_), np.array([(40 + i, 40 + (i + 1) % 20, 60) for i in range(20)]), mat=mat)
zf = ring(np.array([0.]))[0][2]; low = z0 - .27; steel = material('steel', color=(.5, .48, .44), rough=.3, metal=1); dark = cloth('dark', (.02, .02, .022)); shirt = cloth('shirt', (.62, .60, .55), .8, .1)
def under(h, mat, inset=.006): # what she or he wears beneath: a band close to the neck
    t = np.linspace(0, 2 * np.pi, 49); R = ring(t); O = rad(t); PP = np.stack([R - O * inset + np.array([0, 0, z]) - O * (z * .12) for z in np.linspace(-.02, h, 6)]); o = mesh('under', PP.reshape(-1, 3), np.array([(i * 49 + j, i * 49 + j + 1, (i + 1) * 49 + j + 1, (i + 1) * 49 + j) for i in range(5) for j in range(48)]), mat=mat); o.modifiers.new('t', 'SOLIDIFY').thickness = .002; o.modifiers.new('s', 'SUBSURF').render_levels = 1
if COAT == 'uniform':
    lap = cloth('lapel', tuple(np.array(c1) * 1.12), .8); tie = cloth('tie', (.03, .03, .035), .6); V = lambda z: .062 * np.clip((z - (zf - .19)) / .19, 0, 1) ** .9 # half the width of the opening
    PP = np.array([[(lambda h: (h[0] if h[0] else Vector((0, nk[1] - .1, z))) + Vector((0, -.0035, 0)))(bv.ray_cast(Vector((x * V(z), nk[1] - .4, z)), Vector((0, 1, 0)))) for x in np.linspace(-1, 1, 13)] for z in np.linspace(zf + .004, zf - .185, 30)]); g = lambda m, k: np.array([(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(m - 1) for j in range(k - 1)]); mesh('shirtfront', PP.reshape(-1, 3), g(30, 13), mat=shirt)
    collar(.033, .020, .046, .10, shirt, .002); KN = [Vector((0, PP[1, 6][1] - .010, zf + .016)), Vector((0, PP[2, 6][1] - .016, zf + .004)), Vector((0, PP[4, 6][1] - .010, zf - .016))]; T = [(-.013, -.013, .015), (-.008, .008, .02)]
    tp = [[(x * wd, float(np.interp(z, PP[::-1, 6, 2], PP[::-1, 6, 1])) - e * (1 - .45 * x * x), z) for x in np.linspace(-1, 1, 9)] for z, wd, e in ((zf + .034, .016, .014), (zf + .022, .0195, .021), (zf + .004, .0160, .022), (zf - .013, .0100, .013), (zf - .020, .0110, .011), (zf - .06, .0185, .011), (zf - .12, .024, .010), (zf - .19, .028, .009))]; o = mesh('tie', np.array(tp).reshape(-1, 3), g(8, 9), mat=tie); o.modifiers.new('s', 'SUBSURF').render_levels = 2
    for sg in (1, -1): # lapels, with a notch
        L2 = []
        for u in np.linspace(0, 1, 34): z = zf + .012 - u * .205; x0 = V(z) * sg; wd = .010 + .050 * math.sin(math.pi * min(1, u * 1.05 + .16)) ** .8 * (1 if not .22 < u < .27 else .72) * (1 - .55 * max(0, u - .75) / .25); L2.append([(lambda h: (h[0] if h[0] else Vector((x0, nk[1] - .1, z))) + Vector((0, -.007 - .005 * math.sin(math.pi * q), 0)))(bv.ray_cast(Vector((x0 + sg * wd * q, nk[1] - .4, z + .018 * q)), Vector((0, 1, 0)))) for q in np.linspace(0, 1, 7)])
        o = mesh('lapel', np.array(L2).reshape(-1, 3), g(34, 7), mat=lap); w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .003; o.modifiers.new('s', 'SUBSURF').render_levels = 1
    collar(.022, .042, .054, .50, lap, .008, spread=.8, wide=.009); button(0, zf - .215, .0085, brass); badge(bv, on((.095, nk[1] - .2, z0 - .13), .002), (.25, -1, .1), .020, .016, brass, brass)
else:
    if COAT in ('work', 'collar', 'cord'): big = {'work': (.030, .048, .068), 'collar': (.032, .056, .094), 'cord': (.030, .050, .068)}[COAT]; ccm = cloth('collar', {'work': tuple(np.array(c1) * .9), 'collar': (.36, .27, .17), 'cord': (.50, .42, .30)}[COAT], .95, .6 if COAT == 'cord' else .25); collar(*big, .17, ccm, .007); under(.030 if COAT != 'collar' else .012, shirt if COAT != 'collar' else dark)
    else: # a collar that stands up, open at the front
        t = np.linspace(.13, 2 * np.pi - .13, 65); R = ring(t); O = rad(t); fr = np.maximum(0, np.cos(t)); PP = np.stack([R + O * (.004 + .012 * u * (.4 + fr)[:, None]) + np.array([0, 0, 1.]) * (u * (.050 - .010 * fr ** 4))[:, None] for u in np.linspace(-.15, 1, 7)]); o = mesh('stand', PP.reshape(-1, 3), np.array([(i * 65 + j, i * 65 + j + 1, (i + 1) * 65 + j + 1, (i + 1) * 65 + j) for i in range(6) for j in range(64)]), mat=cloth('stand', c2 if COAT == 'wind' else (.035, .038, .045))); w = o.modifiers.new('t', 'SOLIDIFY'); w.thickness = .005; o.modifiers.new('s', 'SUBSURF').render_levels = 2; under(.022, shirt if n != 5 else cloth('polo', (.12, .12, .13)))
    if COAT in ('work', 'wind', 'strip'): strip(-.013, .013, zf + .002, low, .0025, cm if COAT != 'strip' else dark); strip(-.0032, .0032, zf + .03 if COAT != 'work' else zf + .004, low, .0062, steel, 60, 3)
    else: strip(-.020, .020, zf + .002, low, .003, cm); [button(0, z, .0075, steel if COAT == 'cord' else pale, .006) for z in np.arange(zf - .025, low, -.075)]
    badge(bv, on((.088, nk[1] - .25, z0 - (.128 if COAT != 'strip' else .098)), .0015), (.25, -1, .12), .026, .020, pale, cloth('mark2', tuple(np.array(c1) * .5)))
if 'frame.p' in D.files:
    mesh('frame', D['frame.p'], D['frame.f'], mat=material('horn', color=(.10, .055, .03), rough=.2)); gl = bpy.data.materials.new('lens'); gl.use_nodes = True; N, L = gl.node_tree.nodes, gl.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); gg = N.new('ShaderNodeBsdfGlossy'); gg.inputs['Roughness'].default_value = .02; tr.inputs[0].default_value = (.94, .92, .88, 1); fz = N.new('ShaderNodeFresnel'); L.new(fz.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gg.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
    for k in ('1', '-1'): mesh('lens', D[f'lens{k}.p'], D[f'lens{k}.f'], mat=gl)

# The picture: she or he turns, the camera stays
root.rotation_euler = (0, 0, turn); root.location = Vector(piv) - Matrix.Rotation(turn, 3, 'Z') @ Vector(piv); mid_z = eye[2] - .035
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = next(x for x in s.world.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (.5, .52, .55, 1); bg.inputs[1].default_value = [.16, .30, .30, .14, .28, .32, .30][n]
wall = bpy.data.materials.new('wall'); wall.use_nodes = True; N, L, b = nodes(wall); b.inputs['Roughness'].default_value = .95; t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = [2.2, 5, 3, 2.6, 4, 7, 3][n]; t.inputs['Detail'].default_value = 5; co = N.new('ShaderNodeTexCoord'); L.new(co.outputs['Object'], t.inputs[0]); r = N.new('ShaderNodeValToRGB'); g = [(.05, .19), (.30, .42), (.22, .40), (.06, .15), (.34, .46), (.16, .26), (.17, .27)][n]; r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; [setattr(r.color_ramp.elements[i], 'color', (g[i], g[i], g[i], 1)) for i in (0, 1)]; L.new(t.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
if n in (1, 4): fuzz(wall, {1: 5.5, 4: 3.2}[n], 1, .03, 'WAVE') # the ribbed side of a van
y = piv[1] + [1.1, .55, .9, 1.0, .5, .7, .45][n]; mesh('wall', np.array([(-2, y, 0), (2, y, 0), (2, y, 3), (-2, y, 3)], 'f4'), [(0, 1, 2, 3)], mat=wall).parent = None
def lamp(p, e, z, at=None): o = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); bpy.context.collection.objects.link(o); o.data.energy = e; o.data.size = z; o.location = Vector((0, eye[1], eye[2])) + Vector(p); o.rotation_euler = (Vector(at or (0, eye[1] + .05, eye[2] - .06)) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
KEY = [((-.9, -1.1, .55), 26, .5), ((.5, -2.2, .5), 34, .12), ((1.0, -1.2, .7), 26, .7), ((-.8, -1.0, .9), 24, .35), ((.12, -2.3, .30), 36, .10), ((-1.1, -1.2, .8), 40, .6), ((.8, -1.6, .8), 32, 1.0)][n]; lamp(*KEY); n in (0, 3) and lamp((0, -2.3, -.42), 11, .5, (0, eye[1], eye[2] + .02)); lamp((1.1 if KEY[0][0] < 0 else -1.1, -1.3, .1), KEY[1] * .16, 1.2); lamp((.9 if KEY[0][0] < 0 else -.9, .75, .7), 14, .4); lamp((0, .3, 0), [9, 2, 6, 5, 1, 5, 4][n], .6, (0, y, eye[2]))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.location = (0, eye[1] - 2.5, eye[2] + .02); cam.rotation_euler = (Vector((0, eye[1] + .06, mid_z)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 24; cam.data.lens = 24 * 2.5 / [.50, .54, .47, .52, .46, .53, .48][n]; cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 2.5; cam.data.dof.aperture_fstop = 2.8; s.camera = cam; cam.rotation_euler.rotate_axis('Z', [.0, .02, -.015, .01, .025, -.01, .0][n])
s.view_settings.view_transform = 'Standard'; s.render.resolution_x = size; s.render.resolution_y = size * 5 // 4; s.cycles.samples = samples; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; s.render.filepath = f'{HERE}/out/face{n}.png'; print('ready', round(time.time() - t0, 1), flush=True); bpy.ops.render.render(write_still=True); print('done', round(time.time() - t0, 1))
