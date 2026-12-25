"""How a mask is made: a shell of paper strips over clay, painted with a brush, worn. Everything in metres, seen from the front: x to the right, y up, z towards who looks at it. The picture lies on it from the front, but pulled out a little where the wall falls away; ears, horns and leaves have a strip of their own beside it."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, pickle
import numpy as np, fast, outfit, things, paint
from paint import C, grey, step, mix, noise, TOP
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, distance_transform_edt
from scipy.spatial import Delaunay
N, FW, V, unit = 512, 394, things.V, things.unit
def spline(P, n=9):
    P = np.array(P, float); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); o = []
    for i in range(1, len(Q) - 2): t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate([*o, P[-1:]])
def head(id, y):
    """How far his hair goes to the back and to the sides, at the height of the string: [(x, z)] round the back, from his left to his right, in the measures of the mask"""
    d = pickle.load(open(f'{fast.OUT}{id}.fine.pkl', 'rb')); h = json.load(open(fast.OUT + 'crowd.json'))['people'][id]['poses']['photo']['head']; X = np.concatenate([q['X']['photo'][np.unique(q['all'])] for q in d['parts'] if q['name'] in ('face', 'hair')]); p = (X - h['at']) @ np.array(h['turn']).reshape(3, 3) - [0, .073, .102]; out = []
    for a in np.linspace(np.pi / 2, -np.pi / 2, 15): w = p[(np.abs(p[:, 1] - y(a)) < .010) & (np.hypot(p[:, 0], p[:, 2] + .10) < .13)]; e = np.array([np.sin(a), -np.cos(a)]); out.append(((w[:, [0, 2]] - [0, -.10]) @ e).max() + .0025)
    r = gaussian_filter1d(np.array(out), .8, mode='nearest'); a = np.linspace(np.pi / 2, -np.pi / 2, 15); return np.stack([np.sin(a) * r, -.10 - np.cos(a) * r], 1)
class Mould:
    def __init__(o, id, a, b, cy=0., deep=.112, back=.050, square=2.2, shape=None, seed=1, tie=.006, rise=.012):
        o.id, o.a, o.b, o.cy, o.seed, o.r = id, a, b, cy, seed, np.random.default_rng(seed); o.t_ = np.linspace(0, 2 * np.pi, 721); c, s = np.abs(np.cos(o.t_)), np.abs(np.sin(o.t_)); o.ring_ = gaussian_filter1d((((c / a) ** square + (s / b) ** square) ** (-1 / square) * (shape or (lambda t: 1))(o.t_))[:-1], 16, mode='wrap'); o.ring_ = np.r_[o.ring_, o.ring_[:1]]
        q = np.linspace(0, 1, 4001); z = np.sqrt(np.clip(1 - q ** 2.3, 0, 1)) * deep; S = np.r_[0, np.cumsum(np.hypot(np.diff(q) * o.ring_.mean(), np.diff(z)))]; o.q_, o.S_, o.p_ = q, S, .55 * q + .45 * S / S[-1]
        o.s = max(2 * a * 1.05 / FW, 2 * b * 1.05 / N); x, y = np.meshgrid((np.arange(FW) + .5 - FW / 2) * o.s, (N / 2 - np.arange(N) - .5) * o.s); t = np.arctan2(y, x); e = o.edge(t); p = np.hypot(x, y) / e; o.rho = np.where(p < 1, np.interp(p, o.p_, q), 1 + (p - 1) * .5); o.X, o.Y = o.rho * e * np.cos(t), o.rho * e * np.sin(t) + cy; k = np.interp(o.rho, q, S) / np.maximum(o.rho, 1e-4) / o.ring_.mean(); k = np.where(o.rho < .01, 1, k); o.U, o.W = o.X * k, (o.Y - cy) * k
        o.wall = deep * np.sqrt(np.clip(1 - o.rho ** 2.3, 0, 1)); o.Z = o.wall - back; o.back, o.deep = back, deep; o.C = np.zeros((N, FW, 3), 'f4'); o.H = np.zeros((N, FW), 'f4'); o.holes, o.parts = [], []; o.S, o.SH, o.at = np.full((N, N - FW, 3), 90, 'f4'), np.zeros((N, N - FW), 'f4'), 0; o.rub = np.zeros((N, FW), 'f4'); o.R = np.full((N, N), .80, 'f4'); o.tie, o.rise = (float(o.edge(np.array(0.))) * .955, tie), rise
    def edge(o, t): return np.interp(np.asarray(t) % (2 * np.pi), o.t_, o.ring_)
    def far(o, x, y): return np.hypot(x, y - o.cy) / o.edge(np.arctan2(y - o.cy, x))
    def flat(o, q): # where a place on the mask lies in the picture, in metres from its middle
        q = np.asarray(q, float); t = np.arctan2(q[:, 1] - o.cy, q[:, 0]); e = o.edge(t); p = np.interp(np.hypot(q[:, 0], q[:, 1] - o.cy) / e, o.q_, o.p_) * e; return np.stack([p * np.cos(t), p * np.sin(t)], 1)
    def back_(o, f): t = np.arctan2(f[:, 1], f[:, 0]); e = o.edge(t); p = np.interp(np.hypot(f[:, 0], f[:, 1]) / e, o.p_, o.q_) * e; return np.stack([p * np.cos(t), p * np.sin(t) + o.cy], 1)
    def uw(o, x, y): x, y = np.asarray(x, float), np.asarray(y, float); q = np.maximum(o.far(x, y), 1e-6); k = np.where(q < .01, 1, np.interp(q, o.q_, o.S_) / q / o.ring_.mean()); return x * k, (y - o.cy) * k # the same place, measured along the paper: what the brush knows
    def farw(o, u, v): return np.interp(np.hypot(u, v), o.S_, o.q_)
    def px(o, f): return np.stack([f[:, 0] / o.s + FW / 2, N / 2 - f[:, 1] / o.s], 1)
    def z(o, x, y): p = o.px(o.flat([[x, y]]))[0]; return float(map_coordinates(o.Z, [[p[1] - .5], [p[0] - .5]], order=1, mode='nearest')[0])
    # ---- clay ----
    def bump(o, x, y, a, b, h, p=2., tilt=0.): dx, dy = o.X - x, o.Y - y; c, s = np.cos(tilt), np.sin(tilt); q = np.abs((dx * c + dy * s) / a) ** p + np.abs((dy * c - dx * s) / b) ** p; o.Z += h * np.exp(-q * 1.1); return o
    def dome(o, x, y, a, b, h, k=.5): q = ((o.X - x) / a) ** 2 + ((o.Y - y) / b) ** 2; o.Z += h * np.clip(1 - q, 0, 1) ** k * step(1, .86, q); return o
    def ridge(o, P, w, h): d, t, _ = o.line(P); o.Z += h * np.exp(-(d / w) ** 2 * 1.1) * np.sin(np.clip(t, 0, 1) * np.pi) ** .5; return o
    def soften(o, k): o.Z = gaussian_filter(o.Z, k); return o
    # ---- paint ----
    def n(o, f, s=0, oc=1, sx=1., sy=1.): return noise(np.stack([o.U * sx, o.W * sy, np.full(o.X.shape, o.seed * 3.7 + s)], -1), f, (o.seed * 7 + s) % 900, oc)
    def line(o, P, smooth=True):
        """distance to a line through P, how far along it 0..1, and on which side"""
        P = spline(P) if smooth and len(P) > 2 else np.array(P, float); P = np.stack(o.uw(*P.T), 1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; best = np.full(o.X.shape, 9.); at = np.zeros(o.X.shape); sd = np.zeros(o.X.shape)
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]; e = b - a; l = max(e @ e, 1e-12); t = np.clip(((o.U - a[0]) * e[0] + (o.W - a[1]) * e[1]) / l, 0, 1); dx, dy = o.U - a[0] - e[0] * t, o.W - a[1] - e[1] * t; d = np.hypot(dx, dy); m = d < best; best = np.where(m, d, best); at = np.where(m, (L[i] + (L[i + 1] - L[i]) * t) / L[-1], at); sd = np.where(m, np.sign(e[0] * dy - e[1] * dx), sd)
        return best, at, sd
    def coat(o, col, k=None, streak=(1., .25), a=1., var=.10):
        """A layer put on with a wide brush"""
        th = .5 + .5 * o.n(300, 11, 2, *streak); c = np.array(col, 'f4') * grey(1 + var * (o.n(24, 12, 2) + .8 * (th - .5) * 2 * .6) + .03 * o.n(500, 13)); k = 1 if k is None else k; o.C = mix(o.C, c, np.broadcast_to(np.clip(k * a, 0, 1), o.X.shape)); o.H += .00012 * (th - .5) * k; return o
    def stroke(o, P, w, col, a=1., taper=1., dry=.25, wob=.0006, smooth=True):
        """One pull of the brush: thin at the ends, never quite even, hairs show where the paint ran out"""
        o.k_ = getattr(o, 'k_', 0) + 1; d, t, sd = o.line(P, smooth); w_ = w * ((1 - taper) + taper * np.sin(np.clip(t * .92 + .06, 0, 1) * np.pi) ** .55); d = d + wob * o.n(160, 20 + o.k_ % 17) + wob * .5 * o.n(420, 40); L = max(len(P), 2) * .03; h = noise(np.stack([sd * d / .0011, t * L * 30, np.full(d.shape, o.k_ * 1.7)], -1), 1., 60); k = step(w_ * .5 + .0005, w_ * .5 - .0005, d) * (1 - dry * step(.15, .75, h * .7 + (t - .45))); o.C = mix(o.C, np.array(col, 'f4') * grey(1 + .10 * h), k * a); o.H += .00022 * k * a * (1 + .5 * h); return o
    def dab(o, x, y, r, col, a=1., sq=1., tilt=0., rough=.10): o.k_ = getattr(o, 'k_', 0) + 1; x, y = o.uw(x, y); dx, dy = o.U - x, o.W - y; c, s = np.cos(tilt), np.sin(tilt); q = np.hypot(dx * c + dy * s, (dy * c - dx * s) / sq) / r + rough * o.n(150, 80 + o.k_ % 13); k = step(1.06, .94, q); o.C = mix(o.C, np.array(col, 'f4') * grey(1 + .10 * o.n(260, 93)), k * a); o.H += .00018 * k * a; return o
    def soft(o, x, y, a, b, col, k=1., p=2.): x, y = o.uw(x, y); q = np.abs((o.U - x) / a) ** p + np.abs((o.W - y) / b) ** p; o.C = mix(o.C, np.array(col, 'f4') * grey(1 + .08 * o.n(120, 95, 2)), k * np.exp(-q * 1.2) * (.85 + .3 * o.n(60, 96, 2)).clip(0, 1.1)); return o
    def ring(o, x, y, r, w, col, sq=1., a=1.): t = np.linspace(0, 2 * np.pi, 26); return o.stroke(np.stack([x + np.cos(t) * r, y + np.sin(t) * r * sq], 1), w, col, a, 0., .2, smooth=False)
    def hole(o, P): o.holes.append(np.array(P, float)); return o
    def eye(o, x, y, a, b, tilt=0., n=16, almond=1.): t = np.linspace(0, 2 * np.pi, n, endpoint=False); e = np.stack([a * np.cos(t), b * np.sin(t) * (np.abs(np.sin(t)) ** (almond - 1) if almond != 1 else 1)], 1); c, s = np.cos(tilt), np.sin(tilt); return o.hole(np.stack([x + e[:, 0] * c - e[:, 1] * s, y + e[:, 0] * s + e[:, 1] * c], 1))
    # ---- what time did ----
    def finish(o, chips=1., dirt=1., soot=.25, print_=True):
        r = o.r; lay = np.zeros((N, FW), 'f4') # strips of torn paper under the paint
        for i in range(60): x, y, t = r.uniform(-1.5 * o.a, 1.5 * o.a), r.uniform(-1.4 * o.b, 1.4 * o.b), r.uniform(0, np.pi); u, v = (o.U - x) * np.cos(t) + (o.W - y) * np.sin(t), (o.W - y) * np.cos(t) - (o.U - x) * np.sin(t); j = .0014 * noise(np.stack([o.U, o.W, 0 * o.X + i], -1), 170, 5, 2); lay += .00022 * step(0, .0009, np.minimum(r.uniform(.022, .042) - np.abs(u) + j, r.uniform(.010, .017) - np.abs(v) + j))
        for k in (1, -1): x, y = o.tie; u, v = o.uw(k * x, y); o.Z += .0016 * np.exp(-(((o.U - u) / .0026) ** 2 + ((o.W - v) / .0028) ** 2)); o.dab(k * x, y, .0044, C(70, 58, 46), .8, 1.).dab(k * x, y, .0030, C(126, 116, 98), 1, .9, .5, .2).stroke([[k * x - k * .001, y - .003], [k * x + k * .0005, y + .003]], .0012, C(78, 68, 54)) # the knot of the string
        o.H += lay - lay.mean(); Z = o.Z + .0011 * o.n(34, 101, 2) + .0004 * o.n(110, 102, 2); o.Z = Z; lo = gaussian_filter(Z, 7); up = np.clip((Z - lo) / .0022, -1, 1); near = np.minimum.reduce([np.full(o.X.shape, 9.), *[o.line(np.r_[h, h[:1]], False)[0] for h in o.holes]]); here = step(-.10, .45, o.n(13, 109, 2))
        o.C *= grey(1 - .30 * dirt * np.clip(-up, 0, 1) - .12 * dirt * (.5 + .5 * o.n(15, 103, 2)) * step(.06, .0, o.wall) - .30 * soot * step(.012, .002, near)) # dirt lies in the hollows, fingers left some round the eyes
        w = .62 * np.clip(up, 0, 1) + .50 * here * step(.030, .002, o.wall) + .5 * step(.0030, .0012, o.wall) + .30 * step(.005, .0, near) * here + .42 * o.n(46, 104, 3) + .24 * o.n(180, 105, 2) + o.rub; k = step(.80 / chips, .85 / chips, w); under = step(.93 / chips, .98 / chips, w); pr = np.sin(o.W * 2 * np.pi / .0030) > .1; word = noise(np.stack([o.U * 900, np.floor(o.W / .0030) * 7.3, 0 * o.X], -1), 1., 106); news = C(140, 130, 108) * grey(1 + .05 * o.n(60, 107)); news = mix(news, C(70, 66, 60), .75 * pr * (word > -.25) * print_)
        o.C *= grey(1 - .22 * step(.74 / chips, .79 / chips, w) * (1 - k)); o.C = mix(mix(o.C, C(152, 146, 132) * grey(1 + .06 * o.n(300, 108)), k), news, under); o.H -= .00035 * k + .0002 * under; o.C = np.clip(o.C, 0, TOP); o.R[:, :FW] = np.clip(.60 + .05 * o.n(30, 110, 2) + .30 * k + .02 * lay / .0002, .3, .95); return o # chalk under the paint, the newspaper under the chalk
    # ---- cut paper, horns, hair: beside the face in the picture ----
    def room(o, h, w=1., x=0.):
        """A place in the strip, h pixels high: gives s, t from 0 to 1 and takes the paint. -> (x0, y0, w, h) in the cell"""
        W = N - FW - 4; x0, y0, w_ = FW + 2 + int(W * x), o.at, int(W * w) - 2; o.at += h if x + w > .99 else 0; assert o.at <= N, f'{o.id}: the strip is full'; s, t = np.meshgrid((np.arange(w_) + .5) / w_, 1 - (np.arange(h) + .5) / h); return (x0, y0 + 1, w_, h - 2), s, t
    def lay(o, box, col, H=None):
        x, y, w, h = box; col = np.broadcast_to(col, (h + 2, w, 3)) if np.ndim(col) < 3 else col; o.S[y - 1:y - 1 + h + 2, x - FW:x - FW + w] = np.clip(col, 0, TOP)
        if H is not None: o.SH[y - 1:y - 1 + h + 2, x - FW:x - FW + w] = H
    def tex(o, s, t, f, seed=0, oc=1): return noise(np.stack([s * f, t * f, np.full(s.shape, o.seed + seed * 1.3)], -1), 1., 200 + seed, oc)
    def sheet(o, P, box, round_=False, s=None, t=None):
        """(a, b, 3) points: a rises, b goes right -> a part with its picture. Its outside is the side to be seen: away from its middle when it is round, else to the front"""
        a, b = P.shape[:2]; S_, T_ = np.meshgrid(np.linspace(0, 1, b) if s is None else s, np.linspace(0, 1, a) if t is None else t); x, y, w, h = box; uv = np.stack([x + .5 + S_ * (w - 1), y + h - .5 - T_ * (h - 1)], -1); v, f, u = things.grid(P, uv, False); g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); c = np.repeat(P.mean(1), b, 0) if round_ else v - (0, 0, 1); f = f[:, ::-1] if ((v - c)[f].mean(1) * g).sum() < 0 else f; f = f[np.linalg.norm(g, axis=1) > 1e-10]; o.parts.append((v, f, u)); return o
    def follow(o, path, side, wide, box, prof, cup=0., n=(8, 4), curl=0.):
        """Something cut from paper that follows a way: prof(t) its width 0..1, cup: how hollow, curl: how much the edges roll"""
        c = spline(path, 10); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; t = np.linspace(0, 1, n[0] + 1); q = np.stack([np.interp(t * L[-1], L, c[:, i]) for i in range(3)], 1); d = unit(np.gradient(q, axis=0)); s = np.linspace(-1, 1, n[1]); side = V(*side); P = []
        for k, a, e in zip(t, q, d): x = unit(side - e * (side @ e)); z = np.cross(x, e); P.append([a + x * (wide / 2 * prof(k) * j) + z * ((cup * (j * j - .4) + curl * j * k) * prof(k)) for j in s])
        return o.sheet(np.array(P), box)
    def cut(o, at, along, side, long, wide, box, prof, bend=0., cup=0., n=(6, 3), twist=0., curl=1.5):
        """The same, straight from `at` along; bend: how far the tip comes forward"""
        at, d, x = V(*at), unit(V(*along)), V(*side); x = unit(x - d * (x @ d)); z = np.cross(x, d); s = np.linspace(-1, 1, n[1]); P = []
        for k in np.linspace(0, 1, n[0] + 1): c, q = np.cos(twist * k), np.sin(twist * k); P.append([at + d * long * k + (x * c + z * q) * (wide / 2 * prof(k) * j) + z * (bend * k ** curl + cup * (j * j - .4) * prof(k)) for j in s])
        return o.sheet(np.array(P), box)
    def tube(o, path, r, box, n=8, flat=1., up=(0, 0, 1)): path = np.array(path, float); m = len(path); g = things.tube(path, np.broadcast_to(r, m), n, up=up, flat=flat, caps=False); return o.sheet(g[0].reshape(m, n + 1, 3), box, True)
    # ---- to triangles ----
    def mesh(o, g=.0050):
        inside = lambda p, h: np.array([sum(((a[1] > y) != (b[1] > y)) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(h, np.roll(h, -1, 0))) % 2 for x, y in p], bool); H = [o.flat(h) for h in o.holes]; X, Y = np.meshgrid(np.arange(-.2, .2, g), np.arange(-.2, .2, g * .87)); X = X + (np.arange(len(X)) % 2)[:, None] * g / 2; p = np.stack([X.ravel(), Y.ravel()], 1); on = lambda q: np.hypot(*q.T) / o.edge(np.arctan2(q[:, 1], q[:, 0])); p = p[on(p) < .972]; t = np.linspace(0, 2 * np.pi, 90, endpoint=False); e = o.edge(t) * .9985; rim = np.stack([np.cos(t) * e, np.sin(t) * e], 1)
        for h in H: p = p[~inside(p, h)]; d = np.linalg.norm(p[:, None] - np.concatenate([h, (h + np.roll(h, 1, 0)) / 2])[None], axis=2).min(1); p = p[d > g * .5]
        q = np.concatenate([p, rim, *H]); f = Delaunay(q).simplices; c = q[f].mean(1); k = on(c) < .9995
        for h in H: k &= ~inside(c, h)
        f = f[k]; e = q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]]; f = np.where((e[0][:, 0] * e[1][:, 1] - e[0][:, 1] * e[1][:, 0] < 0)[:, None], f[:, ::-1], f); px = o.px(q); return np.c_[o.back_(q), map_coordinates(o.Z, [px[:, 1] - .5, px[:, 0] - .5], order=1, mode='nearest')], f, px
    def band(o, wide=.0050):
        """The string round the back of his head; and where it lies when the mask has come down: loose, behind the paper"""
        box, s, t = o.room(12); o.lay(box, C(112, 100, 80) * grey(.72 + .36 * np.sin((s * 44 + t * 1.6) * 2 * np.pi) + .1 * o.tex(s, t, 30, 3))); x, y0 = o.tie; y = lambda a: y0 + o.rise * np.cos(a); q = head(o.id, y); a = np.linspace(np.pi / 2, -np.pi / 2, len(q)); z0 = o.z(x, y0) - .004; end = lambda k: [[k * (x - .006), z0], [k * (x * .55 + abs(q[0, 0]) * .45), z0 * .45 - .055]]; way = np.r_[[(*e, y0) for e in end(1)], np.c_[q, y(a)], [(*e, y0) for e in end(-1)[::-1]]]; P = np.stack([np.stack([way[:, 0], way[:, 2] + k * wide / 2, way[:, 1]], 1) for k in (-1, 1)])
        i = np.linspace(-1, 1, len(way)); drop = np.stack([-i * x * .96, y0 - .055 * (1 - i ** 2) ** .8, z0 - .012 * (1 - i ** 2) - .003 * np.sin(i * 9)], 1); D = np.stack([drop + [0, k * wide / 2, 0] for k in (-1, 1)]); n = sum(len(v) for v, _, _ in o.parts); o.sheet(P, box, False); v, f, u = o.parts[-1]; c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = V(0, 0, -.10); o.parts[-1] = v, np.where((((v[f].mean(1) - m) * c).sum(1) < 0)[:, None], f[:, ::-1], f), u; o.loose = (n, D.reshape(-1, 3)); return o
