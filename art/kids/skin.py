"""Skin of both children for the game: python skin.py boy|girl -> out/<who>-skin.pkl (the coarse meshes that are shipped), out/<who>.png + out/<who>_n.png (head, mouth and eye), out/<who>-limbs.png + _n (hands, and what else of him is bare). In _n red and green are normals in the frame three.js makes from the derivatives of uv, blue says how rough."""
import pickle, time
from child import *
from bake import *
from PIL import Image
from scipy.ndimage import map_coordinates
t0 = time.time(); say = lambda *a: print(*a, round(time.time() - t0, 1), flush=True); who = sys.argv[1]; HE = who == 'boy'; SZ = 1024; cloud = noise
h, M = moves(who); v, B, uv = h['v'], h['bone'], h['uv']; nk = np.array(B['neck_01'][0]); ax_ = unit(np.array(B['head'][0]) - nk); rel = v - nk; F_, _ = quads(h, 'body'); v = v - normals(v, F_) * (.0032 * st(.040, .060, np.linalg.norm(rel - np.outer(rel @ ax_, ax_), axis=1)) * (rel[:, 2] < .012) * (rel[:, 2] > -.12) * (abs(v[:, 0]) < .12))[:, None]; h['v'] = v; n0 = len(v); W = weights(h); E_ = eyes(h); ze, ye = E_['L'][0][2], E_['L'][0][1]; at = lambda b: np.array(B[b][0])
def dens(a, b, c, lo, hi, w0, w1): # a growing place in the picture: dense (hi pixels a unit) within w0 of c, lo beyond w1
    g = np.linspace(a, b, 2000); d = hi + (lo - hi) * st(w0, w1, abs(g - c)); s = np.r_[0, np.cumsum((d[1:] + d[:-1]) / 2 * np.diff(g))]; return (lambda t: np.interp(t, g, s)), s[-1]
X_, wx = dens(.180, .853, .5165, 850, 2520, .112, .168); Y_, wy = dens(.638, .996, .996, 820, 2520, .235, .275); print('face', wx, wy)
def where(q, kind): # MakeHuman's place -> pixel
    u, t = q[..., 0], 1 - q[..., 1]
    if kind == 'face': return np.stack([4 + X_(t) * (1016 / wx), 4 + Y_(u)], -1)
    a, b, s, x, y = {'throat': (.202, .024, 715, 6, 742), 'bag': (.755, .860, 860, 272, 742), 'handr': (.3605, .8025, 2560, 6, 6), 'handl': (.5695, .8025, 2560, 516, 6)}[kind]; return np.stack([(u - a) * s + x, (t - b) * s + y], -1)
EYE, TOOTH, TONGUE, GUM, DARK = (760, 758, 256), (440, 748, 72, 72), (530, 748, 72, 72), (620, 748, 48, 48), (690, 760) # left, top, size
F, FU = quads(h, 'body'); c = uv[FU].mean(1); sock = (c[:, 0] < .16) & (c[:, 1] > .53) & (c[:, 1] < .65); bag = (c[:, 0] > .75) & (c[:, 0] < .93) & (c[:, 1] < .145); hw = W['head'] + W['neck_01']; lip = LIP(h); lipy = v[lip][:, 1].min()
parts = []; E1 = ears(h)
def add(name, on, kind, level, px=None): parts.append(dict(name=name, F=F[on], px=where(uv[FU[on]], kind) if px is None else px, kind=kind, level=level))
on = (hw[F].min(1) > .02) & (v[F][:, :, 2].min(1) > (at('neck_01')[2] - (.016 if HE else .010))) & ~sock; rel = v[F].mean(1) - nk; first = on.copy(); on |= ~sock & ~bag & (rel[:, 2] > np.where(HE & (rel[:, 1] > .008), -.020, -.075)) & (rel[:, 2] < .02) & (np.linalg.norm(rel - np.outer(rel @ ax_, ax_), axis=1) < (.064 if HE else .076)); thr = c[:, 0] < .62 # down to where a neckline may gape
for _ in range(8): # two pieces may not touch in one point only
    e = np.sort(np.stack([F[on], np.roll(F[on], -1, 1)], -1).reshape(-1, 2), 1); e, k = np.unique(e, axis=0, return_counts=True); k = np.bincount(e[k == 1].ravel(), minlength=len(v)) > 2; on &= first | ~k[F].any(1)
