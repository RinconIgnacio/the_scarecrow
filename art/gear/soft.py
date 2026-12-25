"""The soft things: three coats that fell in Blender (coats.py) and the linen face he sews, drawn here. Few triangles, and their folds as a picture that says which way the cloth looks, in the thing's own room.
PY art/gear/soft.py    out/soft.npz the shapes; out/soft_n.png four columns: over, short, flare, face; out/soft_r.png red: shade, green: how far to the next stitches 0..12 mm, blue: how rubbed"""
import math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from shape import add, lathe, tube, unit, PI, TAU
HERE = os.path.dirname(os.path.abspath(__file__)); W, HH = 2048, 1024; nor = np.zeros((HH, W, 3)); nor[..., 2] = 1; orm = np.zeros((HH, W, 3)); orm[:] = (1, 1, .4); out = {}
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
rib = lambda d, w: np.exp(-(d / w) ** 2); sample = lambda G, i, j: np.stack([map_coordinates(G[..., k], [i, j], order=3, mode='nearest') for k in range(3)], -1)
def cloud(shape, sy, sx, seed): a = gaussian_filter(np.random.default_rng(seed).normal(size=shape), (sy, sx), mode=('nearest', 'wrap')); return a / a.std()
def frame(P, wrap):
    a = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) if wrap else np.gradient(P, axis=1); b = np.gradient(P, axis=0)
    if wrap: a[:, 0] = P[:, 1] - P[:, -2]; a[:, -1] = a[:, 0]
    return unit(np.cross(b, a)), a, b
class Soft:
    def __init__(s): s.l = {k: [] for k in 'PNTMCF'}; s.n = 0
    def put(s, P, N, T, M, C, F):
        for k, v in zip('PNTMC', (P, N, T, M, C)): s.l[k].append(np.asarray(v, float))
        s.l['F'].append(np.asarray(F, int) + s.n); s.n += len(P)
    def patch(s, G, ao, box, i, j, metre, height, stitch, wrap=False, side=1):
        m, n = G.shape[:2]; x0, y0, w, h = box; I, J = np.meshgrid(i, j, indexing='ij'); P = sample(G, I, J)
        if wrap: P[:, -1] = P[:, 0]
        N = frame(P, wrap)[0] * side; U = (J / (n - 1) * (w - 3) + x0 + 1.5) / W; V = 1 - (I / (m - 1) * (h - 3) + y0 + 1.5) / HH; r, c = P.shape[:2]; k = np.arange(r * c).reshape(r, c); a, b, d, e = k[:-1, :-1].ravel(), k[:-1, 1:].ravel(), k[1:, 1:].ravel(), k[1:, :-1].ravel(); F = np.concatenate([np.stack([a, e, d], 1), np.stack([a, d, b], 1)]); F = F if side > 0 else F[:, ::-1]; f = lambda x: x.reshape(-1, x.shape[-1]); s.put(f(P), f(N), f(np.stack([U, V], -1)), f(np.stack(metre(I, J), -1)) + [2, 1], np.zeros((r * c, 1)), F)
        ty, tx = np.mgrid[0:h, 0:w]; fi, fj = np.clip((ty - 1) / (h - 3), 0, 1) * (m - 1), np.clip((tx - 1) / (w - 3), 0, 1) * (n - 1); H = sample(G, fi, fj); hn, ha, hb = frame(gaussian_filter(H, (1, 1, 0)), wrap); hn *= side; X, Y = metre(fi, fj); z = height(X, Y); mx, my = (np.maximum(np.linalg.norm(q, axis=-1), 1e-5) for q in (ha, hb)); hn = unit(hn - unit(ha) * (np.gradient(z, axis=1) / mx)[..., None] - unit(hb) * (np.gradient(z, axis=0) / my)[..., None]); nor[y0:y0 + h, x0:x0 + w] = hn
        up = gaussian_filter(H, (9, 9, 0)); bump = np.clip(((H - up) * hn).sum(-1) / .004, -1, 1); a_ = gaussian_filter(map_coordinates(ao, [fi, fj], order=1), 1.4); orm[y0:y0 + h, x0:x0 + w] = np.stack([np.clip(a_ * (1 + .3 * bump) * (1 - .5 * step(0, -.0016, z)), .05, 1), np.clip(stitch(X, Y) / .012, 0, 1), .5 + .5 * bump], -1)
    def done(s, name):
        for k, v in s.l.items(): out[f'{name}.{k}'] = np.concatenate(v)
        print(name, len(out[name + '.F']), 'triangles', out[name + '.P'].min(0).round(3), out[name + '.P'].max(0).round(3))
