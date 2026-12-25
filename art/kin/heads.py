"""Their heads, off one pattern: a smooth face of cotton without a mouth, hair combed from a seam. And what else is sewn or stands on the table: the choir's laced lips, the bowls, what holds the table up, the old man's legs.
python heads.py -> out/heads.pkl and a picture"""
from folk import *
from things import Part, tube, grid, lathe, join, put, basis
from scipy.ndimage import gaussian_filter
H = someone('suit'); C0 = np.array(H['J']['head']) + V(0, .055, .012); NECK = np.array(H['J']['neck_01']) # everything here is measured from the joint in his neck
def rays(o, d):
    """How far out the face is, seen from inside; nan at the ears, which nobody sewed"""
    F = fast.tris(H['F']); f = np.isin(F, H['group']['body']).all(1); x = H['v'][F[f]]; m = x.mean(1); ear = (abs(m[:, 0]) > .064) & (abs(m[:, 1] - C0[1] + .012) < .046) & (m[:, 2] < C0[2] + .012) & (m[:, 2] > C0[2] - .055); near = m[:, 1] > NECK[1] - .12; x, ear = x[near], ear[near]; e1, e2 = x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]; r = np.zeros(len(d))
    for i in range(len(d)): h = np.cross(d[i], e2); a = (e1 * h).sum(1); a = np.where(abs(a) < 1e-12, 1e-12, a); s = o[i] - x[:, 0]; u = (s * h).sum(1) / a; q = np.cross(s, e1); v = (q @ d[i]) / a; t = (e2 * q).sum(1) / a; ok = (u > -1e-4) & (v > -1e-4) & (u + v < 1.0002) & (t > .01) & (t < .2); k = np.flatnonzero(ok); j = k[t[k].argmax()] if len(k) else -1; r[i] = np.nan if j < 0 or ear[j] else t[j]
    return r
def fill(r):
    """Closes the holes, then rubs the features away"""
    bad = np.isnan(r); r = np.where(bad, np.nanmean(r), r)
    for _ in range(400): r = np.where(bad, (np.roll(r, 1, 1) + np.roll(r, -1, 1) + r[np.r_[0, :len(r) - 1]] + r[np.r_[1:len(r), len(r) - 1]]) / 4, r)
    return r
AZ, UP = np.linspace(-np.pi, np.pi, 72, endpoint=False), np.linspace(0, 1, 60); SPLIT = .55; LOW_ = NECK[1] - .045
def axis(t):
    """From the neck, looking straight out, up to the middle of the head, and from there up to the crown"""
    t = np.asarray(t, float); y = np.minimum(t / SPLIT, 1); o = np.stack([0 * t, LOW_ + y * (C0[1] - LOW_), np.interp(y, [0, .35, 1], [NECK[2] + .004, NECK[2] + .008, C0[2] - .004])], -1); return o, np.maximum(t - SPLIT, 0) / (1 - SPLIT) * np.pi / 2
def way(az, el): return np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1)
A_, T_ = np.meshgrid(AZ, UP); O_, E_ = axis(T_); R_ = fill(rays(O_.reshape(-1, 3), way(A_, E_).reshape(-1, 3)).reshape(T_.shape))
wrap = lambda r, s: gaussian_filter(np.concatenate([r, r[::-1][:12][:, (np.arange(72) + 36) % 72]]), s, mode=('nearest', 'wrap'))[:60]
soft_, far_ = wrap(R_, (1.6, 1.3)), wrap(R_, (3.2, 3.0)); front = np.exp(-(np.angle(np.exp(1j * A_)) / .85) ** 2); mouth = np.exp(-((T_ - .33) / .10) ** 2) * front; R_ = far_ + (soft_ - far_) * np.clip(.55 + .55 * front - .85 * mouth, 0, 1); R_ = np.minimum(R_, .060 + np.clip(T_ - .13, 0, 1) * 1.4); R_ += .004 * mouth # stuffed a little fuller where a mouth would be
R_ *= 1 + (.075 * np.sin(A_) ** 2 * np.exp(-((T_ - .84) / .10) ** 2) - .06 * np.maximum(-np.cos(A_), 0) * np.exp(-((T_ - .88) / .09) ** 2)) # hair combed flat makes an egg of a head: broader above the ears, rounder behind
def surf(az, t):
    """The face at an angle and a height, bent over smoothly"""
    a = (np.asarray(az) + np.pi) / (2 * np.pi) * 72 % 72; b = np.clip(np.asarray(t), 0, 1) * 59; i, j = np.floor(a).astype(int) % 72, np.minimum(np.floor(b).astype(int), 58); f, g = a - np.floor(a), b - j; r = (R_[j, i] * (1 - f) + R_[j, (i + 1) % 72] * f) * (1 - g) + (R_[j + 1, i] * (1 - f) + R_[j + 1, (i + 1) % 72] * f) * g; o, e = axis(t); return o + way(np.asarray(az), e) * r[..., None]