add('head', on & ~bag & ~thr, 'face', 3); add('head', on & thr, 'throat', 2); add('head', on & bag & (v[F].mean(1)[:, 1] < lipy + .024), 'bag', 1)
def tube(on, a, b, x, y, w, long, turn=0.): # round a bone from a to b: pixels, w round, long from a (top) to b
    d = unit(b - a); s = unit(np.cross(d, [0, -1., 0])); f = np.cross(s, d); q = v - a; g = (np.arctan2(q @ s, q @ f) / 2 / np.pi + .5 + turn) % 1; G = g[F[on]]; G = np.where((np.ptp(G, axis=1) > .5)[:, None] & (G < .5), G + 1, G); return np.stack([x + G * w, y + (q @ d)[F[on]] / np.linalg.norm(b - a) * long], -1)
FIST = ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')
for s, g, k in (('l', 1, 'handl'), ('r', -1, 'handr')):
    fist = sum(a for q, a in W.items() if q.endswith('_' + s) and q.startswith(FIST)); arm = fist + W['lowerarm_' + s] + W['upperarm_' + s]; isl = (c[:, 1] < .2) & (c[:, 0] > .35) & (c[:, 0] < .77); a, b = at('lowerarm_' + s), at('hand_' + s); t = (v - a) @ (b - a) / ((b - a) @ (b - a)); side = v[F].mean(1)[:, 0] * g > .1
    add('limbs', side & isl & (fist[F].min(1) > .0), k, 3); low = -.12 if HE else .55; on = side & ~(isl & (fist[F].min(1) > .0)) & (arm[F].min(1) > .5) & (t[F].min(1) > low) & (t[F].max(1) < 1.4)
    p, q = a + (b - a) * low, b; add('limbs', on, 'arm', 2, tube(on, p, q, (6, 206)[g < 0], 500, 170, 330 if HE else 160))
    if HE: a, b, d = at('thigh_' + s), at('calf_' + s), at('foot_' + s); z = v[:, 2]; leg = W['thigh_' + s] + W['calf_' + s] + W['foot_' + s]; on = (v[F].mean(1)[:, 0] * g > 0) & (leg[F].min(1) > .6) & (z[F].max(1) < b[2] + .115) & (z[F].min(1) > .062); add('limbs', on, 'leg', 2, tube(on, d + (b - d) * 1.5, d, 406 if g > 0 else 716, 500, 262, 480, .5))
say('parts', [(p['name'], p['kind'], len(p['F'])) for p in parts])
# ---- fine
def rough_height(P, N, F, n): A = links(F, len(P)); q = P.copy(); [q.__setitem__(slice(None), .35 * q + .65 * (A @ q)) for _ in range(n)]; return ((P - q) * N).sum(1)
rl, re = (np.minimum(around(F[~bag & ~sock], s, 14), 14).astype(float) for s in (lip, np.intersect1d(np.unique(F[sock]), np.unique(F[~sock])))); rl[(v[:, 2] > ze - .03) | (hw < .3)] = 14; re[hw < .3] = 14
def joints(P, N): # creases where the fingers bend: three on the back, one deep one inside
    o = np.zeros(len(P))
    for s in 'lr':
        w, i, k = at('hand_' + s), at('index_01_' + s), at('pinky_01_' + s); out = unit(np.cross(i - w, k - w)) * (1 if s == 'l' else -1); out = out if out[2] > 0 else -out
        for f in FIST[1:]:
            for j, deep in ((2, 1), (3, .8)):
                a, d = at(f'{f}_0{j}_{s}'), unit(np.array(B[f'{f}_0{j}_{s}'][1]) - at(f'{f}_0{j}_{s}')); q = P - a; t = q @ d; near = np.linalg.norm(q - t[:, None] * d, axis=1) < .0115; back = N @ out; wob = .0005 * noise(P, 260, 7, 1); e = lambda t0, w_: np.exp(-((t + wob - t0) / w_) ** 2); o -= near * deep * (st(.1, .7, back) * (.00012 * (e(-.0012, .0004) + e(.0012, .0004) + .7 * e(.0032, .0004) + .7 * e(-.0034, .0004))) + st(-.1, -.6, back) * .00026 * e(0, .0006))
    return o
