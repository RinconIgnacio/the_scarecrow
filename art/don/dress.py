"""What he wears, as the game gets it: the cardigan with its bands and buttons, the pyjama jacket under it, the blanket, the slippers. python dress.py -> out/dress.pkl
A part: p points where he sits (Blender axes), F corners of its faces, uv a place on the cloth in metres for each corner, W {bone: weights}, kind which cloth (0 knit, 1 rib, 2 pyjama, 3 plaid, 4 felt and buttons, 5 fringe), tint its colour (linear)."""
import pickle, time
from cut import *
from chair import chair
from people import noise as cloud
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import gaussian_filter, maximum_filter
t0 = time.time(); r = np.random.default_rng(12); PARTS = {}; lin = lambda c: np.where((c := np.asarray(c, float) / 255) < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def part(name, p, F, uv, W, kind, tint=(1, 1, 1), **more):
    F = np.asarray(F, int); n = len(p); uv = np.asarray(uv, float); uv = uv if uv.ndim == 3 else uv[F]; W = {k: np.broadcast_to(np.asarray(w, float), n) for k, w in W.items()}; PARTS[name] = dict(p=np.asarray(p, float), F=F, uv=uv, W=W, kind=np.broadcast_to(np.asarray(kind, float), len(F)), tint=np.broadcast_to(np.asarray(tint, float), (n, 3)), **more)
def loops(F):
    """The open edges as rings of points, each in order."""
    e = np.concatenate([np.stack([F[:, i], F[:, (i + 1) % F.shape[1]]], 1) for i in range(F.shape[1])]); s = {(a, b) for a, b in e.tolist()}; nxt = {a: b for a, b in s if (b, a) not in s}; out = []
    while nxt:
        a = next(iter(nxt)); l = [a]
        while (b := nxt.pop(l[-1], None)) is not None and b != a: l.append(b)
        out.append(np.array(l))
    return out
def ring(P, k=1, closed=True):
    """k times smoother along a line"""
    for _ in range(k): Q = np.roll(P, 1, 0) + np.roll(P, -1, 0); N = P * .5 + Q * .25; P = N if closed else np.concatenate([P[:1], N[1:-1], P[-1:]])
    return P
def walk(P, n, closed=True):
    """n places at even steps along a line -> (which two points, how far between them), length"""
    Q = np.r_[P, P[:1]] if closed else P; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; g = np.linspace(0, s[-1], n, endpoint=not closed); i = np.clip(np.searchsorted(s, g, 'right') - 1, 0, len(s) - 2); f = (g - s[i]) / np.maximum(s[i + 1] - s[i], 1e-9); return lambda A: (lambda B: B[i] * (1 - f)[:, None] + B[i + 1] * f[:, None])(np.r_[A, A[:1]] if closed else A), g, s[-1]
def strip(rows, closed=False):
    """Lines of points, one beside the other, become faces"""
    m, n = len(rows), len(rows[0]); g = np.arange(m * n).reshape(m, n); g = np.c_[g, g[:, :1]] if closed else g; return np.concatenate(rows), np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4)
def laid(vs, us): g = np.stack(np.broadcast_arrays(np.asarray(vs)[:, None], np.asarray(us)[None]), -1); return np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], 2).reshape(-1, 4, 2) # corners of a strip that closes
k = np.linspace(0, 1, 6); x, y = np.meshgrid(k, k); BW = np.stack([(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y], -1).reshape(-1, 4) # places all over a face
class Skin: # a surface to stay outside of
    def __init__(s, *vf): s.v = np.concatenate([v for v, _ in vf]); s.n = np.concatenate([normals(v, f if f.shape[1] == 4 else np.c_[f, f[:, 2:]]) for v, f in vf]); u = np.concatenate([np.isin(np.arange(len(v)), f) for v, f in vf]); s.v, s.n = s.v[u], s.n[u]; s.t = cKDTree(s.v)
    def gap(s, P, k=6): d, i = s.t.query(P, k=k); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1, keepdims=True); n = unit((s.n[i] * w[..., None]).sum(1)); return (((P[:, None] - s.v[i]) * s.n[i]).sum(-1) * w).sum(1), n, d[:, 0]
    def out(s, P, gap, near=.03):
        for _ in range(3): g, n, d = s.gap(P); m = (g < gap) & (d < near); P = P + n * np.where(m, gap - g, 0)[:, None]
        return P
    def on(s, P, gap):
        for _ in range(4): g, n, _d = s.gap(P); P = P + n * (gap - g)[:, None]
        return P
def borrow(P, Q, W, k=4):
    """Weights of the nearest points"""
    d, i = cKDTree(Q).query(P, k=k); w = 1 / (d + 2e-3); w /= w.sum(1, keepdims=True); return {b: (np.asarray(x)[i] * w).sum(1) for b, x in W.items() if np.max(x) > 1e-4}
