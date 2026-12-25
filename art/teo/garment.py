"""Jacket and trousers as shells of the suit that MakeHuman's base wears for this: which faces, how far off the skin, where they end, where they are longer than they need to be.   python garment.py -> out/<name>0.npz for cloth.py, and when the jacket has come to rest: python garment.py hood -> out/hood-3.npz
The coarse mesh is the first part of the fine one, and its points know which bones they hang on."""
from man import *
from kitpaint import step
from scipy.sparse import csr_matrix, identity
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree, ConvexHull
from scipy.interpolate import RegularGridInterpolator, PchipInterpolator
from scipy.ndimage import gaussian_filter1d
FINE = 3 # how often a face is quartered for the last fall of the cloth: 3.5 mm. The game gets the mesh that is quartered once, the rest is baked into its picture
FINGERS = ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def open_edges(F): e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, c = np.unique(e, axis=0, return_counts=True); return E[c == 1]
rims = lambda F: np.unique(open_edges(F))
def links(F, n):
    e = np.unique(np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1), axis=0); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); return A, np.maximum(np.asarray(A.sum(1)).ravel(), 1)
def soft(A, deg, p, edge, k=.5, turns=1):
    for _ in range(turns): p = np.where(edge[:, None], p, p * (1 - k) + (A @ p) / deg[:, None] * k)
    return p
def weights(h):
    n = len(h['v']); return {k: np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), n) for k, l in h['w'].items()}
def down(h):
    """For every point: how much it is arm, metres down the arm, which way the arm goes there, the place inside it, how long the arm is to the wrist"""
    v, B, W = h['v'], h['bone'], weights(h); n = len(v); at = lambda b: np.array(B[b][0]); s = np.where(v[:, 0] < 0, -1, 1); arm = sum(W[k] for k in W if k.startswith(('upperarm', 'lowerarm', *FINGERS))); along = np.zeros(n); ax = np.zeros((n, 3)); mid_ = np.zeros((n, 3))
    for k, g in (('l', 1), ('r', -1)):
        a, b, c = at(f'upperarm_{k}'), at(f'lowerarm_{k}'), at(f'hand_{k}'); la, lb = np.linalg.norm(b - a), np.linalg.norm(c - b); u1, u2 = (b - a) / la, (c - b) / lb; m = s == g; t = step(-.05, .05, (v - b) @ (u1 + u2)); along[m] = ((v - a) @ u1 * (1 - t) + (la + (v - b) @ u2) * t)[m]; ax[m] = unit(u1 * (1 - t)[:, None] + u2 * t[:, None])[m]; mid_[m] = (np.where(t[:, None] < .5, a + u1 * ((v - a) @ u1)[:, None], b + u2 * ((v - b) @ u2)[:, None]))[m]
    return arm, along, ax, mid_, la + lb
def solid(h):
    """What the cloth lies on: his body without hands, because the sleeves come up over them, and two rods that go on where the wrists end"""
    if 'shod' in h: return h['shod']
    F, _ = quads(h, 'body'); fist = sum(a for k, a in weights(h).items() if k.startswith(FINGERS)); F = F[fist[F].max(1) < .5]; v = h['v']; E = open_edges(F)
    for k, g in (('l', 1), ('r', -1)):
        r = E[v[E[:, 0], 0] * g > .2]; ids = np.unique(r); u = unit(np.array(h['bone'][f'hand_{k}'][0]) - h['bone'][f'lowerarm_{k}'][0]); m = v[ids].mean(0); q = v[ids]; q = q - ((q - m) @ u)[:, None] * u; ring = np.concatenate([m + (q - m) * .94 + u * (.004 + .02 * i) for i in range(9)]); n = len(v); at = lambda a, i: a if i == 0 else n + (i - 1) * len(ids) + np.searchsorted(ids, a)
        F = np.concatenate([F] + [np.stack([at(r[:, 0], i), at(r[:, 1], i), at(r[:, 1], i + 1), at(r[:, 0], i + 1)], 1) for i in range(9)]); v = np.concatenate([v, ring])
    return v, F
