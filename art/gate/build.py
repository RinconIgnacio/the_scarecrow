# The gate, its two posts, the board, chain, padlock, key, and what the fence is made of. In the workshop of the props lane: art/b.sh gate/build.py
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props')
from things import *
import time
t0 = time.time(); PI = math.pi; OUT = HERE_ + '/out/'; os.makedirs(OUT, exist_ok=True)
for i, n in enumerate(('green', 'rusty', 'timber', 'thread', 'front', 'rag', 'used')): L[n] = i # the shader in src/gate.js knows them by number: paint on iron, iron, the sheet of wood, jute, the painted side of the board, cloth, iron that hands keep bright
real = lambda h: np.where(hexc(h) < .04, hexc(h) / 12.92, ((hexc(h) + .055) / 1.055) ** 2.4); GREEN_, IRON_, WOOD_ = real(0x31483a), 0xffffff, 0xffffff; r_ = np.random.default_rng(4)
def worn(s, w): s.C[:, 0] += 2 * np.round(np.clip(w, 0, 1) * 50); return s # how much of its paint is gone, or how bright the iron is rubbed, travels in the red of the tint
def even(s, k): s.U[:, 0] = (s.U[:, 0] - s.U[:, 0].min()) * TAU * np.hypot(s.P[:, 0], s.P[:, 2]).max() * k; return s # a thin round thing: the lathe always lays the picture once round it, and then the rust is drawn out into threads
def warp(s, f, e=1e-3): # moves the points and turns the normals with them
    o = s.copy(); N = s.N; r = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); a = np.cross(N, r); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(N, a); o.P = f(s.P); n = np.cross(f(s.P + a * e) - o.P, f(s.P + b * e) - o.P); o.N = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return o
def dense(p, step):
    o = [p[0]]
    for a, b in zip(p[:-1], p[1:]): n = max(1, int(math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / step))); o += [tuple(np.array(a) + (np.array(b) - np.array(a)) * i / n) for i in range(1, n + 1)]
    return o
def lin(a, b, n): return [np.array(a) + (np.array(b) - np.array(a)) * i / (n - 1) for i in range(n)]
def pipe_at(pts, r, sides, near=(), base=.0, k=1.7, upright=False): # a tube of the gate. near: (point, reach, how much) where its paint has gone. The picture closes on itself under a bar, where nobody looks, and what has run down it runs down here
    s = tube(pts, r, sides, 'green', GREEN_, k, False, up=(0, 0, 1)); s.U = s.U[:, ::-1] if upright else s.U * [1, -1]; s.U += r_.uniform(0, 1, 2) - np.floor(s.U.min(0)); w = float(base) + .20 * wob(s.P, 6, 1, int(r_.integers(1e6)))
    for p, reach, much in near: w = np.maximum(w, much * np.exp(-(np.linalg.norm(s.P - np.array(p), axis=1) / reach) ** 2))
    s.C *= 1 + (np.array([1.25, .84, .60]) - 1) * (.75 * np.exp(-np.maximum(0, s.P[:, 1] - .16) / .22))[:, None]; return worn(s, w) # mud
