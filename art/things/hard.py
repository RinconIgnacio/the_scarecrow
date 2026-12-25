"""Everything of hers that is not cloth: telephone, plug, fan, lamps, hooks, boots, hat. Numbers only, no Blender.   PY art/things/hard.py   writes out/hard.npz
Metres, y up. A part carries places, normals, a uv in metres, its colour (linear), how rough, how much metal, its kind, and the shade of its corners."""
import json, math, os, sys, time
import numpy as np
T0 = time.time(); HERE = os.path.dirname(os.path.abspath(__file__)); PI = math.pi; TAU = 2 * PI
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
KIND = dict(paint=0, bakelite=1, metal=2, leather=3, felt=4, wood=5, rubber=6)
BLACK, NICKEL, IVORY, IRON, BRASS = (.017, .0155, .015), (.42, .41, .39), (.36, .315, .225), (.060, .056, .052), (.30, .205, .085)
class S:
    def __init__(s, P, F, U=None, N=None, col=(1, 1, 1), rough=.5, metal=0, kind='paint', deg=38):
        s.P = np.asarray(P, float).reshape(-1, 3); s.F = np.asarray(F, int).reshape(-1, 3); s.U = np.asarray(U, float).reshape(-1, 2) if U is not None else s.P[:, [0, 1]] + s.P[:, [2, 2]]
        a, b, c = (s.P[s.F[:, i]] for i in range(3)); ok = np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11; s.F = s.F[ok]
        if N is None: s.crease(deg)
        else: s.N = np.asarray(N, float).reshape(-1, 3)
        n = len(s.P); s.C = np.tile(np.array(col, float), (n, 1)); s.M = np.tile([rough, metal, KIND[kind] / 8], (n, 1)).astype(float); s.A = np.ones(n)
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
def discs(holes, r, y, up=1, n=10): # small dark holes in a face
    return [lathe([(r, 0), (r * .8, .00012), (0, .00012)], n, look=(0, 1, 0), col=(.0006,) * 3, rough=1, kind='rubber', deg=10).at(x, y, z, rx=0 if up > 0 else PI) for x, z in holes]
BK = dict(col=BLACK, rough=.20, kind='bakelite'); parts = {}

# ---- the telephone. It looks to +z
b = [rings([oval(*r) for r in [(.0975, .048, .004, -.034), (.0970, .0525, .009, -.039), (.0945, .0555, .013, -.042), (.088, .060, .020, -.046), (.076, .067, .034, -.054), (.060, .0765, .053, -.064), (.046, .085, .069, -.073), (.034, .0915, .081, -.080), (.027, .0945, .0855, -.083), (.0235, .0955, .0865, -.084), (.0225, .1000, .0905, -.088), (.0205, .1020, .0925, -.090), (.0080, .1030, .0935, -.091), (.0050, .1015, .0920, -.0895), (.0045, .096, .087, -.084)]], caps=(1, 1), deg=50, **BK)]
b += [lathe([(.007, 0), (.0085, .001), (.0085, .0055), (.006, .006)], 12, col=(.012, .012, .012), rough=.9, kind='rubber').at(x, 0, z) for x in (-.078, .078) for z in (-.066, .068)]
for s in (-1, 1): # the cradle: two horns on each side and the plunger between them
    b.append(block(.030, .010, .046, .004, **BK).at(s * .046, .0985, -.015))
    for z in (-1, 1): b.append(tube(curve([(s * .046, .098, -.015 + z * .012), (s * .058, .1035, -.015 + z * .017), (s * .069, .1130, -.015 + z * .023), (s * .073, .1255, -.015 + z * .0265)], 9), [.0085, .0082, .0074, .0066, .006, .0055, .0052, .0048, .0030], 10, **BK))
    b.append(lathe([(.0048, 0), (.0048, .009), (.0038, .0105), (0, .0108)], 12, col=NICKEL, rough=.3, metal=1, kind='metal').at(s * .056, .0985, -.015))