DV = np.linalg.norm(np.diff(surf(np.zeros(200) + 1.2, np.linspace(0, 1, 200)), axis=0), axis=1); DV = np.r_[0, np.cumsum(DV)]
arc = lambda t: np.interp(t, np.linspace(0, 1, 200), DV)
def part(name, g, kind, paint, dens=1., slot=0, sink=None): q = Part(name, g[1], g[2], {'photo': g[0] - NECK}, np.zeros((len(g[0]), 1)), kind, paint, dens); q.slot, q.edge = slot, np.zeros(len(g[0])) if sink is None else sink; return q
def skull(under=None):
    """The cotton one sees: what hair lies on is left out. A row is closer together where the face is"""
    az = np.linspace(0, 1, 29); az = (2 * az - 1); az = np.pi * (az + .22 * np.sin(np.pi * az) * -1); t = np.r_[np.linspace(0, .16, 4), np.linspace(.20, .60, 11), np.linspace(.67, 1, 7)]; a, b = np.meshgrid(az, t); x = surf(a, b); g = grid(x, np.stack([a * .085, arc(b)], -1)); c = (a, b)
    if under: # hair on it, or sunk into it: a cotton head's corners would come through
        x = np.concatenate([q.X['photo'] for q in under]) + NECK; n = np.cumsum([0] + [len(q.uv) for q in under]); F = np.concatenate([q.F + k for q, k in zip(under, n)]); o = unit(g[0] - C0); t, w, d = fast.near(x, F, g[0], .03); to = (x[F[t]] * w[..., None]).sum(1) - g[0]; hid = (t >= 0) & (abs((unit(to) * o).sum(1)) > .55) & (b.ravel() > .3); f = g[1]; rim = np.zeros(len(hid), bool); rim[f[~hid[f].all(1)]] = True; deep = hid & ~rim; g = (g[0] - o * (.0012 * hid + .008 * deep)[:, None], f[~hid[f].all(1)], g[2])
    return g
