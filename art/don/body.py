"""His skin as he sits: head, neck and throat, and two hands, finer than the game will have them. python body.py -> out/skin.npz: for head and hands F, FU (corner places in MakeHuman's picture), S (from the corners of the base), P (where a point is, seated), R (where it was, upright), and what he looks like when he blinks, is afraid, speaks (moves of the coarse points)."""
import time
from flesh import *
from sit import sit, bend
from scipy.sparse import save_npz
from kitpaint import noise as cloud
t0 = time.time(); say = lambda *a: print(*a, round(time.time() - t0, 1), flush=True)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def line(pts, n=60):
    """Through a few points, smooth."""
    P = np.array(pts, float); Q = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]]); u = np.linspace(0, len(P) - 1 - 1e-9, n); i = u.astype(int); f = (u - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
def ridge(P, L, w, a, ends=.18):
    """A soft cord of width w and height a along the line L (points in space): how far a point of the skin moves out."""
    L = np.asarray(L); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; u = s / s[-1]; d, i = cKDTree(L).query(P, distance_upper_bound=w * 4); o = np.zeros(len(P)); m = np.isfinite(d); k = i[m]; fade = np.clip(u[k] / ends, 0, 1) * np.clip((1 - u[k]) / ends, 0, 1); fade = fade * fade * (3 - 2 * fade); aa = a[0] + (a[1] - a[0]) * u[k] if isinstance(a, tuple) else a; o[m] = aa * fade * np.exp(-(d[m] / w) ** 2); return o
def weights(h, S): n = S.shape[1]; return {k: S @ np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), n) for k, l in h['w'].items()}
def seated(h, P, W): return bend(dict(h, v=h['rest'], bone=h['rests']), h['T'], 1., P, W)[0] + h['s']
on_head = lambda Z: (Z[:, 2] > 1.40) & (abs(Z[:, 0]) < .13) | (Z[:, 2] > 1.30) & (abs(Z[:, 0]) < .062) & (Z[:, 1] < 0) # down to where the pyjama is buttoned
MOVES = {'blink': {U + 'eye-+-closure': 1, U + 'eye-+-slit': -.10}, 'fear': {U + 'eye-+-opened-up': .50, U + 'eyebrows-+-inner-up': .80, U + 'mouth-open': .05, U + 'mouth-retraction': .38, U + 'mouth-depression-retraction': .26, U + 'nose-+-dilatation': .4, U + 'neck-platysma': .3}, 'talk': {U + 'mouth-open': .20, U + 'mouth-parling': .40, U + 'mouth-depression': .12}}
def wide(h, base):
    """His upper lids roll up over the ball by a third of a radian: he looks up, or stares."""
    o = np.zeros_like(base)
    for s in 'lr': d = base - mid(dict(h, v=base), f'helper-{s}-eye'); ph, l = np.arctan2(d[:, 2], -d[:, 1]), np.hypot(d[:, 1], d[:, 2]); a = ph + .34 * st(-.32, -.14, ph) * st(1.15, .15, ph) * st(.0175, .0080, abs(d[:, 0])) * st(.029, .022, np.linalg.norm(d, axis=1)); o[:, 1] += -l * np.cos(a) - d[:, 1]; o[:, 2] += l * np.sin(a) - d[:, 2]
    return o