def disc(c, n, up, R, t, m=12):
    """A button with a rim"""
    n = unit(n); a = unit(up - n * (up @ n)); b = np.cross(n, a); g = np.arange(m) / m * 2 * np.pi; o = lambda q, z: c + (np.cos(g)[:, None] * a + np.sin(g)[:, None] * b) * q * R + n * z; P, F = strip([o(1., 0), o(1.02, t * .7), o(.90, t), o(.74, t * .62)], True); k = len(P); return np.r_[P, [c + n * t * .5]], np.r_[F, [(3 * m + i, 3 * m + (i + 1) % m, k, k) for i in range(m)]]
h = sit(man()); B, BR = h['bone'], h['rests']; m0 = np.load(OUT + 'cardigan0.npz'); names = [str(n) for n in m0['names']]; WK = dict(zip(names, m0['w1'].T)); F, X = m0['F1'], m0['way1'][0]; P = np.load(OUT + 'cardigan.npz')['P'].astype(float); fine = np.load(OUT + 'skin.npz'); flesh = Skin((fine['hP'], fine['hF']), (h['v'], quads(h, 'body')[0]))
arm = {s: sum(WK[k] for k in names if k.endswith('_' + s) and k.startswith(('upperarm', 'lowerarm', 'hand'))) for s in 'lr'}
# ---- The cardigan: its open edges drawn smooth, and the cloth beside them with them
L = loops(F); hold = np.zeros(len(P), bool); K = links_ = None
from flesh import links; A = links(F, len(P))
for l in L: P[l] = ring(P[l], 22 if len(l) > 90 and P[l][:, 2].max() > .85 else 14); X[l] = ring(X[l], 6); hold[l] = True
q = P.copy(); near = np.zeros(len(P)); near[hold] = 1
for _ in range(9): near = np.maximum(near, (A @ near) * .97)
for _ in range(30): q = np.where(hold[:, None], P, .5 * q + .5 * (A @ q))
P = P + (q - P) * np.clip(near * 1.4, 0, 1)[:, None]; cuffs = {}
for s, k in (('l', 1), ('r', -1)): # the last of a sleeve is ribbed and closer
    a0, a2 = B[f'lowerarm_{s}'][0], B[f'hand_{s}'][0]; d = unit(a2 - a0); t = (P - a2) @ d; c = a2 + t[:, None] * d; w = st(-.075, -.035, t) * (arm[s] > .7); P = P + (c + [0, 0, .004] - P) * (.20 * w)[:, None]; cuffs[s] = (a2, d, t)
for s in 'lr': # In the crook of his arm thick wool makes rolls. Where they end, beside the elbow, it was tangled: there the sleeve is bent straight, smoothed along, round and in its width, and bent again. Smoothed as it is it shrinks, and he has the elbows of a doll
    a0, a1, a2 = (B[f'{b}_{s}'][0] for b in ('upperarm', 'lowerarm', 'hand')); u, v = unit(a1 - a0), unit(a2 - a1); e1 = unit(v - u); nn = unit(np.cross(u, v)); e2 = np.cross(nn, e1); half = np.arccos(u @ v) / 2; RO = .080; O = a1 + e1 * (.015 + RO / np.cos(half)); q = P - O; x, y, z = -q @ e1, q @ e2, q @ nn
    al = np.arctan2(y, x); on = abs(al) < half; sg = np.sign(al); cx, sx = np.cos(half), np.sin(half) * sg; t = np.where(on, RO * al, sg * RO * half + (-x * sx + y * cx)); a = RO - np.where(on, np.hypot(x, y), x * cx + y * sx); rr, ph = np.hypot(a, z), np.exp(1j * np.arctan2(z, a)); g = abs(np.angle(ph)); m = arm[s] > .3
    w = m * st(.105, .060, abs(t)) * (.10 + .50 * st(-.6, .70, g) * st(2.9, 2.3, g)); I = np.flatnonzero(w > .001)
    for _ in range(60): t, rr, ph = (f + w * (A @ f - f) for f in (t, rr, ph)); ph = ph / abs(ph)
    a, z = rr * ph.real, rr * ph.imag; on = abs(t) < RO * half; al = np.clip(t / RO, -half, half); over = t - RO * al; d_ = RO - a; q = O - (np.cos(al) * d_ - np.sin(al) * over)[:, None] * e1 + (np.sin(al) * d_ + np.cos(al) * over)[:, None] * e2 + z[:, None] * nn; P[I] = q[I]
