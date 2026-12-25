"""Tailoring. Every garment is cut out of flat cloth, piece by piece, as a village tailor would cut it, laid round the body in the way the base stands, sewn together and let go.
A piece: the outline in metres (across, up), each side with a name; its points are its place in the picture later on, so the weave runs the way it ran on the table."""
from body import *
import fast
from scipy.spatial import Delaunay, ConvexHull, cKDTree
def inside(p, poly):
    """Which points lie inside the outline"""
    c = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, 0)): m = (y0 > p[:, 1]) != (y1 > p[:, 1]); c ^= m & (p[:, 0] < (x1 - x0) * (p[:, 1] - y0) / ((y1 - y0) if y1 != y0 else 1e-12) + x0)
    return c
class Piece:
    """sides: [(name, [(u, v), ...])] going round, each beginning where the last one ended. to(uv) -> where its points begin, in space. count {side: how many threads}"""
    def __init__(o, name, sides, to, s=.018, count={}):
        o.name, o.s, B, o.side = name, s, [], {}
        for k, p in sides:
            p = np.array(p, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = max(1, count.get(k, round(d[-1] / s))); t = np.linspace(0, d[-1], n + 1); q = np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1); o.side[k] = np.arange(len(B), len(B) + n + 1); B.extend(q[:-1])
        m = len(B); B = np.array(B); o.side = {k: i % m for k, i in o.side.items()}; lo, hi = B.min(0), B.max(0); h = s * .866; y = np.arange(lo[1] + h / 2, hi[1], h); G = np.concatenate([np.c_[np.arange(lo[0] + (j % 2) * s / 2, hi[0], s), np.full(len(np.arange(lo[0] + (j % 2) * s / 2, hi[0], s)), q)] for j, q in enumerate(y)]); G = G[inside(G, B)]
        dense = np.concatenate([np.linspace(B[i], B[(i + 1) % m], 5)[:-1] for i in range(m)]); G = G[cKDTree(dense).query(G)[0] > s * .62]; o.uv = np.concatenate([B, G]); T = Delaunay(o.uv).simplices; c = o.uv[T].mean(1); T = T[inside(c, B)]; a = o.uv[T]; ar = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0]); T = T[abs(ar) > s * s * .01]; ar = ar[abs(ar) > s * s * .01]; T[ar < 0] = T[ar < 0][:, [0, 2, 1]]; o.F = T; o.x = np.asarray(to(o.uv), float); o.edge = B
class Garment:
    def __init__(o, name, pieces, seams=(), mass=1.): # seams: (piece, side, piece, side, turned round) sewn point to point
        o.name, o.pieces = name, {p.name: p for p in pieces}; o.start, n = {}, 0
        for p in pieces: o.start[p.name] = n; n += len(p.uv)
        o.n = n; o.uv = np.concatenate([p.uv for p in pieces]); o.x = np.concatenate([p.x for p in pieces]); o.F = np.concatenate([p.F + o.start[p.name] for p in pieces]); o.isle = np.concatenate([np.full(len(p.F), i) for i, p in enumerate(pieces)]); S = []
        for a, i, b, j, turned in seams: q, r = o.at(a, i), o.at(b, j); r = r[::-1] if turned else r; assert len(q) == len(r), (name, a, i, len(q), b, j, len(r)); S.append(np.stack([q, r], 1))
        o.sewn = np.concatenate(S) if S else np.zeros((0, 2), int); o.sewn = o.sewn[o.sewn[:, 0] != o.sewn[:, 1]]; w = np.arange(n) # which points are one point after sewing
        def find(i):
            while w[i] != i: w[i] = w[w[i]]; i = w[i]
            return i
        for a, b in o.sewn: a, b = find(a), find(b); w[max(a, b)] = min(a, b)
        o.weld = np.array([find(i) for i in range(n)])
    def at(o, piece, side): return o.pieces[piece].side[side] + o.start[piece]
    def threads(o, bend=2e-5, shear=1e-6, warp=0.):
        """Which points hold which: along every edge, and across every edge so that it does not fold like paper"""
        F, uv = o.F, o.uv; e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); f = np.tile(np.arange(len(F)), 3); opp = np.concatenate([F[:, 2], F[:, 0], F[:, 1]]); k = np.lexsort(e.T); e, opp = e[k], opp[k]; same = np.r_[(e[1:] == e[:-1]).all(1), False]; i = np.nonzero(same)[0]; E = e[np.r_[True, ~same[:-1]]]; B = np.stack([opp[i], opp[i + 1]], 1); d = lambda p: np.linalg.norm(uv[p[:, 0]] - uv[p[:, 1]], axis=1)
        dir_ = abs(uv[E[:, 0]] - uv[E[:, 1]]); al = dir_.min(1) / np.maximum(dir_.max(1), 1e-9); r = np.random.default_rng(3); a, b, c = E, o.sewn, B; ea = np.concatenate([a, b, c]); er = np.r_[d(a), np.zeros(len(b)), d(c)]; ec = np.r_[warp + shear * al, np.zeros(len(b)), np.full(len(c), bend)]; q = r.permutation(len(ea)); return ea[q], er[q], ec[q]
    def snap(o, x): c = np.bincount(o.weld, minlength=o.n); return np.stack([np.bincount(o.weld, x[:, k], o.n) / np.maximum(c, 1) for k in range(3)], 1)[o.weld]
    def normals(o, x):
        F = o.weld[o.F]; n = np.zeros((o.n, 3)); f = np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]])
        for k in range(3): np.add.at(n, F[:, k], f)
        return unit(n)[o.weld]