# ---- Hair: strands laid from the parting to where the hair ends
def strands(P, Q, thick, n=8, sweep=0., over=None):
    """P, Q: where each strand begins and ends (angle, height), thick: how high it lies along its way. uv along the strand and across"""
    P, Q = np.array(P, float), np.array(Q, float); s = np.linspace(0, 1, n); s = s ** 1.25; tight = np.ones(len(P)); tight[:5] = (.06, .22, .45, .70, .88); c = lambda p: surf(p[:, 0], p[:, 1]); a, b = c(P), c(Q); m = C0 + V(0, .0, -.008); X_ = []
    for k in s:
        d = unit(a - m) * (1 - k) + unit(b - m) * k; d = unit(d + V(0, 0, -1) * sweep * np.sin(np.pi * k)) if over is None else unit(unit(a - m) * (1 - k) ** 2 + 2 * k * (1 - k) * over(unit(a - m)) + unit(b - m) * k * k); el = np.arcsin(np.clip(d[:, 1], -1, 1)); az = np.arctan2(d[:, 0], d[:, 2]); hi = el > 0; t = np.where(hi, SPLIT + el / (np.pi / 2) * (1 - SPLIT), 0.); lo = m + d * .1; t = np.where(hi, t, np.clip((C0[1] + np.tan(el) * .088 - LOW_) / (C0[1] - LOW_), 0, 1) * SPLIT)
        x = surf(az, t); X_.append(x + unit(x - m) * (np.interp(k, np.linspace(0, 1, len(thick)), thick) * tight)[:, None])
    X_ = np.array(X_).transpose(1, 0, 2)
    if over is None: # at the forehead they follow the edge of the hair, not the shortest way
        for i in range(5): k = s[:, None]; p = P[i] * (1 - k) + Q[i] * k; x = surf(p[:, 0], p[:, 1] + .018 * np.sin(np.pi * s) * (abs(P[i][0] - Q[i][0]) < 1.6)); x = x + unit(x - m) * (np.interp(s, np.linspace(0, 1, len(thick)), thick) * tight[i])[:, None]; f = max(0, 1 - i / 4.5); X_[i] = X_[i] * (1 - f) + x * f
    X_[1:-1] = (X_[:-2] + 2 * X_[1:-1] + X_[2:]) / 4; X_[:, 1:-1] = X_[:, 1:-1] * .5 + (X_[:, :-2] + X_[:, 2:]) * .25 + unit(X_[:, 1:-1] - m) * .0012; l = np.r_['1', np.zeros((len(P), 1)), np.cumsum(np.linalg.norm(np.diff(X_, axis=1), axis=2), 1)]; w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X_[:, n // 2], axis=0), axis=1))]
    if over is None: X_[0] -= unit(X_[0] - m) * .0026 # the first strand lies on the brow, or one sees under it
    g = grid(X_, np.stack([l, np.repeat(w[:, None], n, 1)], -1)); e = np.tile(np.clip((s - .72) / .28, 0, 1) ** 1.5, len(P)); e[:n] = np.maximum(e[:n], .55 * (over is None)); return g, e
def line(pts, n): p = np.array(pts, float); return np.stack([np.interp(np.linspace(0, len(p) - 1, n), np.arange(len(p)), p[:, i]) for i in (0, 1)], 1)
def parted(x, back, ends, thick, n=19, name='hair', sweep=.18):
    """A parting at the angle x from the forehead to the crown: one side falls to the left, the other to the right"""
    out = []
    for side in (1, -1):
        P = line([(x + side * .035, .745), (x * 1.1 + side * .04, .80), (x * 1.3 + side * .05, .86), (x * 1.8 + side * .05, .915), (x * 2.2, .945), (x * 2.6, .97), (np.pi * np.sign(x + 1e-9), .985), (np.pi * np.sign(x + 1e-9), .965)], n); Q = line([(side * a, t) for a, t in ends], n); g, e = strands(P, Q, thick, sweep=sweep); g = (g[0], g[1][:, ::-1] if side < 0 else g[1], g[2]); out.append(part(f'{name}{side}', g, 'hair', 'hair', 1.4, 3, e))
    a = np.linspace(.752, .90, 15); S = [] # the seam: small even stitches across it
    for i, t in enumerate(a):
        z = x * np.interp(t, [.745, .80, .86, .925], [1, 1.1, 1.3, 1.8]); p, q = surf(z - .05 / max(np.cos((t - SPLIT) / (1 - SPLIT) * np.pi / 2), .3) * .8, t), surf(z + .05 / max(np.cos((t - SPLIT) / (1 - SPLIT) * np.pi / 2), .3) * .8, t + .006); c = (p + q) / 2; u = unit(c - C0); d = unit(q - p); w = np.cross(u, d) * .0011; S.append((np.array([p - u * .001, c + u * .0022 + w, c + u * .0022 - w, q - u * .001]), np.array([[0, 2, 1], [1, 2, 3]]), np.array([(0, 0), (.004, .001), (.004, -.001), (.008, 0)])))
    out.append(part('stitch', join(*S), 'thread', 'thread', 1.)); t = np.linspace(.742, .915, 9); z = x * np.interp(t, [.745, .80, .86, .925], [1, 1.1, 1.3, 1.8]); w = .010 / (.088 * np.maximum(np.cos((t - SPLIT) / (1 - SPLIT) * np.pi / 2), .25)); q = np.array([[(z[i] + k * w[i], t[i]) for k in (-1, 0, 1)] for i in range(9)]); p = surf(q[..., 0], q[..., 1]); u = unit(p - C0); out.append(part('scalp', grid(p + u * (np.array([-.0014, .0006, -.0014])[None, :] - .003 * (np.arange(9) == 0)[:, None])[..., None], np.stack([q[..., 0] * .085, arc(q[..., 1])], -1)), 'cloth', 'face', 2.4)); return out # the cotton one sees between
SHORT = [(.62, .735), (.88, .70), (1.12, .64), (1.36, .56), (1.62, .50), (1.95, .44), (2.4, .36), (2.8, .31), (np.pi, .30)]
def hair(kind):
    if kind == 'side': return parted(.40, 0, SHORT, (.0022, .0085, .0125, .0125, .0105, .0075, .0035, .0005))
    if kind == 'part': return parted(-.34, 0, [(.60, .735), (.86, .705), (1.10, .65), (1.34, .575), (1.60, .52), (1.95, .47), (2.4, .39), (2.8, .335), (np.pi, .325)], (.0020, .0070, .0100, .0105, .0085, .0060, .0030, .0005), sweep=.10)
    if kind == 'back':
        n = 30; P = line([(1.55, .56), (1.30, .63), (1.02, .70), (.72, .755), (.36, .775), (0, .77), (-.36, .775), (-.72, .755), (-1.02, .70), (-1.30, .63), (-1.55, .56)], n); Q = line([(1.75, .47), (2.0, .43), (2.3, .37), (2.6, .33), (2.9, .30), (np.pi, .295), (np.pi * 2 - 2.9, .30), (np.pi * 2 - 2.6, .33), (np.pi * 2 - 2.3, .37), (np.pi * 2 - 2.0, .43), (np.pi * 2 - 1.75, .47)], n)
        g, e = strands(P, Q, (.0006, .0045, .0075, .0095, .0095, .0085, .0060, .0005), 12, over=lambda d: np.stack([d[:, 0] * 1.25, 1.35 * np.sqrt(np.maximum(1 - d[:, 0] ** 2, 0)) + .12, 0 * d[:, 0] - .1], 1)); t = np.tile(np.linspace(0, 1, 12), n); return [part('hair', (g[0], g[1][:, ::-1], g[2]), 'hair', 'hair', 1.4, 3, np.maximum(e, np.clip(1 - t / .10, 0, 1)))]
    if kind in ('bun', 'old'):
        o = parted(0., 0, [(.55, .745), (.85, .715), (1.12, .655), (1.36, .565), (1.62, .485), (1.95, .425), (2.4, .375), (2.8, .36), (np.pi, .365)], (.0020, .0065, .0090, .0098, .0090, .0065, .0040, .0010), sweep=.22); c = surf(np.pi, .47 if kind == 'bun' else .66) + V(0, 0, -.020); G = [] # a plait laid round and pinned
        for r, z, w in ((.030, 0, .0135), (.014, -.010, .0125)): a = np.linspace(0, 2 * np.pi, 15); G.append(tube(np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a), c[2] + z - .004 * np.cos(a * 6)], 1), w + .0016 * np.sin(a * 9), 6))
        g = join(*G); return o + [part('bun', g, 'hair', 'hair', 1.2, 3)]
    if kind == 'bob':
        o = parted(-.30, 0, [(.60, .735), (.86, .66), (1.02, .56), (1.16, .43), (1.40, .31), (1.80, .245), (2.3, .215), (2.8, .20), (np.pi, .20)], (.0022, .0085, .0130, .0150, .0160, .0170, .0180, .0120), sweep=.05)
        return o