# the neckline: it was cut as a V and fell as a wide bow. Its edge goes back on the V, place for place along its length, and the wool beside it comes along
nl = max(L, key=lambda l: P[l][:, 2].max()); o = P[nl]; new = o.copy(); n = len(o); i0, i1 = o[:, 2].argmin(), o[:, 1].argmax(); run = lambda q: np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
for way in (1, -1):
    i = (i0 + way * np.arange(way * (i1 - i0) % n + 1)) % n; q = o[i]; j = np.flatnonzero((q[:, 1] > .03) & (abs(q[:, 0]) < .090))[0]; t = np.linspace(0, 1, 16); v = np.c_[np.sign(q[j, 0]) * .086 * t ** .92, np.full(16, q[:j, 1].min()), q[0, 2] + (.935 - q[0, 2]) * t]
    c = ring(np.r_[flesh.on(v, .0115), q[j:]], 5, False); a, b = run(q), run(c); new[i] = np.stack([np.interp(a / a[-1] * b[-1], b, c[:, x]) for x in range(3)], 1)
d, i = cKDTree(o).query(P, k=8); w = 1 / (d + 4e-3) ** 2; w /= w.sum(1, keepdims=True); drawn = ((new - o)[i] * w[..., None]).sum(1) * (st(.16, .0, d[:, 0]) * (1 - np.clip(sum(arm.values()), 0, 1)))[:, None]; drawn[nl] = new - o; g = np.maximum(flesh.gap(P)[0], .0095); m = np.linalg.norm(drawn, axis=1) > .002; P = P + drawn; P[m] = flesh.on(P[m], g[m]); w = (st(.055, .030, d[:, 0]) * st(.004, .020, np.linalg.norm(drawn, axis=1)) * ~hold)[:, None]; [P.__iadd__(.5 * w * (A @ P - P)) for _ in range(10)]
P = flesh.out(P, .0095)
for _ in range(1): P = np.where(hold[:, None], P, .6 * P + .4 * (A @ P))
P = flesh.out(P, .0080); N = normals(P, F); c = X[F].mean(1); sl = {s: arm[s][F].mean(1) > .5 for s in 'lr'}; uv = np.zeros((len(F), 4, 2)); kind = np.zeros(len(F))
def middle(q, d, *es): # where the middle of a sleeve runs: measured round a straight line, the wool was drawn out where the arm leaves it
    t = q @ d; g = np.arange(t.min(), t.max(), .01); C = np.array([[(lambda v: (v.min() + v.max()) / 2)((q @ e)[abs(t - x) < .016]) if (abs(t - x) < .016).sum() > 7 else np.nan for x in g] for e in es]); ok = np.isfinite(C[0]); C = [np.convolve(np.pad(np.interp(g, g[ok], c[ok]), 4, 'edge'), np.ones(9) / 9, 'valid') for c in C]; return lambda x: [np.interp(x, g, c) for c in C]
