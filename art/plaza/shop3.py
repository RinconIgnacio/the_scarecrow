# What a square needs on top of the farm's workshop: its own kinds of stuff, walls of mud that lean, and its own files. Metres, x east, y up, z south
import sys, os; ME = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ME + '/../farm')
import shop2; from shop2 import *
OUT = shop2.OUT = ME + '/out/'; lin = shop2.lin
L.clear(); KINDS = ('lime', 'wood', 'paint', 'cloth', 'print', 'metal', 'clay', 'straw', 'paper', 'dark', 'earth', 'canvas', 'glow', 'rope', 'stone', 'skin'); L.update({n: i for i, n in enumerate(KINDS)}) # src/plaza.js knows them by number
BANDS = 6; L.update({f'band{i}': 16 + i for i in range(BANDS)}); L.update(tick=22, check=23, enamel=24, lack=25, ribbon=26, lace=27, serape=28); L.update(plaster=0, pine=1, hall=0, room=0, china=6, gloss=9, white=2) # lime wash with a painted foot; and names the farm's helpers use
AT.clear(); AT.update(json.load(open(OUT + 'atlas.json')) if os.path.exists(OUT + 'atlas.json') else {})
def put(name): open(OUT + name + '.bin', 'wb').write(shop2.blob); json.dump(shop2.meta, open(OUT + name + '.json', 'w')); print(name, shop2.total, 'triangles', round(time.time() - t0, 1), 's')
def write(name, s, *a, **k): # where a stuff does not look up its place in a picture, the place is left out: it would only take up room
    w = np.floor(s.C[:, 0] / 2) / 50; s.U[np.isin(s.K, [L[n] for n in ('clay', 'dark', 'earth', 'glow', 'skin')]) | (s.K == L['paper']) & (w < .35)] = 0; shop2.write(name, s, *a, **k)
def lines(lo, hi, cuts, step): # where a grid has its lines: at every cut, and between them never further apart than step
    c = sorted({lo, hi, *[v for v in cuts if lo < v < hi]}); c = [v for i, v in enumerate(c) if i == 0 or v - c[i - 1] > .004]; return np.array([a + (b - a) * k / n for a, b in zip(c, c[1:]) for n in [max(1, int(math.ceil((b - a) / step - .15)))] for k in range(n)] + [hi])
def net(P, U, lay, col, out): # rows and columns of points become a sheet. out: roughly which way it looks
    n, m = P.shape[:2]; i = np.arange(n * m).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); s = make2(P.reshape(-1, 3), np.zeros((n * m, 3)), U.reshape(-1, 2), np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]), lay, col); s = s.smooth(); g = np.nan_to_num(s.N).sum(0)
    if g @ np.asarray(out, float) < 0: s.F = s.F[:, ::-1]; s.N = -s.N
    return s
wave = lambda x, f, seed: (lambda r: sum(np.sin(x * f * k + r.uniform(0, TAU)) / k ** .8 for k in (1, 1.7, 2.9, 4.3)) / 2.2)(np.random.default_rng(seed)) # -1..1 along one line