def bead(p, axis, R, r=.0044, seed=0): # a weld: a rough ring round the end of a tube
    s = ring(R, r, 12, 4, 'rusty', IRON_, 6); q = np.random.default_rng(seed); g = np.arctan2(s.P[:, 2], s.P[:, 0]); s.P *= (1 + .10 * np.sin(g * 5 + q.uniform(0, 6)) + .07 * np.sin(g * 11 + q.uniform(0, 6)))[:, None]; s.P[:, 1] *= 1.3
    a = np.array(axis, float); x = np.cross(a, (0, 0, 1) if abs(a[2]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, a, np.cross(x, a), p; return worn(s.m(M), .25)

# ---- the sheet of wood (wood.py): the front of the board above, 1.05 x .50 m, two sides of a post below, 1.70 m long, .42 wide, and round the other two it runs back
def on_board(x, y): return np.stack([x / 1.05, 1 - y / .50 * .5], 1) # metres from the left and from the top
def on_post(up, round_): return np.stack([np.clip(up / 1.70, .004, .996), .5 - np.clip(np.abs((np.asarray(round_, float) + .42) % .84 - .42) / .42, .003, .997) * .5], 1)
def loft(rings, uvs, lay='timber', col=WOOD_, closed=True, top=None): # rings of points, all with the same number. uvs: the same, one more in each ring than points
    m = len(rings[0]); P = []; U = []; F = []
    for q, u in zip(rings, uvs): P += [*q, q[0]]; U += [*u]
    for i in range(len(rings) - 1):
        for j in range(m): k = i * (m + 1) + j; F += [(k, k + 1, k + m + 2), (k, k + m + 2, k + m + 1)]
    s = make(P, np.zeros((len(P), 3)), np.zeros((len(P), 2)), F, lay, col); s.U = np.array(U, float); a, b, c = (s.P[s.F[:, i]] for i in range(3)); mid = np.mean(rings, axis=(0, 1)); out = ((np.cross(b - a, c - a)) * ((a + b + c) / 3 - mid)).sum(); s.F = s.F if out > 0 else s.F[:, ::-1]; return s.smooth()

W2 = .105
def timber(seed, turn, lean, twist, tall=1.60): # squared oak, thirty years in the rain
    r = np.random.default_rng(seed); c = .016; prof = []; run = [] # one ring: along each side, then round the corner
    for f in range(4):
        a = f * H; ex, ez = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]) # outward, along
        for t in (-W2 + c, -.045, 0, .045, W2 - c): prof.append(ex * W2 + ez * t); run.append(f * .21 + W2 + t)
        prof.append((ex + ez) * (W2 - c * .30)); run.append(f * .21 + .21)
    prof = np.array(prof); run = np.array(run + [.84]); ys = [-.30, -.05, .06, .16, .28, .42, .56, .70, .84, .98, 1.10, 1.22, 1.34, 1.45, 1.53, tall - .022, tall - .006]; R = []; U = []
    for i, y in enumerate(ys):
        k = 1 + .012 * math.sin(y * 3 + seed) - .02 * (y > 1.5) * (y - 1.5) / .1 - (.045 if i == len(ys) - 1 else 0) + .03 * max(0, .1 - y); a = twist * (y - .5); q = prof * k + r.normal(0, .0013, prof.shape) + .0032 * np.stack([np.sin(y * 7 + prof[:, 0] * 30 + seed), np.sin(y * 6 + prof[:, 1] * 30 + seed * 2)], 1); q = np.stack([q[:, 0] * math.cos(a) - q[:, 1] * math.sin(a), q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a)], 1)
        up = y + (prof[:, 1] * .10 - .006 if i >= len(ys) - 2 else 0) + (r.normal(0, .0035, len(prof)) if i >= len(ys) - 2 else 0); up = np.broadcast_to(up, len(prof)); R.append(np.stack([q[:, 0], up, q[:, 1]], 1)); U.append(on_post(np.full(len(run), max(y, .01) if y < 1.55 else y), run + turn * .21))
    s = loft(R, U); top = R[-1]; m = top.mean(0) + [0, -.004, 0]; P = [m] + [*(m + (q - m) * .5 + [0, r.normal(0, .002), 0] for q in top)] + [*top]; n = len(top); F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [t for i in range(n) for t in ((1 + i, 1 + n + i, 1 + n + (i + 1) % n), (1 + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n))]; P = np.array(P)
    cap = make(P, np.zeros_like(P), np.zeros((len(P), 2)), F, 'timber', np.array([.62, .60, .56])); cap.U = np.stack([.90 + (P[:, 0]) * .30, .28 + P[:, 2] * .30], 1); cap.F = cap.F[:, ::-1]; cap = cap.smooth()
    if cap.N[0, 1] < 0: cap.F = cap.F[:, ::-1]; cap = cap.smooth()
    s = add([s, cap]); return s.at(rz=lean[0], rx=lean[1])
def dark(s, spots): # iron that stains the wood under it, a chain that has rubbed it: (x, y, z), reach across, reach down, tint
    for p, w, d, c in spots: q = s.P - np.array(p); k = np.exp(-(q[:, 0] ** 2 + q[:, 2] ** 2) / w ** 2) * np.where(q[:, 1] < 0, np.exp(q[:, 1] / d), np.exp(-(q[:, 1] / .035) ** 2)); s.C = s.C * (1 + (np.array(c) - 1) * k[:, None])
    return s
HINGE = (.31, 1.075)
def posts():
    o = [dark(timber(3, 0, (-.012, .006), .05).at(-2.05), [((-1.945, y, 0), .13, .30, (.60, .40, .27)) for y in HINGE]), dark(timber(8, 2, (-.010, -.008), -.045, 1.57).at(2.05), [((2.05, 1.075, .0), .30, .10, (.66, .54, .44))])]
    for y in HINGE: # a plate with four coach bolts, and the pin the gate turns on
        o += [worn(slab(round_poly(.080, .115, .008, 2), .007, 'rusty', IRON_, .002, 3).at(-1.9415, y - .012, 0, ry=H), .12)] + [worn(bolts([(-1.938, y - .012 + a, b) for a in (-.040, .040) for b in (-.025, .025)], .0095, .008, 'rusty', IRON_, (1, 0, 0)), .30)]
        o += [worn(tube(curve([(-1.945, y - .030, 0), (-1.918, y - .031, 0), (-1.903, y - .026, 0), (-1.900, y - .008, 0), (-1.900, y + .046, 0)], 12), .0098, 10, 'rusty', IRON_, 5, True), .35)]
    o += [worn(tube(curve([(1.988, 1.115, .108), (1.986, 1.113, .125), (1.985, 1.120, .148), (1.984, 1.135, .150)], 8), .0034, 6, 'rusty', IRON_, 6), .2)] # the nail the chain is hung on
    return add(o)

# ---- the leaf: 0 is its axis on the ground, it reaches to x 3.77
YS = (1.200, .955, .715, .475, .235); X0, X1 = .048, 3.772; BEND = (2.46, 3)
def bar_y(i, x): # none of them is straight any more, and one is bent
    t = (x - X0) / (X1 - X0); y = YS[i] - (.004, .012, .007, .010, .014)[i] * 4 * t * (1 - t) + .0022 * math.sin(x * 2.3 + i * 1.9); z = .004 * math.sin(x * 1.9 + i * 2.7)
    if i == BEND[1]: d = x - BEND[0]; k = math.exp(-(d / (.62 if d < 0 else .44)) ** 2) * .56 + .44 * math.exp((.05 - math.hypot(d, .05)) / .19); y -= .100 * k; z -= .048 * k
    return np.array([x, y, z])