tilt = math.atan2(.058, .056); dial = [] # built lying, face up
dial.append(lathe([(.0455, -.004), (.0455, .0015), (.0440, .0030), (.0415, .0030), (.0405, .0020)], 36, col=NICKEL, rough=.42, metal=1, kind='metal'))
dial.append(lathe([(.0408, .0018), (.0200, .0022), (0, .0022)], 36, look=(0, 1, 0), col=np.array(IVORY) * .7, rough=.66, kind='paint', deg=60))
A = [math.radians(118 - 27.6 * i) for i in range(10)]; HR, HO = .0282, .0066
for i, a in enumerate(A): dial += [lathe([(.0011, 0), (0, .0002)], 6, look=(0, 1, 0), col=(.03, .03, .032), rough=.7, kind='paint').at(math.cos(a) * HR + dx, .00215, -math.sin(a) * HR + dz) for dx, dz in ((0, 0), (.0022, .0008), (-.0021, .0011))[:1 + i % 3]] # worn dots where a figure once was
def wheel(y0, y1, r0=.0128, r1=.0392): # the finger wheel: ten round holes in a disc
    P, F = [], []; w = math.radians(27.6); cells = [(a, w, True) for a in A] + [(A[-1] - w / 2 - (TAU - 10 * w) / 4, (TAU - 10 * w) / 2, False), (A[-1] - w / 2 - 3 * (TAU - 10 * w) / 4, (TAU - 10 * w) / 2, False)]; pt = lambda r, a: (r * math.cos(a), -r * math.sin(a)); o = []
    for a, q, hole in cells:
        k = 24; edge = []
        for u in np.linspace(0, 1, 6, endpoint=False): edge.append(pt(r1, a - q / 2 + q * u))
        for u in np.linspace(0, 1, 6, endpoint=False): edge.append(pt(r1 + (r0 - r1) * u, a + q / 2))
        for u in np.linspace(0, 1, 6, endpoint=False): edge.append(pt(r0, a + q / 2 - q * u))
        for u in np.linspace(0, 1, 6, endpoint=False): edge.append(pt(r0 + (r1 - r0) * u, a - q / 2))
        edge = np.array(edge); c = np.array(pt(HR, a))
        if hole:
            v = unit(edge - c); up = lambda ring, y: np.stack([ring[:, 0], np.full(k, y), ring[:, 1]], 1); H = c + v * HO; H2 = c + v * (HO + .0007); o.append(rings([up(edge, y1), up(H2, y1), up(H, y1 - .0006), up(H, y0)][::-1], look=(0, 1, 0), col=(.021, .019, .018), rough=.36, kind='bakelite', deg=50))
        else: o.append(S([(p[0], y1, p[1]) for p in edge] + [(c[0], y1, c[1])], [(i, (i + 1) % k, k) for i in range(k)], N=[(0, 1, 0)] * (k + 1), col=(.021, .019, .018), rough=.36, kind='bakelite'))
    o.append(lathe([(r1, y0), (r1 + .0006, y0 + .0004), (r1 + .0006, y1 - .0004), (r1, y1)], 48, col=NICKEL, rough=.24, metal=1, kind='metal')); return o
dial += wheel(.0052, .0066); dial.append(lathe([(.0140, .0050), (.0140, .0078), (.0125, .0090), (.0112, .0088), (.0108, .0084), (0, .0084)], 28, col=NICKEL, rough=.38, metal=1, kind='metal')); dial.append(lathe([(.0106, .0085), (0, .0087)], 24, look=(0, 1, 0), col=np.array(IVORY) * .8, rough=.6, kind='paint'))
a = math.radians(-48); dial.append(tube(curve([(math.cos(a) * .043, .003, -math.sin(a) * .043), (math.cos(a) * .041, .0082, -math.sin(a) * .041), (math.cos(a) * .031, .0088, -math.sin(a) * .031)], 7), [.0022, .0022, .0021, .002, .0018, .0016, .0012], 7, col=NICKEL, rough=.25, metal=1, kind='metal'))
b.append(add(dial).at(0, .0605, .0555, rx=PI / 2 - tilt + .02)); b.append(tube([(0, .014, -.086), (0, .014, -.094), (0, .0135, -.104), (0, .0125, -.112)], [.0062, .0060, .0046, .0036], 10, col=(.012, .012, .012), rough=.8, kind='rubber')); b.append(tube([(-.070, .013, -.084), (-.071, .013, -.092), (-.072, .0125, -.103)], [.0055, .0050, .0032], 10, col=(.012, .012, .012), rough=.8, kind='rubber'))
parts['body'] = add(b)