def neck(P, N, used, A):
    """What sixty more years do to a neck: skin that hangs from the chin to the throat in two sheets, cords, hollows above the collarbones, creases at the back. -> how far every point moves out"""
    U_ = np.nonzero(used)[0]; tree = cKDTree(P[U_]); on = lambda *q: line(P[U_][tree.query(line(np.array(q) * 1e-3))[1]], 90); o = np.zeros(len(P)); mir = lambda q, s: [(x * s, y, z) for x, y, z in q]
    low = st(.99, .955, P[:, 2]); o += ridge(P, on((0, -72, 930), (0, -45, 922), (0, -12, 908), (0, 12, 885), (0, 20, 862)), .019, .0085) * low; r = np.random.default_rng(3)
    for s in (1, -1):
        k = 1 if s > 0 else .8; q = lambda *a: on(*mir(a, s))
        o += ridge(P, q((11, -84, 932), (9, -55, 924), (8, -25, 914), (10, 5, 892), (15, 18, 868), (24, 22, 850)), .0042, .0068 * k) * low # the two sheets
        o -= ridge(P, q((17, -70, 930), (19, -40, 922), (21, -8, 905), (25, 12, 880)), .0055, .0030) * low
        o += ridge(P, q((66, 30, 985), (55, 32, 950), (38, 30, 910), (20, 26, 868), (11, 24, 850)), .0075, (.0020, .0060)); o -= ridge(P, q((50, 14, 950), (38, 10, 925), (30, 14, 890)), .010, .0035) # the cords from behind the ears
        o -= ridge(P, q((44, 45, 885), (62, 48, 872), (85, 50, 866)), .022, .0050); o += ridge(P, q((16, 24, 848), (45, 26, 846), (80, 36, 850), (118, 48, 852)), .0065, .0055) # the collarbone and the hole above it
        o += ridge(P, q((17, 72, 985), (17, 84, 955), (19, 98, 925), (24, 118, 895)), .0110, .0026) # at the back
        for i, (a, z) in enumerate(((0, 940), (6, 926), (3, 912), (-4, 953))): o -= ridge(P, q((58, 20 + a, z + 10), (40, 6 + a, z), (22, -10 + a, z - 6)), .0011, .0009, .3); 
    o -= ridge(P, on((0, 78, 985), (0, 90, 955), (0, 104, 925)), .0085, .0016); o -= ridge(P, on((0, -60, 926), (0, -30, 916), (0, 2, 900)), .0040, .0030) * low; o += ridge(P, on((0, 6, 898), (0, 12, 888), (0, 16, 878)), .0075, .0050, .35)
    for z, a in ((968, 1.2), (955, 1.5), (941, 1.4), (927, .9)): o -= ridge(P, on((-46, 66 + (968 - z) * .55, z + 3), (-20, 80 + (968 - z) * .6, z), (4, 82 + (968 - z) * .6, z - 2), (28, 78 + (968 - z) * .6, z + 1), (48, 64 + (968 - z) * .55, z + 4)), .0016, .0006 * a, .25)
    for _ in range(14): o = .4 * o + .6 * (A @ o)
    crepe = cloud(P * [1.4, .6, 1.4], 420, 5, 2); return o + crepe * .00030 * st(.965, .94, P[:, 2]) * st(.05, .0, P[:, 1]) * st(-.075, -.045, P[:, 1])
