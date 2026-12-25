"""The flesh of an old gaunt head, measured on a life cast and laid over Don's own proportions, and the folds his cast does not have. flesh.Flesh(h).relief(P, N, part) says how far a point of his smooth skin moves along its normal, in metres: (form, detail)."""
from man import *
# The same places on the cast and on him, in mm: across, up as seen from the front (depth comes from the skin itself), then back, up as seen from the left
FRONT = [((-39, 1622), (-40, 1600)), ((-13, 1619), (-17, 1599)), ((16, 1619), (17, 1599)), ((42, 1621), (40, 1600)), ((-28, 1628), (-28, 1608)), ((29, 1630), (28, 1608)), ((1, 1626), (0, 1604)), ((2, 1590), (2, 1552)), ((15, 1583), (16, 1551)), ((-17, 1583), (-15, 1551)), ((2, 1571), (2, 1540)), ((-28, 1556), (-23, 1526)), ((30, 1555), (24, 1526)), ((1, 1558), (1, 1529)),
         ((-31, 1636), (-31, 1614)), ((31, 1638), (31, 1615)), ((-54, 1608), (-54, 1586)), ((56, 1605), (55, 1585)), ((-38, 1580), (-37, 1555)), ((42, 1580), (39, 1554)), ((0, 1650), (0, 1630)), ((-30, 1680), (-30, 1664)), ((30, 1680), (30, 1664)), ((0, 1700), (0, 1688)), ((-20, 1605), (-20, 1580)), ((21, 1605), (21, 1580)), ((0, 1605), (0, 1576))]