# ---- the receiver: what lies on the cradle, origin between the two cups. +x is the end she speaks into
r = []; path = curve([(-.094, .010, 0), (-.0915, .0215, 0), (-.082, .0315, 0), (-.060, .0385, 0), (-.030, .0420, 0), (0, .0430, 0), (.030, .0420, 0), (.060, .0385, 0), (.082, .0315, 0), (.0915, .0215, 0), (.094, .010, 0)], 33); q = np.abs(np.linspace(-1, 1, 33)); wid = .0128 + .0030 * q ** 2 + .0085 * np.clip((q - .72) / .28, 0, 1) ** 1.6; hei = .0098 + .0012 * q ** 2 + .0100 * np.clip((q - .72) / .28, 0, 1) ** 1.6
t = unit(np.gradient(path, axis=0)); R = []
for p, d, w, h in zip(path, t, wid, hei): n = np.array([-d[1], d[0], 0]); R.append([p + np.array([0, 0, 1]) * w * np.sign(math.cos(x)) * abs(math.cos(x)) ** .82 - n * h * np.sign(math.sin(x)) * abs(math.sin(x)) ** .82 for x in np.linspace(0, TAU, 20, endpoint=False)])
r.append(rings(R, caps=(1, 1), deg=60, **BK))
for s in (-1, 1): r.append(tube([p + [0, 0, s * (w + .00005)] for p, w in zip(path[4:-4], wid[4:-4])], .00045, 4, caps=(0, 0), **BK)) # where the two halves of the mould met
def cup(deep, rr): # its mouth looks down. A cap with a milled edge is screwed onto it
    knurl = 48; prof = [(0, -.0085), (.010, -.0082), (rr - .0085, -.0068), (rr - .0058, -.0100), (rr - .0030, -.0116), (rr - .0008, -.0112), (rr + .0002, -.0098)]; a_ = np.linspace(0, TAU, 40, endpoint=False); s = [rings([[(q * math.sin(t), y, q * math.cos(t)) for t in a_] for q, y in prof[1:]], caps=(1, 0), look=(0, -1, 0), deg=45, **BK)]
    kn = [[((q - (k % 2) * d) * math.sin(t), y, (q - (k % 2) * d) * math.cos(t)) for k, t in enumerate(np.linspace(0, TAU, knurl * 2, endpoint=False))] for q, y, d in ((rr + .0002, -.0098, 0), (rr + .0007, -.0088, .0005), (rr + .0007, -.0030, .0005), (rr + .0002, -.0018, 0))]; s.append(rings(kn, deg=25, **BK))
    lo = [(rr + .0002, -.0018), (rr - .0022, -.0010), (rr - .0024, .0002), (rr - .0006, .0008), (rr - .0002, .0030), (rr - .0010, deep * .45), (rr - .0060, deep * .80), (rr - .0130, deep * 1.02), (.006, deep * 1.12)]; s.append(rings([[(q * math.sin(t), y, q * math.cos(t)) for t in a_] for q, y in lo], caps=(0, 1), deg=45, **BK)); return s
r += [p.at(-.094) for p in cup(.015, .0300) + discs([(0, 0)] + [(.0085 * math.cos(a), .0085 * math.sin(a)) for a in np.linspace(0, TAU, 6, endpoint=False)], .0017, -.0084, -1)]
r += [p.at(.094) for p in cup(.019, .0315) + discs([(rr * math.cos(a), rr * math.sin(a)) for rr, n in ((.0045, 5), (.0100, 11), (.0155, 17)) for a in np.linspace(0, TAU, n, endpoint=False)], .0012, -.0083, -1, 6)]
r.append(tube([(.112, .011, 0), (.1205, .0085, 0), (.127, .0060, 0), (.134, .0030, 0)], [.0068, .0058, .0048, .0036], 10, col=(.012, .012, .012), rough=.8, kind='rubber')); parts['receiver'] = add(r)

