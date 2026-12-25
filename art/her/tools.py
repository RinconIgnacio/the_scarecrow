"""What she carries, painted into the free corner of the arms' picture (1024 x 528): a cheap black torch, the parcel, the crank handle. And the three stitches."""
import numpy as np
from scipy.ndimage import gaussian_filter
from kitpaint import *
W, HT = 2048, 1536; X0, RW, RH = 1024, 1024, 528; TAU = 2 * np.pi; unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def uvs(x, y): return np.stack([(X0 + np.asarray(x, float)) / W, 1 - np.asarray(y, float) / HT], -1)
def lathe(prof, n, x, y, w, h, vs=None):
    """prof [(z, r)] turned round z. Sharp corners by giving a point twice."""
    p = np.array(prof, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; d = d / d[-1] if vs is None else np.array(vs); t = np.arange(n + 1) / n; V = np.stack([p[:, 1][:, None] * np.cos(t * TAU), p[:, 1][:, None] * np.sin(t * TAU), np.repeat(p[:, 0][:, None], n + 1, 1)], -1); U = uvs(x + t[None] * w * np.ones((len(p), 1)), y + d[:, None] * h * np.ones((1, n + 1)))
    I = np.arange(len(p) * (n + 1)).reshape(len(p), n + 1); a, b, c, e = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); T = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, e], 1)]); v = V.reshape(-1, 3); T = T[np.linalg.norm(np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]), axis=1) > 1e-12]; N = normals(v, T).reshape(V.shape); N[:, 0] = N[:, -1] = unit(N[:, 0] + N[:, -1]); return dict(pos=v, nor=N.reshape(-1, 3), uv=U.reshape(-1, 2), tri=T)
def torch():
    k = [(-.098, .0), (-.098, .012), (-.096, .0142), (-.080, .0142), (-.080, .0142), (-.079, .0130), (-.077, .0130), (-.076, .0140), (-.076, .0140), (.040, .0140), (.040, .0140), (.044, .0150), (.047, .0150), (.066, .0225), (.066, .0225), (.070, .0238), (.084, .0238), (.088, .0225), (.088, .0225), (.088, .0205), (.088, .0205), (.066, .008)]
    vs = np.interp([p[0] for p in k], [-.098, .088], [0, .86]); vs[-2:] = [.88, 1]; return lathe(k, 20, 508, 4, 512, 296, vs)
def slab(cx, sx, sy, sz, top, side, b=.006):
    """The parcel: a box with softened corners and slightly blown sides. Faces: top/bottom share one picture, the four sides another."""
    P, N, U, T = [], [], [], []; n = 7; g = np.linspace(-1, 1, n)
    for ax, sg in ((1, 1), (1, -1), (2, 1), (2, -1), (0, 1), (0, -1)):
        o = [i for i in range(3) if i != ax]; A, B = np.meshgrid(g, g, indexing='ij'); Q = np.zeros((n, n, 3)); Q[..., ax] = sg; Q[..., o[0]] = A; Q[..., o[1]] = B; half = np.array([sx, sy, sz]) / 2; q = Q * half; bow = (1 - A ** 2) * (1 - B ** 2); q[..., ax] += sg * bow * .006 * (1 if ax != 1 else -1.1); m = np.zeros_like(q); m[..., ax] = sg
        e = np.maximum(np.abs(q) - (half - b), 0) * np.sign(q); l = np.linalg.norm(e, axis=-1, keepdims=True); inner = np.clip(q, -(half - b), half - b); flat = (np.abs(Q) > .999).sum(-1) >= 2; r = inner + unit(e) * b; q = np.where(flat[..., None], r, q); m = np.where(flat[..., None], unit(unit(e) + m * .3), m)
        x, y, w, h = top if ax == 1 else side; fa, fb = (Q[..., 0], Q[..., 2]) if ax == 1 else (Q[..., 0 if ax == 2 else 2] * sg, -Q[..., 1]); u = uvs(x + 4 + (fa + 1) / 2 * (w - 8), y + 4 + (fb + 1) / 2 * (h - 8)); I = np.arange(n * n).reshape(n, n) + sum(len(p) for p in P); a, b2, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); t = np.concatenate([np.stack([a, b2, c], 1), np.stack([a, c, d], 1)]); P.append(q.reshape(-1, 3)); N.append(m.reshape(-1, 3)); U.append(u.reshape(-1, 2)); v = np.concatenate(P); f = np.cross(v[t[0, 1]] - v[t[0, 0]], v[t[0, 2]] - v[t[0, 0]]); T.append(t if f[ax] * sg > 0 else t[:, ::-1])
    return dict(pos=np.concatenate(P), nor=unit(np.concatenate(N)), uv=np.concatenate(U), tri=np.concatenate(T))