def shod(h, m=48):
    """The same body for the trousers, which fall over his boots: below the calves a smooth hull round each boot, row over row. -> (points, faces), and how far it is from the ankle to the hull at (height, angle; 0 is ahead)"""
    sys.path.insert(0, ME); import dress; dress.h, dress.v, dress.B = h, h['v'], h['bone']; dress.boots(); b = dress.PARTS['boots']; q, T = b['p'], b['F'][:, :3]; T = T[q[T][:, :, 0].min(1) > 0]; a = np.array(h['bone']['foot_l'][0])[:2]; zs = np.arange(.0, .166, .011); g = np.arange(m + 1) / m * 2 * np.pi; d = np.stack([np.sin(g), -np.cos(g)], 1); R = []
    for z in zs:
        t = q[T]; i, j = t[:, [0, 1, 2]].reshape(-1, 3), t[:, [1, 2, 0]].reshape(-1, 3); k = (z - i[:, 2]) / np.where(abs(j[:, 2] - i[:, 2]) < 1e-9, 1e-9, j[:, 2] - i[:, 2]); on = (k >= 0) & (k <= 1); c = (i + (j - i) * k[:, None])[on][:, :2] - a
        if len(c) < 9: R.append(R[-1] * .98); continue # above the boot
        c = c[ConvexHull(c).vertices]; e = np.roll(c, -1, 0) - c; det = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]; det = np.where(abs(det) < 1e-9, 1e-9, det); r = (c[None, :, 0] * e[None, :, 1] - c[None, :, 1] * e[None, :, 0]) / det; u = (c[None, :, 0] * d[:, None, 1] - c[None, :, 1] * d[:, None, 0]) / det; R.append(np.where((r > 0) & (u > -1e-6) & (u < 1 + 1e-6), r, 0).max(1))
    R = np.array(R); v, F = solid(h); F = F[v[F][:, :, 2].min(1) > .165]; i = np.arange(len(zs) * m).reshape(-1, m); j = np.roll(i, -1, 1); G = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); n = len(v)
    for x in (1, -1): p = np.concatenate([np.c_[(a + d[:-1] * r[:-1, None]) * [x, 1], np.full(m, z)] for r, z in zip(R, zs)]); o = (normals(p, G) * (p - p.mean(0))).sum() > 0; F = np.concatenate([F, (G if o else G[:, ::-1]) + len(v)]); v = np.concatenate([v, p])
    return (v, F), a, RegularGridInterpolator((zs, g), R, bounds_error=False, fill_value=None)
def clear(h, p, F, edge, gap, turns=12):
    """Nowhere nearer to his skin than gap"""
    if 'near' not in h: vb, Fb = solid(h); S, G = finer(Fb, len(vb)); b = S @ vb; u = np.unique(G); out = normals(b, G)[u]; b = b[u]; c = np.array([0, 0, 1.2]); h['near'] = cKDTree(b), b, out
    tree, b, nb = h['near']; A, deg = links(F, len(p))
    for t in range(turns):
        i = tree.query(p)[1]; d = ((p - b[i]) * nb[i]).sum(1); p = p + nb[i] * (np.maximum(0, gap - d) * ~edge)[:, None]
        if t < turns - 3: p = soft(A, deg, p, edge, .4)
    return p
def even(p, F, edge, turns=1500):
    """Rows and columns slide over the surface until they are equally far apart: cloth folds where its mesh is dense otherwise"""
    A, deg = links(F, len(p)); e = A.tocoo(); i, j = e.row, e.col; S, G = finer(F, len(p)); d = S @ p; S2, G2 = finer(G, len(d)); d = S2 @ d; nd = normals(d, G2); tree = cKDTree(d); p = p.copy()
    for t in range(turns):
        w = p[j] - p[i]; l = np.linalg.norm(w, axis=1); f = np.zeros_like(p); np.add.at(f, i, w * ((l - l.mean()) / l)[:, None]); f = f / deg[:, None] * .5; f[edge] = 0; q = p + f; k = tree.query(q)[1]; p = np.where(edge[:, None], p, q - nd[k] * ((q - d[k]) * nd[k]).sum(1)[:, None])
    return p
