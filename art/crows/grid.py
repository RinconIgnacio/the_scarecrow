# A part of a body as a sheet of points: S[row][column], wrapped round the fine model with rays. The same sheet gives the good model, the far one and the place in the picture.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); W = HERE + '/out'; STAGE = HERE + '/../../../assets-staging/mill/place/textures'; sys.path.insert(0, HERE); from sheets import *

def tree(o, keep=None):
    me = o.data; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); f = [tuple(p.vertices) for p in me.polygons]
    if keep is not None: c = np.array([co[list(p)].mean(0) for p in f]); f = [p for p, k in zip(f, keep(c)) if k]
    return BVHTree.FromPolygons([tuple(p) for p in co], f)
def smooth(a, ok, wrap=False, n=60, soft=1):
    """Fills what the rays missed from its neighbours, then takes the noise off."""
    a = np.where(ok, a, np.nanmean(np.where(ok, a, np.nan))); hold = ok.copy()
    def around(b):
        p = np.pad(b, ((1, 1), (0, 0)), 'edge'); q = np.pad(b, ((0, 0), (1, 1)), 'wrap' if wrap else 'edge')
        if wrap: q[:, 0] = b[:, -2]; q[:, -1] = b[:, 1]
        return (p[:-2] + p[2:] + q[:, :-2] + q[:, 2:]) / 4
    for _ in range(n * 6): a = np.where(hold, a, around(a))
    for _ in range(soft): a = a * .5 + around(a) * .5
    return a
def wrap(bvh, at, way, far, closed=False, soft=1, near=0.):
    """at[r][c]: the point on the axis, way[r][c]: outwards. Gives back the sheet and where there was cloth."""
    n, m = at.shape[:2]; d = np.zeros((n, m)); ok = np.zeros((n, m), bool)
    for i in range(n):
        for j in range(m):
            o, w = Vector(at[i, j]), Vector(way[i, j]).normalized(); h, nn, _, t = bvh.ray_cast(o + w * far, -w, far - near)
            if h is not None and nn.dot(w) > -.2: d[i, j] = far - t; ok[i, j] = True
    if closed: d[:, -1] = d[:, 0]; ok[:, -1] = ok[:, 0]
    d = smooth(d, ok, closed, soft=soft); w = way / np.linalg.norm(way, axis=2, keepdims=True); return at + w * d[..., None], ok
def sheet(name, S, rect, closed=False, ok=None, mat=None, flip=False, at=None):
    """Mesh of a sheet. rect: x0, y0, x1, y1 in the picture, pixels of SIZE, y down. at: which share of the picture each row and column has. u runs with the columns, v with the rows."""
    n, m = S.shape[:2]; r, c = at if at else (np.linspace(0, 1, n), np.linspace(0, 1, m)); uv = np.stack(np.meshgrid(rect[0] + (rect[2] - rect[0]) * c, rect[1] + (rect[3] - rect[1]) * r), 2); uv = np.stack([uv[..., 0] / SIZE, 1 - uv[..., 1] / SIZE], 2); F = []
    for i in range(n - 1):
        for j in range(m - 1):
            if ok is not None and not ok[i, j]: continue
            q = (i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j); F.append(q[::-1] if flip else q)
    o = obj(name, S.reshape(-1, 3), F, [tuple(p) for p in uv.reshape(-1, 2)], mat); N = normals(S, closed, flip); o.data.normals_split_custom_set_from_vertices([tuple(p) for p in N.reshape(-1, 3)]); return o
def dirt(m, amount=.5, scale=4., color=(.25, .2, .15), seed=0, low=None):
    """Old stains over a material: dark clouds, and damp from below."""
    N, L = m.node_tree.nodes, m.node_tree.links; p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); g = N.new('ShaderNodeNewGeometry'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6; t.inputs['Roughness'].default_value = .62
    v = N.new('ShaderNodeVectorMath'); v.inputs[1].default_value = (seed, seed * .7, 0); L.new(g.outputs['Position'], v.inputs[0]); L.new(v.outputs[0], t.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .42; r.inputs[2].default_value = .68; r.inputs[4].default_value = amount; L.new(t.outputs[0], r.inputs[0]); k = r.outputs[0]
    if low:
        s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); q = N.new('ShaderNodeMapRange'); q.inputs[1].default_value = low[1]; q.inputs[2].default_value = low[0]; q.inputs[4].default_value = .7; L.new(s.outputs[2], q.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'MAXIMUM'; L.new(k, a.inputs[0]); L.new(q.outputs[0], a.inputs[1]); k = a.outputs[0]
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; old = p.inputs['Base Color']; src = old.links[0].from_socket if old.links else None; L.new(k, x.inputs[0])
    if src: L.new(src, x.inputs[6])
    else: x.inputs[6].default_value = old.default_value
    x.inputs[7].default_value = (*color, 1); L.new(x.outputs[2], old); return m
def thread(name, bvh, pts, r, mat, out=.0015, frm=Vector((0, -1, 0)), dip=True, sides=6):
    """Yarn lying on a cloth: pts are x, z seen from the front, pressed onto it. Its ends go in."""
    P = []; ps = path([(p[0], 0, p[1]) for p in pts], max(4, len(pts) * 3)); 
    for i, q in enumerate(ps):
        o = Vector((q.x, 0, q.z)) + frm * .6; h = bvh.ray_cast(o, -frm, 1.2)[0]
        if h is None: continue
        e = min(i, len(ps) - 1 - i) / (len(ps) - 1); P.append(h + frm * (out + r * .6 if not dip or e > .1 else -r * .8))
    return tube(name, P, [r] * len(P), sides, mat, 30, wob=.25, seed=len(name) + pts[0][0] * 99) if len(P) > 2 else None
