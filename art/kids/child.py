"""The two children out of MakeHuman's CC0 base (../folk/people.py): he is five and stands 1.06 m, she is ten and 1.27 m without her boots. Axes as in Blender: z up, they face -y, metres, their left is +x.
The base knows a child of ten and one of a year; five lies between. What their faces have of their own echoes the old man (../don/man.py: broad tip of the nose, ears that stand off) and the old woman of the filling station (../folk/woman.py: cheekbones, eyes) sixty years later."""
import os, sys
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME, ME + '/../folk', ME + '/../her']
from people import *
from human import target
from scipy.spatial import cKDTree
OUT = ME + '/out/'; E = 'expression/units/caucasian/'
st = lambda p, q, t: (lambda k: k * k * (3 - 2 * k))(np.clip((t - p) / (q - p), 0, 1))
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def kid(sex, years, race, muscle, weight, more):
    s = {}; put = lambda k, a: s.__setitem__(k, s.get(k, 0) + a) if abs(a) > 1e-4 else None; lev = lambda x: (('min', max(0, 1 - 2 * x)), ('average', 1 - abs(2 * x - 1)), ('max', max(0, 2 * x - 1))); k10 = (years - 1) / 9
    for a, ka in (('baby', 1 - k10), ('child', k10)):
        for r, kr in zip(RACE, race): put(f'macrodetails/{r}-{sex}-{a}', ka * kr)
        for m, km in lev(muscle):
            for w, kw in lev(weight): put(f'macrodetails/universal-{sex}-{a}-{m}muscle-{w}weight', ka * km * kw)
    for k, a in more.items():
        for n in ([k.replace('*', c) for c in 'lr'] if '*' in k else [k.replace('+', c) for c in ('left', 'right')] if '+' in k else [k]): put(n, a)
    return s