pics = {}; ship = {}
for name in ('head', 'limbs'):
    Mp = Maps(SZ, SZ, 13); q = []
    for p in (p for p in parts if p['name'] == name):
        S, G = fine(p['F'], n0, p['level']); P = S @ v; N = normals(P, G); u = np.arange(len(p['F']) * 4).reshape(-1, 4); px = p['px'].reshape(-1, 2); T = None
        for _ in range(p['level']): m, u = finer(u, m_ if (m_ := len(px)) else 0, False); px = m @ px
        use = np.unique(G); d = np.zeros(len(P)); Q = P[use]; ring_l, ring_e = S @ rl, S @ re
        if p['kind'] == 'face': d[use] += folds(Q, N[use], v, {'lid': .35, 'nasolabial': .10 if HE else .06}, 5); d += .00016 * np.exp(-((ring_l - 7.2) / .7) ** 2)
        if p['kind'].startswith('hand'): d[use] += joints(Q, N[use])
        P1 = P + N * d[:, None]; N1 = normals(P1, G); H = rough_height(P1, N1, G, 26 if p['level'] == 3 else 8); kind = {'face': 0, 'throat': 1, 'bag': 2, 'handl': 3, 'handr': 4, 'arm': 5, 'leg': 6}[p['kind']]
        Mp.lay(px[u], G, np.c_[N1, P, H, ring_l, ring_e, S @ E1, 0 * H + kind, 0 * H, 0 * H], 2 if p['level'] == 3 else 4); q.append(dict(F=p['F'], U=np.stack([p['px'][..., 0] / SZ, 1 - p['px'][..., 1] / SZ], -1), P=P, kind=kind))
    P0 = v.copy(); [P0.__setitem__(np.unique(k['F']), k['P'][np.unique(k['F'])]) for k in q]; F0 = np.concatenate([k['F'] for k in q]); C = corners(P0, F0, np.concatenate([k['U'] for k in q]), np.concatenate([np.full(len(k['F']), k['kind']) for k in q])); nr = normals(P0, F0); C |= dict(pos=P0[C['src']], nor=nr[C['src']])
    if name == 'limbs': t = C['tag'][C['tri'][:, 0]]; C['tri'] = np.concatenate([fewer(C['pos'], C['uv'], C['tri'][t == k], m, f'{who}{k}', 'LockBorder') for k, m in ((3, 1720 if HE else 1500), (4, 1720 if HE else 1500), (5, 420 if HE else 130), (6, 760)) if (t == k).any()])
    else: # what nobody looks at closely gets by with less: under the hair, throat, ears, inside of the mouth
        tg = C['tag'][C['tri'][:, 0]]; sc = scalp(who, C['pos'], ze)[C['tri']].min(1); er = E1[C['src']][C['tri']].min(1) > .5; ky = np.where((tg == 0) & (sc > 9) & ~er, 1, np.where((tg == 0) & er, 2, np.where(tg == 1, 3, np.where(tg == 2, 4, 0)))); print('head', {k: int((ky == k).sum()) for k in range(5)}); C['tri'] = np.concatenate([C['tri'][ky == 0]] + [fewer(C['pos'], C['uv'], C['tri'][ky == k], int(q * (ky == k).sum()), f'{who}h{k}', 'LockBorder') for k, q in ((1, .30), (2, .55 if HE else .34), (3, .40), (4, .55 if HE else .34))])
    A, hit = Mp.done(); f = frame(C['pos'], C['nor'], C['uv'], C['tri'], SZ, SZ); pics[name] = (A, hit, f); ship[name] = C; say(name, len(C['pos']), 'points', len(C['tri']), 'triangles; hit', hit.mean().round(3), 'pixels a mm', np.percentile(f['per'][f['on']] * SZ / 1e3, [5, 50, 95]).round(2))
