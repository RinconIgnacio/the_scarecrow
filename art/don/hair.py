"""His hair: thin, white and grey, a wreath round the back, a few long ones over the bald skull, standing up behind where he leans; brows, and the stubble of a week. python hair.py -> out/hair.pkl (cards: p rows of points, seated; uv; nor; sorted from the skin outwards), out/hair.png (five strips of strands: thick, thin, single, brow, stubble; roots at the bottom)."""
import pickle
from flesh import *
from sit import sit
from kitpaint import noise as cloud
from scipy.ndimage import gaussian_filter as blur; from scipy.spatial import Delaunay
from PIL import Image
r = np.random.default_rng(31); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); m = np.load(OUT + 'skin.npz'); h = sit(man()); RH = h['G']['head'][0]; use = np.unique(m['hF']); P, N, R = m['hP'][use], m['hN'][use], m['hR'][use]; X, Y, Z = R.T * 1e3; ax = abs(X); tree = cKDTree(P)
ear = st(63, 70, ax) * st(-32, -18, Y) * st(1526, 1536, Z) * st(1632, 1622, Z)
back, side, crown = st(5, 40, Y) * st(1690, 1662, Z) * st(1545, 1568, Z), st(54, 64, ax) * st(-66, -48, Y) * st(1600, 1620, Z + .30 * np.clip(-Y - 30, 0, 40)) * st(1690, 1658, Z + .5 * np.clip(-Y - 20, 0, 50)), st(5, 40, Y) * st(1655, 1680, Z) * st(1725, 1712, Z)
def roots(w, n, far=.0): # n places by weight, apart from each other
    i = r.choice(len(P), n * 5, p=w / w.sum(), replace=w.astype(bool).sum() < n * 5); out = []; q = np.zeros((0, 3))
    for k in i:
        if len(out) == n: break
        if far and len(q) and np.min(np.linalg.norm(q - P[k], axis=1)) < far: continue
        out.append(k); q = np.r_[q, P[k][None]] if far else q
    return np.array(out)
# His ears stay free. They are where he is thin (another surface close behind, looking the other way); inside that outline nothing grows, and nothing lies across it
near_ = np.flatnonzero((ax > 50) & (abs(Y + 8) < 45) & (Z > 1512) & (Z < 1650)); d, j = tree.query(P[near_], k=80, distance_upper_bound=.014); j_ = np.where(np.isfinite(d), j, 0); thin = near_[(np.isfinite(d) & ((N[j_] * N[near_][:, None]).sum(-1) < -.3) & (((P[j_] - P[near_][:, None]) * N[near_][:, None]).sum(-1) < -.001)).any(1)]; bald = (Delaunay(np.c_[Y, Z][thin]).find_simplex(np.c_[Y, Z]) >= 0) & (ax > 50)
lobe = np.flatnonzero(bald & ((N @ RH)[:, 0] * np.sign(X) > .1)); EAR, WHOLE = cKDTree(P[lobe]), tree; tip = Z[lobe].max(); print('ear', len(lobe), 'points, up to', tip.round())
def across(C): d, j = EAR.query(C[:, 1:].reshape(-1, 3)); k = lobe[j]; return ((d < .010) & (((C[:, 1:].reshape(-1, 3) - P0[k]) * N0[k]).sum(1) > -.002) & (Z[k] < tip - 9)).reshape(len(C), -1).any(1)
P0, N0 = P, N; CARDS = []
def grow(i, d0, d1, long, wide, strip, stiff=1., roll=.35, lift=.0012, rows=4, fall=0.):
    """From the skin at i: starts along d0, ends along d1 (upright space), long and wide in metres"""
    n = len(i); d0, d1 = (unit(np.broadcast_to(d, (n, 3)) @ RH.T) for d in (d0, d1)); p = P[i] - N[i] * .0006; L = np.broadcast_to(long, n)[:, None]; row = [p]
    for k in range(rows - 1): t = ((k + .5) / (rows - 1)) ** stiff; d = unit(d0 * (1 - t) + d1 * t + np.array([0, 0, -fall]) * t); p = p + d * L / (rows - 1); _, j = tree.query(p); o = ((p - P[j]) * N[j]).sum(1); need = lift * (k + 1); p = p + N[j] * np.where(o < need, need - o, 0)[:, None]; row.append(p)
    C = np.stack(row, 1); T = unit(np.gradient(C, axis=1)); _, j = tree.query(C.reshape(-1, 3)); Q = N[j].reshape(C.shape); S = unit(np.cross(T, Q)); a = r.normal(0, roll, n)[:, None, None]; S = unit(S * np.cos(a) + np.cross(T, S) * np.sin(a)); w = np.broadcast_to(wide, n)[:, None, None] / 2; nor = unit(Q * .8 + unit(np.cross(S, T)) * np.sign((np.cross(S, T) * Q).sum(-1, keepdims=True)) * .4); g = dict(a=C - S * w, b=C + S * w, n=nor, i=np.asarray(i), strip=np.broadcast_to(strip, n), flip=r.random(n) < .5, out=((C[:, -1] - P[i]) * N[i]).sum(1)); ok = ~(bald[WHOLE.query(P[i])[1]] | across(C)); print(n - ok.sum(), 'of', n, end=', '); CARDS.append({k: x[ok] for k, x in g.items()})