def round_(p, ids, up=np.array([0, 0, 1.])):
    """The points of a hem, evenly far apart along it"""
    c = p[ids].mean(0); x = unit(np.cross(up, [0, 1., 0])); y = np.cross(up, x); q = p[ids] - c; o = ids[np.argsort(np.arctan2(q @ y, q @ x))]; L = p[np.r_[o, o[0]]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; t = np.arange(len(o)) / len(o) * s[-1]; t = t + (s[:-1] - t).mean(); L3 = np.concatenate([L[:-1], L[:-1], L[:-1], L[:1]]); s3 = np.concatenate([s[:-1] - s[-1], s[:-1], s[:-1] + s[-1], [2 * s[-1]]]); p = p.copy(); p[o] = np.stack([np.interp(t, s3, L3[:, i]) for i in range(3)], 1); return p
def share(h, P, n=6):
    """What the points of the suit under P know: bones, and where on the arm"""
    i0 = np.array(h['group']['helper-tights']); d, i = cKDTree(h['v'][i0]).query(P, n); g = 1 / (d + .006) ** 2; g /= g.sum(1, keepdims=True); i = i0[i]; arm, along, ax, _, _ = down(h); mix = lambda a: (a[i] * (g if a.ndim == 1 else g[..., None])).sum(1); return mix(arm), mix(along), {k: mix(a) for k, a in weights(h).items()}
def convex(p, t, edge):
    """The jacket spans the hollows of chest and spine, and from the chest it falls straight to its band, whatever his waist does"""
    Z = np.arange(.89, 1.45, .02); g = np.linspace(-np.pi, np.pi, 73); R = []; d = np.stack([np.sin(g), -np.cos(g)], 1)
    for z0 in Z:
        q = p[t & (abs(p[:, 2] - z0) < .022)][:, :2]; a = q[ConvexHull(q).vertices]; e = np.roll(a, -1, 0) - a; det = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]; det = np.where(abs(det) < 1e-9, 1e-9, det); k = (a[None, :, 0] * e[None, :, 1] - a[None, :, 1] * e[None, :, 0]) / det; u = (a[None, :, 0] * d[:, None, 1] - a[None, :, 1] * d[:, None, 0]) / det; R.append(np.where((k > 0) & (u > -1e-6) & (u < 1 + 1e-6), k, 0).max(1))
    R = np.array(R); hip = R[Z < .94].max(0) + .006; m = Z < 1.33; R[m] = np.maximum(R[m], np.maximum.accumulate(R[m][::-1], 0)[::-1] * .985); k = np.interp(Z, [.94, .985], [0, 1])[:, None]; R = R * k + hip * (1 - k); R[Z > 1.38] = 0
    r = np.hypot(*p[:, :2].T); want = RegularGridInterpolator((Z, g), R)(np.stack([np.clip(p[:, 2], Z[0], Z[-1]), np.arctan2(p[:, 0], -p[:, 1])], 1)); p = p.copy(); p[:, :2] *= np.where(t & ~(edge & (p[:, 2] > 1.3)), 1 + (np.maximum(1, want / np.maximum(r, .01)) - 1) * step(1.37, 1.22, p[:, 2]), 1)[:, None]; return p
def ripple(p, N, s, at, much, long, twist=0.):
    """What a sleeve has too much of, laid in waves to begin with: nothing would push it together there. much at s metres down, long: from wave to wave, twist: they run aslant round the limb, one way here, the other way there, and cross"""
    t = np.arctan2(N[:, 0], -N[:, 1]); w = noise(p, 9, 3, 2); a = np.interp(s, at, much) * long * .163; k = step(-.25, .25, noise(p, 8, 5, 1)); f = lambda g: np.sin(2 * np.pi * s / long + g * t + 1.1 * np.sin(t + 9 * s) + 3.2 * w); return N * (a * (1 + f(twist) * k + f(-twist) * (1 - k)) * np.clip(.65 + 1.1 * noise(p, 14, 8, 1), .05, 1.35))[:, None]
