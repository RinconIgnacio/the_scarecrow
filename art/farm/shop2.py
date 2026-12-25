# What this house needs on top of the workshop of the props lane: long things with a profile, walls with holes, boards that do not line up. Metres, x east, y up, z south
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props')
from things import *
import time
t0 = time.time(); PI = math.pi; OUT = HERE_ + '/out/'; R = np.random.default_rng(12); ONE = np.ones(3)
for i, n in enumerate(('white', 'wood', 'hall', 'room', 'plaster', 'cloth', 'print', 'china', 'metal', 'gloss', 'roof', 'pine', 'drape', 'hallback', 'roomback', 'bare')): L[n] = i # the shader in src/farm.js knows them by number: paint on wood, wood, the two wallpapers, plaster, cloth, what is on the sheet, glaze, metal, bakelite, shingles, floorboards, cloth with its folds in a picture, the backs of the wallpapers, the wall where one has come off
AT, FOLD = json.load(open(OUT + 'atlas.json')), json.load(open(OUT + 'fold.json')); lin = lambda h: np.where(hexc(h) < .04, hexc(h) / 12.92, ((hexc(h) + .055) / 1.055) ** 2.4)
def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def soft_noise(P, f, seed): return wob(P, f, 1., seed) # about -1..1
def worn(s, w): s.C[:, 0] = s.C[:, 0] % 2 + 2 * np.round(np.clip(w, 0, 1) * 50); return s # how worn it is travels in the red of the tint. The last thing done to a piece
def dim(s, k): w = np.floor(s.C[:, 0] / 2) * 2; s.C[:, 0] -= w; s.C = np.clip(s.C * np.asarray(k).reshape(-1, 1 if np.ndim(k) < 2 else 3), 0, 1.59); s.C[:, 0] += w; return s
def warp(s, f, e=1e-3): # moves the points and turns the normals with them
    o = s.copy(); N = s.N; r = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); a = np.cross(N, r); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); b = np.cross(N, a); o.P = f(s.P); n = np.cross(f(s.P + a * e) - o.P, f(s.P + b * e) - o.P); o.N = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return o
def rough(s, k=.0012, f=5, seed=None): sd = int(R.integers(1e6)) if seed is None else seed; return warp(s, lambda P: P + np.stack([wob(P, f, k, sd + i) for i in range(3)], 1)) # nothing in an old house is quite straight
def rect(w, h, b=.003): a, c = w / 2, h / 2; b = min(b, a * .45, c * .45); return [(a - b, -c), (a, -c + b), (a, c - b), (a - b, c), (-a + b, c), (-a, c - b), (-a, -c + b), (-a + b, -c)]
def sweep(prof, p, q, up=(0, 1, 0), lay='white', col=ONE, n=1, uv=1., caps=(1, 1), mitre=(0, 0), closed=True, soft_=.013, u0=None, v0=None):
    """A profile drawn from p to q. Its points are (to the side, up); the side is the way to go, crossed with up. Short edges are taken for rounded ones and shaded so. mitre: how much further each end goes for every metre to the side."""
    p, q, up = (np.array(v, float) for v in (p, q, up)); ln = np.linalg.norm(q - p); d = (q - p) / ln; up = up - d * (up @ d); up /= np.linalg.norm(up); side = np.cross(d, up); pr = np.array(prof, float)
    if closed and np.sum(pr[:, 0] * np.roll(pr[:, 1], -1) - np.roll(pr[:, 0], -1) * pr[:, 1]) < 0: pr = pr[::-1]
    E = np.roll(pr, -1, 0) - pr if closed else pr[1:] - pr[:-1]; l = np.linalg.norm(E, axis=1); nn = np.stack([E[:, 1], -E[:, 0]], 1) / l[:, None]; m = len(E); small = l < soft_; small = small & (not small.all()); cum = np.concatenate([[0], np.cumsum(l)]); at = lambda i: nn[i % m] if closed or 0 <= i < m else None; NA, NB = nn.copy(), nn.copy()
    for i in range(m):
        if small[i]:
            for j, T in ((i - 1, NA), (i + 1, NB)): o = at(j); T[i] = nn[i] if o is None else o if not small[j % m] else (o + nn[i]) / max(1e-6, np.linalg.norm(o + nn[i]))
    ts = np.linspace(0, 1, n + 1) if np.isscalar(n) else np.asarray(n); k = len(ts); a = np.stack([pr, np.roll(pr, -1, 0)], 1).reshape(-1, 2) if closed else np.stack([pr[:-1], pr[1:]], 1).reshape(-1, 2); Nn = np.stack([NA, NB], 1).reshape(-1, 2); vv = np.stack([cum[:-1], cum[1:]], 1).reshape(-1)
    s = ln * ts[:, None] + a[None, :, 0] * (mitre[0] * (1 - ts[:, None]) + mitre[1] * ts[:, None]); P = p + d * s[..., None] + side * a[None, :, :1] + up * a[None, :, 1:]; N = np.broadcast_to(side * Nn[:, :1] + up * Nn[:, 1:], P.shape); u0 = R.uniform() if u0 is None else u0; v0 = R.uniform() if v0 is None else v0; U = np.stack([(s - s.min()) * uv + u0, np.broadcast_to(vv * uv, s.shape) + v0], -1); w = a.shape[0]
    F = [t for i in range(k - 1) for j in range(m) for b in [i * w + j * 2] for t in ((b, b + 1, b + w + 1), (b, b + w + 1, b + w))]; o = [face(make2(P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), F, lay, col))]
    if any(caps) and closed:
        from mathutils.geometry import tessellate_polygon
        tri = tessellate_polygon([[Vector((*v, 0)) for v in pr]])
        for end, on in ((0, caps[0]), (1, caps[1])):
            if on: s_ = ln * end + pr[:, 0] * mitre[end]; o.append(face(make2(p + d * s_[:, None] + side * pr[:, :1] + up * pr[:, 1:], np.tile(d * (end * 2 - 1), (len(pr), 1)), (pr - pr.min(0)) * uv + [u0, v0], [tuple(t) for t in tri], lay, col)))
    return add(o)