# ---- What the tape says -------------------------------------------------------------------------------------------------------------------------------------
def tape(h):
    """Girths and heights in the way the base stands"""
    v, J, M, ix = h['v'], h['J'], h['M'], h['ix']; b = np.array(h['group']['body']); arm = sum(M[:, ix[k]] for k in ix if k.replace('half_', '').replace('roll_', '').startswith(('upperarm', 'lowerarm', 'hand', *FING))); t = b[arm[b] < .35]; q = v[t]
    def girth(y, w=.02, leg=None): p = q[abs(q[:, 1] - y) < w]; p = p[p[:, 0] > 0] if leg else p; c = ConvexHull(p[:, [0, 2]]); return c.area, p[:, 0].min(), p[:, 0].max(), p[:, 2].min(), p[:, 2].max()
    mid = q[(abs(q[:, 0]) < .012) & (q[:, 1] < J['pelvis'][1])]; crotch = mid[:, 1].min(); sh = J['upperarm_l']; m = dict(crotch=crotch, waist=J['spine_02'][1] + .01, hip=J['thigh_l'][1] - .03, chest=sh[1] - .10, top=sh[1], neck=J['neck_01'], sh=sh, arm=np.linalg.norm(J['lowerarm_l'] - sh) + np.linalg.norm(J['hand_l'] - J['lowerarm_l']), girth=girth); return m
def ring(h, y, K=72, w=.018):
    """How far the trunk goes from the axis at height y, for K directions (0 is ahead, his left next)"""
    v = h['v']; arm = h.setdefault('armw', sum(h['M'][:, h['ix'][k]] for k in h['ix'] if k.replace('half_', '').replace('roll_', '').startswith(('upperarm', 'lowerarm', 'hand', *FING)))); b = np.array(h['group']['body']); q = v[b[(arm[b] < .35) & (abs(v[b, 1] - y) < w)]][:, [0, 2]]; c = q[ConvexHull(q).vertices]; g = np.arange(K) / K * 2 * np.pi; d = np.stack([np.sin(g), np.cos(g)], 1); return (d @ c.T).max(1), g # support: how far the hull reaches that way
def round_(h, y, off, a):
    """The place on a smooth ring off metres outside the trunk at height y (numbers or arrays), a: 0 ahead, pi/2 his left"""
    y = np.atleast_1d(y); a = np.atleast_1d(a); ys = np.linspace(y.min(), y.max(), 24) if np.ptp(y) > .01 else np.array([y.mean()]); W = np.stack([[q[:, 0].max(), q[:, 1].max(), q[:, 1].min()] for q in (hull(h, t) for t in ys)]); rx, zf, zb = (np.interp(y, ys, W[:, i]) + off * s for i, s in ((0, 1), (1, 1), (2, -1))); zc, rz = (zf + zb) / 2, (zf - zb) / 2; e = lambda q: np.sign(q) * np.abs(q) ** .74; return np.stack([e(np.sin(a)) * rx, y, zc + e(np.cos(a)) * rz], 1) # a back is flat
def hull(h, y, w=.02):
    v = h['v']; ring(h, 1.0) if 'armw' not in h else 0; b = np.array(h['group']['body']); return v[b[(h['armw'][b] < .35) & (abs(v[b, 1] - y) < w)]][:, [0, 2]]
