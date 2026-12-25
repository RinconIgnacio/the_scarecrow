"""The three things thanks.py cannot do without Blender: art/b.sh gran/fall.py -- skirt|cardigan|head [picture.jpg] lets the cloth fall, art/b.sh gran/fall.py -- less takes triangles away and measures how much sky each point sees"""
import os, sys; GRAN = os.path.dirname(os.path.abspath(__file__)); FOLK = GRAN + '/../folk'; what = sys.argv[sys.argv.index('--') + 1]
if what in ('skirt', 'cardigan'): exec(compile(open(FOLK + '/drape.py').read().replace("O = HERE + '/out/'", "O = HERE + '/../gran/out/'").replace("big = P.copy()", "big = P.copy(); P = D.get(what + '.q', P)").replace("P[:, 2].max() + (P[:, 2] - P[:, 2].max())", "1.23 + (big[:, 2] - 1.23)"), 'drape.py', 'exec'), {'__file__': FOLK + '/drape.py', '__name__': '__main__'})
elif what == 'head': # the sack of the other scarecrows, for a small round head, without the corners that stand up like ears
    sys.path[:0] = [GRAN + '/..']; import sack, numpy as np; from kit import *
    O = GRAN + '/out/'; reset(); real, skull = sack.obj, sack.skull; W, H, R = .345, .425, .0088
    def small(form): o = skull(form); o.scale = (1.06, .98, .93); o.location.z = .004; return o
    sack.skull, sack.obj = small, lambda name, V, F, U: real(name, [Vector((v.x * math.sqrt(max(.06, 1 - max(0, (v.z - .15) / .185) ** 2.6)), v.y, v.z)) for v in V], F, U)
    o = sack.sack(8, 'wide', W, H, res=R, frames=46, twist=.2); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .3; m.iterations = 2; apply(o); P = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); nx, nz = int(W / R), int(H / R); F = np.array([tuple(p.vertices) for p in o.data.polygons]); np.savez(O + 'head.npz', p=P, f=F, grid=[nx, nz]); print('head', len(P), P.min(0).round(3), P.max(0).round(3))
    for l in o.data.uv_layers[0].data: l.uv = l.uv * 4
    m = o.modifiers.new('u', 'SUBSURF'); m.render_levels = 1; o.data.materials.append(material('burlap', GRAN + '/../crows/out/burlap.png', GRAN + '/../crows/out/burlap_n.png', (.8, .8, .8)))
    if sys.argv[-1].endswith('jpg'): shot(sys.argv[-1], (.30, -1.0, .10), (0, 0, .13), (600, 700), 70, ((-1.1, -1.2, .7), 30), fill=.3, samples=8)
elif what == 'less': # fewer triangles where there are too many, with the shading of the many, and how much sky every point sees
    import bpy, math, time; import numpy as np; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from mathutils.interpolate import poly_3d_calc
    O = GRAN + '/out/'; D = np.load(O + 'parts.npz'); t0 = time.time(); out = {}; got = {}
    for k in dict.fromkeys(q.rsplit('.', 1)[0] for q in D.files if q.count('.') == 2):
        p, f, uv, w, n, c, keep = [D[f'{k}.{q}'] for q in ('p', 'f', 'uv', 'w', 'n', 'c', 'keep')]
        if keep < 1:
            me = bpy.data.meshes.new(k); me.from_pydata(p.tolist(), [], f.tolist()); me.uv_layers.new(name='u').data.foreach_set('uv', uv.reshape(-1).astype('f4')); o = bpy.data.objects.new(k, me); bpy.context.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = float(keep); m.use_collapse_triangulate = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); T = np.array([tuple(q.vertices) for q in e.polygons]); U = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 3, 2)
            tree = BVHTree.FromPolygons(p.tolist(), f.tolist()); mix = np.zeros((len(P), 4)); at = np.empty(len(P), int)
            for i, q in enumerate(P): loc, _, j, _ = tree.find_nearest(Vector(q)); at[i] = j; mix[i] = poly_3d_calc([Vector(x) for x in p[f[j]]], loc)
            blend = lambda x: (x[f[at]] * mix[..., None]).sum(1); w, n, c = blend(w), blend(n), blend(c); n /= np.linalg.norm(n, axis=1, keepdims=True); p = P; o.to_mesh_clear(); bpy.data.objects.remove(o)
        else: T = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); U = np.concatenate([uv[:, [0, 1, 2]], uv[:, [0, 2, 3]]]); q = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, U = T[q], U[q]
        got.setdefault(k.split('.')[0], []).append((p, T, U, w, n, c))
    for k, l in got.items(): off = np.cumsum([0] + [len(q[0]) for q in l]); out[k] = [np.concatenate([q[i] + (o if i == 1 else 0) for q, o in zip(l, off)]) for i in range(6)]
    off = np.cumsum([0] + [len(q[0]) for q in out.values()]); tree = BVHTree.FromPolygons(np.concatenate([q[0] for q in out.values()]).tolist(), np.concatenate([q[1] + o for q, o in zip(out.values(), off)]).tolist()); N = 32; r = np.random.default_rng(1); u = (np.arange(N) + .5) / N; g = np.arange(N) * 2.39996; L = np.stack([np.sqrt(u) * np.cos(g), np.sqrt(u) * np.sin(g), np.sqrt(1 - u)], 1); FAR = .28
    for k, (p, T, U, w, n, c) in out.items():
        a = np.cross(n, np.where(abs(n[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]])); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; b = np.cross(n, a); o = p + n * .0025; ao = np.empty(len(p)); t = r.uniform(0, 6.28, len(p))
        for i in range(len(p)):
            h, q = 0., Vector(o[i]); C, S = math.cos(t[i]), math.sin(t[i])
            for d in L @ np.stack([a[i] * C + b[i] * S, b[i] * C - a[i] * S, n[i]]):
                z = tree.ray_cast(q, Vector(d), FAR)[3]
                if z is not None: h += 1 - z / FAR
            ao[i] = 1 - h / N
        out[k].append(ao); print(k, len(p), 'points', len(T), 'triangles, sky', ao.mean().round(3), round(time.time() - t0, 1), flush=True)
    np.savez(O + 'less.npz', **{f'{k}.{q}': x for k, l in out.items() for q, x in zip(('p', 't', 'uv', 'w', 'n', 'c', 'ao'), l)})