wrap = lambda g: g[:, :1] + (g - g[:, :1] + np.pi) % (2 * np.pi) - np.pi
uv[..., 0] = wrap(np.arctan2((X[F][..., 1] - .035) / .134, X[F][..., 0] / .188)) * .165; uv[..., 1] = X[F][..., 2] - 1.; uv += drawn[F][..., [0, 2]]
for s, k in (('l', 1), ('r', -1)): a0, a1, a2 = (BR[f'{b}_{s}'][0] for b in ('upperarm', 'lowerarm', 'hand')); d = unit(a2 - a0); e = np.cross(d, [0, 1, 0]); e2 = np.cross(e, d); q = X[F] - a0; m = sl[s]; mid = middle(X[arm[s] > .3] - a0, d, e, e2); t = q @ d; g = wrap(np.arctan2(q @ e - mid(t)[0], q @ e2 - mid(t)[1])) * .050 + (.76 if k < 0 else 0); uv[m] = np.stack([g, -t], -1)[m]; kind[m & (cuffs[s][2][F].mean(1) > -.050)] = 1
soft_ = (st(.70, .77, P[:, 2]) * st(.26, .20, abs(P[:, 0])))[:, None]; q = np.stack([WK[k] for k in names], 1); [q.__iadd__(soft_ * .7 * (A @ q - q)) for _ in range(60)]; WK = dict(zip(names, q.T)) # shoulders that rise take band and wool along together
KNIT = (1, 1, 1); part('knit', P, F, uv, WK, kind, KNIT, X=X); wool = Skin((P, F))
# the hole at his elbow: the left one, which she sees and the set lights, and a little towards the hand, or the wing of the chair hides it
E = B['lowerarm_l'][0]; hole = E + unit(B['hand_l'][0] - E) * .055 + [.028, 0, .056]; i = cKDTree(P).query(hole)[1]; PARTS['knit']['hole'] = P[i]; PARTS['knit']['hole_uv'] = uv[F == i].mean(0); print('hole on the cloth', uv[F == i].round(3).tolist()); print('hole at', P[i].round(3), 'normal', N[i].round(2))
# ---- The pyjama jacket: what shows in the neck and at the wrists. Through the hole in the sleeve it is painted (src/don.js)
f0, ids = suit(h); XS = h['rest'][ids]; WS = {k: np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), len(h['rest']))[ids] for k, l in h['w'].items()}; WS = {k: w for k, w in WS.items() if w.max() > 1e-4}; ZT = 1.352 # the topmost button is open
dup = np.nonzero((abs(XS[:, 0]) < 2e-3) & (XS[:, 1] < 0) & (XS[:, 2] > ZT))[0]; n = len(XS); new = np.full(n, -1); new[dup] = n + np.arange(len(dup)); c = XS[f0].mean(1); left = (c[:, 0] > 0) & (c[:, 1] < .02); f0 = np.where(left[:, None] & (new[f0] >= 0), new[f0], f0); XS = np.r_[XS, XS[dup]]; WS = {k: np.r_[w, w[dup]] for k, w in WS.items()}; side = np.sign(XS[:, 0]); side[dup] = -1; side[n:] = 1; NS = normals(XS, f0); S = None; f = f0
for _ in range(1): M, f = finer(f, len(XS) if S is None else S.shape[0]); S = M if S is None else M @ S
gape = side * .027 * np.clip((XS[:, 2] - ZT) / .13, 0, 1) ** 1.25 * st(.10, .0, abs(XS[:, 0])) * (XS[:, 1] < .02); XX = S @ (XS + np.c_[gape, 0 * gape, 0 * gape]); NN = unit(S @ NS); WW = {k: S @ w for k, w in WS.items()}; fold = cloud(XX * [1, 1, .45], 26, 3, 2) * .0040 + cloud(XX * [1.2, 1, .5], 60, 5, 2) * .0016; XX = XX + NN * (.0065 + fold)[:, None]; PP = moved(h, WW, XX, 1.); aw = sum(w for k, w in WW.items() if k.startswith(('upperarm', 'lowerarm', 'hand')))
z, x, y = XX[f][..., 2].mean(1), abs(XX[f][..., 0]).mean(1), XX[f][..., 1].mean(1); front = (y < .02) & (z > 1.14) & (x < .15); behind = (y >= .02) & (z > 1.29) & (x < .17); on = (front | behind) & (aw[f].mean(1) < .55); PP = flesh.out(PP, .0035); g, nn, dd = wool.gap(PP); PP = PP - nn * np.where((g > -.0085) & (dd < .04), g + .0085, 0)[:, None] * st(.045, .022, dd)[:, None] # never through the wool
PP = flesh.out(PP, .0015); ff, u = compact(f[on])
for l in loops(ff): PP[u[l]] = ring(PP[u[l]], 5)
WB = borrow(PP[u], P, WK); under_ = st(.030, .012, cKDTree(P).query(PP[u])[0]); part('shirt', PP[u], ff, XX[f[on]][..., [0, 2]] - [0, 1.], {k: WW.get(k, np.zeros(len(PP)))[u] * (1 - under_) + WB.get(k, 0) * under_ for k in names}, 2); PS = PARTS['shirt']['p']
for s in 'lr': # its cuffs look out of the sleeves, and as far as there is wool they lie under it and move with it
    w, e, g1, g2 = BR[f'hand_{s}'][0], BR[f'lowerarm_{s}'][0], BR[f'index_01_{s}'][0], BR[f'pinky_01_{s}'][0]; d = unit(w - e); sd = unit((g1 - g2) - d * ((g1 - g2) @ d)); bk = np.cross(d, sd); m = 26; g = np.arange(m) / m * 2 * np.pi
    rows = [w + d * t + (np.cos(g) * (.0315 + o) * (1 + .03 * np.sin(3 * g + t * 90)))[:, None] * sd + (np.sin(g) * (.0235 + o))[:, None] * bk for t, o in ((-.075, 0), (-.052, .0007), (-.038, .0012), (-.027, .0017), (-.017, .0024), (-.007, .0033), (.002, .0040), (.010, .0045), (.0115, .0030), (.002, .0012))]; q, fc = strip(rows, True); own = {f'hand_{s}': .45, f'lowerarm_{s}': .55}; q = moved(h, {k: np.full(len(q), x) for k, x in own.items()}, q, 1.); q = Skin((fine[s + 'P'], fine[s + 'F'])).out(q, .0018, .02)
    for _ in range(3): a, n_, b = wool.gap(q); go = ring((n_ * (np.maximum(a + .0032, 0) * st(.022, .009, b))[:, None]).reshape(-1, m, 3).swapaxes(0, 1), 1).swapaxes(0, 1); go[8], go[9] = go[7], go[6]; q = q - go.reshape(-1, 3)
    b = st(.016, .006, wool.gap(q)[2]); WB = borrow(q, P, WK); part('wrist' + s, q, fc, np.stack([np.tile(g * .03, len(rows)), np.repeat([0, .023, .037, .048, .058, .068, .077, .085, .087, .096], m)], 1), {k: own.get(k, 0) * (1 - b) + WB.get(k, 0) * b for k in {*own, *WB}}, 2)