z = np.zeros; sg = lambda i: np.sign(X[i])[:, None]; v = lambda *a: np.array(a, float)
# It lies in tufts: hairs near each other go the same way
class Tufts:
    def __init__(t, i, n, seed): q = np.random.default_rng(seed); t.c = R[i[q.choice(len(i), min(n, len(i)), replace=False)]]; t.turn = q.normal(0, 1, (len(t.c), 3)); t.up = q.uniform(0, 1, len(t.c)) ** 1.7; t.tree = cKDTree(t.c)
    def __call__(t, i): k = t.tree.query(R[i])[1]; return t.turn[k], t.up[k], unit((t.c[k] - R[i]) + 1e-9) * np.minimum(1, np.linalg.norm(t.c[k] - R[i], axis=1) / .012)[:, None]
out_ = lambda i: unit(N[i] @ RH)
# It grows from a whorl at the back of the crown, falls from there on all sides, and over the ears it goes back
def flow(i, turn, t): d = R[i] * 1e3 - v(6, 54, 1690); n_ = out_(i); d = unit(d - n_ * (d * n_).sum(1, keepdims=True)) * .8 + v(0, 0, -.55); k = st(-5, 30, Y[i])[:, None]; e = np.stack([.05 * np.sign(X[i]), .62 + 0 * i, -.60 + 0 * i], 1); return unit(e * (1 - k) + unit(d) * k) + t * turn
hairy = np.clip(back + side * (1 - ear), 0, 1)
# close to the skin, even: so much that no bald patch shows between the tufts, and so little that the skull shines through everywhere
i = roots(hairy * (.35 + .65 * st(1700, 1672, Z)), 235, .0040); k = len(i); t, u, c = Tufts(i, 60, 1)(i); CO = flow(i, .16, t); grow(i, CO + out_(i) * .16, CO + out_(i) * .05 + v(0, 0, -.2), r.uniform(.022, .034, k), r.uniform(.012, .017, k), 0, roll=.18, lift=.0008)
# over it the hair one sees: a little longer, in loose strands that lie nearly the same way
i = roots(hairy, 235, .0034); k = len(i); t, u, c = Tufts(i, 46, 2)(i); CO = flow(i, .26, t); grow(i, CO + out_(i) * (.28 + .35 * u)[:, None], CO + .25 * c + v(0, 0, -.35) + out_(i) * (.10 * u)[:, None], r.uniform(.026, .046, k), r.uniform(.008, .013, k), np.where(r.random(k) < .35, 0, 1), roll=.45, fall=.1)
# where he leans it is pushed up and stands, thin, against the light
i = roots(back * st(1622, 1650, Z) * st(1712, 1696, Z) + .35 * crown, 78, .0040); k = len(i); t, u, c = Tufts(i, 15, 3)(i); CO = np.stack([.30 * np.sign(X[i]) * abs(X[i]) / 50 + .45 * t[:, 0], .35 + .25 * t[:, 1], .55 + .45 * u], 1); grow(i, CO * .7 + out_(i) * .8, CO + .4 * c + out_(i) * .35 + v(0, .15, -.45), r.uniform(.026, .050, k) * (.8 + .4 * u), r.uniform(.008, .013, k), np.where(r.random(k) < .45, 1, 2), roll=.8, fall=.35)
# the few on top, combed over years ago
top = st(1690, 1702, Z) * st(-95, -70, Y) * st(25, 5, Y) + .5 * st(1660, 1680, Z) * st(-85, -60, Y) * st(30, 45, ax); i = roots(top, 70, .0035); k = len(i); t, u, c = Tufts(i, 12, 5)(i); CO = np.stack([.45 + .35 * t[:, 0], .90 + 0 * u, .05 + .10 * t[:, 2]], 1); grow(i, CO + out_(i) * (.15 + .5 * u)[:, None], CO + v(.2, 0, -.35) + out_(i) * (.12 * u)[:, None], r.uniform(.034, .070, k), r.uniform(.010, .016, k), np.where(r.random(k) < .3, 1, 2), roll=.4, lift=.0012, fall=.25)
i = roots(crown + side + .5 * top, 40); k = len(i); grow(i, out_(i) + r.normal(0, .5, (k, 3)), out_(i) * .4 + r.normal(0, .7, (k, 3)) + v(0, .5, -.3), r.uniform(.022, .046, k), .012, 2, roll=1.5, fall=.5) # single ones that stand away
# whiskers before the ears, brows
i = roots(st(60, 66, ax) * st(-50, -44, Y) * st(-30, -36, Y) * st(1570, 1580, Z) * st(1625, 1612, Z), 14); k = len(i); grow(i, v(0, .2, -1) + unit(N[i] @ RH) * .4, v(0, .3, -1), r.uniform(.008, .015, k), .007, 1)
front = st(-60, -75, Y); arch = 1619.3 - .015 * (ax - 14) - .0062 * np.clip(ax - 32, 0, 30) ** 2; i = roots(front * st(9, 14, ax) * st(54, 48, ax) * np.exp(-((Z - arch) / 3.0) ** 2), 120); k = len(i); u = (ax[i] - 12) / 40; CO = np.stack([np.sign(X[i]) * (.35 + .75 * u) + r.normal(0, .28, k), -.35 + .45 * u, .70 - .95 * u + r.normal(0, .38, k)], 1); far_ = r.random(k) < .16 * (ax[i] < 40); long = r.uniform(.0065, .0120, k) * (1 + .5 * far_); grow(i, CO + unit(N[i] @ RH) * (.75 + .5 * far_)[:, None], CO + unit(N[i] @ RH) * (.10 + .6 * far_)[:, None] + v(0, 0, -.35), long, r.uniform(.0045, .0075, k), 3, roll=.7, lift=.0007, rows=3)
# the stubble, white: a card is a patch of short hairs that lies almost on the skin. It has dice of its own, so the rest stays as it was
r, dice, all_ = np.random.default_rng(77), r, (P, N, X, tree); c = m['hU'][m['hFU']].mean(1); inside = np.zeros(len(m['hP']), bool); inside[m['hF'][(c[:, 0] > .75) & (c[:, 0] < .93) & (c[:, 1] < .145)]] = True; out = np.flatnonzero(~inside[use]) # his mouth lies close behind the skin
o_ = unit(np.stack([X, Y + 55, 0 * X], 1)); lips = st(29, 26, ax) * st(1522, 1524.5, Z) * st(1538.5, 1536, Z); nose = st(-146, -148, Y) + st(20, 17, ax) * st(1550, 1553, Z)
beard = st(1588, 1560, Z + .40 * np.clip(-Y - 40, 0, 60) - 14) * (1 - st(-30, -12, Y)) * st(1452, 1492, Z) * (1 - lips) * np.clip(1 - nose, 0, 1) * st(.05, .30, ((N @ RH) * o_).sum(1)); P, N, X, tree = P[out], N[out], X[out], cKDTree(P[out]); i = roots(beard[out], 560, .0036); k = len(i); CO = np.stack([.12 * np.sign(X[i]) + r.normal(0, .25, k), .18 + r.normal(0, .2, k), -.9 + 0 * i], 1)
grow(i, CO + out_(i) * r.uniform(.25, .7, k)[:, None], CO + out_(i) * .25, r.uniform(.0070, .0092, k), r.uniform(.010, .0135, k), 4, roll=.15, lift=.0007, rows=2); CARDS[-1]['i'] = out[CARDS[-1]['i']]; r, (P, N, X, tree) = dice, all_
pos, nor, uv, tri, root, order, brow = [], [], [], [], [], [], []; o = 0
for c, g in enumerate(CARDS):
    n, k = g['a'].shape[:2]; q = np.stack([g['a'], g['b']], 2).reshape(n, -1, 3); u0 = (g['strip'] + np.where(g['flip'], .97, .03)) / 5; u1 = (g['strip'] + np.where(g['flip'], .03, .97)) / 5; vv = np.linspace(.008, .992, k); t = np.stack([np.stack([np.broadcast_to(u0[:, None], (n, k)), np.broadcast_to(u1[:, None], (n, k))], 2), np.broadcast_to(vv[None, :, None], (n, k, 2))], -1).reshape(n, -1, 2); f = np.concatenate([[(2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2)] for j in range(k - 1)]); pos.append(q.reshape(-1, 3)); nor.append(np.repeat(g['n'], 2, 1).reshape(-1, 3)); uv.append(t.reshape(-1, 2)); root.append(np.repeat(use[g['i']], 2 * k)); brow.append(np.full(2 * n * k, g['strip'][0] > 2)); tri += [(g['out'][j], f + o + j * 2 * k) for j in range(n)]; o += 2 * n * k