FING = ('index', 'middle', 'ring', 'pinky')
def hand(h, s, P, N, A, used):
    """An old hand, upright and flat as the base has it: bones under thin skin, cords to the knuckles, veins, creases over the joints. h upright, s 'l' or 'r'. -> how far every point moves out"""
    B = h['rests'] if 'rests' in h else h['bone']; J = {f'{f}{i}': B[f'{f}_0{i}_{s}'][0] for f in FING + ('thumb',) for i in (1, 2, 3)}; T_ = {f: B[f'{f}_03_{s}'][1] for f in FING + ('thumb',)}; w = B[f'hand_{s}'][0]; ax = unit(J['middle1'] - w); side = J['index1'] - J['pinky1']; side = unit(side - ax * (side @ ax)); back = np.cross(ax, side) * (1 if s == 'l' else -1); back = back if back[2] > 0 or abs(back[2]) < .3 and back[0] * (1 if s == 'l' else -1) > 0 else -back
    U_ = np.nonzero(used & (N @ back > .25))[0]; tree = cKDTree(P[U_] - back * ((P[U_] - w) @ back)[:, None]); flat = lambda q: q - back * ((q - w) @ back)[..., None]; on = lambda *q: line(P[U_][tree.query(flat(line(np.array(q))))[1]], 90); o = np.zeros(len(P)); r = np.random.default_rng(11 if s == 'l' else 12); face = st(-.1, .35, N @ back)
    K = {f: J[f + '1'] for f in FING}; at = lambda f, g, t, k=0.: (K[f] * (1 - t) + (w + side * (.010 - .0065 * FING.index(f)) * (1 if True else 1)) * t) + side * k
    for f in FING: o += ridge(P, on(at(f, 0, -.05), at(f, 0, .30), at(f, 0, .62), at(f, 0, .97)), .0027, (.0021, .0010), .12) * face; o += .0024 * np.exp(-(np.linalg.norm(P - K[f] - back * .008, axis=1) / .0085) ** 2)
    for f, g in zip(FING[:-1], FING[1:]): o -= ridge(P, on(at(f, 0, .06) * .5 + at(g, 0, .06) * .5, at(f, 0, .35) * .5 + at(g, 0, .35) * .5, at(f, 0, .75) * .5 + at(g, 0, .75) * .5), .0060, .0026, .2) * face
    mid = lambda f, g, t, k=0.: at(f, 0, t) * .5 + at(g, 0, t) * .5 + side * k # veins: up between the knuckles, two and two together, over the cords, to the wrist
    veins = [((mid('ring', 'pinky', -.02), .8), (mid('ring', 'pinky', .28, .002), 1), (mid('middle', 'ring', .55, -.004), 1), (mid('middle', 'ring', .85, .0), 1), (w + side * .004 - ax * .02, 1)), ((mid('middle', 'ring', -.02), .8), (mid('middle', 'ring', .22, .003), 1), (mid('middle', 'ring', .55, -.004), .9)), ((mid('index', 'middle', -.02), .8), (mid('index', 'middle', .30, -.002), 1), (mid('index', 'middle', .60, .005), 1), (mid('index', 'middle', .95, .009), 1), (w + side * .016 - ax * .03, 1)),
             ((at('pinky', 0, .05, -.006), .7), (at('pinky', 0, .35, -.007), 1), (at('pinky', 0, .75, -.006), 1), (w - side * .016 - ax * .02, 1)), ((mid('index', 'middle', .60, .005), .8), (at('middle', 0, .75, .002), .9), (mid('middle', 'ring', .85, .0), .8)), ((at('index', 0, .10, .010), .7), (at('index', 0, .4, .012), 1), (mid('index', 'middle', .78, .010), .9)), ((mid('ring', 'pinky', .28, .002), .7), (at('ring', 0, .5, -.006), .8), (at('pinky', 0, .75, -.004), .7))]
    v = np.zeros(len(P))
    for l in veins: L = line(np.array([q + side * r.normal(0, .0012) for q, _ in l])); v = np.maximum(v, ridge(P, on(*[q + side * r.normal(0, .0012) for q, _ in l]), .0019, .0019, .10))
    o += v * face; o += .0032 * np.exp(-(np.linalg.norm(P - (w - side * .021 + back * .012 - ax * .010), axis=1) / .0095) ** 2) # the head of the ulna
    for f in FING + ('thumb',):
        for i in (2, 3): c = J[f'{f}{i}']; d = unit((J[f'{f}3'] if i == 2 else T_[f]) - c); q = P - c; t = q @ d; rad = np.linalg.norm(q - t[:, None] * d, axis=1); near_ = rad < .016; o += near_ * (.0016 if i == 2 else .0009) * np.exp(-(t / .0062) ** 2); L = np.linalg.norm((J[f'{f}3'] if i == 2 else T_[f]) - c); o -= near_ * .0013 * np.exp(-((t - L * .5) / (L * .30)) ** 2)
        for i in (2, 3):
            c = J[f'{f}{i}']; d = unit((J[f'{f}3'] if i == 2 else T_[f]) - c); q = P - c; t = q @ d; rad = np.linalg.norm(q - t[:, None] * d, axis=1); wob = .0020 * cloud(P, 170, 3, 2)
            for e in ((-.0050, -.0024, .0002, .0030, .0056) if i == 2 else (-.0020, .0006, .0030)): o -= .00048 * (.55 + .9 * cloud(P, 190, 17, 1)) * np.exp(-((t - e * (1 + .25 * np.sin(e * 9e3 + len(f))) - wob) / .00055) ** 2) * (rad < .014) * st(-.2, .5, N @ (back if f != 'thumb' else unit(back + side * .6)))
    for _ in range(4): o = .5 * o + .5 * (A @ o)
    return o + face * .00016 * cloud(P * [1, 1, 1], 600, 9, 2), v * face