def cap():
    """His flat cap"""
    a = np.linspace(-np.pi, np.pi, 25); X_ = []; U = []
    for r, y, z in ((1.0, 0, 0), (1.03, .012, 0), (1.17, .030, .004), (1.20, .044, .006), (1.10, .058, .004), (.80, .070, -.002), (.42, .078, -.006), (.02, .080, -.008)): X_.append(np.stack([np.sin(a) * .0905 * r, y * (1 - .42 * np.maximum(np.cos(a), 0) * min(1, r)) + .010 * (r < 1) - .010 * np.cos(a) * (r > .5), np.cos(a) * .110 * r + z + .008], 1)); U.append(np.stack([a * .10, 0 * a + len(U) * .021], 1))
    c = C0 + V(0, .036, -.004); X_ = np.array(X_) + c; g = grid(X_, np.array(U)); b = np.linspace(-1.0, 1.0, 11); B = np.array([[c + V(np.sin(q) * (.0915 + .004 * k), -.006 - .010 * k - .012 * k * (1 - abs(q)), np.cos(q) * (.111 + .044 * k * np.cos(q * .9)) + .008) for q in b] for k in (0, .5, 1., 1.0, .5, 0)]); B[3:, :, 1] -= .0045; h = grid(B[::-1], np.array([[(q * .1, k * .02 + .20) for q in b] for k in range(6)])); q = part('cap', join(g, h), 'wool', 'cap', 1.1, 0); return [q]
