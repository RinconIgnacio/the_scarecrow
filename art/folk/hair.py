"""Her grey hair, parted in the middle and combed back over the ears into a bun. One sheet a side whose threads run from the parting and the hairline to the bun, thin bands of hair laid over it, the bun, and single hairs that got away.
Unwrap: across = along the parting and the hairline, up = centimetres from the root, so every strand runs straight up the picture.   python hair.py -> out/hair.npz, out/hair.png (colour, alpha)"""
from woman import *
import couriers as K, time
from kitpaint import step, srgb, mix
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
from PIL import Image
OUT = HERE + '/out/'; NW, NH = 2048, 512; C0 = np.array([0, -4.6, 150.6]); EL = np.radians(50); B0 = np.array([0, np.cos(EL), np.sin(EL)]); RIM = .37; LONG = 26. # cm of hair in the height of the picture
SIDE, ROPE, BAND = .40, (.80, .06), (.925, .0175) # how the picture is shared out: one side of her head, the bun (twice, so it can wind round), a band (four kinds)
LINE = np.array([(-13.9, 156.6), (-13.2, 155.4), (-12.0, 154.2), (-11.0, 152.8), (-9.6, 151.9), (-8.6, 150.6), (-8.5, 148.9), (-7.9, 148.7), (-7.3, 150.1), (-5.9, 150.5), (-4.4, 149.8), (-4.0, 147.8), (-4.1, 145.6), (-3.0, 143.6), (-1.2, 142.6), (1.0, 142.6), (6, 146), (6, 166), (-12, 166), (-14.6, 160)])
def edge(c):
    """cm inside the hairline (minus: outside)"""
    p = c[:, 1:3]; d = np.full(len(p), 1e9)
    for a, b in zip(LINE, np.roll(LINE, -1, 0)): t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.minimum(d, np.linalg.norm(p - a - t[:, None] * (b - a), axis=1))
    return np.where(K.inside(LINE, p[:, 0], p[:, 1]), d, -d)
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
# Down the parting, along the hairline, round the ear to the neck: which way a strand sets off there (across, back, up) and where round the bun it ends (degrees from the front)
WAYS = [('part', 106, (1, .55, 0), 8), ('part', 80, (1, .42, -.05), 34), ('part', 55, (1, .30, -.16), 56), ('part', 33, (1, .22, -.38), 70), (1.0, None, (.85, .55, -.28), 77), (2.0, None, (.55, .95, -.10), 82), (3.0, None, (.30, 1, .02), 86), (4.0, None, (.15, 1, .10), 89), (6.0, None, (.05, 1, .42), 93), (8.0, None, (0, 1, .10), 100), (10.0, None, (0, 1, .25), 110), (12.0, None, (0, .9, .6), 124), (13.0, None, (-.1, .7, .8), 140), (14.0, None, (-.15, .5, 1), 158), (15.0, None, (-.1, .25, 1), 178)]
class Scalp:
    """A skull without ears: from a place on the neutral face (cm) to her own, posed, in metres"""
    def __init__(s, h):
        c0 = K.neutral(); n = len(c0); F, _ = quads(h, 'body'); c = c0[F].mean(1); ok = (c[:, 2] > 139.5) & (abs(c[:, 0]) < 8.2) & ~((abs(c[:, 0]) > 6.5) & (c[:, 1] > -8.3) & (c[:, 1] < -3.4) & (c[:, 2] < 150.9)) & ~((c[:, 1] < -8) & (c[:, 2] < 150.4)); S, G = finer(F[ok], n); k = np.unique(G); s.c, s.p = (S @ c0)[k], (S @ h['v'])[k]; m = (edge(s.c) > -1.5); s.A = np.linalg.lstsq(np.c_[s.c[m], np.ones(m.sum())], s.p[m], rcond=None)[0]; s.o = np.r_[C0, 1] @ s.A; d = s.p - s.o; s.r = np.linalg.norm(d, axis=1); s.t = cKDTree(d / s.r[:, None]); s.up = unit(np.array([0, 0, 1., 0]) @ s.A); s.back = unit(np.array([0, 1., 0, 0]) @ s.A)
    def way(s, c): return unit(np.c_[c.reshape(-1, 3), np.ones(c.size // 3)] @ s.A - s.o).reshape(c.shape)
    def on(s, d): # a direction from the middle of her head -> the place on it
        q, i = s.t.query(d.reshape(-1, 3), k=24); w = np.exp(-(q / np.maximum(.05, q[:, 7:8] * .8)) ** 2); return s.o + d * ((s.r[i] * w).sum(1) / w.sum(1)).reshape(*d.shape[:-1], 1)
def sheet(s, nu=60, nv=22):
    """The threads of her left side (+x): places, ways out, cm from the root, on a grid; which share of the way round belongs to the parting"""
    from scipy.interpolate import LinearNDInterpolator as Lin, PchipInterpolator as Pc
    q = s.c; e = edge(q); m = (e > -1.6) & (e < 3) & (q[:, 0] > -.05); X = Lin(q[m][:, 1:], q[m][:, 0]); R = []
    for a, b, *_ in WAYS: R.append(C0 + 9.4 * np.array([.012, -np.cos(np.radians(b)), np.sin(np.radians(b))]) if a == 'part' else None)
    f = np.linspace(.15, 15, 100); p = np.array([LINE[int(i)] * (1 - i % 1) + LINE[min(int(i) + 1, 15)] * (i % 1) for i in f]); x = X(p); g = ~np.isnan(x); x = np.interp(f, f[g], x[g]); x = np.convolve(np.r_[[x[0]] * 2, x, [x[-1]] * 2], np.ones(5) / 5, 'valid'); x[f > 14] = np.interp(f[f > 14], [14, 15], [x[f <= 14][-1], .0]); H = np.c_[x, p]; a = np.linspace(106, 33, 40); T = np.concatenate([C0 + 9.4 * np.stack([0 * a + .03, -np.cos(np.radians(a)), np.sin(np.radians(a))], 1), H]); T = s.on(s.way(T)); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]; key = np.array([np.interp(-w[1], -a, l[:40]) if w[0] == 'part' else np.interp(w[0], f, l[40:]) for w in WAYS]); u = np.linspace(0, l[-1], nu + 1); C = np.concatenate([C0 + 9.4 * np.stack([0 * a + .03, -np.cos(np.radians(a)), np.sin(np.radians(a))], 1), H]); R = np.stack([np.interp(u, l, C[:, i]) for i in range(3)], 1); D = unit(Pc(key, np.array([w[2] for w in WAYS]))(u)); g = np.radians(Pc(key, [w[3] for w in WAYS])(u))
    fr = np.array([0, -np.sin(EL), np.cos(EL)]); sd = np.array([1., 0, 0]); out = np.cos(g)[:, None] * fr + np.sin(g)[:, None] * sd; Q = C0 + 9.0 * (np.cos(RIM) * B0 + np.sin(RIM) * out); L = np.linalg.norm(Q - R, axis=1)[:, None]; t = (np.linspace(0, 1, nv + 1) ** 1.2)[None, :, None]; B = [x[:, None] for x in (R, R + D * L * .42, Q + (out * np.cos(RIM) - B0 * np.sin(RIM)) * L * .34, Q)]; Z = B[0] * (1 - t) ** 3 + 3 * B[1] * t * (1 - t) ** 2 + 3 * B[2] * t * t * (1 - t) + B[3] * t ** 3
    P = s.on(s.way(Z)); n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); n = unit(n * np.sign((n * (P - s.o)).sum(-1, keepdims=True))); n = unit(n * .5 + .5 * unit(P - s.o))
    for _ in range(3): n = unit(np.concatenate([n[:1], (n[:-2] + 2 * n[1:-1] + n[2:]) / 4, n[-1:]])); n = unit(np.concatenate([n[:, :1], (n[:, :-2] + 2 * n[:, 1:-1] + n[:, 2:]) / 4, n[:, -1:]], 1))
    cm = np.concatenate([np.zeros((nu + 1, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1) * 100; return P, n, cm, u / u[-1], np.interp(l[39], u, u / u[-1])
def high(u, cm, end, part, seed):
    """How far the hair stands off her head, in metres"""
    near = step(3.6, .0, end - cm); lift = step(-.1, 3.2, cm) * .0036 + .0009 * step(-.1, .5, cm); side = np.exp(-((u - .50) / .17) ** 2) * step(1.5, 6, cm) * .0036; q = np.stack([u * 13 + seed * 9, cm * .06], -1); w = noise(q, 1, seed, 2) * .0010 + noise(q * [3.1, 1], 1, seed + 5, 1) * .0005; return lift + side * (1 - near) + w * step(.4, 2.5, cm) + .0036 * near ** 2 # up to the bun
def bands(P, n, cm, u, part, seed, count):
    """Thin bands of hair lying on the sheet, so that its edges are made of hair"""
    r = np.random.default_rng(seed); nu, nv = P.shape[0] - 1, P.shape[1] - 1; V, F, T = [], [], []; k = 8; from scipy.ndimage import map_coordinates as at
    pick = lambda A, a, b: np.stack([at(A[..., i], [a, b], order=1, mode='nearest') for i in range(A.shape[2])], -1)
    for j in range(count):
        a = r.uniform(.01, .99); i = a * nu; end = float(at(cm, [[i], [nv]], order=1)[0]); root = j < count * .5; ln = min(end, r.uniform(3.5, 9) if root else r.uniform(5, 12)); s0 = r.uniform(-.1, .5) if root else r.uniform(0, max(.1, end - ln)); s = s0 + ln * np.linspace(0, 1, k + 1); col = at(cm, [np.full(nv + 1, i), np.arange(nv + 1.)], order=1); b = np.interp(s, col, np.arange(nv + 1.)); ii = np.clip(i + r.normal(0, .8) * np.linspace(0, 1, k + 1) ** 2, 0, nu); p, m = pick(P, ii, b), unit(pick(n, ii, b)); t = unit(np.gradient(p, axis=0)); w = np.cross(m, t) * r.uniform(.0022, .0042); lift = (r.uniform(.0006, .0020) * np.sin(np.pi * np.linspace(.12 if root else .02, .98, k + 1)) + .0002)[:, None]; o = sum(map(len, V)); V.append(np.concatenate([p + m * lift - w, p + m * lift + w])); F.append(np.array([(q, q + 1, k + q + 2, k + q + 1) for q in range(k)]) + o); x = BAND[0] + BAND[1] * (int(r.integers(4)) + np.array([.06, .94])); y = np.linspace(.03, .93, k + 1); T.append(np.array([[(x[0], y[q]), (x[0], y[q + 1]), (x[1], y[q + 1]), (x[1], y[q])] for q in range(k)]))
    return np.concatenate(V), np.concatenate(F), np.concatenate(T)
def coil(o, X, Y, Z, n=84, k=14):
    """The bun: a rope of hair wound up from the outside in, its end tucked away"""
    t = np.linspace(0, 1, n); a = -2.05 * 2 * np.pi * t + 2.6; r = .0275 * (1 - t) ** .75 + .0015; z = .0070 + .0165 * t ** 1.15 - .010 * np.clip(1 - t / .07, 0, 1); w = .0132 * np.clip(t / .05 + .45, 0, 1) * (1 - .18 * t) * np.sqrt(np.clip((1.012 - t) / .06, 0, 1)); L = np.stack([r * np.cos(a), r * np.sin(a), z], 1); T = unit(np.gradient(L, axis=0)); up = np.array([0, 0, 1.]); S = unit(np.cross(T, up)); N = np.cross(S, T); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; g = np.arange(k + 1) / k * 2 * np.pi; tw = s * 34; q = g[None] + 0 * tw[:, None]; lobes = 1 + .055 * np.cos(3 * (q - tw[:, None])) + .03 * noise(np.stack([np.cos(q) * 1.3, np.sin(q) * 1.3, s[:, None] * 60 + 0 * q], -1), 1, 5, 2); lobes[:, -1] = lobes[:, 0]
    P = L[:, None] + (S[:, None] * np.cos(q)[..., None] + N[:, None] * np.sin(q)[..., None] * .92) * (w[:, None] * lobes)[..., None]; P = (o + P[..., :1] * X + P[..., 1:2] * Y + P[..., 2:] * Z).reshape(-1, 3); F, U = [], []
    for i in range(n - 1):
        for j in range(k):
            F.append([i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1]); x = np.array([j / k + tw[i] / 6.2832, j / k + tw[i + 1] / 6.2832, (j + 1) / k + tw[i + 1] / 6.2832, (j + 1) / k + tw[i] / 6.2832]) * .5; x -= np.floor(x.min()); y = np.array([s[i], s[i + 1], s[i + 1], s[i]]) * 100 / LONG; y = .08 + abs((y * 1.1 + 1) % 2 - 1) * .8; U.append(np.stack([ROPE[0] + ROPE[1] * x, y], 1))
    return P, np.array(F), np.array(U)
def picture(part):
    """Colour and holes. Every column is a strand"""
    y, x = np.mgrid[0:NH, 0:NW]; x = (x + .5) / NW; v = 1 - (y + .5) / NH; cm = v * LONG; r = np.random.default_rng(7); wide = 46. # cm of hairline in one side of the picture
    f = lambda per, l, s, o=1: noise(np.stack([x / SIDE * wide * per, cm * l], -1), 1, s, o) # so many strands in a centimetre, how fast they change on their way
    u = np.where(x < SIDE, x / SIDE, np.where(x < 2 * SIDE, x / SIDE - 1, .6)); one = f(9, .10, 21) * .55 + f(5, .08, 22) * .5; lock = f(1.6, .07, 23, 2); white = step(.10, .50, f(7, .06, 31) + .5 * f(.5, .05, 32)); dark = step(.20, .55, f(8, .05, 33) + .4 * f(.7, .05, 34)); front = np.exp(-((u - .42) / .16) ** 2) * step(16, 4, cm); neck = step(.72, .95, u)
    g = (.190 + .10 * front - .070 * neck) * (1 + .20 * one + .15 * lock); g = g * (1 + (.55 + .5 * front) * white) * (1 - (.52 - .3 * front) * dark); root = np.where(u < part, .16 * np.clip(.5 + f(7, 0, 41), 0, 1), .10 + 1.0 * np.clip(.45 + .8 * f(6, 0, 42) + .35 * f(1.1, 0, 43), 0, 1)); al = step(-.05, .5, cm - root) * step(.0, .9, .25 + cm / np.where(u < part, .5, 1.5) + .7 * f(8, .1, 44)); al = np.maximum(al, step(1.2, 2.4, cm)); g *= .62 + .38 * step(.0, 1.6, cm)
    # the bun, the same after one turn; bands: loose strands that begin and end anywhere
    m = (x >= ROPE[0]) & (x < ROPE[0] + 2 * ROPE[1]); a = (x - ROPE[0]) / ROPE[1] * 2 * np.pi; rn = lambda q, l, s: noise(np.stack([np.cos(a) * q, np.sin(a) * q, cm * l], -1), 1, s, 1); b = (.20 * (1 + .30 * rn(9, .08, 51) + .22 * rn(18, .1, 52) + .18 * rn(3, .06, 53))) * (1 + .8 * step(.15, .5, rn(14, .05, 54))) * (1 - .5 * step(.2, .5, rn(12, .05, 55))); g = np.where(m, b, g); al = np.where(m, 1, al)
    g2, a2 = g.copy(), al.copy(); X = np.arange(NW) + .5
    for k in range(4):
        lo = (BAND[0] + BAND[1] * k) * NW; w = BAND[1] * NW; s = slice(int(np.ceil(lo)), int(lo + w)); a2[:, s] = 0; g2[:, s] = (.30, .24, .42, .17)[k]
        for _ in range(26):
            c = lo + w * (.5 + np.clip(r.normal(0, .19), -.36, .36)); A, B = np.sort(r.uniform(.02, .95, 2)); A *= .5; B = .55 + .42 * B; bend = r.normal(0, .06) * w; q = v[:, 0]; at = c + bend * np.sin(q * r.uniform(2, 5) + r.uniform(0, 6)); al_ = np.clip(1.1 - abs(X[None, s] - at[:, None]) / r.uniform(.6, 1.15), 0, 1) * (step(A, A + .10, q) * step(B, B - .16, q))[:, None] * r.uniform(.6, 1); t = r.lognormal(0, .30) * (.30, .24, .42, .17)[k]; g2[:, s] = g2[:, s] * (1 - al_) + t * al_; a2[:, s] = np.maximum(a2[:, s], al_)
    lone = (x > .996); g2 = np.where(lone, .22, g2); a2 = np.where(lone, .6, a2); return np.clip(g2, .015, .95)[..., None] * np.array([1, .955, .885]), a2
if __name__ == '__main__':
    t0 = time.time(); h = body(); s = Scalp(h); P, n, cm, u, part = sheet(s); nu, nv = P.shape[0] - 1, P.shape[1] - 1; print('sheet', P.shape, 'parting', round(part, 2), 'longest', cm[:, -1].max().round(1), round(time.time() - t0, 1)); mirror = unit(np.array([1., 0, 0, 0]) @ s.A); V, Q, U, near, kind = [], [], [], [], []; o = s.on(unit(s.way(C0 + 9 * B0))); Z = unit(o - s.o); pr = []
    def put(p, f, t, by, what): V.append(p); Q.append(f + sum(map(len, V[:-1]))); U.append(t); near.append(np.full(len(p), by)); kind.append(np.full(len(f), what, 'i1')) # by: it lies on her skin and follows it. what: 0 closed, 1 a band, 2 a single hair
    f = np.array([(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j) for i in range(nu) for j in range(nv)])
    for k, sg in ((0, 1), (1, -1)): # her head is nearly the same on both sides: the threads are mirrored, the skull is not
        p, m = P, n
        if sg < 0: q = P - s.o; q = q - 2 * (q @ mirror)[..., None] * mirror; p = s.on(unit(q)); m = n - 2 * (n @ mirror)[..., None] * mirror
        H = high(np.repeat(u[:, None], nv + 1, 1), cm, cm[:, -1:], part, 3 + k); p = p + m * H[..., None]; pr.append((p, m)); t = np.stack([(np.repeat(u[:, None], nv + 1, 1) * .985 + .0075 + k) * SIDE, cm / LONG], -1).reshape(-1, 2); put(p.reshape(-1, 3), f if sg < 0 else f[:, ::-1], (t[f] if sg < 0 else t[f[:, ::-1]]), True, 0)
    print('off her skin, mm', *(np.round(np.percentile(cKDTree(s.p).query(p.reshape(-1, 3))[0] * 1000, (1, 50, 99)), 1) for p, _ in pr))
    X = unit(np.cross(s.up, Z)); Y = np.cross(Z, X); put(*coil(o + Z * .0005, X, Y, Z), False, 0); nb = len(V[-1]); bun = V[-1]
    for k, (p, m) in enumerate(pr): a, b, c = bands(p, m, cm, u, part, 20 + k, 150); put(a, b, c, True, 1)
    # single hairs: at the hairline, over the parting, round the ears and out of the bun
    R = np.random.default_rng(12)
    def lone(at, d, L, w, curl, fall):
        l = [at]
        for _ in range(6): d = unit(d + curl * .4 + s.up * fall); l.append(l[-1] + d * L / 6)
        l = np.array(l); t = np.gradient(l, axis=0); sd = unit(np.cross(t, [.25, -1., .2])) * (w * np.linspace(1, .3, 7))[:, None]; put(np.concatenate([l - sd, l + sd]), np.array([(j, j + 1, 8 + j, 7 + j) for j in range(6)]), np.full((6, 4, 2), (.998, .5)), False, 2)
    for j in range(120):
        p, m = pr[j % 2]; w = R.uniform(.00012, .00024)
        if j < 84: i = int(R.integers(2, nu - 1)); b = int(R.integers(0, 3)) if j < 50 else int(R.integers(3, nv - 2)); t = unit(p[i, b + 1] - p[i, b]); hang = .42 < u[i] < .62 and b < 3 and j % 3 == 0; lone(p[i, b] - m[i, b] * .0006, unit(t + m[i, b] * R.uniform(.08, .30) + R.normal(0, .10, 3)) if not hang else unit(-s.up + m[i, b] * .5 + R.normal(0, .25, 3)), R.uniform(.018, .050), w, R.normal(0, .14, 3) - m[i, b] * .16, -.25 if hang else -.10)
        else: q = bun[R.integers(nb)]; m_ = unit(q - o - Z * .012); lone(q, unit(np.cross(Z, m_) + m_ * R.uniform(.2, .8) + R.normal(0, .25, 3)), R.uniform(.012, .038), w, R.normal(0, .25, 3), -.05)
    col, al = picture(part); Image.fromarray((np.dstack([srgb(col), np.clip(al, 0, 1)]) * 255 + .5).astype('u1')).save(OUT + 'hair.png'); G = np.concatenate(Q); np.savez(OUT + 'hair.npz', p=np.concatenate(V).astype('f4'), G=G.astype('i4'), uv=np.concatenate(U).astype('f4'), near=np.concatenate(near), kind=np.concatenate(kind)); print('hair', len(G), 'quads', sum(map(len, V)), 'points', round(time.time() - t0, 1))
