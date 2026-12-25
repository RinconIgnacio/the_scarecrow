"""Shapes out of numbers, after art/things/hard.py: a part carries places, normals, a uv in metres (u along the grain), its colour (linear), how rough, how much metal, its kind, one number of its own, and the shade of its corners."""
import math
import numpy as np
PI = math.pi; TAU = 2 * PI
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
# what src/gear.js draws on each: W is the width of a board in metres or how thick a rope is, else unused
KIND = {k: i for i, k in enumerate('japan iron metal leather linen wood cotton rope boards wicker wire ivory seeds rush chalk bale'.split())}
class S:
    def __init__(s, P, F, U=None, N=None, col=(1, 1, 1), rough=.5, metal=0, kind='iron', deg=38, W=0):
        s.P = np.asarray(P, float).reshape(-1, 3); s.F = np.asarray(F, int).reshape(-1, 3); s.U = np.asarray(U, float).reshape(-1, 2) if U is not None else s.P[:, [0, 1]] + s.P[:, [2, 2]]
        a, b, c = (s.P[s.F[:, i]] for i in range(3)); ok = np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11; s.F = s.F[ok]
        if N is None: s.crease(deg)
        else: s.N = np.asarray(N, float).reshape(-1, 3)
        n = len(s.P); s.C = np.tile(np.array(col, float), (n, 1)); s.M = np.tile([rough, metal, KIND[kind], W], (n, 1)).astype(float); s.A = np.ones(n)
    def crease(s, deg): # normals smooth over soft edges, split over hard ones
        a, b, c = (s.P[s.F[:, i]] for i in range(3)); fn = np.cross(b - a, c - a); un = unit(fn); key = np.unique(np.round(s.P * 2e5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); at = {}; cor = key[s.F]
        for i, t in enumerate(cor):
            for k in t: at.setdefault(int(k), []).append(i)
        lim = math.cos(math.radians(deg)); P, U, N, F, seen = [], [], [], [], {}
        for i, t in enumerate(s.F):
            o = []
            for j in range(3):
                near = np.array(at[int(cor[i, j])]); g = near[un[near] @ un[i] > lim]; n = fn[g].sum(0); n /= max(np.linalg.norm(n), 1e-15); k = (int(t[j]), *np.round(n * 200).astype(int))
                if k not in seen: seen[k] = len(P); P.append(s.P[t[j]]); U.append(s.U[t[j]]); N.append(n)
                o.append(seen[k])
            F.append(o)
        s.P, s.U, s.N, s.F = np.array(P), np.array(U), np.array(N), np.array(F)
    def at(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1):
        R = np.eye(3)
        for a, (i, j) in ((rx, (1, 2)), (ry, (2, 0)), (rz, (0, 1))): m = np.eye(3); c, q = math.cos(a), math.sin(a); m[i, i] = m[j, j] = c; m[i, j] = -q; m[j, i] = q; R = m @ R
        s.P = s.P @ R.T * k + [x, y, z]; s.N = s.N @ R.T; return s
def add(l):
    o = S.__new__(S); n = np.cumsum([0] + [len(s.P) for s in l]); o.F = np.concatenate([s.F + k for s, k in zip(l, n)])
    for a in 'PNUCMA': setattr(o, a, np.concatenate([getattr(s, a) for s in l]))
    return o
def rings(R, closed=True, caps=(0, 0), U=None, look=None, **k): # rows of points, each row a ring. look: which way it faces if it is not closed; else away from its own middle
    R = np.asarray(R, float); m, n = R.shape[:2]; R2 = np.concatenate([R, R[:, :1]], 1) if closed else R; w = R2.shape[1]; d = np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(R2, axis=1), axis=-1), 1)], 1); e = np.concatenate([np.zeros((1, w)), np.cumsum(np.linalg.norm(np.diff(R2, axis=0), axis=-1), 0)], 0); UV = np.stack([np.broadcast_to(d.max(0), d.shape) if U is None else d, np.broadcast_to(e.mean(1, keepdims=True), e.shape)], -1); P = R2.reshape(-1, 3); UV = UV.reshape(-1, 2); F = [t for i in range(m - 1) for j in range(w - 1) for t in ((i * w + j, i * w + j + 1, (i + 1) * w + j + 1), (i * w + j, (i + 1) * w + j + 1, (i + 1) * w + j))]
    if k.get('kind') in ('wood', 'leather'): UV = UV[:, ::-1]
    if k.get('kind') == 'rope': UV = UV / [max(d.max(), 1e-9), 1] # once round is 1
    P, UV = list(P), list(UV)
    for c, i, f in ((caps[0], 0, 1), (caps[1], m - 1, 0)):
        if c: k0 = len(P); P.append(R[i].mean(0)); UV.append((0, 0)); F += [(i * w + j + 1, i * w + j, k0) if f else (i * w + j, i * w + j + 1, k0) for j in range(w - 1)]
    q = np.array(P); t = np.array(F); a, b, c = q[t[:, 0]], q[t[:, 1]], q[t[:, 2]]; n = np.cross(b - a, c - a); way = (n @ np.array(look, float)).sum() if look is not None else (n * ((a + b + c) / 3 - q.mean(0))).sum()
    if way < 0: F = [(i, l, j) for i, j, l in F]
    return S(P, F, UV, **k)