CUT = dict(over=dict(pocket=(.17, .60, .080, .028), breast=1, lapel=.30, belt=0, buttons=(.16, .30, .44, .58, .72)), short=dict(pocket=(.15, .47, .070, .070), breast=1, lapel=.0, belt=0, buttons=(.05, .18, .31, .44, .57)), flare=dict(pocket=(.19, .50, .062, .012), breast=0, lapel=.22, belt=.36, buttons=(.12, .22, .32, .43, .55)))
for q, (name, K) in enumerate(CUT.items()):
    d = np.load(f'{HERE}/out/{name}.npz'); G, rest, neck, t, ao = d['body'], d['rest'], int(d['neck']), d['t'], d['ao']; m, n = G.shape[:2]; X0 = q * 512; me = Soft()
    for _ in range(2): G[1:-1, 1:-1] = G[1:-1, 1:-1] * .5 + (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) * .125
    s_ = gaussian_filter1d(G, 6, axis=1, mode='nearest'); k = step(neck + 5, neck - 1, np.arange(m))[:, None, None]; G = G * (1 - k) + s_ * k
    circ = np.linalg.norm(np.diff(rest, axis=1), axis=-1).sum(1); y_ = t - t[neck]; hem = y_[-1]; at = lambda I: np.interp(I, np.arange(m), circ); cy = lambda Y: np.interp(Y, y_, circ)
    metre = lambda I, J: ((J / (n - 1) - .5) * at(I), np.interp(I, np.arange(m), y_))
    px, py, pw, ph = K['pocket']
    def pocket(X, Y, x=None, y=None, w=None, h=None): F = cy(Y) / 2 - abs(X); return np.maximum(abs(F - (x or px)) - (w or pw), abs(Y - (y or py)) - (h or ph))
    chest = lambda X, Y: np.maximum(np.maximum(abs(cy(Y) / 2 - abs(X) - .13) - .050, abs(Y - .19) - .011), (X < 0) * 9.) if K['breast'] else np.full(X.shape, 9.)
    lap = lambda X, Y: (cy(Y) / 2 - abs(X)) - .115 * np.clip(1 - Y / K['lapel'], 0, 1) if K['lapel'] else np.full(X.shape, 9.) # below 0 on the lapel
    def height(X, Y):
        f = cy(Y) / 2 - abs(X); s = abs(X); z = .0016 * step(.034, .031, f) * (Y > 0) - .0016 * rib(f - .0335, .002) * (Y > 0) + .0014 * step(hem - .032, hem - .029, Y) - .0016 * rib(Y - (hem - .0315), .002) - .0022 * rib(Y, .0026) - .0018 * rib(s - cy(Y) * .25, .0022) * (Y > .10) - .0014 * rib(Y - .15, .0022) * (s < cy(Y) * .23)
        for e in (pocket(X, Y), chest(X, Y)): z += .0028 * step(.0005, -.0012, e) - .0026 * rib(e - .0018, .0018)
        e = lap(X, Y); on = (Y > 0) * (Y < (K['lapel'] or 0)); z += on * (.0034 * step(.001, -.002, e) - .0030 * rib(e - .0025, .0028))
        if K['belt']: e = abs(Y - K['belt']) - .020; z += .0034 * step(.0004, -.0014, e) - .0036 * rib(e - .002, .0022)
        return z
    def stitch(X, Y):
        f = cy(Y) / 2 - abs(X); e = np.minimum.reduce([abs(f - .006) + 9 * (Y < 0), abs(f - .030) + 9 * (Y < 0), abs(Y - hem + .028), abs(pocket(X, Y) + .004), abs(chest(X, Y) + .003), abs(lap(X, Y) + .005) + 9 * ((Y < 0) | (Y > (K['lapel'] or 0)))]); return np.minimum(e, abs(abs(Y - K['belt']) - .016)) if K['belt'] else e
    fold = int(np.argmax(rest[:neck + 1].mean(1)[:, 1])); rows = np.array([0, fold * .5, fold, neck, neck + 3, neck + 7, neck + 12, neck + 20, neck + (m - neck) * .52, neck + (m - neck) * .76, m - 1.]); cols = np.linspace(0, n - 1, 19); me.patch(G, ao[..., 1] if 0 else ao.mean(-1) * .4 + ao.max(-1) * .6, (X0, 0, 512, 640), rows, cols, metre, height, stitch)
    mid = G[neck:].reshape(-1, 3).mean(0); P_, N_ = me.l['P'][0], me.l['N'][0]; w = ((P_ - [0, P_[:, 1].mean(), 0]) * N_ * [1, 0, 1]).sum()
    if w < 0: me.l['N'][0] = -N_; me.l['F'][0] = me.l['F'][0][:, ::-1]; nor[0:640, X0:X0 + 512] *= -1
    for g, (B, ab) in enumerate(zip(d['sleeves'], d['aos'])):
        B = np.concatenate([B, B[:, :1]], 1); ab = np.concatenate([ab, ab[:, :1]], 1)
        for _ in range(2): B[1:-1] = B[1:-1] * .5 + (B[:-2] + B[2:]) * .25
        ms, ns = B.shape[:2]; L = np.linalg.norm(np.diff(B.mean(1), axis=0), axis=1).sum(); rr = np.linalg.norm(np.diff(B, axis=1), axis=-1).sum(1); mt = lambda I, J: ((J / (ns - 1) - .5) * np.interp(I, np.arange(ms), rr) + 2 + g, I / (ms - 1) * L + .3)
        hs = lambda X, Y: .0014 * step(L + .3 - .075, L + .3 - .072, Y) - .0018 * rib(Y - (L + .3 - .0745), .002) - .0016 * rib(X - 2 - g - .02, .002); st = lambda X, Y: np.minimum(abs(Y - (L + .3 - .070)), abs(Y - (L + .3 - .006)))
        k0 = len(me.l['P']); me.patch(B, ab.max(-1), (X0 + g * 256, 640, 256, 384), np.array([0, 2, 6, ms * .32, ms * .55, ms * .8, ms - 1.]), np.linspace(0, ns - 1, 9), mt, hs, st, True); P_, N_ = me.l['P'][k0], me.l['N'][k0]; c = B.mean(1).mean(0)
        if ((P_ - [c[0], P_[:, 1].mean(), c[2]]) * N_ * [1, 0, 1]).sum() < 0: me.l['N'][k0] = -N_; me.l['F'][k0] = me.l['F'][k0][:, ::-1]; nor[640:1024, X0 + g * 256:X0 + g * 256 + 256] *= -1
    for y in K['buttons']: # buttons, all shut
        i = int(np.argmin(abs(y_ - y) + 9 * (np.arange(m) < neck))); p = G[i, 1] * .5 + G[i, -2] * .5; p = p + [0, 0, .004]; b = lathe([(.0115, 0), (.0095, .0028), (0, .0018)], 8, kind='iron').at(p[0], p[1], max(G[i, 1][2], G[i, -2][2]) + .0015, rx=PI / 2); me.put(b.P, b.N, np.full((len(b.P), 2), .001), b.U + 3, np.ones((len(b.P), 1)), b.F)
    me.done(name)