def leaf():
    o = []
    for i in range(5):
        d = np.linspace(-1, 1, 21); xs = np.linspace(X0 + .012, X1 - .012, 27); xs = sorted([*xs[np.abs(xs - BEND[0]) > .33], *(BEND[0] + .30 * d * (.25 + .75 * np.abs(d)))]) if i == BEND[1] else xs; pts = [bar_y(i, x) for x in xs]
        near = [((X0, YS[i], 0), .13, 1.), ((X1, YS[i], 0), .13, 1.)] + ([((BEND[0], YS[i] - .1, -.04), .17, 1.)] if i == BEND[1] else []) + [((r_.uniform(.3, 3.5), YS[i], 0), r_.uniform(.06, .22), r_.uniform(.75, 1.)) for _ in range(5)] + ([((1.58, 1.2, 0), .05, .9), ((1.18, 1.2, 0), .03, .9), ((1.98, 1.2, 0), .03, .9)] if i == 0 else [])
        s = pipe_at(pts, .0205, 10, near, (.62, .40, .36, .52, .70)[i])
        if i == BEND[1]: k = np.exp(-((s.P[:, 0] - BEND[0]) / .055) ** 2); c = np.array([bar_y(i, x) for x in s.P[:, 0]]); s.P[:, 1] -= (s.P[:, 1] - c[:, 1]) * .30 * k; s.P[:, 2] += (s.P[:, 2] - c[:, 2]) * .20 * k; s = s.smooth(1e-5) # it has flattened where it gave way
        o += [s] + [bead((x, YS[i], 0), (1, 0, 0), .0208, seed=i * 2 + (x > 1)) for x in (X0 + .026, X1 - .024)]
    o += [pipe_at(lin((X0, .125, 0), (X0, 1.262, 0), 20), .0245, 12, [((X0, y, 0), .08, .95) for y in (*YS, *HINGE)] + [((X0, .1, 0), .16, 1)], .46, upright=True), pipe_at(lin((X1, .125, 0), (X1 + .004, 1.258, 0), 22), .0225, 12, [((X1, y, 0), .07, .95) for y in YS] + [((X1, 1.04, 0), .13, 1.05), ((X1, .1, 0), .16, 1)], .48, upright=True)]
    for x, r in ((X0, .0245), (X1 + .004, .0225)): o += [worn(lathe([(r, 0), (r * 1.04, .004), (r * .96, .010), (r * .55, .017), (0, .019)], 12, 'rusty', IRON_, 4, 60).at(x, 1.256, 0), .3), worn(lathe([(0, 0), (r * .86, 0), (r * .86, .03)], 12, 'rusty', 0x302420, 4).at(x, .118, 0), 0)]
    # the brace, a flat iron behind the bars, from the foot of the axis to the top of the other end
    a, b = np.array([X0 + .02, .262, -.0265]), np.array([X1 - .02, 1.172, -.0250]); n = 34; d = (b - a) / np.linalg.norm(b - a); up = np.array([-d[1], d[0], 0]); R = []; U = []
    for i in range(n + 1): p = a + (b - a) * i / n + [0, .004 * math.sin(i * .5), -.004 * math.sin(i / n * PI) - .003 * math.sin(i * .37)]; R.append([p + up * .019 + [0, 0, .003], p - up * .019 + [0, 0, .003], p - up * .019 - [0, 0, .003], p + up * .019 - [0, 0, .003]]); t = i / n * 3.8 * 1.7; U.append([(t, .14), (t, .07), (t, .065), (t, .005), (t, 0)])
    s = loft(R, U, 'green', GREEN_); s.N = np.where(np.abs(s.N[:, 2:3]) > .5, [[0, 0, 1.]] * np.sign(s.N[:, 2:3]), s.N); w = .56 + .20 * wob(s.P, 5, 1, 77)
    for q in (*[bar_y(i, x) for i in range(5) for x in [X0 + (YS[i] - .262) / .91 * (X1 - X0)] if 0 < x < 3.8], a, b): w = np.maximum(w, 1. * np.exp(-(np.linalg.norm(s.P - q, axis=1) / .09) ** 2))
    o.append(worn(s, w))
    for i in range(1, 4): x = X0 + (YS[i] - .262) / .91 * (X1 - X0); p = bar_y(i, x); o.append(worn(lump(.050, .016, .012, 'rusty', IRON_, .8, 5, i, .003, 60, 6).at(p[0], p[1] + .020, -.0235, rz=.24), .3))
    for y in HINGE: # an eye that sits on the pin, and the lug it is welded to
        o += [worn(lathe([(.0112, -.017), (.0112, .017), (.0205, .017), (.0215, .012), (.0215, -.012), (.0205, -.017), (.0112, -.017)], 16, 'rusty', IRON_, 5, 30).at(0, y + .008, 0), .4), worn(box(.034, .026, .014, 'rusty', IRON_, .003, 5).at(.029, y + .008, 0), .2)]
    o += [worn(tube(curve([(X1 - .003, 1.092, .018), (X1 - .003, 1.090, .040), (X1 - .003, 1.101, .053)], 7), .0052, 7, 'rusty', IRON_, 6), .45), worn(slab(round_poly(.030, .085, .006, 2), .005, 'rusty', IRON_, .0015, 5).at(X1, .85, .0245), .15), *[worn(bolts([(X1, .85 + d, .027)], .006, .005, 'rusty', IRON_, (0, 0, 1)), .3) for d in (-.028, .028)]] # what is left of its catch
    # somebody has mended it with wire
    for x0, i, turns in ((.92, 4, 5), (3.02, 1, 4)):
        c = bar_y(i, x0); o.append(worn(tube([c + [(j / 9 - turns / 2) * .0052, .0222 * math.cos(j / 9 * TAU), .0222 * math.sin(j / 9 * TAU) - (.006 if math.sin(j / 9 * TAU) < -.5 else 0)] for j in range(turns * 9)] + [c + [turns * .003, .040, .006], c + [turns * .003 + .012, .055, .012]], .0014, 4, 'rusty', IRON_, 8), .3))
    return add(o)