# ---- Bands of the cardigan: round the neck and down, and what is folded in at the wrists
NK = normals(P, F); nl = max(L, key=lambda l: P[l][:, 2].max()); q = P[nl]; inn = np.array([(lambda j: P[i] - P[j].mean(0))(np.setdiff1d(A[i].indices, nl)) if len(np.setdiff1d(A[i].indices, nl)) else np.zeros(3) for i in nl]); way_ = ring(unit(ring(inn, 6)), 8); nn = ring(NK[nl], 6); take, sB, long = walk(q, 104); C0, Dn = ring(take(q), 3), unit(take(way_)); Tn = unit(np.roll(C0, -1, 0) - np.roll(C0, 1, 0)); Nn = unit(ring(flesh.gap(C0, 40)[1], 10)); Nn = unit(Nn - Tn * (Tn * Nn).sum(1, keepdims=True)); q = np.cross(Tn, Nn); Dn = q * np.sign((q * Dn).sum()); high = st(.80, .87, C0[:, 2]) * (C0[:, 1] > -.02)
prof = [(-.018, .0006), (-.0140, .0042), (.0020, .0062), (.0150, .0056), (.0195, .0030), (.0170, -.0004), (.0020, -.0016)]; rows = [C0 + Dn * a + Nn * b for a, b in prof]; BP, BF = strip(rows, True); BP = np.where(np.repeat(np.arange(len(prof)) < 5, len(C0))[:, None], Skin((PS, ff), (fine['hP'], fine['hF'])).out(BP, .0045, .04), BP); BP = BP.reshape(len(prof), -1, 3); print('band stands off', np.round([np.percentile(wool.gap(BP[j])[0], (50, 95, 100)) * 1e3 for j in (0, 1)], 1).tolist()); BP[0], BP[1] = [BP[j] + Nn * ring(((wool.on(BP[j], u) - BP[j]) * Nn).sum(1), 1)[:, None] for j, u in ((0, .0004), (1, .0046))]; BP = BP.reshape(-1, 3) # its outer edge lies on the wool, also where the shoulder falls away
BF = BF if (normals(BP, BF)[2 * len(C0):3 * len(C0)] * Nn).sum() > 0 else BF[:, ::-1]; part('band', BP, BF, np.zeros((len(BP), 2)), {k: ring(w.reshape(len(prof), -1).T, 3).T.ravel() for k, w in borrow(BP, P, WK).items()}, 1); n = len(C0); v_ = np.array([0, .004, .016, .029, .035, .040, .054]); PARTS['band']['uv'] = laid(v_, np.r_[sB, long])
bot = C0[C0[:, 2].argmin()]; T_ = np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]; zs = np.linspace(bot[2], .575, 9); mid_ = ring(np.array([bot] + [ray(P, T_, (bot[0] * (1 - k), z_)) for k, z_ in zip(np.linspace(0, 1, 9), zs)][1:]), 3, False); dv = unit(np.gradient(mid_, axis=0)); fr = unit(np.cross(dv, [1, 0, 0])); fr = fr * np.sign(-fr[:, 1:2]); rows = [mid_ + np.array([1, 0, 0]) * a + fr * b for a, b in ((-.0175, .001), (-.0165, .0052), (0, .0066), (.0165, .0052), (.0175, .001))]; q, fc = strip(rows); q[9:36] = wool.out(q[9:36], .0040, .04); mid_ = q[18:27] - fr * .0066; s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid_, axis=0), axis=1))]; part('front', q, fc, np.stack([np.repeat([0, .005, .021, .038, .043], 9), np.tile(s_, 5)], 1), borrow(q, P, WK), 1)
for j, k in enumerate((1.3, 5.2)): i = int(k); c = mid_[i] * (1 - k + i) + mid_[i + 1] * (k - i) + fr[i] * .0086; q, fc = disc(c, fr[i] + [.10 * (j - .5), 0, .08], np.array([.3, 0, 1.]), .0098, .0030); part(f'button{j}', q, fc, np.zeros((len(q), 2)), borrow(q, P, WK), 4, lin([92, 62, 38]))
for s in 'lr':
    l = min(L, key=lambda l: np.linalg.norm(P[l].mean(0) - B[f'hand_{s}'][0])); a2, d, _ = cuffs[s]; q = P[l]; c = q.mean(0); rows = [q, q + unit(q - c) * -.0030 + d * .0012, q + unit(q - c) * -.0060 - d * .020]; q, fc = strip(rows, True); part('hem' + s, q, fc if (normals(q, fc)[len(l):2 * len(l)] * (q[len(l):2 * len(l)] - c)).sum() < 0 else fc[:, ::-1], np.stack([np.tile(np.arange(len(l)) * .0065, 3), np.repeat([0, .005, .03], len(l))], 1), borrow(q, P, WK), 1)