# ---- the plug: 4 x 2.6 x 1.8 cm, its two pins along -x, the cord comes in at +x. And the socket it belongs in, on the wall to the west
p = [rings([[(x, h * np.sign(math.sin(t)) * abs(math.sin(t)) ** .55, -w * np.sign(math.cos(t)) * abs(math.cos(t)) ** .55) for t in np.linspace(0, TAU, 24, endpoint=False)] for x, w, h in ((-.0180, .0118, .0078), (-.0172, .0128, .0088), (-.0060, .0130, .0090), (.0040, .0122, .0084), (.0110, .0098, .0072), (.0180, .0066, .0056), (.0220, .0050, .0046))], caps=(1, 1), deg=40, col=(.30, .255, .175), rough=.33, kind='bakelite')]
p += [tube([(.0215, 0, 0), (.026, 0, 0), (.031, 0, 0)], [.0044, .0040, .0034], 10, col=(.012, .012, .012), rough=.8, kind='rubber'), lathe([(.0026, 0), (.0024, .0006), (0, .0007)], 10, col=BRASS, rough=.35, metal=1, kind='metal').at(-.004, .0088, 0)]
for s in (-1, 1): p.append(rings([[(x, .0026 * w * math.sin(t), s * .0064 - .0026 * w * math.cos(t)) for t in np.linspace(0, TAU, 14, endpoint=False)] for x, w in ((-.0372, .45), (-.0366, .80), (-.0350, 1), (-.0180, 1), (-.0178, 1.6), (-.0168, 1.6))], caps=(1, 1), deg=40, col=(.62, .59, .53), rough=.26, metal=.85, kind='metal'))
parts['plug'] = add(p)
sk = [block(.006, .086, .086, .0025, col=(.30, .265, .19), rough=.45).at(.003), lathe([(.030, 0), (.0305, .010), (.0275, .0145), (.0215, .0150), (.0200, .0090), (0, .0090)], 32, col=(.30, .265, .19), rough=.40).at(.005, 0, 0, rz=-PI / 2)] + [lathe([(.0032, 0), (0, .0002)], 10, look=(0, 1, 0), col=(.001,) * 3, rough=1, kind='rubber').at(.0142, 0, s * .0064, rz=-PI / 2) for s in (-1, 1)] + [lathe([(.0035, 0), (.0033, .001), (0, .0014)], 10, col=BRASS, rough=.4, metal=1, kind='metal').at(.006, y, 0, rz=-PI / 2) for y in (-.036, .036)]
socket = add(sk).at(-.35, .28, -3.45)

# ---- the fan: a foot with a switch, a cage of wire wide enough for a claw, three blades. Its head looks to +z
st = dict(col=(.105, .130, .115), rough=.38, kind='paint'); st2 = dict(col=(.30, .30, .29), rough=.30, metal=1, kind='metal'); F0, FH = (-1.55, .455, -5.05), .465
foot = [lathe([(.094, 0), (.098, .004), (.098, .012), (.090, .019), (.050, .028), (.026, .036), (.018, .050), (.0145, .060)], 36, deg=45, **st), lathe([(.0125, .055), (.0120, .40)], 14, **st2), lathe([(.018, .385), (.020, .392), (.020, .418), (.012, .428), (0, .429)], 18, **st), lathe([(.010, 0), (.010, .008), (.0085, .010), (0, .010)], 16, col=IVORY, rough=.4).at(0, .024, .062, rx=.42), tube([(.018, .405, 0), (.034, .405, 0)], [.004, .003], 8, **st2), block(.012, .020, .004, .0015, **st2).at(.036, .405, 0)]
foot = add(foot).at(*F0)
hd = [lathe([(0, -.105), (.020, -.103), (.036, -.092), (.044, -.070), (.045, -.030), (.041, -.012), (.018, -.008), (.010, -.006), (.010, .012)], 28, deg=40, **st).at(rx=PI / 2), lathe([(.010, 0), (.016, .010), (.016, .040), (.008, .046)], 12, **st).at(0, -.060, -.045)]
RC = .176
for z, R_, w in ((-.004, RC, .0026), (.012, RC, .0026), (.004, RC + .0022, .0018)): hd.append(tube([(R_ * math.cos(a), R_ * math.sin(a), z) for a in np.linspace(0, TAU, 49)], w, 5, caps=(0, 0), **st2))
for z0, zz in ((1, .062), (-1, -.034)):
    R0 = .030 if z0 > 0 else .042; hd.append(tube([(.098 * math.cos(a), .098 * math.sin(a), zz * .86 + .004 * z0) for a in np.linspace(0, TAU, 33)], .0012, 3, caps=(0, 0), **st2))
    for i in range(18): a = i * TAU / 18 + .08; rr = np.array([R0 * .5, .075, .130, .160, RC]); zs = np.array([zz, zz * .97, zz * .72, zz * .38 + .003, .004]); pth = curve([(x * math.cos(a), x * math.sin(a), z) for x, z in zip(rr, zs)], 6); hd.append(tube(pth, .0013, 3, caps=(0, 0), **st2))