# ---- the board. 0 is the middle of the top bar over it; it leans on the other bars, its face is at z .064
TILT, TOP = -.024, -.232
def plank(n, y0, dx, z0, seed): # y0: metres under the edge of the sheet, dx: how far it has slipped
    r = np.random.default_rng(seed); T_, Hh = .0205, .25; nx = 15; ragL, ragR = r.uniform(0, .007, 6), r.uniform(0, .007, 6); vs = np.array([0, .012, .30, .62, .90, .986, 1]); o = []
    def left(v): return .0008 + np.interp(v, np.linspace(0, 1, 6), ragL)
    def right(v): return 1.05 - .0008 - np.interp(v, np.linspace(0, 1, 6), ragR) - (.085 * max(0, (v - .895) / .105) ** .7 if n == 1 else .030 * max(0, (.11 - v) / .11)) # a corner has split off along the grain
    bow = lambda x, v: .0045 * math.sin((x / 1.05) * PI + n) + .003 * ((v - .5) * 2) ** 2 * (1 if n else -1) # dry planks warp
    def at(i, v, z, inset=0): x = left(v) + (right(v) - left(v)) * i / nx; x = min(max(x, left(v) + inset), right(v) - inset); return x, v * Hh, z + bow(x, v)
    P = []; U = []
    for j, v in enumerate(vs): # the face, with its edges taken off by the weather
        for i in range(nx + 1): e = j in (0, len(vs) - 1) or i in (0, nx); x, y, z = at(i, v, T_ - (.0032 if e else 0)); P.append((x - .525 + dx, -y, z)); U.append((x, y0 + y))
    F = [t for j in range(len(vs) - 1) for i in range(nx) for a in [j * (nx + 1) + i] for t in ((a, a + nx + 1, a + nx + 2), (a, a + nx + 2, a + 1))]; s = make(P, np.zeros((len(P), 3)), np.zeros((len(P), 2)), F, 'front', np.array([.82, .80, .77])); U = np.array(U); s.U = on_board(U[:, 0], U[:, 1]); s = s.smooth(); o.append(s)
    edge = [(i, 0) for i in range(nx + 1)] + [(nx, j) for j in range(1, len(vs))] + [(i, len(vs) - 1) for i in range(nx - 1, -1, -1)] + [(0, j) for j in range(len(vs) - 2, 0, -1)]; f = np.array([P[j * (nx + 1) + i] for i, j in edge]); b = f.copy(); b[:, 2] = [at(i, vs[j], 0)[2] for i, j in edge]; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([f, f[:1]]), axis=0), axis=1))]); m = len(edge)
    Q = np.concatenate([f, f[:1], b, b[:1]]); G = [t for i in range(m) for t in ((i, i + m + 1, i + m + 2), (i, i + m + 2, i + 1))]; e = make(Q, np.zeros_like(Q), np.zeros((len(Q), 2)), G, 'timber', np.array([.62, .58, .52])); e.U = np.stack([np.tile(run / 1.05 % 1 * .98 + .01, 2), np.concatenate([np.full(m + 1, .985), np.full(m + 1, .945)])], 1); c = f.mean(0); e = e.smooth()
    if ((e.P - c) * e.N)[:, :2].sum() < 0: e.F = e.F[:, ::-1]; e = e.smooth()
    o.append(e); k = [j * (nx + 1) + i for j in range(len(vs)) for i in range(nx + 1)]; back = make([(P[a][0], P[a][1], at(a % (nx + 1), vs[a // (nx + 1)], 0)[2]) for a in k], np.zeros((len(k), 3)), np.zeros((len(k), 2)), [t[::-1] for t in F], 'timber', np.array([.70, .66, .60])); back.U = np.stack([1 - U[:, 0] / 1.05, 1 - (.5 - y0 - (U[:, 1] - y0)) / .5 * .5], 1); o.append(back.smooth()); return add(o).at(0, TOP - y0 - (.007 if n else 0), z0)
def board():
    z = .0425; o = [plank(0, 0, -.006, z, 5), plank(1, .25, .005, z + .001, 6)]
    for x in (-.318, .316): s = box(.046, .478, .017, 'timber', np.array([.72, .68, .62]), .003, 1, .12).at(x, TOP - .253, z - .0090, rz=.012 * (1 if x > 0 else -1)); s.U = on_post(s.P[:, 1] + 1.1, np.clip(s.P[:, 0] - x + .06, 0, .2) + .22); o.append(s)
    b = add(o).at(rz=TILT); o = [b]
    for sx in (-1, 1): # the wires: out through the hole, up, three times round the bar and twisted round itself
        h = np.array([sx * .40 + (-.006), TOP - .026, z + .021]); c, s_ = math.cos(TILT), math.sin(TILT); h = np.array([h[0] * c - h[1] * s_, h[0] * s_ + h[1] * c, h[2]]); x = h[0] + sx * .006; R = .0222; pts = [h - [0, 0, .030], h + [0, 0, -.004], h + [0, .004, .0042], h + [0, .020, .0044]] + [h + ([x, -.026, .012] - h) * t + [.0016 * math.sin(t * 22), 0, .0016 * math.cos(t * 22)] for t in (.25, .45, .65, .85)]
        for j in range(29): g = j / 9 * TAU; pts.append(np.array([x + sx * (j / 28 - .3) * .017, math.sin(g + .3 - .9) * R, math.cos(g + .3 - .9) * R]))
        q = pts[-1]; tw = [q + ([x, -.045, .016] - q) * .5] + [np.array([x + .0042 * math.cos(a), -.045 - .009 * a / TAU, .0165 + .0042 * math.sin(a)]) for a in np.linspace(0, TAU * 3.4, 20)] + [np.array([x + .010, -.082, .026]), np.array([x + .017, -.088, .034])]
        o.append(worn(tube(pts + tw, .00155, 5, 'rusty', 0xd8d0c8, 9), .35))
    return add(o)

# ---- chain, padlock, key
OLD_ = np.array([1.28, 1.25, 1.21]); PITCH, WIRE = .038, .0043
def link(): # along x, the next one hangs in its bend
    a, w = PITCH / 2 + WIRE - .0108, .0108; pts = [(a + w * math.cos(g), w * math.sin(g), 0) for g in np.linspace(-H, H, 6)] + [(-a + w * math.cos(g), w * math.sin(g), 0) for g in np.linspace(H, 3 * H, 6)]; pts.append(pts[0]); s = tube(pts, WIRE, 6, 'rusty', OLD_, 7, False); s.P[:, 2] *= .96; x = np.abs(s.P[:, 0]) / (PITCH / 2 + 2 * WIRE); inner = np.hypot(np.abs(s.P[:, 0]) - a, s.P[:, 1]) < w
    return worn(s.smooth(1e-5), np.clip((x - .60) * 2.2, 0, 1) * (.32 + .3 * inner) + .43)
CROWN = .0235; BODY = -.0905 # the middle of the body under the crown of the shackle, which is 0
SHIELD = [(-.0365, .0455), (-.018, .0472), (0, .0478), (.018, .0472), (.0365, .0455), (.0425, .0415), (.0445, .0345), (.0445, .012), (.0436, -.004), (.0406, -.0185), (.0345, -.0312), (.0250, -.0415), (.0130, -.0480), (0, -.0502), (-.0130, -.0480), (-.0250, -.0415), (-.0345, -.0312), (-.0406, -.0185), (-.0436, -.004), (-.0445, .012), (-.0445, .0345), (-.0425, .0415)]
def shrink(p, k, dy=0): return [(x * k, y * k + dy) for x, y in p]
def domed(s, R, h): # a plate beaten a little round
    s.P[:, 2] += np.where(np.abs(s.N[:, 2]) > .3, np.sign(s.P[:, 2]) * h * np.clip(1 - (s.P[:, 0] ** 2 + s.P[:, 1] ** 2) / R ** 2, 0, 1), 0); return s
def lock():
    p = slab(SHIELD, .0215, 'rusty', OLD_, .0030, 7); o = [worn(p, np.where(np.abs(p.N[:, 2]) > .9, .5, np.where(np.abs(p.N[:, 2]) > .05, .8, .22)))]
    for sg in (1, -1): p = slab(shrink(SHIELD, .925), .0046, 'rusty', OLD_, .0018, 7).at(z=sg * .0118); o.append(worn(p, np.where(np.abs(p.N[:, 2]) > .9, .46, 1.)))
    o += [worn(even(lathe([(0, .0036), (.0022, .0032), (.0037, .0018), (.0041, 0)][::-1], 9, 'rusty', OLD_, 7, 70), 7).at(x, y, sg * .0141, rx=sg * H), .8) for x, y in ((-.0335, .0345), (.0335, .0345), (-.0345, .004), (.0345, .004), (-.0215, -.0325), (.0215, -.0325), (0, -.0425)) for sg in (1, -1)]
    # keyhole: a plate, the hole in it, and the drop that used to keep the rain out, rusted fast to one side
    hole = [(math.cos(a) * .0046, .0012 + math.sin(a) * .0046) for a in np.linspace(-.95, PI + .95, 11)] + [(-.0025, -.0208), (.0025, -.0208)]; o += [worn(slab([(math.cos(a) * .0120, math.sin(a) * .0200 - .0064) for a in np.arange(18) / 18 * TAU], .0024, 'rusty', OLD_, .0008, 8).at(z=.0149), .55), slab(hole, .0006, 'rusty', 0x060403, .0001, 8).at(z=.0163)]
    drop = [(math.cos(a) * .0052, .0175 + math.sin(a) * .0052) for a in np.linspace(-.2, PI + .2, 8)] + [(-.0072, .004), (-.0088, -.006), (-.0062, -.0138), (0, -.0168), (.0062, -.0138), (.0088, -.006), (.0072, .004)]; o += [worn(slab([(x, y - .0175) for x, y in drop], .0020, 'rusty', OLD_, .0007, 8).at(.0008, .0165, .0176, rz=1.92), .22), worn(bolts([(.0008, .0165, .0182)], .0032, .0022, 'rusty', OLD_, (0, 0, 1), 8), .6)]
    for sx in (-1, 1): o.append(worn(even(lathe([(.0066, .001), (.0094, .001), (.0098, -.001), (.0098, -.010), (.0085, -.011)][::-1], 14, 'rusty', OLD_, 7, 40), 7).at(sx * CROWN, .0550, 0), .45))
    s = add(o); s = warp(s, lambda P: P + np.stack([wob(P, 90, .0005, 3), wob(P, 80, .0005, 4), wob(P, 85, .0007, 5)], 1)); return s.at(0, BODY)
SEAT = BODY + .0495 # where it goes into the body; the left leg turns there on a rivet
def shackle(): # 0 is that rivet
    pts = [(-CROWN, -.008, 0), (-CROWN, .006, 0), (-CROWN, -SEAT - CROWN, 0)] + [(CROWN * math.cos(a), -SEAT - CROWN + CROWN * math.sin(a), 0) for a in np.linspace(PI, 0, 13)[1:]] + [(CROWN, .004, 0), (CROWN, -.013, 0)]; s = tube(pts, [.0054] * (len(pts) - 1) + [.0046], 11, 'rusty', OLD_, 7); top = np.clip((s.P[:, 1] - .018) / .014, 0, 1); s = worn(s, .22 + .65 * top * (s.N[:, 1] < .2) + .3 * (s.P[:, 1] < -.002) * (s.P[:, 0] > 0)); return add([s, worn(lathe([(0, 0), (.0036, 0), (.0030, .0022), (0, .003)][::-1], 9, 'rusty', OLD_, 7, 60).at(-CROWN, 0, .0052, rx=H), .5)]).at(CROWN)
KEY_ = np.array([.86, .78, .70])
def key(): # 0 is the middle of its ring, it points down, the bit to +x. 11.3 cm
    P = [(.0182 * math.cos(a), .0150 * math.sin(a) * (1 - .10 * math.cos(2 * a)), 0) for a in np.linspace(-H, 3 * H, 29)]; s = tube(P, [.0034 + .0012 * (math.exp(-(i / 3.2) ** 2) + math.exp(-((28 - i) / 3.2) ** 2)) for i in range(29)], 9, 'used', KEY_, 8, False); s.P[:, 2] *= .82; s = s.smooth(1e-5); o = [worn(s, .44 + .42 * (np.hypot(s.P[:, 0], s.P[:, 1]) > .0184))]
    y = -.0172; prof = [(.0036, y - .074), (.0041, y - .0725), (.0042, y - .030), (.0043, y - .0150), (.0064, y - .0142), (.0069, y - .0124), (.0062, y - .0108), (.0048, y - .0100), (.0049, y - .0078), (.0078, y - .0068), (.0085, y - .0048), (.0077, y - .0030), (.0056, y - .0022), (.0050, y + .0014), (.0040, y + .0034)]; q = even(lathe([(0, y - .0785), (.0028, y - .0780), (.0036, y - .0765)] + prof, 14, 'used', KEY_, 8, 50), 5); o.append(worn(q, .50 + .38 * (np.hypot(q.P[:, 0], q.P[:, 2]) > .0058)))
    b = [(.0022, -.0925), (.0232, -.0925), (.0232, -.0876), (.0140, -.0876), (.0140, -.0850), (.0232, -.0850), (.0232, -.0806), (.0100, -.0806), (.0100, -.0780), (.0232, -.0780), (.0232, -.0732), (.0175, -.0732), (.0175, -.0714), (.0022, -.0714)]; o.append(worn(slab(b, .0042, 'used', KEY_, .0007, 8), .62)); return add(o)
JUTE = real(0x7f7259)
def cord(pts, r=.0015, sides=5): s = tube(pts, r, sides, 'thread', JUTE, 1, True); s.U = np.stack([np.repeat(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(pts, float), axis=0), axis=1))]), sides + 1).tolist() + [0] * (len(s.P) - len(pts) * (sides + 1)), np.tile(np.arange(sides + 1) / sides, len(pts)).tolist() + [0] * (len(s.P) - len(pts) * (sides + 1))], 1) * [60, 1]; s.U[:, 0] %= 7.9; return s # metres times 60 along it, once round
def knot(p, seed, r=.0046): q = np.random.default_rng(seed); a = q.uniform(0, 6); return add([cord([np.array(p) + np.array([math.cos(t + a) * r * (.8 + .3 * math.sin(2.5 * t)), r * .55 * math.sin(1.5 * t), math.sin(t + a) * r * .85]) for t in np.linspace(0, TAU * 2.1, 26)], .0016), *[cord([p, np.array(p) + v * .5 + [0, .001, .001], np.array(p) + v], [.0014, .0012, .0016]) for v in (np.array([.012, -.007, .005]), np.array([-.008, -.012, .006]))]])
LONG = .092 # from where it hangs to the ring of the key
def string(): # with the weight of the key on it
    y = -LONG; l = curve([(0, .0016, 0), (-.0042, -.010, .001), (-.0056, -.040, .0015), (-.0030, y + .016, .001), (-.0012, y + .010, 0)], 13); r = curve([(0, .0016, 0), (.0044, -.011, -.001), (.0050, -.043, -.001), (.0030, y + .017, -.001), (.0012, y + .010, 0)], 13); lark = [(-.0012, y + .010, 0), (-.0026, y + .004, .0036), (-.0024, y - .0022, .0042), (-.0012, y - .0040, 0), (0, y - .0020, -.0040), (.0014, y - .0036, 0), (.0025, y - .0020, .0040), (.0026, y + .004, .0034), (.0012, y + .010, 0)]; return add([cord(l), cord(r), cord(curve(lark, 24)), knot((0, y + .011, .001), 3)])