def front(w, h, holes=(), seed=0, col=lin(0x9e9480), band=None, back=(.45, .45), r=.07, step=.5, lean=.05, wear=.34, calm=0., edge=.09, gable=None):
    """A house front of mud with lime on it: from x = 0 to w, looking to +z, its foot at z = 0. holes: (x0, x1, y0, y1, how high an arch over them, how deep). gable: how high the wall is at x, or None."""
    lay = 'lime' if band is None else f'band{band}'; k = np.random.default_rng(seed + 77); off = k.uniform(0, 1, 2); S_ = 2.6
    arcs = {i: np.concatenate([np.linspace(x0, x1, 9)]) for i, (x0, x1, y0, y1, a, d) in enumerate(holes) if a}
    X = lines(r, w - r, [v for x0, x1, *_ in holes for v in (x0, x1)] + [v for a in arcs.values() for v in a], step); Y = lines(0, h - r, [.16, .5] + [v for _, _, y0, y1, a, _ in holes for v in (y0, y1, y1 + a) if v > 0], step * 1.35)
    q = np.radians([0, 30, 60]); cx = [(0, -back[0], -1, 0), *([(0, -back[0] / 2, -1, 0)] if back[0] > 1 else [])] + [(r - r * math.cos(a), -r + r * math.sin(a), -math.cos(a), math.sin(a)) for a in q]; C = np.array(cx + [(x, 0, 0, 1) for x in X] + [(w - a, b, -c, d) for a, b, c, d in cx[::-1]]); n0 = len(cx); run = np.concatenate([[0], np.cumsum(np.hypot(np.diff(C[:, 0]), np.diff(C[:, 1])))]); run = run - run[n0] + r
    rows = [(y, 0) for y in Y] + [(h - r + r * math.sin(a), r * (1 - math.cos(a))) for a in np.radians([35, 65, 90])] + [(h - .01, r + .4)]; tall = (lambda x: h + edge * wave(x, 1.9, seed) + .5 * edge * wave(x, 6., seed + 1)) if gable is None else gable
    bulge = lambda x, y: -lean * y / 5 + (1 - .55 * calm) * (.030 * wave(x, .8, seed + 2) * np.sin(y * .7 + seed) + .016 * wave(x + y * .7, 2.3, seed + 3) + .010 * wave(y - x * .4, 4.1, seed + 4) - .035 * np.exp(-((y - .24) / .16) ** 2) * (.5 + .5 * wave(x, 2.1, seed + 5)))
    up = lambda x, y: y + (tall(np.clip(x, 0, w)) - h) * smoothstep(.45 if gable is None else .5, 1, y / h)
    Yr, In = np.array(rows).T; x = C[None, :, 0] - C[None, :, 2] * In[:, None]; z = C[None, :, 1] - C[None, :, 3] * In[:, None]; y0_ = np.repeat(Yr[:, None], len(C), 1); b = bulge(C[None, :, 0], y0_); P = np.stack([x + C[None, :, 2] * b, up(x, y0_), z + C[None, :, 3] * b], -1)
    for x0, x1, y0, y1, a, d in holes: # the corner of an opening has been rubbed round
        on = (np.abs(x - np.clip(x, x0, x1)) < 1e-6) & (y0_ > y0 - 1e-6) & (y0_ < y1 + a + 1e-6) & ((np.abs(x - x0) < 1e-6) | (np.abs(x - x1) < 1e-6) | ((np.abs(y0_ - y1 - a) < 1e-6) & (a == 0)) | (np.abs(y0_ - y0) < 1e-6)) & (y0_ > 1e-6 if y0 <= 0 else True); P[..., 2] -= .004 * on
    U = np.stack(np.broadcast_arrays(run[None] / S_ + off[0] + 2, off[1] + Yr[:, None] / S_), -1); U[..., 1] += In[:, None] / S_; s = net(P, U, lay, col, (0, 0, 1)); m = len(C); keep = np.ones(len(s.F), bool); cxm = (C[s.F % m, 0]).mean(1); cym = Yr[s.F // m].mean(1)
    for x0, x1, y0, y1, a, d in holes: keep &= ~((cxm > x0) & (cxm < x1) & (cym > y0) & (cym < y1 + a) & (C[s.F % m, 1].mean(1) > -.001))
    s.F = s.F[keep]; o = [s]
    def w_(x, y): # where lime comes off a wall of mud: at its foot, under the roof, at corners and openings, and in a few big places. Between them it holds
        P_ = np.stack([x + seed * 7, y * 1.25, 0 * x], 1); hole = lambda x0, x1, y0, y1, a, k: k * np.exp(-np.hypot(np.maximum(np.maximum(x0 - x, x - x1), 0), np.maximum(np.maximum(y0 - y, y - y1 - a), 0)) / .15)
        k = wear + .46 * np.exp(-y / .32) * (1 + .5 * wave(x, 1.3, seed + 6)) + .30 * np.exp(-np.maximum(tall(np.clip(x, 0, w)) - y, 0) / .30) * (1 + .8 * wave(x, 1.1, seed + 7)) + .18 * np.exp(-np.minimum(np.abs(x), np.abs(w - x)) / .14) + (.74 - .44 * calm) * smoothstep(.42, 1.05, wob(P_, .62, 1., seed)) - .06 * calm
        for x0, x1, y0, y1, a, d in holes: k = k + hole(x0, x1, y0, y1, a, .12) + (.20 * smoothstep(1.0, .1, y0 - y) * smoothstep(.12, 0, np.maximum(x0 - x, x - x1)) * (y < y0) if y0 > .3 else 0)
        return k
    for i, (x0, x1, y0, y1, a, d) in enumerate(holes): # how thick the wall is
        col_ = [y for y in Y if y0 - 1e-6 <= y <= y1 + 1e-6]; L_ = [(x0, y) for y in col_]; R_ = [(x1, y) for y in col_[::-1]]
        if a: top = [(v, y1 + a * math.sqrt(max(0, 1 - ((v - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2))) for v in arcs[i][1:-1]]
        else: top = [(v, y1) for v in X if x0 + 1e-6 < v < x1 - 1e-6]
        loop = L_ + top + R_; closed = y0 > .02; loop = loop + ([(v, y0) for v in X[::-1] if x0 + 1e-6 < v < x1 - 1e-6] + [loop[0]] if closed else []); Q = np.array(loop); mid = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); inn = np.stack([np.where(np.abs(Q[:, 0] - x0) < 1e-6, 1, np.where(np.abs(Q[:, 0] - x1) < 1e-6, -1, 0)), np.where((np.abs(Q[:, 1] - y0) < 1e-6) & closed, 1, np.where(Q[:, 1] > y1 - 1e-6, -1, 0))], 1).astype(float)
        if a: v = mid + [0, (y1 - y0) / 2] - Q; v /= np.linalg.norm(v, axis=1, keepdims=True); inn = np.where((Q[:, 1] > y1 - 1e-6)[:, None], v, inn)
        be = bulge(Q[:, 0], Q[:, 1]); g = [np.stack([Q[:, 0] + inn[:, 0] * e, up(Q[:, 0], Q[:, 1]) + inn[:, 1] * e, be - z_], 1) for e, z_ in ((0, .004), (.012, .012), (.024, .045), (.028, d))]; ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); G = np.array(g); V = np.array([0, .02, .05, d]); j = net(G, np.stack([np.repeat(ln[None] / S_ + .3, 4, 0), np.repeat(V[:, None] / S_ + 2.2, len(Q), 1)], -1), 'lime', col, (0, 0, 0)); c = np.array([*mid, -.1]); f = j.F; n = np.cross(j.P[f[:, 1]] - j.P[f[:, 0]], j.P[f[:, 2]] - j.P[f[:, 0]]); wrong = ((c - j.P[f].mean(1)) * n).sum(1) < 0
        if wrong.mean() > .5: j.F = j.F[:, ::-1]; j.N = -j.N
        j.N[:len(Q)] = (0, 0, 1)
        o.append(j)
        if a: # over the arch the wall goes on
            t = np.array([(x0, y1), *top, (x1, y1)]); hi = np.stack([t[:, 0], np.full(len(t), y1 + a)], 1); G = np.array([np.stack([t[:, 0], up(t[:, 0], t[:, 1]), bulge(t[:, 0], t[:, 1]) - .004], 1), np.stack([hi[:, 0], up(hi[:, 0], hi[:, 1]), bulge(hi[:, 0], hi[:, 1])], 1)]); uu = lambda A: np.stack([(A[:, 0]) / S_ + off[0] + 2, off[1] + A[:, 1] / S_], 1); o.append(net(G, np.array([uu(t), uu(hi)]), lay, col, (0, 0, 1)))
    s = add(o); s = worn(s, np.clip(w_(s.P[:, 0], s.P[:, 1]), .02, .98)); s.at_ = bulge; return s

def face_(p, q, w, d, look, lay, col, b=.004, cut=(0, 0)): # a board of which only the front is ever seen: from p to q, w wide, d deep, looking to look
    s = sweep([(w / 2, -d), (w / 2, -b), (w / 2 - b, 0), (-w / 2 + b, 0), (-w / 2, -b), (-w / 2, -d)], p, q, look, 'wood', col, 1, 1., (0, 0), cut, False); s = grain(s); s.K[:] = L[lay]; return s
def studs(pts, r=.016, h=.012, col=0xffffff, n=4): # hand-made nail heads that look to +z
    a = np.arange(n) / n * TAU + .4; P = np.array([(math.cos(g) * r, math.sin(g) * r, 0) for g in a] + [(0, 0, h)]); N = np.concatenate([P[:n] * .9 / r + [0, 0, .45], [[0, 0, 1.]]]); N /= np.linalg.norm(N, axis=1, keepdims=True); s = face(make2(P, N, P[:, :2] + .5, [(i, (i + 1) % n, n) for i in range(n)], 'metal', hexc(col) if isinstance(col, int) else col)); return add([s.at(*p) for p in pts])
def rock(w, h, d, seed=0, n=7, m=3): # a stone that has been kicked about, half in the ground
    r = np.random.default_rng(int(abs(seed) * 97) + 5); t = np.linspace(0, TAU, n + 1); j = r.uniform(.82, 1.12, (m + 2, n)); j = np.concatenate([j, j[:, :1]], 1); P = np.array([[(math.cos(a) * math.sin(f) * w / 2 * j[i, k], math.cos(f) * h / 2 * (.9 + .1 * j[i, k]), math.sin(a) * math.sin(f) * d / 2 * j[i, k]) for k, a in enumerate(t)] for i, f in enumerate(np.linspace(.05, 2.2, m + 1))]); U = np.stack([np.broadcast_to(t * w / 2, P.shape[:2]), np.repeat(np.linspace(0, h, m + 1)[:, None], n + 1, 1)], -1); return net(P, U, 'stone', ONE, (0, 1, 0))