if __name__ == '__main__':
    h = man(); base = h['v'].copy(); moves = {k: man(m)['v'] - base for k, m in MOVES.items()}; moves['wide'] = wide(h, base); say('moves', {k: float(abs(m).max().round(4)) for k, m in moves.items()}); h = man(); q = head(h, 3); say('head'); F, FU = quads(h, 'body'); Z = base[F].mean(1); on = on_head(Z); FH, FUH = F[on], FU[on]
    out = dict(); fu, S2 = FUH, None; n = len(h['uv'])
    for _ in range(3): M, fu = finer(fu, n if S2 is None else S2.shape[0], smooth=False); S2 = M if S2 is None else M @ S2
    out |= dict(hF=q['F'], hU=(S2 @ np.array(h['uv'])), hFU=fu, hF0=FH, hFU0=FUH); sit(h); W = weights(h, q['S']); R = q['P'] + q['N'] * q['d'][:, None]; P = seated(h, R, W); g = (st(1.488, 1.468, R[:, 2]) * st(1.335, 1.355, R[:, 2]) * st(.004, -.012, R[:, 1]) * st(.075, .055, abs(R[:, 0])))[:, None]; [P.__iadd__(g * .7 * (q['links'] @ P - P)) for _ in range(60)] # where the neck bends the skin of the base folds like a hose: smooth first, his own folds after
    N = normals(P, q['F']); used = np.zeros(len(P), bool); used[q['F'].ravel()] = True; P = P + N * neck(P, N, used, q['links'])[:, None]; N = normals(P, q['F']); out |= dict(hR=R, hP=P, hN=N, hd=q['d']); save_npz(OUT + 'head_S.npz', q['S']); say('seated')
    ho = np.zeros(len(base))
    for k, l in h['w'].items():
        if k.startswith(('hand_', 'thumb', 'index', 'middle', 'ring', 'pinky')):
            for i, x in l.items(): ho[i] += x
    b = h['rests']
    for s in 'lr':
        w, e = b[f'hand_{s}'][0], b[f'lowerarm_{s}'][0]; ax = unit(w - e); g = (Z @ [1, 0, 0]) * (1 if s == 'l' else -1) > .2; g &= ((Z - w) @ ax > -.045) & (np.linalg.norm(Z - w, axis=1) < .26) & (Z[:, 2] > .90); f, fu = F[g], FU[g]; S, S2 = None, None
        for _ in range(3): M, f = finer(f, len(base) if S is None else S.shape[0]); S = M if S is None else M @ S; M, fu = finer(fu, n if S2 is None else S2.shape[0], smooth=False); S2 = M if S2 is None else M @ S2
        R = S @ base; used = np.zeros(len(R), bool); used[f.ravel()] = True; N = normals(R, f); A = links(f, len(R)); d, v = hand(h, s, R, N, A, used); R = R + N * d[:, None]; P = seated(h, R, weights(h, S)); out |= {s + 'F': f, s + 'FU': fu, s + 'U': S2 @ np.array(h['uv']), s + 'F0': F[g], s + 'FU0': FU[g], s + 'P': P, s + 'R': R, s + 'N': normals(P, f), s + 'v': v}; save_npz(OUT + f'hand_{s}_S.npz', S); np.savez(OUT + f'look_{s}.npz', v=P, F=f); say('hand', s, f.shape, P[used].min(0).round(3), P[used].max(0).round(3))
    np.savez(OUT + 'skin.npz', **out, **{'m_' + k: m for k, m in moves.items()}); np.savez(OUT + 'look.npz', v=P, F=q['F']); say('out', P.shape)