# ---- the face. y up, 0 between the eyes; th 0 is the front
m, n = 260, 440; Y = np.linspace(.152, -.232, m)[:, None]; th = np.linspace(-PI, PI, n + 1)[None]; at = lambda *k: np.interp(Y, *zip(*sorted(k))); smooth = lambda a: gaussian_filter1d(a, 7, axis=0, mode='nearest')
wide = smooth(at((.152, .094), (.13, .101), (.08, .104), (0, .102), (-.06, .097), (-.115, .083), (-.145, .076), (-.18, .090), (-.232, .104))); deep = smooth(at((.152, .0045), (.142, .030), (.115, .068), (.07, .092), (0, .102), (-.06, .097), (-.115, .080), (-.145, .070), (-.18, .078), (-.232, .088)))
sx, cz = np.sin(th), np.cos(th); X = wide * np.sign(sx) * abs(sx) ** .90; Z = deep * np.sign(cz) * abs(cz) ** .92; X, Z = np.broadcast_to(X, (m, n + 1)).copy(), np.broadcast_to(Z, (m, n + 1)).copy(); YY = np.broadcast_to(Y, X.shape).copy(); fr = np.clip(cz, 0, 1) ** .5; wr = lambda sy, sx_, seed: np.concatenate([(a := cloud((m, n), sy, sx_, seed)), a[:, :1]], 1)
r = .0095 * np.exp(-(X / .015) ** 2 - ((Y + .026) / .030) ** 2) * fr + .004 * np.exp(-((Y - .034) / .016) ** 2) * fr - .0075 * fr * np.exp(-((abs(X) - .044) / .022) ** 2 - ((Y + .002) / .018) ** 2) + .005 * np.exp(-(X / .032) ** 2 - ((Y + .112) / .018) ** 2) * fr - .0035 * fr * np.exp(-(X / .05) ** 2 - ((Y + .084) / .007) ** 2) # what lies under the cloth: a brow, a nose, a chin
ridge = lambda a: 1 - np.clip(abs(a) * 1.4, 0, 1) ** .8; neck_ = np.exp(-((Y + .150) / .045) ** 2); r += .0062 * neck_ * np.sin(th * 17 + 1.3 * wr(30, 14, 1)) * (.6 + .4 * wr(26, 12, 2)); r += .0040 * step(-.15, -.232, Y) * np.sin(th * 9 + 1.6 * wr(40, 18, 3)) # drawn together where the neck will be
for s in (-1, 1): dx, dy = X - s * .098, Y - .150; a = np.arctan2(-dy, -dx * s + .004); q = np.hypot(dx, dy); r += .0050 * np.exp(-q / .060) * np.sin(a * 15 + 1.0 * wr(14, 14, 5 + s)) * step(.004, .02, q) # folds run down from both corners
r += .0030 * ridge(wr(5, 26, 11)) * (.35 + .65 * step(-.02, -.09, Y)) * (1 - .55 * np.exp(-(X / .06) ** 2 - ((Y - .0) / .03) ** 2)) + .0022 * ridge(wr(16, 6, 12)) * np.clip(1 - fr, .25, 1) + .0006 * wr(3, 3, 13) - .002
pull = np.exp(-((Y + .088) / .010) ** 2) * (abs(X) < .066) * fr; r += .0022 * pull * np.cos(X / .0165 * TAU + PI) # the row of stitches draws the cloth into small waves
base = np.stack([X, YY, Z], -1); N0 = frame(base, True)[0]; N0 *= np.sign((N0 * (base * [1, 0, 1])).sum()); G = base + N0 * r[..., None]; G[:, -1] = G[:, 0]; mid = n // 2; G[..., 2] -= G[int(np.argmin(abs(Y[:, 0]))), mid, 2]; cav = np.clip((r - gaussian_filter(r, (7, 7), mode=('nearest', 'wrap'))) / .003, -1, 1); ao = np.clip(.86 + .30 * cav, .2, 1) * (1 - .25 * neck_)
metre = lambda I, J: ((J / n - .5) * .60 + 4, I / (m - 1) * .40 + 2); me = Soft(); rows = np.interp(np.linspace(0, 1, 24), [0, .10, .8, 1], [0, 8, 200, m - 1]); cols = np.interp(np.linspace(-1, 1, 32), [-1, -.62, 0, .62, 1], [0, n * .25, n * .5, n * .75, n])
hz = lambda X, Y: .0020 * step(2.385, 2.388, Y) * 0 + .0014 * step(2.376, 2.379, Y) - .0016 * rib(Y - 2.3755, .002) - .0022 * rib(abs(X - 4) - .150, .0022) - .0020 * rib(Y - 2.006, .0022); sz = lambda X, Y: np.minimum(np.minimum(abs(Y - 2.381), abs(abs(X - 4) - .146)), abs(Y - 2.011))
me.patch(G, ao, (1536, 0, 512, 768), rows, cols, metre, hz, sz, True); P_, N_ = me.l['P'][0], me.l['N'][0]
if ((P_ - P_.mean(0)) * N_ * [1, 0, 1]).sum() < 0: me.l['N'][0] = -N_; me.l['F'][0] = me.l['F'][0][:, ::-1]; nor[0:768, 1536:] *= -1
me.done('face')
# the eight stitches of its mouth, one after the other: waxed thread, in at the top, out at the bottom, each drawn tight
def front(x, y): i = int(np.argmin(abs(Y[:, 0] - y))); a = G[i, mid - 90:mid + 91]; k = np.argsort(a[:, 0]); return float(np.interp(x, a[k, 0], a[k, 2]))
st = []; rr = np.random.default_rng(6)
for i in range(8):
    x = -.0578 + .0165 * i; a, b = np.array([x - .0012 + rr.normal(0, .0006), -.0782 + rr.normal(0, .0008)]), np.array([x + .0016 + rr.normal(0, .0006), -.0985 + rr.normal(0, .0008)]); pts = []
    for t in np.linspace(0, 1, 9): c = a + (b - a) * t; pts.append((c[0], c[1], front(*c) - .0016 + .0036 * min(1, math.sin(PI * t) * 2.2)))
    s_ = tube(pts, .00125, 6, (0, 0), kind='rope', col=(.020, .014, .010), rough=.7); st.append(s_)
assert len({len(q.F) for q in st}) == 1; s_ = add(st)
for a in 'PNUCMAF': out['stitch.' + a] = getattr(s_, a)
np.savez(HERE + '/out/soft.npz', **out); Image.fromarray(np.uint8(np.clip(unit(nor) * .5 + .5, 0, 1) * 255)).save(HERE + '/out/soft_n.png'); Image.fromarray(np.uint8(np.clip(orm, 0, 1) * 255)).save(HERE + '/out/soft_r.png')