def gather(p, d, long, fade, much):
    """Where a band draws the cloth together: waves that run into it, d metres away from it"""
    q = p * [1, 1, .22]; g = np.arctan2(p[:, 0] - np.where(abs(p[:, 0]) > .2, np.sign(p[:, 0]) * .30, 0), -p[:, 1] - np.where(abs(p[:, 0]) > .2, .15, 0)); r = np.where(abs(p[:, 0]) > .2, .045, .150); return much * (1 + np.sin(2 * np.pi * g * r / long + 5 * noise(q, 11, 21, 2))) * np.clip(.55 + 1.2 * noise(q, 17, 22, 2), 0, 1.3) * np.exp(-(np.minimum(d, 9) / fade) ** 2)
def shell(h, which):
    v = h['v'].copy(); B = h['bone']; F, _ = quads(h, 'helper-tights'); n = len(v); at = lambda b: np.array(B[b][0]); s = np.where(v[:, 0] < 0, -1, 1); arm, along, ax, axis, wrist = down(h); z = v[:, 2]; two = lambda b: np.stack([at(b + '_l'), at(b + '_r')])[(s < 0).astype(int)]
    if which == 'jacket':
        ctr = np.array([0, at('neck_01')[1]]); r0 = rims(F); cur = r0[z[r0] > 1.5]; A, _ = links(F, n); off = np.zeros(n, bool)
        for _ in range(4): off[cur] = True; cur = np.unique(A[cur].indices); cur = cur[~off[cur]] # four rows of the suit are his neck
        F = F[(z[F].mean(1) > .893) & ~off[F].any(1)]; rim = rims(F); kind = np.where(z[rim] > 1.36, 0, np.where(arm[rim] > .5, 2, 1)); out = np.zeros((n, 3)); out[:, :2] = unit(v[:, :2] - np.where(z[:, None] > 1.36, ctr, 0)); out = np.where(arm[:, None] > .5, unit(v - axis), out); v[rim[kind == 1], 2] = .893; i = rim[kind == 2]; v[i] += ax[i] * (wrist + .012 - along[i])[:, None]
        off = np.where(arm > .5, np.interp(along, [0, .08, .28, .40, wrist - .07, wrist - .04, wrist], [.009, .013, .020, .025, .026, .016, .010]), np.interp(z, [.895, .95, 1.0, 1.25, 1.40, 1.46], [.012, .015, .027, .021, .009, .006])); wide = [.030, .050, .040]; gap = .008
    else:
        F = F[(z[F].mean(1) < .985) & (z[F].mean(1) > .066) & (arm[F].max(1) < .1)]; rim = rims(F); kind = np.where(z[rim] > .5, 0, 1); foot, knee = two('foot'), two('calf'); out = unit((v - np.where(z[:, None] < .8, foot + (knee - foot) * ((z[:, None] - foot[:, 2:]) / .44), 0)) * [1, 1, 0]); v[rim, 2] = np.where(kind == 0, .985, .066)
        off = np.interp(z, [.06, .16, .30, .48, .70, .90, .985], [.026, .026, .027, .022, .019, .010, .004]); wide = [.05, .010]; gap = .010; h = {k: a for k, a in h.items() if k != 'near'}; h['shod'], ankle, hull = shod(h); np.savez(OUT + 'body-trousers.npz', v=h['shod'][0], F=h['shod'][1])
    use = np.unique(F); re = np.full(n, -1); re[use] = np.arange(len(use)); F = re[F]; p = v[use]; A, deg = links(F, len(p)); edge = np.isin(use, rim); p = p + np.where(edge[:, None], out[use], normals(p, F)) * off[use][:, None]; p = soft(A, deg, p, edge, .5, 6); p = np.where(edge[:, None], p, p + normals(p, F) * .004) # smoothing pulls it in
    if which == 'jacket': p = soft(A, deg, convex(p, arm[use] < .5, edge), edge, .5, 4); k = step(.075, .03, abs(p[:, 2] - 1.345))[:, None] * .5; e_ = edge[:, None]; p = [p := np.where(e_, p, p * (1 - k) + (A @ p) / deg[:, None] * k) for _ in range(14)][-1] # no step where the chest ends
    if which == 'trousers': i = re[rim[kind == 1]]; g = np.sign(p[i, :1]); q = p[i, :2] * np.c_[g, g * 0 + 1] - ankle; t = np.arctan2(q[:, 0], -q[:, 1]) % (2 * np.pi); z_ = .038 + .070 * (.5 + .5 * np.cos(t)) ** 1.2; r = hull(np.c_[z_, t]) + .008; p[i] = np.c_[(ankle[0] + np.sin(t) * r) * g[:, 0], ankle[1] - np.cos(t) * r, z_] # over the laces in front, nearly on the ground behind
    for ids in ([re[rim[kind == 1]]] if which == 'jacket' else [re[rim[(kind == 1) & (v[rim, 0] * g > 0)]] for g in (1, -1)]): p = round_(p, ids)
    p = clear(h, even(clear(h, p, F, edge, gap), F, edge), F, edge, gap); arm, along, W = share(h, p - normals(p, F) * off[use][:, None]); S, G = identity(len(p)).tocsr(), F; out_ = {}
    for l in range(1, FINE + 1):
        S1, G = finer(G, S.shape[0]); S = (S1 @ S).tocsr(); fine = S @ p; e = links(G, len(fine))[0].tocoo(); D = csr_matrix((np.linalg.norm(fine[e.row] - fine[e.col], axis=1), (e.row, e.col)), (len(fine), len(fine))); hold = np.zeros(len(fine)); rf = rims(G); near = np.asarray((S[rf][:, re[rim]]).argmax(1)).ravel(); far = [dijkstra(D, indices=rf[kind[near] == j], min_only=True) for j in range(len(wide))]
        for d, w in zip(far, wide): hold = np.maximum(hold, step(w + .008, w - .002, d))
        N = normals(fine, G); a, b = S @ arm, S @ along; free = (1 - hold)[:, None]; start = S @ clear(h, p, F, edge, gap, 3); z_ = fine[:, 2]
        if which == 'jacket': # longer than his arms and his trunk, and wider than the bands it is gathered into
            start = start + (ripple(fine, N, b, [.02, .06, .12, .20, .28, .35, .42, .49], [.30, .30, .20, .45, .95, .35, .80, .9], .060, 1.) * step(.4, .9, a)[:, None] + ripple(fine, N, 1.46 - z_, [.10, .22, .34, .44, .50], [.10, .22, .45, .85, .7], .095, 1.) * step(.6, .1, a)[:, None]) * free
            start = start + N * (gather(fine, far[1], .046, .15, .0042) + gather(fine, far[2], .030, .07, .0026))[:, None] * free
        else: start = start + ripple(fine, N, .98 - z_, [.05, .12, .22, .40, .50, .62, .80], [.15, .40, .10, .30, .55, .25, .65], .090, 1.) * free; start[:, 2] -= np.maximum(0, .52 - z_) * .085 * free[:, 0] * step(.0, .1, far[1]) + 0 * z_
        r_ = S1.tocoo(); out_ |= {f'X{l}': fine, f'G{l}': G, f'cut{l}': start, f'pin{l}': hold, f'up{l}': np.stack([r_.row, r_.col]), f'upw{l}': r_.data}
    np.savez(f'{OUT}{which}0.npz', p=p, F=F, arm=arm, along=along, edge=edge, **out_, **{'w_' + k: a for k, a in W.items()}); print(which, len(p), 'points', len(F), 'quads, finest', S.shape[0])