def lips():
    """What the choir has: two lips of cotton, and a cord laced through them"""
    u = np.linspace(-1, 1, 13); O = []; at = lambda x, t, h: (lambda p: p + unit(p - V(0, p[1], C0[2] - .02)) * h)(surf(x / .098, t)); y0 = .338
    for s in (1, -1):
        R = []
        for k in np.linspace(0, 1, 6): w = np.sin(np.pi * k); R.append([at(q * .026, y0 + s * (.0012 + .025 * k) * (1 - .55 * q * q), .0036 * w * (1 - .7 * q * q) - .0006) for q in u])
        g = grid(np.array(R)[::s], np.array([[(q * .026, k * .012) for q in u] for k in np.linspace(0, 1, 6)])[::s]); O.append(g)
    a = part('lips', join(*O), 'cloth', 'lips', 1.5); x = np.linspace(-.021, .021, 8); P = []
    for i, q in enumerate(x): b = 1 - .5 * (q / .026) ** 2; s = 1 if i % 2 else -1; P += [at(q, y0 - s * .029 * b, -.0008), at(q, y0 - s * .018 * b, .0046), at(q + .0015, y0, .0036), at(q + .003, y0 + s * .018 * b, .0046), at(q + .003, y0 + s * .029 * b, -.0008)]
    c = tube(np.array(P), .00095, 5); e = at(.024, y0 - .030, .002); f = tube(np.array([e, e + V(.002, -.006, .006), e + V(.004, -.019, .005), e + V(.002, -.034, .002)]), .0011, 5); k = at(.024, y0 - .024, .004); n = lathe([(0, -.0028), (.0025, -.0014), (.0028, .0008), (.0015, .0024), (0, .0029)], 7); return [a, part('cord', join(c, f, (n[0] + k, n[1], n[2])), 'thread', 'cord', 1.)]
HEADS = dict(side=('side',), part=('part',), back=('back',), bun=('bun',), bob=('bob',), old=('old',), father=('side', cap))
# ---- What stands on the table and holds it up
def bowl():
    g = lathe([(0, .004), (.034, .004), (.036, 0), (.040, 0), (.042, .006), (.066, .022), (.083, .046), (.088, .058), (.0855, .0585), (.079, .046), (.060, .030)], 20); r = np.random.default_rng(3); n = []
    for x, z, s in ((0, 0, .046), (.040, .012, .032), (-.034, .026, .034), (-.018, -.038, .035), (.024, -.036, .030)):
        a = lathe([(0, -.6), (.75, -.35), (1., .1), (.72, .66), (.35, .92), (0, 1)], 9); v = a[0] * V(s, s * .72, s); v = v * (1 + .16 * (np.sin(a[0] @ V(7, 3, 5) + s * 900) + np.sin(a[0] @ V(-4, 8, 6) + s * 500)) / 2)[:, None]; n.append((v + V(x, .046, z), a[1], a[2] * .05))
    return [Part('bowl', g[1], g[2], {'photo': g[0]}, np.zeros((len(g[0]), 1)), 'glaze', 'bowl', .9), Part('tuft', *(lambda j: (j[1], j[2]))(join(*n)), {'photo': join(*n)[0]}, np.zeros((len(join(*n)[0]), 1)), 'fluff', 'fluff', .8)]