def slack(): # hanging from the ring by itself
    p = [(0, .0030, 0), (.0040, .0010, .0010), (.0092, -.016, .0024), (.0150, -.045, .0010), (.0125, -.072, -.0020), (.0010, -.0865, -.0010), (-.0110, -.0740, .0020), (-.0130, -.047, .0030), (-.0070, -.018, .0010), (-.0030, .0010, -.0010), (0, .0030, 0)]; return add([cord(curve(p, 40)), knot((0, -.0075, .002), 3)])
def tag(): # 0 is the knot it hangs from: a slip of wood with a little man burnt into it, his arms out, white from the brush that wrote on the board: among dry maize nobody finds a brown one
    w, h, t = .0300, .050, .0045; y0 = -.014; q = [(-w / 2, y0 - h), (w / 2, y0 - h + .001), (w / 2, y0 - .011), (w / 2 - .009, y0), (-w / 2 + .009, y0), (-w / 2, y0 - .011)]; s = slab(q, t, 'timber', np.array([1.25, 1.12, .92]), .0009, 1); s.U = np.stack([.62 + s.P[:, 1] * 3.4 + s.P[:, 2], .81 + s.P[:, 0] * 1.8 + s.P[:, 2] * .5], 1); worn(s, np.where(np.abs(s.N[:, 2]) > .9, 1, .3)); o = [s, cord(curve([(0, 0, 0), (.0022, -.008, .003), (.0010, y0 - .003, .0034), (0, y0 - .0062, 0), (-.0010, y0 - .003, -.0032), (-.0020, -.008, -.002), (0, 0, 0)], 14), .0012)]
    q_ = np.random.default_rng(9)
    def ink(a, b, k=.0011, n=5): t = np.linspace(0, 1, n)[:, None]; a = np.array(a); d = b - a; o = np.array([-d[1], d[0]]) / np.hypot(*d); m = a + d * t + o * q_.normal(0, .0003 * (n > 2), (n, 1)); w = o * k * (1.3 - .6 * t + q_.uniform(-.2, .2, (n, 1))); return slab([tuple(p) for p in np.concatenate([m + w, (m - w)[::-1]])], .0003, 'timber', (.10, .08, .06), .00005) # a stroke with a hot nail
    c = y0 - .0180; mark = [ink((-.0114, c - .0068), (.0110, c - .0056), .0014), ink((.0003, c - .0034), (-.0004, c - .0268), .0014), ink((-.0096, c + .0066), (.0092, c + .0061), .0011)] + [ink((math.cos(a) * .0043, c + .0018 + math.sin(a) * .0043), (math.cos(a + .9) * .0043, c + .0018 + math.sin(a + .9) * .0043), .0010, 2) for a in np.arange(7) * TAU / 7]; o += [m.at(z=t / 2 + .0001) for m in mark]; return add(o)