def bar(pts, r, sides, x, y, w, h):
    P = np.array(pts, float); t = unit(np.gradient(P, axis=0)); a = unit(np.cross(t[0], [.3, 1, .2])); V, U = [], []; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; d /= d[-1]; r = np.broadcast_to(r, len(P))
    for i in range(len(P)): a = unit(a - t[i] * (a @ t[i])); b = np.cross(t[i], a); g = np.arange(sides + 1) / sides; V.append(P[i] + r[i] * (np.cos(g * TAU)[:, None] * a + np.sin(g * TAU)[:, None] * b)); U.append(uvs(x + d[i] * w * np.ones(sides + 1), y + g * h))
    V = np.array(V); I = np.arange(V.shape[0] * V.shape[1]).reshape(V.shape[:2]); A, B, C, D = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); v = V.reshape(-1, 3); T = np.concatenate([np.stack([A, B, C], 1), np.stack([A, C, D], 1)]); N = normals(v, T).reshape(V.shape); N[:, 0] = N[:, -1] = unit(N[:, 0] + N[:, -1]); return dict(pos=v, nor=N.reshape(-1, 3), uv=np.concatenate(U), tri=T)
def join(l):
    o = {k: [] for k in ('pos', 'nor', 'uv', 'tri')}; n = 0
    for p in l:
        for k in ('pos', 'nor', 'uv'): o[k].append(p[k])
        o['tri'].append(p['tri'] + n); n += len(p['pos'])
    return {k: np.concatenate(v) for k, v in o.items()}
def crank(): # iron arm with an eye for the shaft and a turned grip that stands off it. The grip lies along z through the middle, so a hand closes on it like on the torch
    grip = lathe([(-.062, .0), (-.062, .012), (-.055, .0155), (-.02, .0175), (.025, .0165), (.05, .0150), (.056, .012), (.056, .0)], 14, 508, 414, 512, 106); arm = bar([(0, 0, .050), (0, 0, .072), (0, .004, .080), (0, .016, .086), (0, .06, .088), (0, .20, .090)], [.0065, .0065, .0085, .0085, .0085, .0095], 8, 508, 304, 512, 100); eye = lathe([(-.017, .0), (-.017, .020), (-.014, .023), (.014, .023), (.017, .020), (.017, .0)], 14, 508, 304, 512, 100); eye['pos'] = eye['pos'] + [0, .212, .090]; return join([grip, arm, eye])