hd.append(lathe([(.031, 0), (.0315, .003), (.029, .006), (.012, .009), (0, .0092)], 28, **st).at(0, 0, .060, rx=PI / 2)); parts['cage'] = add(hd)
bl = [lathe([(.021, -.012), (.0215, .006), (.015, .014), (0, .017)], 24, **st).at(rx=PI / 2)]
for i in range(3):
    g = []
    for v in np.linspace(0, 1, 9): rr = .016 + .137 * v; half = .52 * (math.sin(PI * min(1, .16 + .80 * v)) ** .55) * (1 - .15 * v) * (1 - max(0, (v - .82) / .18) ** 2 * .45); g.append([(rr * math.cos(u * half + .10 * v), rr * math.sin(u * half + .10 * v), -(u * .021 * (1 - .35 * v)) - .006 * u * u) for u in np.linspace(-1, 1, 9)])
    g = np.array(g); f = rings(g, closed=False, look=(0, 0, 1), col=(.115, .150, .125), rough=.32, kind='paint', deg=80); k = rings(g[:, ::-1] - [0, 0, .0012], closed=False, look=(0, 0, -1), col=(.115, .150, .125), rough=.32, kind='paint', deg=80); bl.append(add([f, k]).at(rz=i * TAU / 3))
parts['blades'] = add(bl)