# ---- colour
SKIN, PALE, RED, WARM, BLUE, LIPS = (np.array(lin(c)) for c in (((156, 124, 105), (164, 137, 119), (152, 89, 77), (154, 108, 83), (116, 98, 94), (146, 92, 83)) if HE else ((151, 118, 99), (160, 131, 112), (146, 84, 74), (149, 104, 81), (112, 96, 94), (141, 86, 78)))); HAIR = np.array(lin((66, 49, 36) if HE else (44, 31, 23))); mix = lambda a, b, k: a + (np.asarray(b) - a) * np.asarray(k)[..., None]
STOCK = [ME + '/../her/out/flesh.jpg', os.path.expanduser('~/src/scarecrow-assets-staging/house/don/mh-system/middleage_lightskinned_male_diffuse.png')]; YY, XX = np.mgrid[0:SZ, 0:SZ] + .5
def photo(kind): # what two skins of the free base (CC0) add to a plain colour: veins, blotches, creases, nobody could paint them
    o = np.ones((SZ, SZ, 3)); g = np.linspace(0, 1, 4000)
    for k, name in enumerate(('face', 'throat', 'bag', 'handl', 'handr')):
        on = kind == k
        if not on.any() or k == 2: continue
        if k == 0: t, u = np.interp((XX - 4) * wx / 1016, X_(g), g), np.interp(YY - 4, Y_(g), g)
        else: a, b, sc, x, y = {'throat': (.202, .024, 715, 6, 742), 'handr': (.3605, .8025, 2560, 6, 6), 'handl': (.5695, .8025, 2560, 516, 6)}[name]; u, t = (XX - x) / sc + a, (YY - y) / sc + b
        for f, w in zip(STOCK, ((.55, .45) if k == 0 else (.3, .7))): im = lin(np.array(Image.open(f).convert('RGB'), float)); h_, w_ = im.shape[:2]; c = np.stack([map_coordinates(im[..., j], [t * h_ - .5, u * w_ - .5], order=1, mode='nearest') for j in range(3)], -1); o = np.where(on[..., None], o * np.clip(c / np.median(c[on & hits[kind_of[k]]], 0), .05, 2.) ** w, o)
    return o