# ---- the fence
def stake(seed, tall=1.25): # a split pole. Seven sides, 0 is where it goes into the ground
    r = np.random.default_rng(seed); n = 7; g = np.arange(n) / n * TAU + r.uniform(0, 1); shape = 1 + r.uniform(-.17, .17, n); R0 = r.uniform(.050, .062); ys = [-.20, .30, .74, tall - .05, tall]; o = []; U = []; bx, bz = r.uniform(-.022, .022, 2); at = r.uniform(0, .84); slope = r.uniform(-.35, .35, 2)
    for i, y in enumerate(ys): t = max(0, y) / tall; R = R0 * (1.08 - .16 * t) * shape * (1 + r.uniform(-.05, .05, n)) * (.80 if i == len(ys) - 1 else 1); x, z = np.cos(g) * R + bx * math.sin(t * PI), np.sin(g) * R + bz * math.sin(t * PI); o.append(np.stack([x, y + (x * slope[0] + z * slope[1]) * (i >= len(ys) - 2), z], 1)); round_ = at + np.arange(n + 1) / n * .34; U.append(on_post(np.full(n + 1, max(.02, y + .12)), round_))
    s = loft(o, U); top = o[-1]; m = top.mean(0) + [0, .006, 0]; P = np.concatenate([[m], top]); c = make(P, np.zeros_like(P), np.zeros((n + 1, 2)), [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], 'timber', (.80, .78, .72)); c.U = np.stack([.86 + P[:, 0] * .5, .30 + P[:, 2] * .5], 1); return add([s, c.smooth()])