# ---- the lamp over the front door: a plate, an arm, an enamelled shade, and under it the eye that sees what moves. The wall is at z -.16
LX, LY, LZ = .48, 2.20, -.30; en = dict(col=(.045, .062, .055), rough=.26); la = [block(.095, .150, .014, .004, **en).at(LX, LY + .05, -.168), tube(curve([(LX, LY + .085, -.170), (LX, LY + .118, -.200), (LX, LY + .128, -.245), (LX, LY + .118, LZ + .030), (LX, LY + .080, LZ + .030)], 14), .0085, 10, **en)]
sh = [(.022, .078), (.026, .074), (.030, .058), (.052, .044), (.092, .016), (.118, -.010), (.1205, -.014), (.1180, -.0155)]; la.append(lathe(sh[::-1], 40, deg=50, **en).at(LX, LY, LZ + .030)); la.append(rings([[(q * math.sin(t), y, q * math.cos(t)) for t in np.linspace(0, TAU, 40, endpoint=False)] for q, y in [(.118, -.0155), (.1165, -.012), (.091, .013), (.051, .041), (.028, .054), (.020, .056)]], look=(0, -1, 0), deg=60, col=(.42, .40, .34), rough=.35).at(LX, LY, LZ + .030)); la.append(lathe([(.0165, .010), (.0165, .058)], 16, col=BRASS, rough=.4, metal=1, kind='metal').at(LX, LY, LZ + .030))
la += [block(.052, .046, .040, .006, col=(.27, .24, .175), rough=.5).at(LX, LY - .012, -.186), tube(curve([(LX, LY + .012, -.182), (LX + .010, LY + .020, -.180), (LX + .020, LY + .034, -.176)], 6), .003, 6, col=(.02, .02, .02), rough=.7, kind='rubber')]
eye = []; u_ = np.linspace(0, PI / 2, 7); eye.append(rings([[(.0165 * math.cos(v) * math.sin(t), .0165 * math.cos(v) * math.cos(t), -.0165 * math.sin(v) * 1.05) for t in np.linspace(0, TAU, 24, endpoint=False)] for v in u_[::-1]][::-1], col=(.032, .006, .005), rough=.10, kind='paint', deg=60).at(LX, LY - .016, -.206)); eye.append(tube([(LX + .0185 * math.cos(a), LY - .016 + .0185 * math.sin(a), -.206) for a in np.linspace(0, TAU, 29)], .0024, 6, caps=(0, 0), col=(.05, .047, .04), rough=.5)); la += eye
bulb = [lathe([(0, -.050), (.012, -.0485), (.022, -.043), (.0290, -.032), (.0305, -.020), (.0275, -.006), (.0190, .008), (.0145, .020), (.0145, .030)], 24, deg=70).at(LX, LY + .006, LZ + .030)]
# ---- and the one beside her bed: a turned foot, a shade of cloth, its bulb half seen from above
NX, NY, NZ = -.92, .52, -7.78; tw = dict(col=(.105, .052, .024), rough=.32, kind='wood'); la += [lathe([(.052, 0), (.055, .003), (.055, .010), (.050, .015), (.036, .021), (.021, .031), (.0165, .042), (.021, .052), (.0265, .066), (.0275, .084), (.0230, .106), (.0150, .128), (.0115, .150), (.0145, .160), (.0150, .166), (.0110, .171)], 28, deg=50, **tw).at(NX, NY, NZ), lathe([(.0095, .170), (.0095, .184), (.0165, .188), (.0165, .222)], 18, col=BRASS, rough=.38, metal=1, kind='metal').at(NX, NY, NZ), tube([(NX + .016, NY + .206, NZ), (NX + .028, NY + .206, NZ)], [.0024, .0024], 7, col=BRASS, rough=.38, metal=1, kind='metal')]
la += [tube([(NX + math.cos(a) * u, NY + .355 - .010 * (u > .02), NZ + math.sin(a) * u) for u in (.006, .025, .055)], .0011, 5, col=(.2, .19, .17), rough=.4, metal=1, kind='metal') for a in (0, TAU / 3, 2 * TAU / 3)] + [tube([(NX + .0555 * math.cos(a), NY + .345, NZ + .0555 * math.sin(a)) for a in np.linspace(0, TAU, 33)], .0011, 5, caps=(0, 0), col=(.2, .19, .17), rough=.4, metal=1, kind='metal'), tube(curve([(NX - .050, NY + .008, NZ - .012), (NX - .085, NY + .004, NZ - .030), (NX - .13, NY + .004, NZ - .066), (NX - .160, NY + .002, NZ - .112), (NX - .165, NY - .03, NZ - .165), (NX - .165, NY - .25, NZ - .172), (NX - .16, NY - .47, NZ - .178)], 24), .0030, 6, col=(.05, .038, .022), rough=.85, kind='rubber')]
glow = (lathe([(0, .300), (.011, .2985), (.020, .294), (.0265, .284), (.0280, .272), (.0245, .256), (.0170, .242), (.0140, .230), (.0140, .220)][::-1], 20, deg=70).at(NX, NY, NZ)); parts['bulb'] = add(bulb); parts['glow'] = glow