# The collar of the pyjama: up round the neck, over, and down on the band of the cardigan
a, b = B['neck_01'][0], B['head'][0]; ax = unit(b - a); lo = loops(ff); neckl = max(lo, key=lambda l: PS[l][:, 2].max()); q = PS[neckl];
t = (q - a) @ ax; nk = q[t > np.quantile(t, .98) - .030]; o1 = unit(np.array([1., 0, 0]) - ax * ax[0]); o2 = np.cross(ax, o1); o2 = o2 if o2[1] < 0 else -o2 # o2 forward
n = 64; th = np.linspace(-1, 1, n) * np.radians(158); way_ = np.sin(th)[:, None] * o1 - np.cos(th)[:, None] * o2 # from his right side of the opening round the back to the left
cen = a + ax * .004 + o2 * .004; fin = fine['hP'][np.unique(fine['hF'])]; rel = fin - cen; hh_ = rel @ ax; rad = np.hypot(rel @ o1, rel @ o2); angf = np.arctan2(rel @ o1, -(rel @ o2))
def throat(up): m = abs(hh_ - up) < .010; return np.array([np.percentile(rad[m][np.abs((angf[m] - t + np.pi) % (2 * np.pi) - np.pi) < .22], 80) if (np.abs((angf[m] - t + np.pi) % (2 * np.pi) - np.pi) < .22).any() else np.nan for t in th])
R0 = throat(.0); R0 = np.where(np.isfinite(R0), R0, np.nanmedian(R0)); R0 = ring(np.clip(R0, .045, .085)[:, None], 14, False)[:, 0]; tip = st(1.9, 2.75, abs(th)); print('neck', R0.min().round(3), R0.max().round(3))
prof = [(.004, -.010), (.004, -.010), (.0045, .004), (.006, .016), (.0095, .0235), (.0150, .0225), (.0205, .0140), (.0270, .0010), (.0345, -.0130), (.0405, -.0230)]; rows = []
for j, (o, u) in enumerate(prof): k = max(j - 1, 0) / (len(prof) - 2); down = np.maximum(k - .45, 0) / .55; stand = (1 - .60 * tip); rows.append(cen + way_ * (R0 + o + .010 * tip * down + .0022 * np.sin(th * 7 + 1) * down)[:, None] + ax * (u * np.where(u > 0, stand, 1) - .020 * tip * down + .0015 * np.sin(th * 5) * down)[:, None] - np.sin(th)[:, None] * o1 * (0 * tip)[:, None])
CP, CF = strip(rows) # the first row goes down inside the jacket: nobody looks through him
S = np.concatenate([np.einsum('sk,fkc->fsc', BW, v[g][v[g][..., 2].mean(1) > .78]).reshape(-1, 3) for v, g in ((P, F), (PS, ff), (BP, BF))]); S_ = cKDTree(S); CP = flesh.out(CP, .0025); C_ = CP.reshape(len(prof), n, 3); grid = lambda a: a.reshape(len(prof), n)
def over(Q, gap, wide=.008): # how far it must rise, the way the flesh looks there, to lie on all that is under it. Pushed off the nearest point it only went aside at the rim of the band
    N_ = flesh.gap(Q, 40)[1]; up = np.zeros(len(Q))
    for i, js in enumerate(S_.query_ball_point(Q, .035)): v = S[js] - Q[i]; t = v @ N_[i]; near = np.linalg.norm(v - t[:, None] * N_[i], axis=1) < wide; up[i] = max(0, t[near].max() + gap) if near.any() else 0
    return N_, up
for turn in range(3):
    N_, up = over(C_.reshape(-1, 3), .0030); up = grid(up); up[:6] = 0; up = maximum_filter(up, 3); up = gaussian_filter(up, (.7, 1.6)) * np.array([0, 0, 0, 0, .4, .8, 1, 1, 1, 1])[:, None]; C_ += N_.reshape(C_.shape) * up[..., None]; C_[1:-1] = .6 * C_[1:-1] + .2 * (C_[2:] + C_[:-2]); C_[:, 1:-1] = .6 * C_[:, 1:-1] + .2 * (C_[:, 2:] + C_[:, :-2])