SIDE = [((-72, 1628), (-58, 1600)), ((-70, 1590), (-60, 1556)), ((-100, 1640), (-98, 1618)), ((-106, 1605), (-100, 1580)), ((-105, 1575), (-98, 1548)), ((-50, 1690), (-45, 1675)), ((5, 1680), (18, 1665)), ((18, 1645), (38, 1628)), ((-30, 1650), (-15, 1635)), ((-105, 1690), (-100, 1678))]
def tps(X, Y, soft=2e-4):
    n = len(X); D = np.linalg.norm(X[:, None] - X[None], axis=-1); K = np.block([[D + soft * np.eye(n), X, np.ones((n, 1))], [X.T, np.zeros((3, 4))], [np.ones((1, n)), np.zeros((1, 4))]]); w = np.linalg.solve(K, np.r_[Y, np.zeros((4, 3))])
    return lambda P: np.concatenate([np.linalg.norm(p[:, None] - X[None], axis=-1) @ w[:n] + p @ w[n:n + 3] + w[n + 3] for p in np.array_split(P, len(P) // 20000 + 1)])
def tri_normals(v, t):
    n = np.zeros_like(v); f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def cast():
    """The scan upright, his nose towards -y, his size: the turn found once by fitting it to the face (see git of art/don: ICP, then the corners of eyes and mouth)."""
    s = np.load(OUT + 'scan.npz'); v = s['v'] * 1e-3 * [1, -1, -1]; f = np.load(ME + '/fit.npz'); v = (v - f['c']) @ f['R'].T * f['sc'] + f['t']; return v @ f['R2'].T * f['sc2'] + f['t2'], s['t']
class Flesh:
    def __init__(s, h):
        s.h = h; v = h['v']; F = quads(h, 'body')[0]; cv, ct = cast(); X = np.array([ray(cv, ct, np.array(a) * 1e-3) for a, _ in FRONT] + [ray(cv, ct, np.array(a) * 1e-3, k) for k in (1, -1) for a, _ in SIDE]); Y = np.array([ray(v, F, np.array(b) * 1e-3) for _, b in FRONT] + [ray(v, F, np.array(b) * 1e-3, k) for k in (1, -1) for _, b in SIDE])
        w = tps(X, Y)(cv); s.c = np.r_[w, w[ct].mean(1)]; n = tri_normals(w, ct); s.n = np.r_[n, np.cross(w[ct[:, 1]] - w[ct[:, 0]], w[ct[:, 2]] - w[ct[:, 0]])]; s.n[len(w):] /= np.maximum(np.linalg.norm(s.n[len(w):], axis=1, keepdims=True), 1e-12); s.tree = cKDTree(s.c); s.warped = (w, ct); g = h['group']
        s.eye = np.array([mid(h, 'helper-l-eye'), mid(h, 'helper-r-eye')])
    def hit(s, P, N, far=.02):
        """Along the normal to the cast. Not a number where it is not there."""
        t = np.zeros(len(P))
        for _ in range(6):
            i = s.tree.query(P + N * t[:, None])[1]; q, m = s.c[i], s.n[i]; c = np.einsum('ij,ij->i', N, m); t = np.where(c > .35, np.einsum('ij,ij->i', q - P, m) / np.where(c > .35, c, 1), np.einsum('ij,ij->i', q - P, N)); t = np.clip(t, -far * 1.5, far * 1.5)
        i = s.tree.query(P + N * t[:, None]); return np.where((i[0] < 2.5e-3) & (np.einsum('ij,ij->i', N, s.n[i[1]]) > .35) & (abs(t) < far), t, np.nan)
    def share(s, P):
        """How much of the cast he takes, by place: all of cheek, temple, orbit and skull, little of the nose and the lips, nothing of the beard, the ears and the lids."""
        x, y, z = P.T * 1e3; ax = abs(x); w = st(1512, 1534, z - .30 * np.clip(-105 - y, -60, 0) * -1) # down to the jaw, further back a little higher
        beard = st(1552, 1536, z) * 1.0; w = w * (1 - beard * np.where(ax < 27, .75, 1)) # the beard of the cast is not skin
        nose = st(26, 19, ax + .35 * np.clip(z - 1562, 0, 40)) * st(1614, 1600, z) * st(1530, 1539, z); w = w * (1 - .92 * nose); lips = st(30, 22, ax) * st(1541, 1534, z); w = w * (1 - .6 * lips)
        e = np.min([np.hypot((P - c)[:, 0] * 1e3 / 17.5, (P - c)[:, 2] * 1e3 / 9.5) for c in s.eye], 0); w = w * st(.85, 1.35, e)
        ear = st(-66, -58, y) * st(-8, -20, y) * st(1628, 1620, z) * st(1530, 1538, z) * st(52, 58, ax); w = w * (1 - ear); return w * (1 - st(-34, -6, y) * st(1655, 1600, z))
# ---- What the cast does not have: soft heaps and hollows (across, up, mm as seen from the front; radius across, up, mm; height mm), on both sides unless the place is in the middle
HEAPS = [(46, 1545, 11, 15, -3.2), (52, 1622, 11, 16, -2.6), (62, 1640, 10, 16, -1.6), (39, 1507, 8, 8, 3.0), (27, 1500, 6, 7, -1.8), (33, 1530, 6, 9, 1.6), (0, 1556, 8, 7, 2.2), (0, 1583, 6, 8, 1.6), (13.5, 1552, 5, 6, .5), (33, 1613, 9, 4.5, 2.0), (43, 1608, 5, 5, 1.8), (28, 1587, 10, 4, 1.5), (29, 1579, 11, 3, -1.2), (56, 1586, 9, 6, 1.0),
         (0, 1520, 13, 4, -1.6), (0, 1508, 10, 7, 1.2), (0, 1534, 16, 5, -1.0), (19, 1524, 5, 6, -1.0), (0, 1613, 7, 8, .8), (17, 1614, 7, 5, .8), (24, 1536, 5, 7, .8)]
HIS = {'all': 1.0, 'nasolabial': .35, 'marionette': .80, 'smile1': .9, 'smile2': 1.1, 'bag1': 1.1, 'bag2': .9, 'lid': .7, 'brow1': 1.25, 'brow2': 1.5, 'brow3': 1.35, 'brow4': .9, 'frown1': 1.3, 'frown2': .8, 'bridge': 1.0, 'crow1': 1.5, 'crow2': 1.6, 'crow3': 1.6, 'crow4': 1.4, 'crow5': 1.2, 'jowl': .9, 'neck1': .7, 'neck2': .7, 'neck3': .5, 'cord': .6, 'cord2': .5, 'chin': .9, **{f'lip{i}': a for i, a in enumerate((.9, .3, 1.3, .5, 1.0, .25, 1.2, .8, .4))}, **{f'under{i}': a for i, a in enumerate((.3, .9, .2, .7, .35, .8))}}
def links(F, n):
    from scipy.sparse import csr_matrix; e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.r_[e, e[:, ::-1]]; A = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A.data[:] = 1; d = np.asarray(A.sum(1)).ravel(); from scipy.sparse import diags; return diags(1 / np.maximum(d, 1)) @ A
def head(h, level=3):
    """His head and neck finer: dict with F, P (smooth skin), N, S (level matrix from the corners of the base), d (how far the skin moves along N)."""
    fl = Flesh(h); v = h['v']; F, FU = quads(h, 'body'); z = v[F].mean(1); on = (z[:, 2] > 1.40) & (abs(z[:, 0]) < .13) | (z[:, 2] > 1.30) & (abs(z[:, 0]) < .062) & (z[:, 1] < 0); F = F[on]; S = None
    for _ in range(level): M, F = finer(F, S.shape[0] if S is not None else len(v)); S = M if S is None else M @ S
    n = S.shape[0]; V = S @ v; N = normals(V, F); use = np.unique(F); P, Q = V[use], N[use]; t = np.full(n, np.nan); t[use] = fl.hit(P, Q, .034); A = links(F, n); ok = np.isfinite(t); share = np.zeros(n); share[use] = fl.share(P)
    # where the cast is torn or bends away nothing is measured: it is filled from around
    bad = np.zeros(n); bad[use] = ~ok[use]
    for _ in range(3): bad = np.maximum(bad, A @ bad > .3)
    x = np.where(bad > 0, 0, np.nan_to_num(t)); c = np.where(bad > 0, 0., 1.); c[np.setdiff1d(np.arange(n), use)] = 0; X, C = x * c, c.copy(); full = X.copy(); have = c > 0
    for k in range(260):
        X = A @ X; C = A @ C
        if k in (4, 12, 30, 70, 140, 259): fill = ~have & (C > 1e-3); full[fill] = X[fill] / C[fill]; have |= fill
    low = full.copy()
    for _ in range(14): low = .35 * low + .65 * (A @ low)
    fine = full - low; mm = V * 1e3; ax = abs(mm[:, 0]); front = st(-88, -112, mm[:, 1]); brow = st(10, 16, ax) * st(1606, 1612, mm[:, 2]) * st(1632, 1624, mm[:, 2]) # its brows are lumps of plaster hair
    skull = st(1640, 1660, mm[:, 2]); wide = np.clip(share, 0, 1)
    for _ in range(26): wide = A @ wide
    d = wide * (low * (1 - .25 * skull) + fine * (.15 + .85 * front) * (1 - .7 * brow) * (1 - .55 * skull))
    # his own
    own = np.zeros(n)
    for x0, z0, rx, rz, a in HEAPS:
        for s in ((1, -1) if x0 else (1,)): own += a * 1e-3 * np.exp(-((mm[:, 0] - s * x0) / rx) ** 2 - ((mm[:, 2] - z0) / rz) ** 2) * st(-60, -85, mm[:, 1]) * st(.2, .5, -N[:, 1] + .55 * abs(N[:, 0]))
    f = np.zeros(n); f[use] = folds(P, Q, v, HIS, 7); d = d + own + f; return dict(F=F, P=V, N=N, S=S, d=d, links=A, flesh=fl)
if __name__ == '__main__':
    h = man(); q = head(h, 3); np.savez(OUT + 'head.npz', v=q['P'] + q['N'] * q['d'][:, None], F=q['F']); print(q['F'].shape, abs(q['d']).max())