def box(x, y, z, w, h, d, turn=0.):
    f = []; s = np.array([w, h, d]) / 2; R = np.array([[np.cos(turn), 0, np.sin(turn)], [0, 1, 0], [-np.sin(turn), 0, np.cos(turn)]])
    for a in range(3):
        for k in (-1, 1): b, c = (a + 1) % 3, (a + 2) % 3; e = np.eye(3); q = np.array([e[a] * k * s[a] + e[b] * i * s[b] + e[c] * j * s[c] for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); l = max((b, c), key=lambda m: s[m]); o = c if l == b else b; f.append((q @ R.T + V(x, y, z), np.array([[0, 1, 2], [0, 2, 3]]) if k > 0 else np.array([[0, 2, 1], [0, 3, 2]]), np.stack([q[:, l], q[:, o]], 1)))
    return join(*f)
def frame():
    """Two trestles and a few thin slats: under the cloth one sees through it"""
    B = [box(0, .746, s * .545, 5.30, .036, .045) for s in (-1, 1)] + [box(x, .7485, 0, .045, .030, 1.05) for x in np.linspace(-2.55, 2.55, 7)]
    for x in (-2.05, 2.05): B += [box(x, .704, 0, .07, .05, 1.0), box(x, .16, 0, .05, .045, .86)] + [box(x, .355, s * .40, .055, .70, .055) for s in (-1, 1)] + [box(x, .03, s * .40, .07, .06, .16) for s in (-1, 1)]
    B.append(box(0, .16, 0, 4.1, .06, .03)); g = join(*B); return [Part('frame', g[1], g[2], {'photo': g[0]}, np.zeros((len(g[0]), 1)), 'wood', 'plank', .5)]
def legs():
    """The old man: his trousers end in clean cotton, and that is sewn to the seat and to the legs of the chair"""
    A, B, S = [], [], []
    for s in (-1, 1):
        P = np.array([(s * .085, .565, -.10), (s * .100, .565, .02), (s * .118, .563, .12), (s * .142, .553, .20), (s * .168, .510, .243), (s * .182, .452, .236), (s * .188, .400, .220)]); r = np.array([.088, .087, .083, .078, .071, .062, .053]); A.append(tube(P, r, 14)); K = np.array([(s * .1875, .414, .221), (s * .1885, .385, .216), (s * .190, .34, .206), (s * .190, .28, .196), (s * .190, .21, .191), (s * .190, .150, .190), (s * .190, .132, .190)]); B.append(tube(K, np.array([.050, .0515, .046, .040, .034, .0305, .026]), 14))
        for k in range(16): a = k / 16 * 2 * np.pi; p = V(s * .190 + np.sin(a) * .0300, .150, .190 + np.cos(a) * .0300); S.append(stitch(p, V(0, 1, 0), V(np.sin(a), 0, np.cos(a)), .012))
        for k in range(16): a = k / 16 * 2 * np.pi; p = V(s * .1875 + np.sin(a) * .0545, .402, .221 + np.cos(a) * .0545); S.append(stitch(p, V(0, 1, 0), V(np.sin(a), 0, np.cos(a)), .011))
        for k in range(13): z = -.12 + k * .024; S.append(stitch(V(s * .184, .470, z), V(s, -.1, .12), V(0, 1, 0), .015)) # along the edge of the seat
        for z0 in (0,): u = np.linspace(-.15, .20, 10); w = np.array([[V(s * (.120 + .064 * k), .4672 + .030 * (1 - k) ** 2 + .0012 * np.sin(z * 90), z) for z in u] for k in (0, .5, 1)]); B.append(grid(w[::-s], np.array([[(z, k * .04) for z in u] for k in (0, .5, 1)])))
    f = lambda n, g, k, p, d=1.: Part(n, g[1], g[2], {'photo': g[0]}, np.zeros((len(g[0]), 1)), k, p, d); return [f('leg', join(*A), 'wool', 'old.trousers'), f('stump', join(*B), 'cloth', 'stump', 1.2), f('sewn', join(*S), 'thread', 'dark', 1.)]
def page():
    """What the choir sings from: a sheet of cloth, held by its lower corners, its music sewn on"""
    u, v = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 11)); x = u * .155; y = 1.045 + v * .265 - .012 * (1 - u * u) * (1 - v) ** 2; z = .395 + v * .085 + .020 * u * u * (1 - .5 * v) - .035 * np.clip(v - .55, 0, 1) ** 2 * 4 * (1 + .5 * u) + .004 * np.sin(u * 5 + v * 4); g = grid(np.stack([x, y, z], -1), np.stack([x, v * .28], -1), True); return [Part('page', g[1], g[2], {'photo': g[0]}, np.zeros((len(g[0]), 1)), 'sheet', 'page', 1.4)]