def seams(h, which):
    """Where the tailor would cut: pieces of the coarse mesh and the edges between them -> out/<which>1.npz for unwrap.py"""
    m = np.load(f'{OUT}{which}0.npz'); p, F = m['p'], m['F']; c = p[F].mean(1); B = h['bone']; at = lambda b: np.array(B[b][0]); w = np.concatenate([np.stack([F[:, i], F[:, (i + 1) % 4]], 1) for i in range(4)]); f = np.tile(np.arange(len(F)), 4); w = np.sort(w, 1); o = np.lexsort(w.T); w, f = w[o], f[o]; j = np.nonzero((w[1:] == w[:-1]).all(1))[0]; E, a, b = w[j], f[j], f[j + 1]
    if which == 'jacket':
        sleeve = m['arm'][F].mean(1) > .5; lab = np.where(sleeve, np.where(c[:, 0] > 0, 2, 3), (c[:, 1] > .0).astype(int)); phi = np.zeros(len(F)) # round the arm, 0 on the side of his ribs, a little to the back
        for k, g in (('l', 1), ('r', -1)):
            x = sleeve & (c[:, 0] * g > 0); u, v = at(f'upperarm_{k}'), at(f'lowerarm_{k}'); d1, d2 = unit(v - u), unit(at(f'hand_{k}') - v); q = c[x]; low = ((q - v) @ (d1 + d2) > 0)[:, None]; q = np.where(low, q - v - ((q - v) @ d2)[:, None] * d2, q - u - ((q - u) @ d1)[:, None] * d1); d = np.where(low, d2, d1); n = np.array([-g, .55, 0]); n = unit(n - (d @ n)[:, None] * d); phi[x] = np.arctan2((np.cross(d, n) * q).sum(1), (n * q).sum(1))
        cut = (lab[a] != lab[b]) | sleeve[a] & sleeve[b] & (phi[a] * phi[b] < 0) & (abs(phi[a] - phi[b]) < 2)
    else: y = np.where(c[:, 2] > .51, np.interp(c[:, 2], [.51, .93], [at('calf_l')[1], .0]), np.interp(c[:, 2], [.07, .51], [at('foot_l')[1], at('calf_l')[1]])); lab = (c[:, 0] < 0) * 2 + (c[:, 1] > y); cut = lab[a] != lab[b]
    np.savez(f'{OUT}{which}1.npz', p=p, F=F, lab=lab, seam=E[cut])