def make2(P, N, U, F, lay, col): s = make(P, N, U, F, lay, 0xffffff); s.C[:] = np.asarray(col, float); return s
GRAIN = [(.015, .235), (.265, .485), (.52, .735), (.765, .98)] # where on the sheet of wood (k-gate) one piece can lie without a joint
def grain(s, k=1.): # lays each piece of wood on one plank of the picture
    v = s.U[:, 1] * k; w = v.max() - v.min(); fits = [g for g in GRAIN if g[1] - g[0] > w]; g = fits[int(R.integers(len(fits)))] if fits else (.02, .98); sc = min(1, (g[1] - g[0]) / max(w, 1e-6)); s.U[:, 1] = (v - v.min()) * sc + g[0] + R.uniform() * (g[1] - g[0] - w * sc); s.U[:, 0] += R.uniform() - np.floor(s.U[:, 0].min()); return s
def stick(p, q, w, t, up=(0, 1, 0), lay='wood', col=ONE, b=.003, n=1, caps=(1, 1), uv=1.): s = sweep(rect(w, t, b), p, q, up, lay, col, n, uv, caps); return grain(s) if lay == 'wood' else s
def wall(axis, at, to, a, y, holes=(), lay='hall', step=.5, col=ONE, size=.53, near=(.0, .05, .16, .36), ref=0.): # a papered sheet in the plane x or z = at, which looks to the side 'to'
    def lines(lo, hi, cuts): c = {lo, hi}; [c.add(lo + k) for k in near]; [c.add(hi - k) for k in near]; [c.update((v, v - .05, v + .05, v - .17, v + .17)) for v in cuts]; g = np.linspace(lo, hi, max(2, int(round((hi - lo) / step)) + 1)); c = sorted(v for v in c if lo - 1e-6 <= v <= hi + 1e-6); c += [v for v in g if min(abs(v - w) for w in c) > step * .34]; c = sorted(c); return [v for i, v in enumerate(c) if i == 0 or v - c[i - 1] > 1e-4]
    A = lines(*a, [v for h in holes for v in h[:2]]); Y = lines(*y, [v for h in holes for v in h[2:]]); P = []; U = []; F = []
    for i in range(len(A) - 1):
        for j in range(len(Y) - 1):
            c, e = (A[i] + A[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2
            if any(h[0] < c < h[1] and h[2] < e < h[3] for h in holes): continue
            k = len(P)
            for u, v in ((A[i], Y[j]), (A[i + 1], Y[j]), (A[i + 1], Y[j + 1]), (A[i], Y[j + 1])): P.append((at, v, u) if axis == 'x' else (u, v, at)); U.append(((u - ref) / size + 20, (HIGH - v) / size))
            F += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    P = np.array(P); n = np.zeros_like(P); n[:, 0 if axis == 'x' else 2] = to; U = np.array(U); U[:, 0] -= np.floor(U[:, 0].min()); return face(make2(P, n, U, F, lay, col))
HIGH = 2.55
def boards(x0, x1, z0, z1, along, wide, t=.012, lay='pine', col=lin(0x6a5038), size=1.25, rows=13, seg=.55, long=(1.5, 3.4), gap=.0022, y=0., under=True): # a floor, board by board. along: 'x' or 'z'
    o = []; a0, a1, b0, b1 = (x0, x1, z0, z1) if along == 'x' else (z0, z1, x0, x1); n = int(round((b1 - b0) / wide)); wide = (b1 - b0) / n; last = -1; pt = lambda a, h, b: (a, h, b) if along == 'x' else (b, h, a)
    for i in range(n):
        b = b0 + (i + .5) * wide; a = a0 - R.uniform(0, long[0]) * .8; w = wide - gap
        while a < a1 - .02:
            e = a + R.uniform(*long); e = a1 if a1 - e < .5 else e; p, q = max(a, a0), min(e, a1) - .0012; h = y - abs(R.normal(0, .0007)); row = int(R.integers(rows)); row = row if row != last else (row + 5) % rows; last = row
            s = sweep([(w / 2, -.0026), (w / 2 - .0022, 0), (-w / 2 + .0022, 0), (-w / 2, -.0026)], pt(p, h, b), pt(q, h, b), (0, 1, 0), lay, col * R.uniform(.82, 1.10), max(1, int(math.ceil((q - p) / seg))), 1, (0, 0), (0, 0), False); s.U[:, 1] = (row + .5 + (s.P[:, 2 if along == 'x' else 0] - b) / wide * .90) / rows; s.U[:, 0] = (s.P[:, 0 if along == 'x' else 2] - p) / size + R.uniform(); o.append(s); a = e
    if under: u = grid(lambda u, v: np.array([x0 + (x1 - x0) * u, y - t, z0 + (z1 - z0) * v]), 1, 1, 'gloss', 0x000000); u.F = u.F[:, ::-1]; u = u.smooth(); u.C[:] = .004; o.append(u)
    return add(o)
def spot(name, w, h, col=1., n=1, pad=1.5, part=(0, 0, 1, 1)): # a printed thing of w x h metres that looks to +z
    X, Y, W, H_ = AT[name]; u0, v0, u1, v1 = X + pad + part[0] * W, Y + pad + part[1] * H_, X - pad + part[2] * W, Y - pad + part[3] * H_; s = grid(lambda u, v: np.array([(u - .5) * w, (.5 - v) * h, 0]), n, n, 'print', 0xffffff); s.U = np.stack([(u0 + (s.P[:, 0] / w + .5) * (u1 - u0)) / 1024, (v0 + (.5 - s.P[:, 1] / h) * (v1 - v0)) / 1024], 1); s.N[:] = (0, 0, 1); s.C[:] = col; return face(s)
def printed(s, name, u, v, pad=1.5): X, Y, W, H_ = AT[name]; s.K[:] = L['print']; s.U = np.stack([(X + pad + np.clip(u, 0, 1) * (W - 2 * pad)) / 1024, (Y + pad + np.clip(v, 0, 1) * (H_ - 2 * pad)) / 1024], 1); return s
def frame(w, h, prof, lay='wood', col=ONE, uv=1.): # four sides with mitred corners round an opening of w x h, looking to +z. prof: (away from the opening, towards you)
    o = []; c = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    for i in range(4): p, q = c[i], c[(i + 1) % 4]; s = sweep([(a, b) for a, b in prof], (*p, 0), (*q, 0), (0, 0, 1), lay, col * R.uniform(.92, 1.06), 1, uv, (0, 0), (-1, 1)); o.append(grain(s) if lay == 'wood' else s)
    return add(o)
def cloth_from(name, col): # what art/farm/drape.py let fall. worn says how far the picture of its folds is to be believed there
    d = np.load(OUT + name + '.npz'); x, y, w, h, ry = FOLD[name]; return worn(make2(d['P'], d['N'], (np.clip(d['U'], .003, .997) * [w, h] + [x, y]) / 1024, d['F'], 'drape', col), d['W']).at(ry=ry)

# ---- darker where things meet, and out into the file
D = np.random.default_rng(4).normal(size=(30, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
def shade_(s, near, reach):
    a = add(near); bv = BVHTree.FromPolygons(a.P.tolist(), a.F.tolist()); keys = np.concatenate([np.round(s.P / .002), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx))
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; q = Vector(p + m * .0025); d = D + m * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0
        for v in d:
            h = bv.ray_cast(q, Vector(v), reach)[3]
            if h is not None: hit += 1 - (h / reach) ** .8
        out[n] = hit / len(D)
    return (1 - np.clip(out * 1.25, 0, .95))[inv.reshape(-1)]
UV = 16; meta = {}; blob = bytearray(); total = 0
def write(name, s, reach=.35, near=None, ao=None):
    global total
    a, b, c = (s.P[s.F[:, i]] for i in range(3)); s.F = s.F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-10]
    if s.U.max() > UV or s.U.min() < 0: print('   uv out of reach', name, s.U.min(0), s.U.max(0)); s.U = np.clip(s.U, 0, UV)
    ao = shade_(s, near or [s], reach) if ao is None else ao; w = np.floor(s.C[:, 0] / 2); C = s.C.copy(); C[:, 0] -= w * 2; C = np.sqrt(np.clip(C / 1.6, 0, 1)); w = np.clip(w / 50, 0, 1)
    keys = np.concatenate([np.round(s.P * 2e4), np.round(s.N * 40), np.round(s.U * 2048), np.round(C * 255), s.K[:, None], np.round(np.stack([ao, w], 1) * 50)], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), np.clip(np.round(s.U[idx] / UV * 65535), 0, 65535).astype('<u2'), np.round(np.stack([ao, w], 1)[idx] * 255).astype('u1'), np.concatenate([np.round(C[idx] * 255), s.K[idx][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob)}; total += len(F)
    for x in a: blob.extend(x.tobytes())
    print(f'{name:9}{len(F):6} tris {len(idx):6} points  {np.round(s.P.min(0), 2)} {np.round(s.P.max(0), 2)}  {time.time() - t0:.1f} s', flush=True)
def done(): open(OUT + 'farm.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'farm.json', 'w')); print('total', total, round(time.time() - t0, 1), 's')