def lathe(pr, n=24, **k): # (radius, height), from the bottom up on the outside
    a = np.linspace(0, TAU, n, endpoint=False); return rings([[(r * math.sin(t), y, r * math.cos(t)) for t in a] for r, y in pr][::-1], **k)
def tube(path, r, n=8, caps=(1, 1), flat=1, up=None, **k):
    P = np.asarray(path, float); r = np.broadcast_to(r, len(P)); t = unit(np.gradient(P, axis=0)); a = np.cross(t[0], up if up is not None else ((0, 1, 0) if abs(t[0][1]) < .9 else (1, 0, 0))); a = unit(a); R = []; th = np.linspace(0, TAU, n, endpoint=False)
    for p, q, w in zip(P, t, r): a = unit(a - q * (a @ q)); b = np.cross(q, a); R.append([p + a * math.cos(x) * w - b * math.sin(x) * w * flat for x in th])
    if k.get('kind') == 'rope' and 'W' not in k: k['W'] = float(np.max(r))
    return rings(R, caps=caps, **k)
def curve(p, n): # through the points
    P = np.array(p, float); P = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); o = []; m = len(P) - 3
    for u in np.linspace(0, m, n): i = min(int(u), m - 1); t = u - i; a, b, c, d = P[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def block(w, h, d, b=.002, n=2, power=8, **k): # a box with round edges
    rows = [(-h / 2, b)] + [(-h / 2 + b * (1 - math.cos(t)), b * (1 - math.sin(t))) for t in np.linspace(0, PI / 2, n + 1)[1:]]; rows += [(-y, i) for y, i in rows[::-1]]
    def ring(y, i): X, Z = w / 2 - i, d / 2 - i; r = min(b, X, Z); return [(sx * (X - r) + r * math.sin(a), y, sz * (Z - r) + r * math.cos(a)) for sx, sz, a0 in ((1, 1, 0), (1, -1, PI / 2), (-1, -1, PI), (-1, 1, 3 * PI / 2)) for a in (a0 + np.linspace(0, PI / 2, n + 1))]
    return rings([ring(y, i) for y, i in rows][::-1], caps=(1, 1), **k)
def oval(y, a, zf, zb, n=40, p=3.6): # a rounded rectangle at height y, its front at zf, its back at zb
    c, h = (zf + zb) / 2, (zf - zb) / 2; return [(a * np.sign(math.sin(t)) * abs(math.sin(t)) ** (2 / p), y, c + h * np.sign(math.cos(t)) * abs(math.cos(t)) ** (2 / p)) for t in np.linspace(0, TAU, n, endpoint=False)]
rng = np.random.default_rng(12)
def plank(w, h, d, b=.003, up=None, **k):
    """A block with its edges taken off: 24 corners, 44 triangles, 12 without the edges (b=0). The grain runs along its longest side, or along up."""
    s = np.array([w, h, d]) / 2; long = int(np.argmax(s)) if up is None else up; P, N, U, F = [], [], [], []; at = {}; o = rng.uniform(0, max(.1, min(2.5, 6.9 - 2 * max(s))), 2)
    for ax in range(3):
        a, c = [i for i in range(3) if i != ax]; g, q = (a, c) if a == long else (c, a) if c == long else ((a, c) if s[a] > s[c] else (c, a))
        for f in (-1, 1):
            k0 = len(P); shift = rng.uniform(0, 1, 2)
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = np.zeros(3); p[ax] = f * s[ax]; p[a] = i * (s[a] - b); p[c] = j * (s[c] - b); n = np.zeros(3); n[ax] = f; key = [0, 0, 0]; key[ax] = f; key[a] = i; key[c] = j; at[(ax, *key)] = len(P); P.append(p); N.append(n); U.append((p[g] + s[g] + o[0] + shift[0], p[q] + s[q] + (0 if k.get('kind') == 'boards' else o[1] + shift[1])))
            F.append((k0, k0 + 1, k0 + 2)); F.append((k0, k0 + 2, k0 + 3))
    if b:
        for ax in range(3): # the twelve edges run along ax
            a, c = [i for i in range(3) if i != ax]
            for i in (-1, 1):
                for j in (-1, 1): q = []; [q.append(at[(face, *[e if x == ax else i if x == a else j for x in range(3)])]) for e, face in ((-1, a), (1, a), (1, c), (-1, c))]; F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        for i in (-1, 1):
            for j in (-1, 1):
                for l in (-1, 1): F.append(tuple(at[(x, i, j, l)] for x in range(3)))
    P, N, F = np.array(P), np.array(N), np.array(F); t = P[F]; m = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); bad = (m * N[F].sum(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]; return S(P, F, U, N, **k)
def rod(a, b, r, n=8, r1=None, caps=(0, 0), **k):
    a, b = np.array(a, float), np.array(b, float); return tube([a, b], [r, r if r1 is None else r1], n, caps, **k)
def ring(R, r, n=20, m=6, a0=0, a1=TAU, wide=None, **k): # lies in the plane of y and z, its axis is x
    g = np.linspace(0, TAU, m, endpoint=False); w = wide or r; full = a1 - a0 > TAU - 1e-6; return rings([[(w * math.sin(q), (R + r * math.cos(q)) * math.cos(u), (R + r * math.cos(q)) * math.sin(u)) for q in g] for u in np.linspace(a0, a1, n + 1)], caps=(0, 0) if full else (1, 1), **k)
def disc(r, n=20, y=0, **k): a = np.linspace(0, TAU, n, endpoint=False); P = [(0, y, 0)] + [(r * math.sin(t), y, r * math.cos(t)) for t in a]; return S(P, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], [(x + .5, z + .5) for x, _, z in P], N=[(0, 1, 0)] * (n + 1), **k)
def sheet(P, U=None, **k): # a grid of points m x n, one side
    P = np.asarray(P, float); m, n = P.shape[:2]; q = lambda i, j: i * n + j; F = [t for i in range(m - 1) for j in range(n - 1) for t in ((q(i, j), q(i + 1, j), q(i + 1, j + 1)), (q(i, j), q(i + 1, j + 1), q(i, j + 1)))]; return S(P.reshape(-1, 3), F, np.zeros((m * n, 2)) if U is None else U, **k)
def ribbon(path, w, nor, **k): # a flat band along a path, its face along nor
    P = np.asarray(path, float); nn = np.broadcast_to(np.asarray(nor, float), P.shape); t = unit(np.gradient(P, axis=0)); s = unit(np.cross(nn, t)) * np.broadcast_to(np.asarray(w, float) / 2, (len(P),))[:, None]; return sheet(np.stack([P - s, P + s], 1), **k)
def bent(path, r, n=6, **k): return tube(curve(*path) if isinstance(path, tuple) else path, r, n, **k)