def paint(img):
    y, x = np.mgrid[0:RH, 0:RW].astype('f4'); q = np.stack([x, y], -1) / 512; col = np.zeros((RH, RW, 3), 'f4'); H = np.zeros((RH, RW), 'f4'); R = np.full((RH, RW), .8, 'f4'); M = np.zeros((RH, RW), 'f4'); A = np.ones((RH, RW), 'f4'); n = lambda f, s, o=3: noise(q, f, s, o)
    # Card: brown, corrugated underneath, soaked from the top, tape along the middle, a label nobody could deliver
    card = x < 504; top = card & (y < 332); fib = noise(q * [1, .12], 260, 3); c = lin([146, 110, 72]) * (1 + .10 * n(8, 1) + .07 * fib)[..., None]; flute = np.sin(x / 3.3) * .5; H = np.where(card, flute * .00006 + .00012 * n(60, 5), H); wet = step(-.15, .4, n(3.2, 7) + .25 * n(12, 8)); c = mix(c, c * [.50, .46, .42], wet * .9); edge = np.minimum.reduce([x, 499 - x, np.where(y < 332, np.minimum(y, 330 - y), np.minimum(y - 334, 523 - y))]); rub = step(16, 0, edge + 14 * n(20, 9)); c = mix(c, lin([176, 142, 104]), rub * .55); r = .88 - .3 * wet
    tape = step(1.5, 0, np.abs(np.where(top, y - 165, x * 0 + 99)) - 26 + n(70, 11) * 1.2) * top; crease = np.abs(np.sin((x + 40 * n(5, 12)) / 21 + 5 * n(9, 13))) ** 24; c = mix(c, lin([134, 98, 54]) * (1 + .2 * n(30, 14))[..., None], tape * .8); r = np.where(tape > .5, .32 + .25 * crease, r); H += tape * (.0002 + .0004 * crease)
    lab = step(1, 0, np.maximum(np.abs(x - 368) - 92, np.abs(y - 82) - 52)) * top; paper = lin([196, 190, 172]) * (1 + .06 * n(40, 15))[..., None]; ink = np.zeros_like(x)
    for k, (yy, a, b) in enumerate([(48, 288, 372), (62, 288, 440), (76, 288, 410), (90, 288, 350)]): ink = np.maximum(ink, (np.abs(y - yy) < 3.2) * (x > a) * (x < b) * (noise(np.stack([x, x * 0 + k * 9], -1), .21, 16) > -.12) * (np.abs(np.sin((y - yy) * .9 + np.floor(x / 5) * 2.1)) > .25))
    rng = np.random.default_rng(3); codes = np.repeat(rng.random(80) > .5, 2)[:160]; ink = np.maximum(ink, ((y > 104) & (y < 126) & (x > 288) & (x < 448)) * codes[np.clip((x - 288).astype(int), 0, 159)]); run = np.clip(gaussian_filter(ink, (9, 1.2)) * 1.1, 0, .5) * step(.0, .4, n(6, 17)); c = mix(c, mix(paper, paper * [.72, .66, .55], wet), lab); c = mix(c, np.broadcast_to(lin([26, 26, 34]), c.shape), np.maximum(ink * .85, run) * lab); r = np.where(lab > .5, .6 - .25 * wet, r); H += lab * .00015; col = np.where(card[..., None], c, col); R = np.where(card, r, R)
    # Torch: a black tube, crosshatched where the hand goes, worn to bare metal on every edge
    t = (x >= 508) & (y < 302); u, v = (x - 508) / 512, y / 300; z = np.interp(v, [0, .86], [-.098, .088]); kn = (z > -.070) & (z < .034) & t; k = np.maximum(np.abs(np.sin(u * 64 * np.pi + z / .0016)), np.abs(np.sin(u * 64 * np.pi - z / .0016))); H = np.where(kn, .00045 * (k - 1), H); c = lin([30, 31, 33]) * (1 + .2 * n(18, 21))[..., None]; bare = np.zeros_like(x)
    for zz in (-.096, -.080, -.076, .040, .047, .066, .0715, .083, .088): bare = np.maximum(bare, np.exp(-((z - zz) / .0009) ** 2) * (.55 + .7 * n(22, 23)))
    ribs = (z > .070) & (z < .084); H = np.where(ribs & t, .0009 * np.sign(np.sin(u * TAU * 12)), H); scr = step(.60, .66, np.abs(noise(np.stack([x + y * .5, (y - x * .2) * .1], -1) / 512, 90, 25))) * .7; bare = np.clip(np.maximum(bare, scr) + np.where(kn, step(.93, 1, k) * step(-.1, .5, n(6, 26)) * .5, 0), 0, 1); c = mix(c, lin([150, 148, 142]), bare * .8); r = .52 - .16 * bare + .1 * n(20, 27); mirror = v > .87; c = np.where(mirror[..., None], lin([225, 222, 212]), c); r = np.where(mirror, .12, r); m = np.where(mirror, 1, bare * .9); sw = step(1.5, 0, np.maximum(np.abs(x - 764) - 20, np.abs(z - .0) / .00062 - 16)); c = mix(c, lin([112, 24, 18]) * (1 + .3 * n(40, 28))[..., None], sw); H = np.where(sw > .3, .0016 * sw, H); m = np.where(sw > .3, 0, m); col = np.where(t[..., None], c, col); R = np.where(t, r, R); M = np.where(t, m, M)
    # Iron and wood of the crank
    f = (x >= 508) & (y >= 302) & (y < 408); rust = step(-.25, .35, n(16, 31, 4)); c = mix(np.broadcast_to(lin([58, 56, 54]), col.shape), lin([104, 54, 26]) * (1 + .4 * n(50, 32))[..., None], rust); col = np.where(f[..., None], c, col); R = np.where(f, .5 + .4 * rust, R); M = np.where(f, 1 - rust, M); H = np.where(f, .0004 * n(60, 33) + .0003 * rust, H)
    g = (x >= 508) & (y >= 408); grain = noise(np.stack([x * .5, y * .06], -1) / 512, 160, 41, 3); c = lin([112, 72, 40]) * (1 + .45 * grain)[..., None]; c = mix(c, c * .28, step(.0, .5, n(9, 42)) * .8); col = np.where(g[..., None], c, col); R = np.where(g, .42 + .2 * n(14, 43), R); H = np.where(g, .0003 * grain, H)
    sx, sy = bumps(H, .00030); nn = np.stack([-sx, -sy, np.ones_like(sx)], -1); img['col'][:RH, X0:] = np.clip(col, 0, 1); img['nor'][:RH, X0:] = pack(nn); img['orm'][:RH, X0:] = np.stack([A, np.clip(R, .05, 1), np.clip(M, 0, 1)], -1)