WIDE, OPEN = .040, 1.352 # the zip is open down to here, and so far apart at the neck
def collar(h, turn=33, high=7):
    """What the hood lies over: a sheet of turn places round the neck from his right front edge to the left one, high rows up, behind upright, in front open. Of the jacket's collar only a knitted band at its foot is left (dress.py)"""
    m = np.load(OUT + 'jacket0.npz'); X, G = m['X1'], m['G1']; r = rims(G); r = r[X[r, 2] > 1.40]; c = np.array([0, h['bone']['neck_01'][0][1], 0]); a = np.arctan2(X[r, 0], -(X[r, 1] - c[1])); o = np.argsort(a); a, L = a[o], X[r][o]; a3, L3 = np.r_[a - 2 * np.pi, a, a + 2 * np.pi], np.concatenate([L] * 3); ring = lambda f: np.stack([np.interp(f, a3, gaussian_filter1d(L3[:, i], 2)) for i in range(3)], -1)
    f = np.linspace(.2, 1.2, 400); f0 = f[np.argmin(abs(ring(f)[:, 0] - WIDE))]; g = np.linspace(0, 1, turn); f = f0 + (2 * np.pi - 2 * f0) * g; base = ring(np.where(f > np.pi, f - 2 * np.pi, f)); k = np.minimum(g, 1 - g) * 2; left = g < .5; fr = step(.42, .0, k); rad = unit((base - c) * [1, 1, 0]); side = np.where(left, 1, -1)[:, None] * np.array([1., 0, 0]); lean = np.interp(k, [0, .12, .3, .6, 1], [1.05, .80, .42, .22, .16]) * np.where(left, 1.12, .92); out = unit(rad * (1 - .55 * fr[:, None]) + side * .55 * fr[:, None]); tall = np.interp(k, [0, .1, .3, 1], [.043, .045, .043, .040]); t = np.linspace(0, 1, high); P = []
    for u in t: # the corner in front is round, the upper edge rolls outwards
        s = u * tall * (1 - .16 * step(.06, 0, k) * u ** 4); P.append(base - rad * .002 + unit(np.array([0, 0, 1.]) + out * (lean * (.55 + .75 * u))[:, None]) * s[:, None] + np.array([0, 0, -1.]) * (fr * .010 * u * u)[:, None] + (np.where(left, 1, -1) * .006 * u ** 3 * step(.07, 0, k))[:, None] * np.array([1., 0, 0]))
    return np.stack(P, 1), base, k, f0 # (turn, high, 3)