def stitch(p, along, out, l, r=.0011): d, n = unit(along) * l / 2, unit(out); w = unit(np.cross(d, n)) * r; return np.array([p - d - n * .0015, p + n * .0016 + w, p + n * .0016 - w, p + d - n * .0015]), np.array([[0, 1, 2], [1, 3, 2]]), np.array([(0, 0), (.004, .001), (.004, -.001), (.008, 0)])
def every():
    o = {}
    for k, (h, *more) in HEADS.items():
        top_ = hair(h); ps = [part('face', skull([q for q in top_ if q.name.startswith('hair')]), 'cloth', 'face', 2.4)] + top_ + [q for f in more for q in f()]
        if k == 'father': ps = [p for p in ps if p.name != 'stitch']
        o['h-' + k] = ps
    return o | {'h-lips': lips(), 'bowl': bowl(), 'frame': frame(), 'legs': legs(), 'page': page()}
def shades(ps):
    n = np.cumsum([0] + [len(q.uv) for q in ps]); X_ = np.concatenate([q.X['photo'] for q in ps]); F = np.concatenate([q.F + a for q, a in zip(ps, n)]); from thin import weld_of
    w = weld_of(X_); f = np.cross(X_[F[:, 1]] - X_[F[:, 0]], X_[F[:, 2]] - X_[F[:, 0]]); N = np.zeros((w.max() + 1, 3)); [np.add.at(N, w[F[:, i]], f) for i in range(3)]; N = unit(N[w]); a = [fast.sky(X_, F, X_, k * N, 64, .22, .003) for k in (1, -1)]
    for q, i, j in zip(ps, n, n[1:]): q.low = q.all = q.F; q.thin = q.X; q.ao, q.back = ({'photo': b[i:j]} for b in a)
if __name__ == '__main__':
    import pickle; from PIL import Image
    o = every(); [shades(ps) for ps in o.values()]; pickle.dump({k: [q.__dict__ for q in ps] for k, ps in o.items()}, open(fast.OUT + 'heads.pkl', 'wb')); print({k: sum(len(q.F) for q in ps) for k, ps in o.items()}); COL = dict(cloth=(.55, .52, .45), sheet=(.55, .52, .45), hair=(.13, .09, .06), thread=(.7, .66, .58), wool=(.2, .18, .15), glaze=(.6, .6, .56), fluff=(.7, .69, .64), wood=(.35, .24, .14)); im = []
    for k in o:
        ps = o[k] + (o['h-back'] if k == 'h-lips' else []); s = [(q.X['photo'], q.F, COL[q.kind]) for q in ps]; c, d, f = ((0, .11, .02), .75, 22) if k[:2] == 'h-' else ((0, .04, 0), .6, 22) if k == 'bowl' else ((0, .4, .1), 2.0, 24) if k == 'legs' else ((0, 1.17, .4), .9, 26) if k == 'page' else ((0, .4, 0), 6, 50); im.append(np.concatenate([wear.show(s, V(*c) + d * unit(V(*e)), c, f, (330, 300), lamp=(2, 3, 2.5)) for e in ((0, .08, 1), (.9, .25, .6), (0, 1, .5), (-.6, .3, -1))], 1))
    Image.fromarray(np.concatenate([np.concatenate(im[i:i + 2], 1) if i + 1 < len(im) else np.concatenate([im[i], 0 * im[i]], 1) for i in range(0, len(im), 2)])).save(fast.OUT + 'heads.jpg', quality=88)