hits, kind_of = {}, {0: 'head', 1: 'head', 3: 'limbs', 4: 'limbs'}
def paint(name):
    A, hit, f = pics[name]; hits[name] = hit; P = A[..., 3:6]; X, Y, Z = P[..., 0] * 1e3, (P[..., 1] - ye) * 1e3, (P[..., 2] - ze) * 1e3; ax = abs(X); H = A[..., 6] * 1e3; kind = np.rint(A[..., 10]); n = unit(A[..., :3]); n1, n2, n3 = cloud(P, 24, 1, 3), cloud(P, 75, 2, 3), cloud(P, 230, 4, 2); c = np.broadcast_to(SKIN, (SZ, SZ, 3)).copy(); c = mix(c, PALE, np.clip(.25 + .5 * n1, 0, 1) * .7); c = mix(c, c * [1.05, .86, .78], .7 * st(.0, .5, n2)); c = mix(c, c * [.94, .93, .84], .6 * st(.0, .5, -n2)); c *= (1 + .05 * n3)[..., None]; bump = lambda x, z, rx, rz: np.exp(-((ax - x) / rx) ** 2 - ((Z - z) / rz) ** 2); rough = .54 + .05 * n2; hgt = 8e-6 * cloud(P, 1900, 6, 1) + 9e-6 * cloud(P, 900, 7, 1) + 1.6e-5 * cloud(P, 380, 8, 2); ahead = st(20, -8, Y); own = photo(kind); lum = np.log(np.maximum(own.mean(-1), .05)); hgt += 4e-5 * np.clip(lum - blur(lum, 5), -.2, .2) * hit
    if name == 'head':
        face = (kind == 0).astype(float); rl_, re_, ear = A[..., 7], A[..., 8], np.clip(A[..., 9], 0, 1) * face; bare = face * st(1.5, 5, re_) * (1 - .85 * bump(26, 17, 24, 6)) * st(12, -4, scalp(who, P, ze)) * (1 - .6 * st(.2, .8, ear)); c *= np.clip(own, .55, 1.25) ** (.62 * bare[..., None]) * np.clip(own, .4, 1.2) ** (.4 * (kind == 1))[..., None]
        c = mix(c, RED, np.clip(face * ahead * (.50 * bump(35, -33, 16, 13) + .30 * bump(0, -34, 11, 8) + .16 * bump(0, -80, 14, 9)) * (.8 + .7 * n2), 0, .62)); c = mix(c, RED * 1.04, .46 * st(.15, .8, ear) * (.8 + .5 * n2)); c = mix(c, WARM, face * .3 * bump(0, 45, 60, 25) * (1 + n1)) # sun on the forehead
        c = mix(c, c * [.80, .70, .74], face * ahead * np.clip(.75 * bump(23, -9, 13, 7) + .55 * bump(25, 9, 15, 6), 0, .8)); c = mix(c, RED * [1, .92, .92], .42 * face * st(7, 3, re_) * ahead) # round the eyes the skin is thin
        rim = face * st(2.6, 1.4, re_) * ahead; c = mix(c, np.array(lin((158, 96, 84))), .75 * rim); rough -= .30 * rim
        L = face * st(7.7, 6.3, rl_) * ahead; line = noise(np.stack([X * .95, Z * .12], -1), 1, 9, 2); c = mix(c, LIPS * (1 + .13 * line[..., None]) * (.94 + .10 * st(1.5, 4.5, rl_))[..., None], .66 * face * st(8.2, 5.4, rl_ + .5 * n3) * ahead); c = mix(c, LIPS * [.62, .45, .45], .55 * face * st(3.0, 1.0, rl_)); rough -= .15 * L; hgt += 4.5e-5 * line * L
        # brows: short hairs that all lie one way. s along the brow from the nose outwards, t across it, millimetres
        bx, bz = np.array([(8, 14.5), (16, 17.5), (26, 19.5), (36, 18.2), (45, 13.5)] if HE else [(8, 14.2), (17, 16.4), (27, 18.6), (37, 18.4), (46, 14)]).T; t = Z - np.interp(ax, bx, bz) + .6 * n1; s = ax; fat = 1.5 * np.interp(s, [7, 12, 24, 38, 47], [1.4, 2.7, 2.6, 1.7, .5]); lean = np.interp(s, [8, 20, 45], [1.5, .55, .15]); way = lambda f, k: noise(np.stack([s * .22 * f + np.sign(X) * 40, (t - s * lean) * 1.9 * f], -1), 1, k, 2); hair = .75 * way(1, 15) + .65 * way(1.9, 16); body = st(fat, fat * .25, abs(t)) * st(6, 10, s) * st(49, 43, s) * face * st(.0, -.5, Y / 20); brow = np.clip(body * (.50 + 1.0 * hair), 0, 1); c = mix(c, HAIR * .85, .22 * body); c = mix(c, HAIR * .80, (.74 if HE else .88) * brow); hgt += 6e-5 * brow
        spots = 0 * X; q = np.random.default_rng(21) # freckles
        for k in range(120 if HE else 60): a, b = (q.normal(0, 26), q.normal(-20, 7)); z = np.exp(-(((X - a) ** 2 + (Z - b) ** 2) / q.uniform(.35, .95) ** 2)); spots = np.maximum(spots, z * q.uniform(.4, 1) * min(1, np.exp(-(abs(a) - 30) / 9)))
        c = mix(c, c * [.70, .52, .42], (.80 if HE else .38) * spots * face * ahead)
        c = mix(c, c * [.92, .97, 1.05], .35 * face * np.exp(-(cloud(P * [1, .8, 1], 34, 27, 1) / .05) ** 2) * bump(55, 25, 14, 22))
        m = scalp(who, P, ze) + (0 if HE else 10) + 4.5 * cloud(P, 160, 31, 2) + 2 * n1; grow = face * st(-1.5, 5, m) * (1 - st(.15, .5, ear)); strand = noise(np.stack([np.arctan2(X, -Y) * 60, Z * .25], -1), 1, 33, 2); c = mix(c, HAIR * (1.0 + .3 * strand[..., None]), face * (1 - st(.15, .5, ear)) * np.clip(1.2 * st(-4, 17 if HE else 8, m) + 1.1 * strand * st(-5, 3, m) * st(20, 9, m), 0, .97)); # under the hair all of it is dark
        rough += .10 * grow; down = face * st(-16, -2, m) * (1 - grow) * (1 - st(.15, .5, ear)); c = mix(c, HAIR * 1.3, .30 * down * np.clip(.4 + 1.6 * strand, 0, 1)) # the down at the edge
        if not HE: part = face * np.exp(-((X + 1.2 * n1) / 1.5) ** 2) * st(52, 60, Z + 0 * X); part = np.maximum(part, face * np.exp(-((X + 1.2 * n1) / 1.5) ** 2) * st(10, 40, Y)); c = mix(c, PALE * .92, .85 * part)
        cav = np.clip(-H / .5, 0, 1.3); c *= 1 - .55 * cav[..., None] * [.62, 1, 1.05]
        if HE: sm = face * ahead * (st(.05, .45, cloud(P, 95, 41, 3)) * bump(44, -40, 12, 14) * (X < 0) + .7 * st(-.1, .4, cloud(P, 120, 43, 2)) * bump(18, -62, 13, 7)); c = mix(c, c * [.62, .56, .50], .55 * sm); c = mix(c, np.array(lin((150, 44, 40))), .30 * face * ahead * bump(20, -57, 9, 4) * st(-.1, .5, cloud(P, 140, 45, 2)) * (X > 0)) # dust on one cheek, and something sweet and red in one corner of the mouth
        rough += .06 * grow - .07 * face * ahead * (bump(0, -30, 9, 14) + .6 * bump(0, 45, 42, 16)) + .06 * (kind == 1)
        in_ = kind == 2; deep = st(0, 20, (P[..., 1] - lipy) * 1e3 - 6); c = np.where(in_[..., None], mix(np.broadcast_to(LIPS * [.75, .5, .5], c.shape), np.array([.030, .008, .007]), deep), c); rough = np.where(in_, .35, rough)
    else:
        hand = (kind == 3) | (kind == 4); c *= np.clip(own, .45, 1.3) ** (.75 * hand[..., None]); inside = np.zeros((SZ, SZ)); kn = np.zeros((SZ, SZ))
        for s, k in (('l', 3), ('r', 4)):
            w, i, j = at('hand_' + s), at('index_01_' + s), at('pinky_01_' + s); out = unit(np.cross(i - w, j - w)); out = out if out[2] > 0 else -out; on = (kind == k) | (kind == 5) & (X * (1 if s == 'l' else -1) > 0); inside = np.where(on, st(.15, -.5, n @ out), inside)
            for q in FIST[1:]:
                for b, a in ((1, 1), (2, .9), (3, .5)): kn += on * a * np.exp(-(np.linalg.norm(P - at(f'{q}_0{b}_{s}'), axis=-1) / .0075) ** 2)
                tip = np.array(B[f'{q}_03_{s}'][1]); kn += on * .8 * np.exp(-(np.linalg.norm(P - tip, axis=-1) / .008) ** 2)
        c = mix(c, PALE * [1.02, .90, .86], .50 * inside * hand); c = mix(c, RED, np.clip(kn * .34 * (.8 + .6 * n2), 0, .5)); dirt = st(.05, .55, cloud(P, 120, 51, 3)) * (.8 if HE else .35) * hand; c = mix(c, c * [.66, .58, .50], .55 * dirt); cav = np.clip(-H / .35, 0, 1.4); c *= 1 - (.55 if HE else .45) * cav[..., None] * [.7, 1, 1.02]
        hgt += 2.2e-5 * cloud(P, 1250, 61, 1) * hand + 1.4e-5 * cloud(P * [1, 1, .4], 700, 62, 2)
        for q in FIST[1:]: # nails: paler, smoother, a dark line under the end
            for s in 'lr': a, tip = at(f'{q}_03_{s}'), np.array(B[f'{q}_03_{s}'][1]); w, i, j = at('hand_' + s), at('index_01_' + s), at('pinky_01_' + s); out = unit(np.cross(i - w, j - w)); out = out if out[2] > 0 else -out; d = unit(tip - a); o = unit(out - d * (out @ d)) if q != 'thumb' else unit(np.cross(d, np.cross(out, d)) + .9 * np.cross(d, out) * (1 if s == 'l' else -1)); r_ = P - tip; t, u_ = r_ @ d * 1e3, r_ @ np.cross(d, o) * 1e3; up = r_ @ o * 1e3; nail = hand * st(-9.5, -8.3, t) * st(1.5, .3, t) * st(4.2, 3.2, abs(u_)) * st(.6, .85, n @ o) * (np.linalg.norm(r_, axis=-1) < .013); c = mix(c, np.array(lin((172, 122, 104))), .45 * nail); rough = rough - .16 * nail; edge = hand * np.exp(-((t - 1.2) / .55) ** 2) * st(4.2, 3, abs(u_)) * st(.1, .5, n @ o) * (np.linalg.norm(r_, axis=-1) < .013); c = mix(c, np.array([.045, .030, .022]), (.65 if HE else .30) * edge)
        if HE: # knees that have been fallen on, and dust up to the socks
            leg = kind == 6; zk = B['calf_l'][0][2]; r_ = np.random.default_rng(12)
            for s in (1, -1):
                kx, ky = at('calf_l')[0] * s, v[(abs(v[:, 0] - at('calf_l')[0]) < .01) & (abs(v[:, 2] - zk) < .01)][:, 1].min(); front = leg * (X * s > 0) * st(-.1, -.6, n[..., 1]); c = mix(c, RED, .30 * front * np.exp(-((P[..., 2] - zk) / .026) ** 2) * (.8 + .5 * n2))
                for x, z, r, k in ([(-.004, .004, .0085, 1.), (.012, -.010, .0045, .8), (.002, -.022, .003, .7)] if s > 0 else [(.006, -.004, .0065, .9), (-.012, .008, .0035, .7)]): e = np.hypot(P[..., 0] - kx - x, (P[..., 2] - zk - z) * .85) / r + .30 * n3 + .22 * n2; sc = front * st(1.0, .78, e); c = mix(c, RED * [.95, .85, .80], .40 * front * st(1.55, 1., e)); c = mix(c, np.array(lin((78, 53, 40))) * (1 + .4 * n3[..., None]), .92 * k * sc); hgt += sc * (.00030 + .00012 * n3) ; rough += .12 * sc
                for a, b, z in ((-.014, .010, -.060), (-.004, .016, -.085), (-.016, -.002, -.105)): x = P[..., 0] - kx; l = z + (x - a) * .35; c = mix(c, RED * [.8, .75, .7], .45 * front * np.exp(-((P[..., 2] - zk - l) / .0007) ** 2) * (x > a) * (x < b))
            dust = leg * st(zk - .03, .06, P[..., 2]) * (.55 + .8 * n2); c = mix(c, np.array(lin((132, 104, 76))), .42 * np.clip(dust, 0, 1)); rough += .12 * np.clip(dust, 0, 1)
    xy = slopes(f, n, hgt * hit); return np.clip(c, .004, .40), np.clip(rough, .14, .85), xy, hit