def hood(h, C, f0, nf=57, ns=25, sub=4):
    """The hood of his sweater, off his head: out of the neck, over the collar, open like a mouth behind his neck, and down his back like an empty bag. Drawn as a profile that changes round the neck, with the folds in it. Fine, and every sub-th line of it is what the game gets"""
    c = np.array([0, h['bone']['neck_01'][0][1]]); pol = lambda p: (np.unwrap(np.arctan2(p[:, 0], -(p[:, 1] - c[1]))), np.hypot(p[:, 0], p[:, 1] - c[1]), p[:, 2]); f_, rb, zb = pol(C[:, 0]); _, rt, zt = pol(C[:, -1]); full = lambda a: PchipInterpolator(np.r_[-1, f_, 7.3], np.r_[a[0], a, a[-1]]); rb, zb, rt, zt = map(full, (rb, zb, rt, zt)); S = np.load(OUT + 'jacket-3.npz')['P']
    F_, S_ = np.linspace(f0 - .10, 2 * np.pi - f0 + .10, (nf - 1) * sub + 1), np.linspace(0, 1, (ns - 1) * sub + 1); keys = np.radians([26, 50, 68, 90, 125, 155, 180, 205, 235, 270, 292, 310, 334]); back = lambda z, x: S[abs(S[:, 0] - x) < .03][:, 1][np.argmin(abs(S[abs(S[:, 0] - x) < .03][:, 2] - z) - 3 * S[abs(S[:, 0] - x) < .03][:, 1])]; K = []
    for g in keys: # (from the axis of the neck, height) of eleven places from inside to outside
        o = min(g, 2 * np.pi - g); a, b, t, u = rb(g), zb(g), rt(g), zt(g); l = 1 if g < np.pi else -1
        near_ = np.array([(a - .009, b - .010), (a - .008, b + .010), (a - .007, b + .024), (a - .003, b + .034), (a + .003, b + .038), (a + .008, b + .035), (a + .009, b + .027), (a + .007, b + .017), (a + .004, b + .008), (a + .002, b), (a, b - .008)])
        side = np.array([(a - .008, b - .012), (a - .004, b + .022), (t - .012, u + .004), (t - .002, u + .009), (t + .008, u + .015), (t + .020, u + .015), (t + .031, u + .005), (t + .037, u - .008), (t + .037, u - .024), (t + .029, u - .037), (t + .012, u - .042)])
        y = lambda z: back(z, np.sin(g) * .12) - c[1]; q = lambda r: r / max(-np.cos(g), .55); behind = np.array([(a - .006, b - .010), (a + .003, b + .030), (t + .006, u + .007), (t + .030, u - .026), (t + .056, u - .018), (t + .073, u + .004), (t + .090, u - .014), (q(y(u - .07) + .050), u - .062), (q(y(u - .12) + .050), u - .118), (q(y(u - .165) + .034), u - .160), (q(y(u - .175) - .004), u - .175)])
        k1, k2 = step(np.radians(58), np.radians(92), o), step(np.radians(98), np.radians(168), o); K.append((near_ * (1 - k1) + side * k1) * (1 - k2) + behind * k2)
    K = np.array(K); r0 = np.random.default_rng(8); K[1:-1, 2:] += r0.normal(0, .0035, K[1:-1, 2:].shape); q = PchipInterpolator(np.linspace(0, 1, 11), PchipInterpolator(keys, K, axis=0)(np.clip(F_, keys[0], keys[-1])), axis=1)(S_); r, z = q[..., 0], q[..., 1]; r, z = (gaussian_filter1d(gaussian_filter1d(a, 2.5 * sub / 4 * 1.6, axis=1, mode='nearest'), 1.2 * sub, axis=0, mode='nearest') for a in (r, z))
    f = F_[:, None]; P = np.stack([np.sin(f) * r, c[1] - np.cos(f) * r, z], -1); idx = np.arange(P.shape[0] * P.shape[1]).reshape(P.shape[:2]); quad = lambda i: np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); G = quad(idx); N = normals(P.reshape(-1, 3), G).reshape(P.shape); N = N if (N[..., 1] * (S_ > .7) * (abs(f - np.pi) < .4)).sum() > 0 else -N; G = G if (normals(P.reshape(-1, 3), G) * N.reshape(-1, 3)).sum() > 0 else G[:, ::-1]
    o = np.pi - abs(f - np.pi); bag = step(np.radians(105), np.radians(165), o); s = S_[None]; X = P.reshape(-1, 3); nz = lambda fr, sd, k=2: noise(X, fr, sd, k).reshape(P.shape[:2]) # folds that hang between his shoulders like chains, others that run together where it is pinched beside the neck
    valley = lambda e, w: -np.exp(-abs(e / w) ** 1.5); q_ = (f - np.pi) / np.radians(55); w1 = nz(5, 71); hang = sum(d_ * valley(s - (s0 + c0 * q_ + c1 * q_ * q_ + .045 * w1 + .02 * nz(13, 80 + j)), w0) * step(e0, e1, abs(q_ - m0)) for j, (d_, s0, c0, c1, w0, m0, e0, e1) in enumerate(((.011, .655, .02, -.02, .030, .1, 1.1, .5), (.015, .755, -.03, -.05, .034, -.15, 1.0, .4), (.012, .850, .02, -.04, .030, .1, .9, .3), (.010, .70, .30, .0, .032, .75, .7, .2), (.011, .72, -.33, .0, .030, -.75, .7, .2)))) * step(1, .93, s); lip = step(.25, .40, s) * step(.75, .55, s); pinch = np.sin(f * r * 2 * np.pi / .052 + 5.5 * nz(10, 73) + 9 * s) * step(np.radians(78), np.radians(98), o) * step(np.radians(155), np.radians(115), o) * step(.2, .4, s) * np.clip(.0030 + .006 * nz(14, 78), 0, .006); soft_ = .0045 * nz(16, 74) * step(.12, .3, s) + .0060 * nz(8, 75) * lip * bag; small = (.0011 * nz(42, 76) + .0006 * nz(95, 77)) * step(.1, .25, s)
    P = P + N * (hang + pinch + soft_ + small)[..., None]; tr = cKDTree(S); SN = normals(S, np.load(OUT + 'jacket0.npz')['G3']); X = P.reshape(-1, 3); i = tr.query(X, 4)[1]; d = ((X[:, None] - S[i]) * SN[i]).sum(-1).mean(1); want = np.where(np.tile(S_ > .93, len(F_)), -.003, .004); X = X + SN[i[:, 0]] * (np.maximum(0, want - d) * np.tile(S_ > .5, len(F_)))[:, None] # it lies on him, not in him
    P = X.reshape(P.shape); long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[len(F_) // 2], axis=0), axis=1))]; wide = np.linalg.norm(np.diff(P, axis=0), axis=2).sum(0); uv = np.stack([(F_[:, None] - np.pi) / np.ptp(F_) * gaussian_filter1d(wide, 12)[None], np.repeat(-long[None], len(F_), 0)], -1); i = idx[::sub, ::sub]; lo = np.arange(i.size).reshape(i.shape); g = quad(lo); g = g if (normals(P[::sub, ::sub].reshape(-1, 3), g) * N[::sub, ::sub].reshape(-1, 3)).sum() > 0 else g[:, ::-1]
    np.savez(OUT + 'hood0.npz', G3=G, uv=uv.reshape(-1, 2), pick=i.ravel(), g=g, s=np.tile(S_, len(F_)), f=np.repeat(F_, len(S_)), long=long[-1]); np.savez(OUT + 'hood-3.npz', P=X); print('hood', i.size, 'points, fine', len(X), 'cloth from the neck to its end', long[-1].round(3), 'round', wide.max().round(3))
if __name__ == '__main__':
    h = man()
    if 'hood' in sys.argv: C, _, _, f0 = collar(h); hood(h, C, f0)
    else: [(shell(h, k), seams(h, k)) for k in ('jacket', 'trousers')]; np.savez(OUT + 'body.npz', **dict(zip('vF', solid(h))))