def stump(): # what is left standing of the one that was trodden down
    s = stake(41); c = lambda P: .17 + .05 * np.sin(P[:, 0] * 60) + .06 * np.sin(P[:, 2] * 75 + 1) + .5 * P[:, 0]; k = s.P[:, 1] > .1; s.P[k, 1] = c(s.P)[k] - .02 * (np.arange(k.sum()) % 3); s.C[k] *= [1.5, 1.32, 1.05]; return s.smooth()
def fallen(): # and the rest of it, lying along x, 0 is its broken end
    s = stake(41); s.P[:, 1] = np.where(s.P[:, 1] < .5, .02 + .10 * np.abs(np.sin(s.P[:, 0] * 80 + s.P[:, 2] * 60)), s.P[:, 1]); low = s.P[:, 1] < .2; q = s.P[low]; s.P[low, 0] *= .62; s.P[low, 2] *= .62; s.C[low] *= [1.6, 1.4, 1.1]; s = s.smooth(); return s.at(0, .052, 0, rz=-H + .035)
def rag(): # torn off a coat. It lies over the wire, which runs along x through 0: a long side in front, torn off aslant, a short one behind
    q = np.random.default_rng(5); o = []
    for nx, ny, z, xs, ls in ((14, 10, 1, [0, .10, .22, .33, .45, .55, .64, .71, .78, .88, 1], [.16, .22, .33, .42, .37, .29, .27, .12, .21, .17, .06]), (8, 4, -1, [0, .3, .5, .8, 1], [.10, .16, .12, .19, .08])):
        long = np.interp(np.linspace(0, 1, nx + 1), xs, ls) + q.uniform(.006, .020, nx + 1) * (np.arange(nx + 1) % 2 * 2 - 1); side = [np.cumsum(q.normal(0, .0034, ny + 1)) for _ in (0, 1)]; P = []; U = []; C = []; free = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                h, u = j / ny * long[i], i / nx - .5; g = u * 19 + 4 * h + z + 1.2 * math.sin(u * 7 + z); f = (.003 + .055 * h) * math.sin(g); P.append((u * (.215 - .10 * h) + .5 * (.003 + .055 * h) * math.cos(g) + (side[0][j] if i == 0 else side[1][j] if i == nx else 0), .0045 - h - .010 * math.sin(u * 6 + 1) ** 2, z * (.002 + .006 * min(1, h * 40)) + f + z * .05 * h)); U.append((.6 + .4 * z + u * .25, .5 + h)); C.append(.72 + .34 * math.sin(g) * z); free.append(h)
        n = nx + 1; s = worn(make(np.array(P), np.zeros((len(P), 3)), np.array(U), [f for j in range(ny) for i in range(nx) for f in ((j * n + i, j * n + n + i, j * n + n + i + 1), (j * n + i, j * n + n + i + 1, j * n + i + 1))], 'rag', real(0x37312d)).smooth(), 0); s.C = s.C * np.array(C)[:, None]; o.append(worn(s, np.array(free) * 2)) # how far it hangs free: the wind asks for it
    return add(o)