def stitches(sl):
    """Black thread across the bright strip of the left sleeve, one more every time he gets her."""
    R, C = sl['rows'], sl['cols']; V = yup(sl['v']).reshape(R, C, 3); N = yup(sl['n']).reshape(R, C, 3); w = sl['w'].reshape(R, C, -1); rows = 1 - (sl['uv'].reshape(R, C, 2)[:, 0, 1] - .003) / .994; out = []; g = np.random.default_rng(8)
    def at(A, r, c): i = np.interp(r, rows[:R - 2], np.arange(R - 2)); i0 = int(min(i, R - 4)); j = c * (C - 1); j0 = int(j); a, b = i - i0, j - j0; return (A[i0, j0] * (1 - a) + A[i0 + 1, j0] * a) * (1 - b) + (A[i0, j0 + 1] * (1 - a) + A[i0 + 1, j0 + 1] * a) * b
    for k, c in enumerate((.215, .30, .385)):
        parts, W_ = [], []
        for (r0, c0), (r1, c1) in (((.782, c - .022), (.902, c + .020)), ((.800, c + .026), (.886, c - .020))):
            t = np.linspace(0, 1, 9); r, cc = r0 + (r1 - r0) * t + .004 * np.sin(t * 5 + k), c0 + (c1 - c0) * t; lift = .0022 * np.sin(t * np.pi) ** .5 - .003 * (np.abs(t - .5) > .49); p = [at(V, a, b) + at(N, a, b) * (l + .0006) for a, b, l in zip(r, cc, lift)]; parts.append(bar(p, .00125, 6, 700, 20, 4, 4)); W_.append(np.repeat(np.array([at(w, a, b) for a, b in zip(r, cc)]), 7, 0))
        s = join(parts); s['w'] = np.concatenate(W_); out.append(s)
    return out