WHO = {
  'boy': dict(tall=1.06, sex='male', years=5.0, race=(.62, .30, .08), muscle=.42, weight=.36, seed=5, face={'ears/*-ear-wing-incr': .62, 'ears/*-ear-scale-incr': .30, 'ears/*-ear-lobe-decr': .3, 'eyes/*-eye-scale-incr': .30, 'eyes/*-eye-height2-incr': .45, 'eyes/*-eye-height1-incr': .15, 'eyes/*-eye-trans-out': .10, E + 'eye-+-opened-up': .12, 'nose/nose-scale-horiz-decr': .20, 'nose/nose-scale-depth-decr': .20, 'nose/nose-point-up': .22, 'nose/nose-point-width-incr': .25, 'mouth/mouth-scale-horiz-decr': .28, 'mouth/mouth-cupidsbow-incr': .30, 'mouth/mouth-upperlip-volume-incr': .15, 'neck/neck-scale-horiz-decr': .75, 'neck/neck-scale-depth-decr': .55, 'neck/neck-double-decr': .5, 'head/head-oval': .30, 'head/head-fat-decr': .30, 'cheek/*-cheek-volume-incr': .15, 'chin/chin-width-decr': .35, 'chin/chin-prominent-incr': .12, 'eyebrows/eyebrows-trans-up': .15, 'hands/*-hand-fingers-diameter-incr': .55, 'hands/*-hand-fingers-length-decr': .40, 'hands/*-hand-scale-decr': .10, 'legs/*-upperleg-fat-decr': .2}),
  'girl': dict(tall=1.27, sex='female', years=10.0, race=(.40, .50, .10), muscle=.42, weight=.38, seed=11, face={'cheek/*-cheek-bones-incr': .35, 'cheek/*-cheek-volume-incr': .30, 'eyes/*-eye-scale-incr': .32, 'eyes/*-eye-height2-incr': .35, 'eyes/*-eye-corner2-up': .15, E + 'eye-+-opened-up': .10, 'nose/nose-scale-vert-decr': .28, 'nose/nose-scale-depth-decr': .18, 'nose/nose-point-up': .12, 'nose/nose-hump-decr': .2, 'mouth/mouth-scale-horiz-decr': .22, 'mouth/mouth-cupidsbow-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .15, 'head/head-oval': .35, 'chin/chin-width-decr': .30, 'chin/chin-height-decr': .15, 'neck/neck-scale-horiz-decr': .45, 'neck/neck-scale-depth-decr': .30, 'ears/*-ear-wing-incr': .15, 'hands/*-hand-fingers-diameter-incr': .10}),
}
SOLE = {'boy': .0100, 'girl': .0095} # leather under their feet: with it her eyes are 1.18 m above the ground and his .97
def child(who, more={}):
    k = WHO[who]; face = dict(k['face']); [face.__setitem__(a, face.get(a, 0) + b) for a, b in [*crooked(k['seed'], .35).items(), *more.items()]]; H.SHAPE = kid(k['sex'], k['years'], k['race'], k['muscle'], k['weight'], face); return H.human(k['tall'])
def weights(h): n = len(h['v']); return {k: np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), n) for k, l in h['w'].items()}
def skull(h):
    """Faces of head and throat -> F, FU"""
    F, U = quads(h, 'body'); W = weights(h); w = W['head'] + W['neck_01']; on = w[F].min(1) > .35; return F[on], U[on]
def fine(F, n, level):
    S = None
    for _ in range(level): M, F = finer(F, n if S is None else S.shape[0]); S = M if S is None else M @ S
    return S, F
def eyes(h):
    """Middle and radius of both eyeballs: {'L': (c, R), 'R': ...}"""
    r = {}
    for S, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')): q = h['v'][h['group'][g]]; c = (q.max(0) + q.min(0)) / 2; r[S] = (c, float(np.percentile(np.linalg.norm(q - c, axis=1), 60)))
    return r
def ball(c, R, iris, n=40, m=24):
    """An eyeball in clay with its iris, for looking"""
    th = np.linspace(0, np.pi, m); ph = np.arange(n) / n * 2 * np.pi; P = np.array([(np.sin(t) * np.cos(a), -np.cos(t), np.sin(t) * np.sin(a)) for t in th for a in ph]); F = np.array([(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]); k = np.sin(np.repeat(th, n)) * R; f = np.repeat(th, n) < 1.5; c_ = np.where((f & (k < iris))[:, None], (.10, .055, .03), (.68, .64, .58)); c_ = np.where((f & (k < iris * .42))[:, None], (.005, .005, .005), c_); return c + P * R, F, c_
# ---- Where hair grows. phi: degrees round the head, 0 in front, 90 at the ears; how many millimetres above the eyes it begins there --------------
LINE = {'boy': [(0, 61), (20, 61), (38, 57), (50, 44), (60, 24), (70, 6), (80, 0), (92, 16), (108, 10), (120, -16), (138, -38), (160, -46), (180, -47)],
        'girl': [(0, 55), (18, 55), (34, 50), (44, 39), (53, 22), (62, 5), (72, -7), (82, -8), (94, 14), (108, 6), (120, -16), (138, -33), (160, -42), (180, -44)]}
MID_Y = -.022 # the axis of the skull
def scalp(who, P, ze):
    """How many millimetres inside the hair a point of the head is (minus: outside)"""
    f = np.degrees(np.arctan2(abs(P[..., 0]), -(P[..., 1] - MID_Y))); a, z = np.array(LINE[who], float).T; return (P[..., 2] - ze) * 1e3 - np.interp(f, a, z)
def ears(h):
    """1 on an ear, back and front, 0 on the head: in MakeHuman's picture an ear is a round thing"""
    F, U = skull(h); q = h['uv'][U]; k = np.maximum(st(.043, .029, np.hypot(q[..., 0] - .845, q[..., 1] - .625)), st(.043, .029, np.hypot(q[..., 0] - .845, q[..., 1] - .343))); o = np.zeros(len(h['v'])); o[F] = k; return o
# ---- What a face does. Every move is measured on the whole base, so lids, lashes, lips and lower teeth go along ----------------------------------
MOVES = {
  'boy': {
    'blink': {E + 'eye-+-closure': 1.0},
    'laugh': {E + 'mouth-corner-puller': .82, E + 'mouth-elevation': .62, E + 'mouth-open': .17, E + 'mouth-parling': .62, E + 'eye-+-slit': 1.05, E + 'eye-+-closure': .05, 'cheek/*-cheek-volume-incr': .34, 'cheek/*-cheek-trans-up': .60, E + 'eyebrows-+-up': .16},
    'talk': {E + 'mouth-open': .24, E + 'mouth-parling': .40, E + 'mouth-depression': .15},
    'fear': {E + 'eye-+-opened-up': .45, E + 'eyebrows-+-inner-up': .95, E + 'mouth-open': .10, E + 'mouth-parling': .30, E + 'mouth-depression-retraction': .28, E + 'mouth-retraction': .20},
    'wide': {E + 'eye-+-opened-up': .60, E + 'eyebrows-+-up': .55, E + 'mouth-open': .07, E + 'mouth-parling': .30},
  },
  'girl': {
    'blink': {E + 'eye-+-closure': 1.0},
    'fear': {E + 'eye-+-opened-up': .50, E + 'eyebrows-+-inner-up': .80, E + 'mouth-open': .06, E + 'mouth-parling': .35, E + 'mouth-depression-retraction': .15, E + 'nose-+-dilatation': .3},
    'wide': {E + 'eye-+-opened-up': .55, E + 'eyebrows-+-up': .30, E + 'mouth-open': .03, E + 'mouth-parling': .25},
  },
}
def moves(who):
    """name -> how far every point of the base goes, in his own metres (his size and his feet stay)"""
    n = len(child(who)['v']); g = {}; k = WHO[who]
    base = child(who); b = base['v'][sorted(base['group']['body'])]; raw = sum(a * target(t, n) for t, a in H.SHAPE.items()); V0 = np.array([[float(x) for x in l.split()[1:4]] for l in open(H.M + '/3dobjs/base.obj') if l.startswith('v ')]) + raw; f = V0[sorted(base['group']['body'])][:, 1]; size = k['tall'] / (f.max() - f.min())
    for m, t in MOVES[who].items(): d = sum(a * target(q, n) for t_, a in t.items() for q in ([t_.replace('*', c) for c in 'lr'] if '*' in t_ else [t_.replace('+', c) for c in ('left', 'right')] if '+' in t_ else [t_])) * size; g[m] = np.stack([d[:, 0], -d[:, 2], d[:, 1]], 1)
    if 'laugh' in g: # the base laughs like a grown man, with a furrow from the nose to the mouth. A child's cheek only gets rounder
        F, _ = skull(base); A = links(F, n); w = st(3.5, 11, around(F, LIP(base), 14))[:, None]; d = g['laugh']; q = d.copy()
        for _ in range(16): q = .4 * q + .6 * (A @ q)
        g['laugh'] = d * (1 - w) + q * w
        for c, _ in eyes(base).values(): e = st(.024, .012, np.linalg.norm((base['v'] - c) * [1, .6, 1.2], axis=1)); d = g['laugh'][:, 2]; g['laugh'][:, 2] = d * (1 + e * np.where(d > 0, .55, -.62)) # joy: the lower lids come up, the upper ones stay
        o = target(E + 'mouth-open', n); o = np.clip(np.linalg.norm(o, axis=1) / np.percentile(np.linalg.norm(o[LIP(base)], axis=1), 90), 0, 1); x = abs(base['v'][:, 0]); g['laugh'][:, 2] += o * (1 - w[:, 0]) * (.0016 * np.exp(-(x / .006) ** 2) - .0034 * np.exp(-((x - .0125) / .0060) ** 2)) # his lower lip is a bow, not the point of a letter V
    return base, g
class Dome:
    """A head without its ears, seen from its middle o: at(d, lift) is the place on it (or lift above it) in the direction d"""
    def __init__(s, h):
        ze = eyes(h)['L'][0][2]; F, _ = skull(h); S, G = fine(F, len(h['v']), 2); P, er = S @ h['v'], S @ ears(h); u = np.unique(G); u = u[(er[u] < .01) & (P[u][:, 2] > ze - .075)]; s.o = np.array([0, -.012, ze + .022]); d = P[u] - s.o; s.r = np.linalg.norm(d, axis=1); s.t = cKDTree(d / s.r[:, None]); s.ze = ze
    def at(s, d, lift=0.): d = unit(d); q, i = s.t.query(d.reshape(-1, 3), k=20); w = np.exp(-(q / np.maximum(.05, q[:, 6:7] * .9)) ** 2); return s.o + d * (((s.r[i] * w).sum(1) / w.sum(1)).reshape(d.shape[:-1]) + lift)[..., None]
    def high(s, phi, mm):
        """The direction in which the head is mm above the eyes, at the angle phi round it (0 in front, his left positive)"""
        z = s.ze + mm * 1e-3 - s.o[2]; f = np.stack([np.sin(phi), -np.cos(phi)], -1); el = np.arcsin(np.clip(z / .085, -1, 1))
        for _ in range(12): d = np.concatenate([f * np.cos(el)[..., None], np.sin(el)[..., None]], -1); p = s.at(d) - s.o; el = np.arctan2(z, np.hypot(p[..., 0], p[..., 1]))
        return np.concatenate([f * np.cos(el)[..., None], np.sin(el)[..., None]], -1)
def links(F, n): # every point's neighbours, sharing one
    from scipy.sparse import csr_matrix, diags; e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.r_[e, e[:, ::-1]]; A = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A.data[:] = 1; return diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def around(F, seed, far):
    """How many edges away from the points seed every point is (99: further than far)"""
    d = np.full(F.max() + 1, 99); d[seed] = 0
    for k in range(1, far): q = np.unique(F[(d[F] < k).any(1)]); q = q[d[q] > k]; d[q] = k
    return np.r_[d, np.full(max(0, 19158 - len(d)), 99)]
# ---- Teeth, gums and tongue ------------------------------------------------------------------------------------------------------------------
def tooth(w, d, l, edge, n=10):
    """One milk tooth, its root at 0, l long downwards, w wide (x), d deep (y): narrow at the gum, round at its corners"""
    g = (np.arange(n) + .5) / n * 2 * np.pi; c, s = np.cos(g), np.sin(g); sq = lambda a, k: np.sign(a) * abs(a) ** k; P = [[0, 0, .15 * l]]; R = ((.10, .80, .95), (-.30, .96, 1.), (-.66, 1., .80 * edge + .20), (-.88, .93, .46 * edge + .45), (-.985, .70, .24 * edge + .55))
    for z, kw, kd in R: P += np.stack([sq(c, .62) * w / 2 * kw, sq(s, .8) * d / 2 * kd - .06 * d * (1 + z), 0 * c + z * l], 1).tolist()
    P.append([0, -.03 * d, -1.0 * l]); i = np.arange(n); j = (i + 1) % n; k = len(R); F = [np.stack([1 + i, 1 + j, 0 * i, 0 * i], 1)]
    for r in range(k - 1): F.append(np.stack([1 + r * n + i, 1 + (r + 1) * n + i, 1 + (r + 1) * n + j, 1 + r * n + j], 1))
    F.append(np.stack([1 + (k - 1) * n + j, 1 + (k - 1) * n + i, 0 * i + 1 + k * n, 0 * i + 1 + k * n], 1)); return np.array(P), np.concatenate(F)
def LIP(h): # where his lips meet: the edge between the face and the inside of the mouth in MakeHuman's picture
    F, U = skull(h); c = h['uv'][U].mean(1); bag = (c[:, 0] > .75) & (c[:, 0] < .93) & (c[:, 1] < .145); return np.intersect1d(np.unique(F[bag]), np.unique(F[~bag]))
MILK = [(6.6, 5.0, 5.8, 1), (5.4, 4.6, 5.3, 1), (6.2, 5.6, 5.9, .6), (7.0, 7.0, 4.8, 0)] # mm: wide, deep, long, how sharp: from the middle outwards
def teeth(h, gap=True, big=1.):
    """-> parts [(P, F, what, jaw)]: what 'tooth' | 'gum' | 'tongue', jaw 0 above, 1 below. The gap is where his upper left one was"""
    out = []; r = np.random.default_rng(4)
    for jaw, g in ((0, 'helper-upper-teeth'), (1, 'helper-lower-teeth')):
        q = h['v'][h['group'][g]]; y0, y1 = q[:, 1].min() + .0022, q[:, 1].max(); a, b = np.ptp(q[:, 0]) / 2 * (.90 if jaw else .97), (y1 - y0) * 1.08; t = np.linspace(-1.35, 1.35, 400); L = np.stack([a * np.sin(t), y0 + .0012 * jaw + b * (1 - np.cos(t))], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; s -= np.interp(0, t, s); up = 1 if not jaw else -1; lip = h['v'][LIP(h)][:, 2].mean(); z0 = lip + ((.0034 if gap else .0060) if not jaw else -.0132) # hers do not show unless she opens her mouth
        for sd in (1, -1):
            u = .0003
            for i, (w, d, l, e) in enumerate(MILK):
                w, d, l = (x * 1e-3 * big * (.86 if jaw and i < 2 else 1) for x in (w, d, l)); c = sd * (u + w / 2); u += w + r.uniform(0, .0002); T = np.interp(c, s, t); p = np.array([a * np.sin(T), y0 + .0012 * jaw + b * (1 - np.cos(T))]); d_ = unit(np.array([a * np.cos(T), b * np.sin(T)])); 
                if gap and not jaw and sd > 0 and i == 0: continue
                P, F = tooth(w, d, l, e, 10 if gap and i < 2 else 6); tilt = r.normal(0, .05); P = P * [1, 1, up] + np.outer(P[:, 2], [np.sin(tilt), 0, 0]) * 1; F = F if up > 0 else F[:, ::-1]
                out.append((np.c_[p[0] + P[:, 0] * d_[0] - P[:, 1] * d_[1], p[1] + P[:, 0] * d_[1] + P[:, 1] * d_[0], z0 + P[:, 2] + r.normal(0, .0002)], F, 'tooth', jaw))
        k = np.linspace(-1.3, 1.3, 19); ring = [np.stack([(a + o) * np.sin(k), y0 + .0012 * jaw - o + (b + o) * (1 - np.cos(k)), 0 * k + z0 + up * z], 1) for o, z in ((.0008, -.0012), (.0026, .0004), (.0022, .0045), (-.0030, .0070))]; i = np.arange(18); n = 19; G = np.concatenate([np.stack([m * n + i, m * n + i + 1, (m + 1) * n + i + 1, (m + 1) * n + i], 1) for m in range(3)]); out.append((np.concatenate(ring), G if up > 0 else G[:, ::-1], 'gum', jaw))
    F, _ = quads(h, 'helper-tongue'); u, i = np.unique(F, return_inverse=True); out.append((h['v'][u] + [0, -.0015, .0030], i.reshape(-1, 4), 'tongue', 1)); return out
def jaw(h, d):
    """How the lower teeth go when the base moves by d: turned and shifted as one -> (R, middle, shift)"""
    i = h['group']['helper-lower-teeth']; p, q = h['v'][i], h['v'][i] + d[i]; a, b = p.mean(0), q.mean(0); U_, _, V = np.linalg.svd((p - a).T @ (q - b)); R = (U_ @ np.diag([1, 1, np.sign(np.linalg.det(U_ @ V))]) @ V).T; return R, a, b
if __name__ == '__main__':
    out = {}
    if 'faces' in sys.argv: # what the faces do
        for w in WHO:
            h, M = moves(w); F, FU = skull(h); c = h['uv'][FU].mean(1); F = F[~((c[:, 0] < .16) & (c[:, 1] > .53) & (c[:, 1] < .65))]; S, G = fine(F, len(h['v']), 2); u, i = np.unique(G, return_inverse=True); e = eyes(h); T = teeth(h, w == 'boy')
            for m, d in {**M}.items():
                n = w + m; out |= {n + 'v': (S @ (h['v'] + d))[u], n + 'F': i.reshape(-1, 4)}; R, a, b = jaw(h, d); P = [(p - a) @ R.T + b if j else p for p, _, _, j in T]; o = np.cumsum([0] + [len(p) for p in P]); out |= {n + 'Tv': np.concatenate(P), n + 'TF': np.concatenate([f + k for (_, f, _, _), k in zip(T, o)]), n + 'Tc': np.concatenate([np.tile({'tooth': (.62, .57, .46), 'gum': (.42, .13, .11), 'tongue': (.40, .12, .11)}[t], (len(p), 1)) for p, _, t, _ in T])}
                for S_, (c_, R_) in e.items(): out |= dict(zip((n + S_ + x for x in 'vFc'), ball(c_, R_, .0062)))
        np.savez(OUT + 'faces.npz', **out); sys.exit()
    for w in WHO:
        h = child(w); v, B = h['v'], h['bone']; F, _ = skull(h); S, G = fine(F, len(v), 2); p = S @ v; u, i = np.unique(G, return_inverse=True); out |= {w + 'v': p[u], w + 'F': i.reshape(-1, 4)}; top = v[h['group']['body']][:, 2].max(); e = eyes(h); f = np.unique(F); at = lambda b: B[b][0].round(3).tolist(); q = v[f]; chin = q[(abs(q[:, 0]) < .012) & (q[:, 1] < e['L'][0][1] + .012)][:, 2].min()
        for S_, (c, R) in e.items(): out |= dict(zip((w + S_ + x for x in 'vFc'), ball(c, R, .0062)))
        print(w, 'top', top.round(3), 'eye', e['L'][0].round(4), 'ball', round(e['L'][1], 4), 'chin', chin.round(3), 'face', (top - chin).round(3), 'wide', np.ptp(q[abs(q[:, 2] - e['L'][0][2] - .03) < .02][:, 0]).round(3), {k: at(k) for k in ('head', 'neck_01', 'upperarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l')} if 'bones' in sys.argv else '')
    np.savez(OUT + 'heads.npz', **out)
