"""What he wears, as cut: a shell off the suit MakeHuman's base has for this, on the upright man, and he himself while he sits down in it (collide.npz). python cut.py -> out/cardigan0.npz, out/collide.npz for fall.py"""
from sit import *
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def edges(F): e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, c = np.unique(e, axis=0, return_counts=True); return E, c
def calm(F, p, turns, k=.5, hold=None):
    from flesh import links; A = links(F, len(p))
    for _ in range(turns): q = p + (A @ p - p) * k; p = q if hold is None else np.where(hold[:, None], p, q)
    return p
def compact(F, *a): u, i = np.unique(F, return_inverse=True); return (i.reshape(F.shape), u, *[x[u] for x in a])
def suit(h, low=.905, cuff=.0, neck=-.004):
    """Faces of the suit from the hip to the neck and down to the wrists -> F, ids (into all points)"""
    v = h['rest']; F, _ = quads(h, 'helper-tights'); c = v[F].mean(1); B = h['rests']; a, b = B['neck_01'][0], B['head'][0]; ax = (b - a) / np.linalg.norm(b - a); on = (c[:, 2] > low) & ((c - a) @ ax < neck)
    for s, k in (('l', 1), ('r', -1)):
        a, b = B[f'lowerarm_{s}'][0], B[f'hand_{s}'][0]; t = (c - a) @ (b - a) / ((b - a) @ (b - a)); arm = (c[:, 0] * k > .22) & (c[:, 2] < 1.40); on = np.where(arm, t < 1 - cuff / np.linalg.norm(b - a), on)
    return compact(F[on])
V0 = 1.16 # where the neckline of the cardigan ends, upright, metres; from there down it is buttoned
LONG = .13 # how much too long his sleeves are
def cardigan(h):
    """-> F, start (where it begins, just off him), cut (how big it is while he sits down), pat (the pattern it is knitted to: the lengths it wants to have in the end), W (name -> weight), what is led while he sits down, what stays where it is afterwards, the edge"""
    f, ids = suit(h); X = h['rest'][ids]; n = len(X); B = h['rests']; W = {k: np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), len(h['rest']))[ids] for k, l in h['w'].items()}; arm = {s: sum(W[k] for k in W if k.endswith('_' + s) and k.startswith(('upperarm', 'lowerarm', 'hand'))) for s in 'lr'}
    # open in front: the edge that runs down his middle comes apart above V0
    c = X[f].mean(1); mid_ = (abs(X[:, 0]) < 2e-3) & (X[:, 1] < 0) & (X[:, 2] > V0); dup = np.nonzero(mid_)[0]; new = np.full(n, -1); new[dup] = n + np.arange(len(dup)); left = (c[:, 0] > 0) & (c[:, 1] < .02); f = np.where(left[:, None] & (new[f] >= 0), new[f], f); X = np.r_[X, X[dup]]; W = {k: np.r_[w, w[dup]] for k, w in W.items()}; arm = {k: np.r_[w, w[dup]] for k, w in arm.items()}; ids = np.r_[ids, ids[dup]]; side = np.sign(X[:, 0]); side[dup] = -1; side[n:] = 1; n = len(X)
    N = normals(X, f); edge = np.zeros(n, bool); E, k = edges(f); edge[np.unique(E[k == 1])] = True; S = calm(f, X, 6, hold=edge); N = unit(calm(f, N, 6)); up = X[:, 2]; front = st(.03, -.03, X[:, 1])
    v = lambda z: .072 * np.clip((z - V0) / .27, 0, 1) ** .9 # half as wide as it is open there
    x = X[:, 0]; pull = front * st(.15, .0, abs(x)); vee = side * v(up) * pull; a = sum(arm.values()); torso = 1 - np.clip(a, 0, 1)
    start = S + N * .011 + np.c_[vee, np.zeros((n, 2))]
    # how big it is: a tube of 1.06 m round a chest of .88, no waist, longer than he is now
    y0 = .035; q = X - [0, y0, 0]; phi = np.arctan2(q[:, 1] / .135, q[:, 0] / .19); low = st(1.36, 1.24, up) * torso; tube = np.c_[np.cos(phi) * .188, y0 + np.sin(phi) * .134, up]; big = S + N * .018; cut = big * (1 - low[:, None]) + tube * low[:, None]; cut[:, 2] = 1.40 + (cut[:, 2] - 1.40) * np.where(cut[:, 2] < 1.40, 1 + .02 * torso, 1); cut += np.c_[vee * 1.15, np.zeros((n, 2))]
    pat = cut.copy()
    for s, k in (('l', 1), ('r', -1)): # sleeves: wide and too long
        a0, a1, a2 = (B[f'{b}_{s}'][0] for b in ('upperarm', 'lowerarm', 'hand')); w = np.clip(arm[s], 0, 1)[:, None]; d = unit(a2 - a0); t = (X - a0) @ d; ax = a0 + t[:, None] * d; bend = lambda t: np.interp(t, [0, (a1 - a0) @ d, (a2 - a0) @ d], [0, 1, 0])[:, None] * (a1 - a0 - ((a1 - a0) @ d) * d); c0 = ax + bend(t); r = X - c0; rr = np.linalg.norm(r, axis=1, keepdims=True); e = np.cross(d, [0, 1, 0]); g = np.arctan2(r @ e, r @ np.cross(e, d)); wave = np.sin(2 * np.pi * (t / .052 + .22 * np.sin(g + k) + .13 * np.sin(2 * g + 2.1))) * (.55 + .45 * np.sin(t * 23 + 1.7 * k + g)) * st(-.02, .10, t) * st(-.0, -.05, t - (a2 - a0) @ d) # slack lies in it as rolls from the beginning
        L_ = (a2 - a0) @ d; more = (.040 * st(.60, 1., t / L_))[:, None] * d; start += more * w; c0 = c0 + more # down over the wrist
        far = (rr * .35 + .65 * .046 + .012) * st(-.05, .06, t)[:, None] + rr * (1 - st(-.05, .06, t)[:, None]) + .0065 * wave[:, None]; sl = c0 + r / np.maximum(rr, 1e-6) * far; cut = cut * (1 - w) + sl * w
        wide = np.interp(t / L_, [0, .25, .55, .80, .95, 1.1], [.066, .064, .060, .053, .041, .040])[:, None]; m_ = st(-.05, .06, t)[:, None]; sl = c0 + d * (LONG * np.clip(t - .02, 0, None))[:, None] + r / np.maximum(rr, 1e-6) * (wide * m_ + rr * (1 - m_)); pat = pat * (1 - w) + sl * w
    wrist = np.zeros(n)
    for s in 'lr': a1, a2 = B[f'lowerarm_{s}'][0], B[f'hand_{s}'][0]; wrist = np.maximum(wrist, (arm[s] > .8) * st(.93, .985, (X - a1) @ (a2 - a1) / ((a2 - a1) @ (a2 - a1))))
    nape = edge & (up > 1.36) & (X[:, 1] > -.03); sleeve = st(.25, .75, a) * st(.195, .235, abs(X[:, 0])); return f, start, cut, pat, W, np.maximum(sleeve, nape * .75), np.maximum.reduce([wrist * .6, nape * .6, .5 * (edge & (a < .3) & (up > 1.0))]), edge, sleeve