N_, up = over(C_.reshape(-1, 3), .0022, .006); up[:6 * n] = 0; CP = C_.reshape(-1, 3) + N_ * gaussian_filter(grid(up), (.6, .8)).reshape(-1, 1); CP = flesh.out(CP, .0020); C_ = CP.reshape(C_.shape); print('collar still lifted', (up * 1e3).max().round(1)); CP[:n] = CP[n:2 * n] + st(1.9, 1.2, abs(th))[:, None] * ([0, -.004, -.034] - way_ * .008); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C_[-1], axis=0), axis=1))]; v_ = np.array([-.036, 0, .014, .026, .034, .040, .049, .063, .079, .091]); part('collar', CP, CF, np.stack([np.tile(v_[:, None], (1, n)), np.tile(s_, (len(prof), 1))], -1).reshape(-1, 2), borrow(CP, np.r_[PS, P, BP], {k: np.r_[PARTS['shirt']['W'].get(k, np.zeros(len(PS))), WK[k], PARTS['band']['W'].get(k, np.zeros(len(BP)))] for k in names}), 2)
i = 0; q = PARTS['shirt']; T_ = np.r_[ff[:, [0, 1, 2]], ff[:, [0, 2, 3]]] # buttons of the pyjama
for z_ in (.765, .690):
    c = ray(PS, T_, (.004, z_)); j = cKDTree(PS).query(c)[1]; nb = normals(PS, ff)[j]
    if wool.gap(c[None])[0][0] < -.0: pass
    b_, fc = disc(c + nb * .0015, nb, np.array([0, 0, 1.]), .0056, .0018, 10); part(f'pearl{i}', b_, fc, np.zeros((len(b_), 2)), borrow(b_, PS, q['W']), 4, lin([176, 172, 160])); i += 1