tri.sort(key=lambda q: q[0]); T = np.concatenate([q[1] for q in tri]); pickle.dump(dict(pos=np.concatenate(pos), nor=np.concatenate(nor), uv=np.concatenate(uv), tri=T, root=np.concatenate(root), brow=np.concatenate(brow)), open(OUT + 'hair.pkl', 'wb')); print('cards', sum(len(g['i']) for g in CARDS), 'triangles', len(T))
# ---- the strands
W_, H_, K = 640, 512, 2; A = np.zeros((H_ * K, W_ * K)); G = np.zeros((H_ * K, W_ * K)); yy = np.arange(H_ * K)
for s, (n, lo, hi, w0, bendy, late) in enumerate(((34, .5, 1., 1.05, .12, .30), (15, .5, 1., 1.05, .20, .30), (5, .6, 1., 1.0, .34, .2), (8, .5, 1., 1.8, .30, .45), (40, .10, .17, 1.35, .05, .84))):
    for _ in range(n):
        x0 = r.uniform(.10, .90); L = r.uniform(lo, hi); b, b2, f = r.normal(0, bendy), r.normal(0, bendy * .5), r.uniform(1, 3); g = np.clip(r.normal(.80, .16), .30, 1); t0 = late * r.random() ** 1.3; t = np.linspace(t0, max(L, t0 + (.3 if s < 4 else lo * 1.4)), H_ * K * 2); t = t[t < 1]; L = t[-1]; x = x0 + b * t ** 2 + b2 * np.sin(t * f * 3) * t; x = np.clip(x, .03, .97); a = np.clip((1 - t / L) / .35, 0, 1) ** .7 * (.55 + .45 * r.random()) * np.clip((t - t0) / .06, 0, 1); w = w0 * K * (.55 + .45 * (1 - t / L)); px, py = (s + x) * W_ / 5 * K, (1 - t) * H_ * K - 1
        for dx in range(-4, 5): X_ = np.floor(px).astype(int) + dx; k = np.clip(1.1 - np.abs(X_ + .5 - px) / w, 0, 1) * a; Y_ = np.clip(py.astype(int), 0, H_ * K - 1); ok = (X_ >= 0) & (X_ < W_ * K); better = k[ok] > A[Y_[ok], X_[ok]]; q = (Y_[ok][better], X_[ok][better]); A[q] = k[ok][better]; G[q] = g
from scipy.ndimage import distance_transform_edt as edt
i = edt(A < .02, return_distances=False, return_indices=True); G = G[i[0], i[1]]; col = np.stack([G * 236, G * 232, G * 224], -1) + np.stack([8 + 0 * G, 6 + 0 * G, 2 + 0 * G], -1); im = Image.fromarray(np.dstack([np.clip(col, 0, 255), A * 255]).astype('u1'), 'RGBA').resize((W_, H_), Image.BOX); im.save(OUT + 'hair.png'); print('hair', im.size, 'covered', (np.asarray(im)[..., 3] / 255).reshape(H_, 5, -1).mean((0, 2)).round(3))