# ---- the rail with its hooks, and the single one of iron that sticks out into the hall
RX, RY = 1.31, 1.72; hk = dict(col=(.075, .066, .055), rough=.42, metal=1, kind='metal'); hooks = []
for z in (-.92, -1.26, -1.66): hooks += [block(.0045, .070, .022, .002, **hk).at(RX + .0165, RY + .012, z), tube(curve([(RX + .014, RY + .030, z), (RX - .020, RY + .026, z), (RX - .052, RY + .048, z), (RX - .058, RY + .066, z)], 12), [.0055, .0055, .0052, .005, .0048, .0046, .0045, .0045, .0045, .0050, .0062, .0045], 8, **hk), tube(curve([(RX + .014, RY - .008, z), (RX - .018, RY - .022, z), (RX - .046, RY - .018, z), (RX - .052, RY + .001, z)], 12), [.0052, .0052, .005, .0048, .0046, .0045, .0045, .0045, .0045, .0050, .0060, .0040], 8, **hk)] + [lathe([(.0036, 0), (.0030, .0012), (0, .0018)], 9, **hk).at(RX + .0145, RY + y, z, rz=PI / 2) for y in (.040, -.017)]
hz = -2.36; ir = dict(col=IRON, rough=.62, metal=.85, kind='metal'); hooks += [block(.007, .150, .036, .003, **ir).at(1.346, 1.975, hz), tube(curve([(1.344, 2.015, hz), (1.26, 2.020, hz), (1.16, 2.004, hz), (1.095, 1.972, hz), (1.068, 1.972, hz), (1.050, 1.996, hz), (1.052, 2.026, hz)], 26), np.interp(np.linspace(0, 1, 26), [0, .6, .85, 1], [.0085, .0080, .0068, .0040]), 8, **ir), tube(curve([(1.344, 1.915, hz), (1.27, 1.945, hz), (1.20, 2.006, hz)], 10), .0058, 7, **ir)] + [lathe([(.0060, 0), (.0050, .002), (0, .0032)], 8, **ir).at(1.343, y, hz, rz=PI / 2) for y in (2.036, 1.918)]
# a wooden hanger's hook and arms, for the two that keep their shoulders. The coats hide the rest
hang = lambda x, y, z, w, ry: add([tube(curve([(0, -.036, 0), (0, -.012, 0), (.012, .004, 0), (.013, .018, 0), (0, .026, 0), (-.011, .018, 0)], 14), .0018, 6, **hk), tube(curve([(-w, -.105, 0), (-w * .5, -.062, 0), (0, -.040, 0), (w * .5, -.062, 0), (w, -.105, 0)], 15), .011, 8, flat=.6, **tw)]).at(x, y, z, ry=ry)
# ---- her other pair of boots, under the coats: the ones she wears in the last picture, taken off
B = json.load(open(HERE + '/out/body.json')); V = np.array(B['P']); G = np.array(B['F']).reshape(-1, 3); boots = []
for s, x, z, ry in ((1, 1.16, -1.10, -PI / 2 + .16), (-1, 1.145, -1.265, -PI / 2 - .10)):
    keep = (V[G][:, :, 1].max(1) < .185) & (V[G][:, :, 0].mean(1) * s > 0); f = G[keep]; used = np.unique(f); P = V[used]; f = np.searchsorted(used, f); c = (P.min(0) + P.max(0)) / 2; P = P - [c[0], P[:, 1].min(), c[2]]; b_ = S(P, f, P[:, [0, 1]] + P[:, [2, 2]], col=(.055, .040, .028), rough=.55, kind='leather', deg=60); low = b_.P[:, 1] < .024; b_.C[low] = (.020, .018, .016); b_.M[low, 0] = .85
    top = b_.P[:, 1].max(); ring = P[P[:, 1] > top - .012]; cc = ring.mean(0); b_ = add([b_, lathe([(.040, .0), (0, .0)], 16, look=(0, 1, 0), col=(.002,) * 3, rough=1, kind='rubber').at(cc[0], top - .030, cc[2])]); boots.append(b_.at(x, .0, z, ry=ry)); print('boot', len(f), P.min(0).round(3), P.max(0).round(3))
parts['still'] = add([socket, foot, *la, *hooks, *boots])
# ---- a hat of felt, dented and tired, for the coat nobody is in. Its own room: the middle of the crown's edge
n = 40; a = np.linspace(0, TAU, n, endpoint=False); prof = [(.0, .108, 0), (.030, .110, 0), (.058, .116, 0), (.076, .119, 0), (.0865, .112, 0), (.090, .096, 0), (.0935, .060, 0), (.0975, .020, 0), (.0995, .004, 0), (.108, -.002, .1), (.135, .001, .35), (.170, .005, .65), (.200, .006, .9), (.2065, .0075, 1), (.2070, .0050, 1), (.2045, .0030, 1), (.170, .0010, .65), (.135, -.004, .35), (.104, -.007, .1), (.096, .000, 0), (.093, .040, 0), (.086, .090, 0), (.0, .096, 0)]; rows = []
for r_, y, k in prof:
    row = []
    for t in a:
        cx, cz = math.sin(t), math.cos(t); x, z = r_ * .93 * cx, r_ * 1.06 * cz; h = y + k * (.030 * cx * cx - .034 * max(0, cz) ** 2 - .014 * max(0, -cz) + .007 * math.sin(3 * t + 1) + .004 * math.sin(7 * t))
        if k == 0 and y > .05: h -= .030 * math.exp(-(x / .022) ** 2) * (y - .05) / .066 * (1 - .4 * (z / .1) ** 2); p_ = math.exp(-((z - .062) / .030) ** 2); x *= 1 - .24 * p_ * (y - .05) / .066 # the crease along the crown, pinched at the front
        row.append((x, h, z))
    rows.append(row)