# ---- darker where things meet, and out into the file
D = r_.normal(size=(26, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
def shade_(s, near, reach, floor):
    a = add(near); V_ = a.P.tolist(); F = a.F.tolist()
    if floor is not None: o = len(V_); V_ += [(-60, floor, -60), (60, floor, -60), (60, floor, 60), (-60, floor, 60)]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    bv = BVHTree.FromPolygons(V_, F); keys = np.concatenate([np.round(s.P / .0008), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx)); eps = min(.002, reach * .03)
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; q = Vector(p + m * eps); d = D + m * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0
        for v in d:
            h = bv.ray_cast(q, Vector(v), reach)[3]
            if h is not None: hit += 1 - h / reach
        out[n] = hit / len(D)
    return (1 - np.clip(out * 1.3, 0, .94))[inv.reshape(-1)]
UV = 16; meta = {}; blob = bytearray(); total = 0
def write(name, s, reach=.12, floor=None, near=None):
    global total
    a, b, c = (s.P[s.F[:, i]] for i in range(3)); s.F = s.F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11]
    if s.U.max() > UV or s.U.min() < 0: print('   uv out of reach', name, s.U.min(0), s.U.max(0)); s.U = np.clip(s.U, 0, UV)
    ao = shade_(s, near or [s], reach, floor); w = np.floor(s.C[:, 0] / 2); C = s.C.copy(); C[:, 0] -= w * 2; C = np.sqrt(np.clip(C / 1.6, 0, 1)); w = np.clip(w / 50, 0, 1) # tints up to 1.6 times
    keys = np.concatenate([np.round(s.P * 5e4), np.round(s.N * 60), np.round(s.U * 4096), np.round(C * 90), s.K[:, None], np.round(np.stack([ao, w], 1) * 60)], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), np.clip(np.round(s.U[idx] / UV * 65535), 0, 65535).astype('<u2'), np.round(np.stack([ao, w], 1)[idx] * 65535).astype('<u2'), np.concatenate([np.round(C[idx] * 255), s.K[idx][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob)}; total += len(F)
    for x in a: blob.extend(x.tobytes())
    print(f'{name:9}{len(F):6} tris {len(idx):6} points  {np.round(s.P.min(0), 3)} {np.round(s.P.max(0), 3)}  {time.time() - t0:.1f} s', flush=True)
po, le, lo, sh, ke = posts(), leaf(), lock(), shackle(), key()
write('posts', po, .20, .065); write('leaf', le, .10); write('board', board(), .06); write('link', link(), .02); write('lock', lo, .022, near=[lo, sh.at(-CROWN, SEAT)]); write('shackle', sh, .02, near=[sh.at(0), lo.at(CROWN, -SEAT)]); write('key', ke, .014); write('string', string(), .008); write('slack', slack(), .008); write('tag', tag(), .008)
for i, seed in enumerate((11, 23, 37, 52)): write(f'stake{i}', stake(seed, (1.25, 1.21, 1.28, 1.24)[i]), .2, 0)
write('stump', stump(), .2, 0); write('fallen', fallen(), .2, 0); write('rag', rag(), .06)
open(OUT + 'gate.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'gate.json', 'w')); print('total', total, round(time.time() - t0, 1), 's')
