# Carving without hands: a form is a function that says how far a point lies outside it (metres), and what comes out are few triangles that lie on it, with the exact slope at their corners. Runs in Blender (its decimator)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bench import *
import bpy
norm = lambda v: np.sqrt((v * v).sum(-1))
def ell(p, c, r, turn=None): # an egg. turn: a matrix whose rows are its own axes
    q = p - a_(c, float); q = q if turn is None else q @ a_(turn).T; r = a_(r, float) * np.ones(3); k0 = norm(q / r); k1 = norm(q / (r * r)); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
def cone(p, a, b, ra, rb, squash=None): # a limb from a to b, as thick as ra and rb. squash: [direction, how much thinner that way]
    a, b = a_(a, float), a_(b, float); d = b - a; q = p - a
    t = np.clip((q @ d) / (d @ d), 0, 1); v = q - t[..., None] * d
    if squash is not None: w = a_(squash[0], float); w /= np.linalg.norm(w); v = v + (v @ w)[..., None] * w * (1 / squash[1] - 1)
    return norm(v) - (ra + (rb - ra) * t)
def bone(p, pts, rs, k=.01): # a limb with joints
    d = None
    for a, b, ra, rb in zip(pts, pts[1:], rs, rs[1:]): e = cone(p, a, b, ra, rb); d = e if d is None else np.minimum(d, e)
    return d
def block(p, c, h, r=.004, turn=None): q = p - a_(c, float); q = q if turn is None else q @ a_(turn).T; q = np.abs(q) - (a_(h, float) - r); return norm(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def join(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def cut(a, b, k): return -join(-a, b, k) # b taken away from a
def both(a, b, k): return -join(-a, -b, k)
def turned(x=0, y=0, z=0): cx, sx, cy, sy, cz, sz = [f(math.radians(v)) for v in (x, y, z) for f in (math.cos, math.sin)]; return (a_([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ a_([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ a_([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).T
_n = np.random.default_rng(3).random((24, 24, 24))
def murmur(p, f, seed=0.): # soft noise, -1..1
    q = p * f + seed * 7.31; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + _n[(i[..., 0] + a) % 24, (i[..., 1] + b) % 24, (i[..., 2] + c) % 24] * np.where(a, t[..., 0], 1 - t[..., 0]) * np.where(b, t[..., 1], 1 - t[..., 1]) * np.where(c, t[..., 2], 1 - t[..., 2])
    return o * 2 - 1
def slope(f, p, e=.0008): return np.stack([f(p + e * a) - f(p - e * a) for a in np.eye(3)], -1) / (2 * e)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def grown(f, lo, hi, h): # the skin of a form: one point in every cell it passes through
    lo, hi = a_(lo, float), a_(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; D = np.empty(n)
    for i in range(0, n[0], 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); D[i:i + 24] = f(g.reshape(-1, 3)).reshape(g.shape[:3])
    s = D < 0; c = np.zeros(n - 1, int); S = np.zeros((*(n - 1), 3)); K = np.zeros(n - 1); sl = lambda o, a: tuple(slice(1, None) if o[k] else slice(None, -1) for k in range(3))
    for k in range(3):
        for u in (0, 1):
            for v in (0, 1):
                o = [0, 0, 0]; o[(k + 1) % 3] = u; o[(k + 2) % 3] = v; o2 = list(o); o2[k] = 1; a, b = D[sl(o, 0)], D[sl(o2, 0)]; x = (a < 0) != (b < 0); t = np.where(x, a / np.where(x, a - b, 1), 0); K += x
                for m in range(3): S[..., m] += x * (t if m == k else o[m])
    on = K > 0; ids = -np.ones(n - 1, int); ids[on] = np.arange(on.sum()); w = np.argwhere(on); P = lo + (w + S[on] / K[on][:, None]) * h; F = []
    for k in range(3):
        a = [slice(1, -1)] * 3; a[k] = slice(None, -1); b = list(a); b[k] = slice(1, None); x = s[tuple(a)] != s[tuple(b)]; q = np.argwhere(x) + [0 if m == k else 1 for m in range(3)]; first = s[tuple(q.T)]; e1, e2 = np.eye(3, dtype=int)[(k + 1) % 3], np.eye(3, dtype=int)[(k + 2) % 3]; c0, c1, c2, c3 = (ids[tuple((q - d).T)] for d in (0 * e1, e1, e1 + e2, e2)); quad = np.stack([c0, c1, c2, c3], 1); quad = np.where(first[:, None], quad, quad[:, ::-1]); F += [quad[:, :3], quad[:, [0, 2, 3]]]
    return P, np.concatenate(F)
def onto(f, P, n=4, most=.01):
    for _ in range(n): g = slope(f, P); d = f(P); P = P - np.clip(d, -most, most)[:, None] * g / np.maximum((g * g).sum(1), .25)[:, None]
    return P
def fewer(P, F, n, shape=None):
    m = bpy.data.meshes.new('m'); m.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / len(F)); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); p = a_([v.co[:] for v in e.vertices]); t = a_([x.vertices[:] for x in e.loop_triangles]); bpy.data.objects.remove(o); return p, t
def carve(f, lo, hi, h, n, kind, col=0xffffff, wear=0., uv=None, tidy=True, look=None): # look: a finer form that the light sees
    P, F = grown(f, lo, hi, h); P = onto(f, P); p, t = fewer(P, F, n); p = onto(f, p, 3, .004) if tidy else p; N = unit(slope(look or f, p, .0025)); fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if (fn * N[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    s = make(p, N, p[:, :2], t, kind, 0xffffff); s = of(s, kind, col, wear); s.U = uv(s.P, s.N) if uv else s.P[:, :2] - s.P[:, :2].min(0); return s
if __name__ == '__main__': s = carve(lambda p: join(ell(p, (0, 0, 0), (.1, .2, .1)), cone(p, (0, 0, 0), (.2, .1, 0), .05, .02), .05), (-.3, -.3, -.3), (.3, .3, .3), .01, 800, 'cloth'); print(s.tris, s.P.min(0), s.P.max(0), (s.N * s.P).sum(1).min())