def moved(h, W, P, t):
    """The points P, which hang on his bones by W, while he sits down."""
    return bend(dict(h, v=h['rest'], bone=h['rests']), {b: about(log(R)[0], log(R)[1] * t) for b, R in h['T'].items()}, t, P, W)[0] + h['s'] * t
def worn(h, W, start, cut, t):
    """The cloth as big as it was cut, taken along by his chest and his arms: the trunk of it does not bend, so it keeps its length when he does"""
    U = {k: w for k, w in W.items() if not k.startswith(('spine', 'pelvis', 'thigh', 'calf', 'Root'))}; U['spine_03'] = sum(w for k, w in W.items() if k not in U); return moved(h, U, start + (cut - start) * st(0, .35, t), t)
if __name__ == '__main__':
    h = sit(man()); f, start, cut, pat, W, pin, pin2, edge, sleeve = cardigan(h); ts = np.linspace(0, 1, 9); names = list(W); S, F = finer(f, len(start)); w = S @ np.stack([W[k] for k in names], 1)
    d = dict(ts=ts, F1=F, w1=w.astype('f4'), pin=S @ (pin * .95), hold=S @ pin2, pat=S @ pat, way1=np.stack([worn(h, dict(zip(names, w.T)), S @ start, S @ cut, t) for t in ts]))
    np.savez(OUT + 'cardigan0.npz', names=names, **d); B, _ = quads(h, 'body'); c = h['rest'][B].mean(1); B = B[(c[:, 2] > .35) & (c[:, 2] < 1.53)]; b, u = compact(B); puff = sum(np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), len(h['rest'])) for k, l in h['w'].items() if k.startswith(('upperarm', 'lowerarm')))[u][:, None] * .010; np.savez(OUT + 'collide.npz', F=b, way=np.stack([(lambda q: q + normals(q, b) * puff)(way(h, t)[u]) for t in ts]).astype('f4'), ts=ts) # his arms as thick as they are with the pyjama on
    print('cardigan', F.shape, 'him', b.shape)