def save(name, c, r, xy): Image.fromarray((srgb(c) * 255 + .5).astype('u1')).save(OUT + name + '.png'); Image.fromarray((np.clip(np.dstack([xy * .5 + .5, r]), 0, 1) * 255 + .5).astype('u1')).save(OUT + name + '_n.png')
c, r, xy, hit = paint('head'); c, r = bleed(c, hit), bleed(r, hit); say('head painted')
def block(x, y, w, hh, col, ro): c[y - 3:y + hh + 3, x - 3:x + w + 3] = col; r[y - 3:y + hh + 3, x - 3:x + w + 3] = ro; xy[y - 3:y + hh + 3, x - 3:x + w + 3] = 0
x, y, w, hh = TOOTH; g = np.clip((np.arange(hh + 6) - 3) / hh, 0, 1)[:, None, None]; block(*TOOTH, np.array([.34, .28, .19]) * (1 - g) + np.array([.36, .345, .295]) * g, .22); yy, xx = np.mgrid[0:78, 0:78] / 78.; block(*TONGUE, (np.array([.24, .060, .052]) * (.9 + .25 * noise(np.stack([xx, yy], -1), 26, 3, 2))[..., None]), .38); block(*GUM, np.array([.26, .070, .058]), .30); x, y = DARK; block(x, y, 24, 24, np.array([.050, .014, .011]), 1.)
x, y, s = EYE; e = eye_picture(s, (.105, .130, .140) if HE else (.105, .052, .022), 7 if HE else 4, .0, .40); g_ = (np.arange(s) + .5) / s * 2 - 1; w_ = 1. * (np.hypot(g_[:, None], g_[None]) > .515); e = np.where(w_[..., None] > 0, np.stack([blur(e[..., k] * w_, 9) / np.maximum(blur(w_, 9), 1e-3) for k in range(3)], -1) * [.97, 1.02, 1.07], e); e = e * [.62, .625, .62]; block(x, y, s, s, 0, .1); c[y:y + s, x:x + s] = np.clip(e, 0, .40) # his are grey, hers brown
save(who, c, r, xy); C, R_, XY, hit = paint('limbs'); C, R_ = bleed(C, hit), bleed(R_, hit); save(who + '-limbs', C, R_, XY); say('limbs painted')
# ---- mouth: closed behind, teeth, gums, tongue
C = ship['head']; b = C['tri'][(C['tag'][C['tri']] == 2).all(1)]; e = np.concatenate([b[:, [0, 1]], b[:, [1, 2]], b[:, [2, 0]]]); _, k, m = np.unique(np.sort(C['src'][e], 1), axis=0, return_index=True, return_counts=True); e = e[k[m == 1]]; e = e[C['pos'][e][..., 1].min(1) > lipy + .012]; q = C['pos'][e].mean((0, 1)) + [0, .002, 0]; X = dict(pos=[C['pos']], nor=[C['nor']], uv=[C['uv']], tri=[C['tri']], src=[C['src']], tag=[C['tag']]); o = len(C['pos'])
def more(p, nr, u, t, tag, src=None): global o; X['pos'].append(p); X['nor'].append(nr); X['uv'].append(u); X['tri'].append(t + o); X['src'].append(np.full(len(p), -1) if src is None else src); X['tag'].append(np.full(len(p), tag)); o += len(p)
dark = np.array([(DARK[0] + 12) / SZ, 1 - (DARK[1] + 12) / SZ]); p = np.concatenate([C['pos'][e].reshape(-1, 3), [q]]); more(p, np.tile([0, -1., 0], (len(p), 1)), np.tile(dark, (len(p), 1)), np.array([(2 * i + 1, 2 * i, len(p) - 1) for i in range(len(e))]), 7, np.r_[C['src'][e].ravel(), C['src'][e[0, 0]]])
for P, G, what, j in teeth(h, HE):
    x, y, w, hh = {'tooth': TOOTH, 'gum': (*GUM[:2], *GUM[2:]), 'tongue': TONGUE}[what]; g = P[:, 2]; g = (g.max() - g) / np.ptp(g); g = 1 - g if j and what == 'tooth' else g; a = (P[:, 0] - P[:, 0].min()) / np.ptp(P[:, 0]) if what != 'tongue' else (P[:, 0] - P[:, 0].min()) / np.ptp(P[:, 0]); g = g if what != 'tongue' else (P[:, 1] - P[:, 1].min()) / np.ptp(P[:, 1]); u = np.stack([(x + w * (.05 + .9 * a)) / SZ, 1 - (y + hh * (.04 + .92 * g)) / SZ], 1); t = np.concatenate([G[:, [0, 1, 2]], G[:, [0, 2, 3]]]); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; t = fewer(P, u, t, 90, who + 'tongue') if what == 'tongue' else t; more(P, normals(P, G), u, t, 8 + j)
ship['head'] = {k: np.concatenate(a) for k, a in X.items()}; say('head with its mouth', len(ship['head']['pos']), 'points', len(ship['head']['tri']), 'triangles')
pickle.dump(dict(ship=ship, eye=dict(px=EYE, sz=SZ), E=E_), open(OUT + who + '-skin.pkl', 'wb'))