hat = rings(rows, deg=60, col=(.030, .0265, .0225), rough=.9, kind='felt'); band = rings([[(.0985 * k * .93 * math.sin(t), y, .0985 * k * 1.06 * math.cos(t)) for t in a] for y, k in ((.032, .985), (.031, 1.012), (.008, 1.032), (.006, 1.01))], col=(.012, .0105, .0095), rough=.6, kind='leather', deg=50); parts['hat'] = add([hat.at(0, -.052, .045, rx=.30, rz=.07), band.at(0, -.052, .045, rx=.30, rz=.07), hang(0, -.116, .044, .21, 0), tube([(0, -.15, .044), (0, -.06, .025), (0, .004, 0)], .0018, 6, **hk)]) # in the room of the long coat, hook at 0 0 0

# ---- darker where things meet: rays against the triangles, in one go
rng = np.random.default_rng(4); D = unit(rng.normal(size=(26, 3)))
def shade(s, reach, others=()):
    o = add([s, *others]) if others else s; a, b_, c = (o.P[o.F[:, i]] for i in range(3)); e1, e2 = b_ - a, c - a; key, idx, inv = np.unique(np.concatenate([np.round(s.P / .0015), np.round(s.N * 2)], 1).astype(int), axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx)); mid = (a + b_ + c) / 3; rad = np.maximum(np.linalg.norm(a - mid, axis=1), np.maximum(np.linalg.norm(b_ - mid, axis=1), np.linalg.norm(c - mid, axis=1)))
    for i0, k in enumerate(idx):
        p, m = s.P[k] + s.N[k] * .0006, s.N[k]; near = np.nonzero(np.linalg.norm(mid - p, axis=1) < reach + rad)[0]
        if not len(near): continue
        d = unit(D + m * 1.02); A_, E1, E2 = a[near], e1[near], e2[near]; q = np.cross(d[:, None], E2[None]); det = (E1[None] * q).sum(-1); inv_ = 1 / np.where(abs(det) < 1e-14, 1e-14, det); tv = p - A_; u = (tv[None] * q).sum(-1) * inv_; qv = np.cross(tv, E1); v = (d @ qv.T) * inv_; h = (E2 * qv).sum(-1)[None] * inv_; ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (h > 1e-5) & (h < reach); hh = np.where(ok, h, reach).min(1); out[i0] = (1 - (hh / reach) ** .8).mean()
    s.A = 1 - np.clip(out * 1.2, 0, .94)[inv.reshape(-1)]; return s
only = sys.argv[1:] or list(parts); out = {}
floor = S([(-3, 0, -9), (3, 0, -9), (3, 0, 1), (-3, 0, 1)], [(0, 2, 1), (0, 3, 2)], N=[(0, 1, 0)] * 4)
rest = S.__new__(S); rest.__dict__.update({k: v.copy() for k, v in parts['receiver'].__dict__.items()}); rest.at(0, .115, -.015)
for k, s in parts.items():
    if k in only and k not in ('bulb', 'glow'): shade(s, dict(body=.035, receiver=.022, plug=.012, cage=.05, blades=.03, still=.05, hat=.09)[k], dict(still=[floor], body=[rest]).get(k, ()))
    
    for q in 'PNUCMAF': out[f'{k}.{q}'] = getattr(s, q)
    print(f'{k:9}{len(s.F):6} triangles {len(s.P):6} points', s.P.min(0).round(3), s.P.max(0).round(3), round(time.time() - T0, 1), 's', flush=True)
np.savez(HERE + '/out/hard.npz', **out); print('all', sum(len(s.F) for s in parts.values()))