P = P - N * (.0035 * st(.026, .012, cKDTree(C0).query(P)[0]))[:, None]; PARTS['knit']['p'] = P # under the band the wool lies lower
# where the lap turned the hem of the cardigan up again, in front, it ends at its lowest point: one saw its inside
o = np.flatnonzero((X[:, 1] < .02) & (abs(X[:, 0]) < .20) & (P[:, 2] < .66)); xs = np.linspace(-.19, .19, 39); low = ring(np.array([(lambda j: X[j[P[j, 2].argmin()], 2])(o[abs(X[o, 0] - x) < .012]) for x in xs])[:, None], 2, False)[:, 0]
c = X[F].mean(1); stay = ~((c[:, 1] < .02) & (abs(c[:, 0]) < .19) & (c[:, 2] < np.interp(c[:, 0], xs, low) - .006)); l = connected_components(links(F[stay], len(P)))[1][F[:, 0]]; stay &= l == np.bincount(l[stay]).argmax(); print('turned up hem', (~stay).sum(), 'faces'); [PARTS['knit'].__setitem__(k, PARTS['knit'][k][stay]) for k in ('F', 'uv', 'kind')]
# ---- The blanket: a hem as thick as the wool, a fringe where it ends
m = np.load(OUT + 'blanket.npz'); Q, (nv, nu), cu = m['P'].astype(float), m['n'], m['uv']; cv, cf = chair(); G = m['F']; AQ = links(G, len(Q)); g = np.arange(nv * nu).reshape(nv, nu)
Q[:, 0] = np.where(Q[:, 1] > -.40, np.clip(Q[:, 0], -.274, .274), Q[:, 0]); over = np.maximum(abs(Q[:, 0]) - .165, 0) * st(14, 7, np.repeat(np.arange(nv), nu)); Q[:, 0] -= np.sign(Q[:, 0]) * .70 * over; Q[:, 2] -= .74 * over # its upper corners are tucked in beside him
for _ in range(2): q = AQ @ Q; q[g[0]], q[g[-1]], q[g[:, 0]], q[g[:, -1]] = Q[g[0]], Q[g[-1]], Q[g[:, 0]], Q[g[:, -1]]; Q = .5 * Q + .5 * q
e = Q[g[6]]; q = Q[g[:6]]; q[..., 2] = e[:, 2] + (q[..., 2] - e[:, 2]) * st(.150, .190, abs(e[:, 0])); q[..., 1] = e[:, 1] + (.075 - e[:, 1]) * (1 - np.arange(6) / 6)[:, None]; q[..., 0] = e[:, 0]; q[:5, :, 2] += .005 * st(.17, .12, abs(e[:, 0])); Q[g[:6]] = q # it runs on under his cardigan: a loose edge before his belly was a black slit
G = G if normals(Q, G)[:, 2].sum() > 0 else G[:, ::-1]
T_ = cv[cf]; T_ = T_[(abs(T_[..., 0]).max(1) < .272) & (T_[..., 1].min(1) > -.40) & (T_[..., 1].max(1) < .05) & (T_[..., 2].min(1) > .24) & (T_[..., 2].max(1) < .60)]; x, y = np.meshgrid(np.arange(9) / 8, np.arange(9) / 8); x, y = x[x + y <= 1], y[x + y <= 1]; hard = np.einsum('sk,fkc->fsc', np.stack([1 - x - y, x, y], 1), T_).reshape(-1, 3)
C = Q[G]; at_ = np.einsum('sk,fkc->fsc', BW, C).reshape(-1, 3); i = cKDTree(at_).query(hard)[1]; nf = unit(np.cross(C[:, 2] - C[:, 0], C[:, 3] - C[:, 1]))[i // 36]; v = hard - at_[i]; far = (v * nf).sum(1); hit = (i // 36 >= 4 * (nu - 1)) & (far > 0) & (far < .030) & (nf @ [0, -.6, .8] > .35) & (np.linalg.norm(v - far[:, None] * nf, axis=1) < .004); assert not hit.any(), f'the chair looks through the blanket in {hit.sum()} places'
NQ = normals(Q, G); NQ = NQ if NQ[:, 2].sum() > 0 else -NQ; part('blanket', Q, G, cu, {'pelvis': 1.}, 3); hq, hf, hu = [], [], []
for seam, nxt in ((g[::-1, 0], g[::-1, 1]), (g[:, -1], g[:, -2])): # down both sides
    e, ne, inw = Q[seam], NQ[seam], unit(Q[nxt] - Q[seam]); q, fc = strip([e, e - inw * .0015 - ne * .0035, e + inw * .004 - ne * .0065, Q[nxt] - NQ[nxt] * .0085]); q[:, 2] = np.maximum(q[:, 2], .001); hf.append((fc if (normals(q, fc)[len(e):2 * len(e)] * -inw).sum() > 0 else fc[:, ::-1]) + sum(map(len, hq))); hq.append(q); hu += [cu[seam] + [0, k] for k in (0, .004, .008, .02)]
part('hem', np.concatenate(hq), np.concatenate(hf), np.concatenate(hu), {'pelvis': 1.}, 3)
e, dn = Q[g[-1]], unit(Q[g[-1]] - Q[g[-3]]); drop = np.minimum(e[:, 2], .03) ; far = e + dn * .020 + [0, -.004, 0] - np.c_[0 * drop, 0 * drop, drop * .5]; far2 = e + dn * .042 + [0, -.012, 0]; far2[:, 2] = np.maximum(e[:, 2] - .045 * unit(dn - [0, 0, .5])[:, 2] * -1 - .030, .003); far[:, 2] = np.maximum(far[:, 2], .005); q, fc = strip([e, far, far2]); part('fringe', q, fc, np.concatenate([cu[g[-1]] * [1, 0] + [0, k] for k in (0, .5, 1.)]), {'pelvis': 1.}, 5)
# ---- The slippers of lane sets, on his feet
m = np.load(ME + '/../sets/out/bundle.npz', allow_pickle=True); p, sf, col = m['slipper/P'], m['slipper/F'], m['slipper/C'][:, :3]; p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
for s, k in (('l', 1), ('r', -1)): a, b = B[f'foot_{s}'][0], B[f'ball_{s}'][0]; g = np.arctan2(b[0] - a[0], -(b[1] - a[1])) * .9; q = p * [k, 1, 1]; c, sn = np.cos(g), np.sin(g); q = np.stack([q[:, 0] * c - q[:, 1] * sn, q[:, 0] * sn + q[:, 1] * c, q[:, 2]], 1); at = a + unit((b - a) * [1, 1, 0]) * .110; fc = sf if k > 0 else sf[:, ::-1]; part('slipper' + s, np.minimum(q + [at[0], at[1], .001], [9, 9, .067]), fc, q[:, :2], {'pelvis': 1.}, 4, col) # their lining stays under the hem
pickle.dump(dict(parts=PARTS), open(OUT + 'dress.pkl', 'wb')); print({k: (len(g['F']) * (g['F'].shape[1] - 2)) for k, g in PARTS.items()}, 'triangles', sum(len(g['F']) * (g['F'].shape[1] - 2) for g in PARTS.values()), round(time.time() - t0, 1))
COL = {0: (.30, .33, .30), 1: (.22, .25, .22), 2: (.42, .48, .58), 3: (.5, .2, .16), 5: (.6, .5, .3)}; v, f, c = [], [], []; o = 0
for k, g in PARTS.items():
    q = g['F'] if g['F'].shape[1] == 4 else np.c_[g['F'], g['F'][:, 2]]; v.append(g['p']); f.append(q + o); c.append(np.tile(COL[int(g['kind'][0])], (len(g['p']), 1)) if g['kind'][0] != 4 else g['tint']); o += len(g['p'])
for a, b_ in ((fine['hP'], fine['hF']), (fine['lP'], fine['lF']), (fine['rP'], fine['rF'])): q, u = compact(b_); v.append(a[u]); f.append(q + o); c.append(np.tile([.62, .45, .36], (len(u), 1))); o += len(u)
v.append(cv); f.append(np.c_[cf, cf[:, 2]] + o); c.append(np.tile([.30, .26, .16], (len(cv), 1))); np.savez(OUT + 'all.npz', v=np.concatenate(v), F=np.concatenate(f), c=np.concatenate(c))
