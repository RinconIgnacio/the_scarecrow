# Everything solid at the crossing, built in the workshop of the props lane: post, lamps, bell, barrier, box, rails, sign, poles, wagons, the signal. ../b.sh crossing/build.py [name...]
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props')
from things import *
import time
t0 = time.time(); PI = math.pi; OUT = HERE_ + '/out/'; os.makedirs(OUT, exist_ok=True)
# What a surface is made of. The shader of the game (stuff() in crossing-world.js) knows them by number
for i, n in enumerate(('tin', 'bare', 'rusty', 'bronze', 'rubber', 'board', 'beam', 'stone', 'bright', 'eye')): L[n] = i
WHITE, BLACK_, RED_, GREY, OLIVE = 0xd9d4c4, 0x1b1b1d, 0x8e1a10, 0x8f918c, 0x5b6356
def worn(s, w): s.C[:, 0] += 2 * np.round(np.clip(w, 0, 1) * 50); return s # how much of its paint is gone travels in the red of the tint
def ndot(a, b): return (a * b).sum(1)
def warp(s, f, e=1e-3): # moves the points and turns the normals with them
    o = s.copy(); N = s.N; r = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); a = np.cross(N, r); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(N, a); o.P = f(s.P); n = np.cross(f(s.P + a * e) - o.P, f(s.P + b * e) - o.P); o.N = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return o
def dense(p, step): # more points along a line of (r, y)
    o = [p[0]]
    for a, b in zip(p[:-1], p[1:]): n = max(1, int(math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / step))); o += [tuple(np.array(a) + (np.array(b) - np.array(a)) * i / n) for i in range(1, n + 1)]
    return o
def turned(p, sides=32, lay='tin', col=WHITE, edges=(), step=.02, reach=.010, base=0, uv=1.0, sharp=40): # a lathe whose paint is thin at the edges
    s = lathe(dense(p, step), sides, lay, col, uv, sharp); q = np.stack([np.hypot(s.P[:, 0], s.P[:, 2]), s.P[:, 1]], 1); w = np.full(len(q), float(base))
    for e in edges: w = np.maximum(w, np.exp(-np.linalg.norm(q - np.array(e), axis=1) / reach))
    return worn(s, w)
def panel(w, h, d, lay='tin', col=WHITE, b=.004, step=.09, edge=.014, base=0, uv=1.0): # a box with round edges and points close to them
    S = np.array([w, h, d]) / 2; b = min(b, S.min() * .8); o = []
    def line(a):
        i = a - b; c = i - edge; l = [-a, -i] + (list(np.linspace(-c, c, max(1, int(math.ceil(2 * c / step))) + 1)) if c > .002 else [0]) + [i, a]; return np.array(l)
    for ax in range(3):
        u, v = (2, 1) if ax == 0 else (0, 2) if ax == 1 else (0, 1); A, B = np.meshgrid(line(S[u]), line(S[v])); nu, nv = A.shape[1], A.shape[0]
        for sg in (-1, 1):
            p = np.zeros((A.size, 3)); p[:, u] = A.ravel(); p[:, v] = B.ravel(); p[:, ax] = sg * S[ax]; i = np.clip(p, -(S - b), S - b); n = p - i; n /= np.linalg.norm(n, axis=1, keepdims=True); away = np.minimum(S[u] - np.abs(p[:, u]), S[v] - np.abs(p[:, v])); F = []
            for y in range(nv - 1):
                for x in range(nu - 1): k = y * nu + x; F += [(k, k + 1, k + nu + 1), (k, k + nu + 1, k + nu)]
            o.append(worn(face(make(i + n * b, n, np.stack([p[:, u], p[:, v]], 1) * uv + rng.uniform(0, 1, 2), F, lay, col)), np.maximum(base, np.exp(-away / .012))))
    return add(o)
def block(w, h, d, lay='rusty', col=0x6a625c, b=.006, base=.2, uv=1.0, step=9): return worn(box(w, h, d, lay, col, b, uv, step), base) # the cheap one, for what is far away or many
def screws(pts, r=.008, h=.006, axis=(0, 0, 1), lay='rusty', col=0xb0a8a0): return worn(bolts(pts, r, h, lay, col, axis), .5)
def nut(x, y, z, r=.016, h=.014, axis=(0, 1, 0)): return add([screws([(x, y, z)], r, h, axis, 'rusty', 0x9a9088), worn(bolts([tuple(np.array((x, y, z)) + np.array(axis) * h * .9)], r * .5, h * .9, 'rusty', 0x8a8078, axis, 8), .6)])
def pipe_(pts, n, r, lay='rubber', col=0x202022, sides=8, base=0): return worn(tube(curve(pts, n), r, sides, lay, col, 1, True), base)
def tint_at(s, f): # paint by place: f(P) -> colour, or None for as it is
    c = np.array([f(p) for p in s.P]); k = np.floor(s.C[:, 0] / 2) * 2; s.C = c; s.C[:, 0] += k; return s

# ---- the post. 0 is the middle of its foot on the ground, she sits at +z
TOP = 2.30
def bands(y): return hexc(BLACK_ if y < .86 or 1.28 < y < 1.72 else WHITE)
def post():
    o = [warp(turned([(.27, -.10), (.265, .012), (.25, .034), (.13, .040), (0, .042)], 9, 'stone', 0xb8b4aa, step=.05), lambda P: P + np.stack([wob(P, 9, .016, 3), wob(P, 7, .010, 4) * (P[:, 1] > 0), wob(P, 9, .016, 5)], 1))]
    o += [turned([(.168, .038), (.172, .044), (.172, .058), (.166, .065), (.110, .069), (.088, .080), (.076, .105), (.069, .16), (.066, .235), (.074, .242), (.076, .262), (.072, .272), (.056, .276)], 40, 'rusty', 0xa89c90, [(.172, .05), (.075, .25)], .03, .012, .25)]
    for i in range(6): a = i * TAU / 6 + .26; o.append(worn(slab([(.066, .068), (.150, .066), (.146, .078), (.082, .200), (.066, .215)], .011, 'rusty', 0xa89c90, .003).at(ry=-a), .3))
    for i in range(6): a = i * TAU / 6 + .26 + TAU / 12; o.append(nut(math.cos(a) * .138, .064, math.sin(a) * .138, .017, .014))
    o += [screws([(.0, .255, .074)], .008, .012)]
    # the tube: painted in bands, dented, with a seam
    ys = sorted({*np.round(np.linspace(.27, TOP, 52), 4), .8599, .8601, 1.2799, 1.2801, 1.7199, 1.7201}); s = lathe([(.0475, y) for y in ys], 28, 'tin', WHITE, 1.0, 50); s = tint_at(s, lambda p: bands(p[1])); s = worn(s, np.exp(-np.abs(s.P[:, 1] - .29) / .10) * .55 + .16 * (wob(s.P, 7, 1, 8) > .1) + .4 * np.exp(-np.abs(s.P[:, 1] - TOP) / .05))
    def dent(P):
        Q = P.copy()
        for x, y, z, r, d in ((.03, 1.02, .037, .055, .013), (-.045, .62, .012, .08, .012), (-.01, 1.47, .046, .05, .008), (.045, 1.86, .010, .04, .007)): k = np.exp(-((P - np.array([x, y, z])) ** 2).sum(1) / r ** 2 * 2); Q[:, [0, 2]] *= (1 - k * d / .0475)[:, None]
        Q[:, 0] += .006 * np.sin(P[:, 1] * 1.4); return Q
    o.append(warp(s, dent)); o += [turned([(.0475, y - .016), (.0535, y - .013), (.0545, y), (.0535, y + .013), (.0475, y + .016)], 28, 'rusty', 0x9c9086, [(.054, y)], .02, .01, .35) for y in (1.235,)]
    # what carries the lamps: a cast hub in two halves and two arms
    y = 2.02; o += [turned([(.049, y - .062), (.064, y - .058), (.068, y - .050), (.068, y + .050), (.064, y + .058), (.049, y + .062)], 28, 'tin', BLACK_, [(.068, y - .054), (.068, y + .054)], .02, .012, .1)]
    for sx in (-1, 1):
        o += [worn(tube([(sx * .055, y, 0), (sx * .20, y + .002, .0), (sx * .335, y + .001, .004), (sx * .39, y, .012)], .0205, 16, 'tin', BLACK_, 1), .12), turned([(.0205, 0), (.033, .003), (.035, .010), (.035, .022), (.030, .028), (.0205, .030)], 18, 'tin', BLACK_, [(.035, .016)], .01, .01, .2).at(sx * .064, y, 0, rz=-sx * H), turned([(.0205, 0), (.028, .002), (.028, .020), (.0205, .022)], 18, 'rusty', 0x9c9086).at(sx * .315, y, .003, rz=-sx * H)]
        o += [panel(.012, .10, .030, 'tin', BLACK_, .003).at(sx * .010 + sx * .062, y, -.052), screws([(sx * .080, y + dy, -.052) for dy in (-.034, .034)], .009, .012, (sx, 0, 0))]
    o += [worn(slab([(-.045, -.0), (.045, 0), (.030, -.13), (-.030, -.13)], .010, 'tin', BLACK_, .002).at(0, y - .06, .0), .3)]
    # the box the wires come out of, and the pipe down to the ground
    B = 1.50; o += [panel(.135, .190, .070, 'tin', GREY, .008, .06, .012, .06).at(.0, B, .088), panel(.147, .202, .012, 'tin', GREY, .004, .06, .012, .1).at(0, B, .128), screws([(sx * .058, B + sy * .086, .134) for sx in (-1, 1) for sy in (-1, 1)], .0065, .005)]
    o += [worn(slab([(-.05, -.02), (.05, -.02), (.05, .02), (-.05, .02)], .05, 'rusty', 0x8c8078, .002).at(0, B + sy * .06, .045), .4) for sy in (-1, 1)]
    o += [turned([(.0, 0), (.013, .0), (.013, .016), (.010, .020)], 12, 'rusty', 0x9c9086).at(sx * .036, B + .095, .090) for sx in (-1, 1)] + [turned([(.010, -.03), (.014, -.026), (.014, 0)], 12, 'rusty', 0x9c9086).at(.030, B - .095, .090)]
    for sx in (-1, 1): o.append(pipe_([(sx * .036, B + .11, .090), (sx * .040, B + .19, .098), (sx * .10, y - .20, .07), (sx * .27, y - .20, .02), (sx * .40, y - .155, -.005), (sx * .425, y - .085, .012)], 22, .0068))
    o.append(pipe_([(.030, B - .12, .090), (.034, B - .20, .082), (.036, B - .34, .062), (.036, 1.0, .056), (.034, .62, .056), (.036, .34, .058), (.050, .27, .078), (.062, .19, .088), (.10, .09, .125), (.13, .03, .165), (.135, -.05, .18)], 34, .0115, 'bare', 0x8c8c88, 10, .45))
    for y_ in (1.10, .72, .42): o += [worn(tube(curve([(.012, y_, .053), (.020, y_, .070), (.036, y_, .073), (.052, y_, .064), (.056, y_, .045)], 9), .0035, 5, 'rusty', 0x9c9086, 1, True, 2.2, (0, 1, 0)), .5)]
    # on top: a cap, and the iron neck the bell hangs from
    o += [turned([(.0475, TOP - .03), (.060, TOP - .028), (.063, TOP - .015), (.063, TOP + .012), (.055, TOP + .022), (.026, TOP + .030), (0, TOP + .032)], 28, 'tin', BLACK_, [(.063, TOP - .01), (.058, TOP + .02)], .015, .012, .15)]
    neck = curve([(0, TOP + .02, -.012), (0, TOP + .065, -.050), (0, TOP + .15, -.100), (0, TOP + .25, -.118), (0, TOP + .345, -.085), (0, TOP + .382, -.018), (0, TOP + .378, .050)], 26); o.append(worn(tube(neck, [.021 - .008 * i / 25 for i in range(26)], 14, 'tin', BLACK_, 1, True, .62, (1, 0, 0)), .22))
    o += [turned([(.0, 0), (.024, .0), (.026, .006), (.026, .030), (.020, .036), (0, .037)], 18, 'tin', BLACK_, [(.026, .015)], .01, .01, .2).at(0, TOP + .362, .05), nut(0, TOP + .398, .05, .015, .012)]
    # the works of the hammer: a small case at the side of the cap
    o += [panel(.062, .088, .070, 'tin', BLACK_, .006, .05, .010, .12).at(.072, TOP - .052, .030), screws([(.072 + sx * .022, TOP - .052 + sy * .034, .066) for sx in (-1, 1) for sy in (-1, 1)], .0045, .003), turned([(0, 0), (.011, 0), (.011, .014), (0, .015)], 12, 'rusty', 0x9c9086).at(.072, TOP - .016, .062, rx=H), pipe_([(.072, TOP - .10, .030), (.074, TOP - .16, .034), (.060, TOP - .22, .040), (.048, TOP - .26, .042), (.046, 1.70, .046), (.052, 1.62, .070), (.045, 1.60, .088)], 24, .0052)]
    return add(o)
def hammer(): # 0 is its pin, it stands up beside the lip of the bell
    return add([worn(tube(curve([(0, 0, 0), (.022, .040, .0), (.060, .075, 0), (.086, .096, 0)], 9), .0052, 8, 'bare', 0x9a9a96, 1), .5), turned([(0, -.017), (.010, -.014), (.0165, -.004), (.0175, .006), (.012, .015), (0, .018)], 18, 'bare', 0xa8a49a, uv=2, base=.4).at(.086, .098, 0, rz=1.1), turned([(0, -.008), (.010, -.008), (.010, .008), (0, .008)], 12, 'rusty', 0x9c9086).at(0, 0, 0, rx=H)])

# ---- the bell. 0 is its own middle
def bell():
    out = [(.1245, -.1180), (.1300, -.1165), (.1325, -.1100), (.1315, -.1035), (.1210, -.0890), (.1225, -.0865), (.1205, -.0835), (.1110, -.0730), (.1000, -.0540), (.0915, -.0320), (.0855, -.0060), (.0820, .0200), (.0795, .0440), (.0812, .0465), (.0812, .0495), (.0790, .0520), (.0765, .0640), (.0700, .0780), (.0585, .0890), (.0420, .0955), (.0250, .0980), (0, .0985)]
    s = turned(out, 56, 'bronze', 0xffffff, [(.1325, -.110), (.122, -.0865), (.081, .048)], .007, .006, .0, 2); i = lathe(dense([(0, .088), (.040, .085), (.058, .075), (.066, .056), (.070, .030), (.074, 0), (.081, -.030), (.092, -.060), (.108, -.090), (.1245, -.118)], .02), 56, 'bronze', 0x9a9a9a, 2, 50)
    crown = [turned([(.030, .094), (.030, .100), (.024, .106), (.013, .108), (.0125, .150)], 20, 'bronze', 0xffffff, [(.030, .10)], .01, .008, .2, 2), worn(ring(.017, .0052, 20, 8, 'rusty', 0x9c9086, 2).at(0, .128, 0, rx=H), .5), nut(0, .1545, 0, .013, .010)]
    s = warp(add([s, i]), lambda P: P * (1 + .010 * np.sin(np.arctan2(P[:, 2], P[:, 0]) * 2 + 1) * (P[:, 1] < -.03) * (-.03 - P[:, 1]) * 11)[:, None] ** np.array([[1, 0, 1]])); return add([s, *crown])

# ---- one lamp. 0 is the middle of its glass, that looks to +z
GLASS_R, RIM_ = .0965, .195
def lamp():
    turn = dict(rx=H); o = [turned([(.070, -.0050), (.178, -.0050), (.1855, -.0085), (.1935, -.0075), (.1975, -.0010), (.1945, .0050), (.1865, .0055), (.1790, .0010), (.165, -.0002), (.112, -.0010)], 84, 'tin', BLACK_, [(.1975, -.001), (.187, .0055)], .011, .012, .10).at(**turn)]
    o += [turned([(0, -.1560), (.026, -.1560), (.030, -.1530), (.058, -.1500), (.077, -.1400), (.086, -.1180), (.0985, -.040), (.1035, -.034), (.1035, -.024), (.1075, -.018), (.1090, -.004)], 56, 'tin', BLACK_, [(.1035, -.03), (.080, -.135)], .016, .012, .12).at(**turn)] # the can behind
    o += [turned([(.1165, -.002), (.1185, .004), (.1180, .0130), (.1140, .0170), (.1050, .0172), (.0985, .0130), (.0970, .004)], 64, 'rusty', 0x8c847c, [(.114, .017)], .006, .008, .3).at(**turn), screws([(math.cos(a) * .1105, math.sin(a) * .1105, .0165) for a in np.arange(6) / 6 * TAU + .3], .0050, .0035)] # the ring that holds the glass
    o += [turned([(.0955, -.006), (.088, -.030), (.070, -.062), (.042, -.086), (.018, -.094), (0, -.095)], 48, 'bright', 0x8a8a88, step=.012).at(**turn), turned([(.013, -.094), (.013, -.080), (.010, -.076), (.012, -.066), (.0185, -.052), (.0165, -.038), (.008, -.030), (0, -.0285)], 18, 'bare', 0x5a5a58).at(**turn)] # the mirror inside and the bulb
    A = math.radians(118); long = lambda a: .205 * (1 - .74 * (abs(a) / A) ** 1.7)
    def hood(u, v): a = (u * 2 - 1) * A; r = .1200 + .0035 * v; z = .002 + v * long(a); return (math.sin(a) * r, math.cos(a) * r * (1 + .0 * v) - .012 * v * v, z)
    h = grid(hood, 60, 16, 'tin', BLACK_, 1.0, (.49, .20)); h = worn(h, np.maximum(.08, np.exp(-np.minimum(np.tile(np.linspace(1, 0, 17)[:, None] * .2, (1, 61)).ravel(), 1) / .012) * .9)); o += [h, worn(tube([np.array(hood(i / 60, 1)) + (0, 0, .0) for i in range(61)], .0028, 6, 'tin', BLACK_, 1), .7), worn(tube([np.array(hood(i / 60, .012)) for i in range(61)], .0030, 6, 'tin', BLACK_, 1), .3)]
    o += [turned([(.0, 0), (.019, 0), (.019, .020), (.026, .023), (.026, .030), (.012, .040), (0, .041)], 18, 'tin', BLACK_, [(.026, .027)], .01, .01, .2).at(0, .088, -.085), screws([(math.cos(a) * .150, math.sin(a) * .150, .0) for a in (.4, 1.2 + PI / 2, .4 + PI, 1.2 - PI / 2)], .0075, .005)]
    o += [panel(.030, .044, .012, 'rusty', 0x9c9086, .003).at(-.088, 0, -.118, 0), panel(.016, .030, .02, 'rusty', 0x9c9086, .003).at(.086, 0, -.122)]
    return add(o)

# ---- the barrier. arm: 0 is its pin, it lies to -x. box: 0 is on the ground under the pin
LONG_ = 7.65
def arm():
    n = 96; xs = sorted({*np.round(np.linspace(-.12, LONG_, n), 4), *[round(.02 + k * .636 + e, 4) for k in range(12) for e in (-.0005, .0005)]}); R = 20; P = []; N = []; U = []; W = []; C = []; F = []
    for i, x in enumerate(xs):
        k = max(0, x) / LONG_; h, d = (.140 - .066 * k) / 2, (.050 - .018 * k) / 2; r = .010; y = -.030 * k * k + .004 * math.sin(x * 2.1); z = .010 * math.sin(x * .9 + 1); ring_ = [(sx * (d - r) + math.cos(a) * r, sy * (h - r) + math.sin(a) * r, math.cos(a), math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians((a0 + 5, a0 + 45, a0 + 85))]
        full = [] # on the flat sides one more point in the middle
        for j, q in enumerate(ring_):
            full.append((*q, 1)); e = ring_[(j + 1) % 12]
            if j % 3 == 2: m = [(q[t] + e[t]) / 2 for t in range(4)]; l = math.hypot(m[2], m[3]); full += [((q[0] * .75 + e[0] * .25), (q[1] * .75 + e[1] * .25), m[2] / l, m[3] / l, .12), (m[0], m[1], m[2] / l, m[3] / l, 0), ((q[0] * .25 + e[0] * .75), (q[1] * .25 + e[1] * .75), m[2] / l, m[3] / l, .12)]
        run = 0
        for j, (a, b, na, nb, w) in enumerate(full + full[:1]):
            if j: run += math.hypot(a - was[0], b - was[1])
            was = (a, b); P.append((-x, y + b, z + a)); N.append((0, nb, na)); U.append((x, run)); W.append(w * .8 + .25 * (x < .1) + .3 * math.exp(-(LONG_ - x) / .1)); C.append(hexc(RED_ if int(math.floor((x - .02) / .636)) % 2 == 0 else WHITE))
    m = len(full) + 1
    for i in range(len(xs) - 1):
        for j in range(m - 1): k = i * m + j; F += [(k, k + 1, k + m + 1), (k, k + m + 1, k + m)]
    s = face(make(P, N, U, F, 'board', WHITE)); s.C = np.array(C); o = [worn(s, np.array(W))]
    o += [panel(.09, .083, .040, 'bare', 0x8c8c88, .004, base=.4).at(-LONG_ + .02, -.030, .010 * math.sin(LONG_ * .9 + 1))]
    # the two cheeks that hold it, the shaft, and the weight behind
    for z in (-.034, .034): o += [worn(slab([(-.46, -.050), (-.46, .050), (-.10, .085), (.10, .085), (.86, .045), (.86, -.045), (.10, -.085), (-.10, -.085)], .009, 'tin', BLACK_, .002).at(0, 0, z), .25)]
    o += [screws([(x, y, .039) for x in (-.40, -.24) for y in (-.022, .024)] + [(.08, .05, .039), (.08, -.05, .039)], .012, .011), turned([(0, -.10), (.030, -.10), (.030, .060), (.026, .066), (0, .067)], 20, 'rusty', 0x9c9086, [(.030, .06)], .02, .01, .3).at(rx=H), turned([(.031, .0), (.058, .0), (.060, .004), (.060, .020), (.056, .025), (.031, .026)], 24, 'tin', BLACK_, [(.060, .012)], .012, .01, .2).at(0, 0, .038, rx=H), nut(0, 0, .066, .020, .016, (0, 0, 1))]
    o += [panel(.30, .33, .055, 'rusty', 0x9a8e84, .014, .06, .02, .3).at(.66, -.02, z, 0) for z in (-.072, .072)] + [screws([(.58, .045, .10), (.74, .045, .10), (.66, -.12, .10)], .016, .014), worn(ring(.024, .006, 16, 7, 'rusty', 0x9c9086).at(.66, .165, .072, 0, 0, 0), .4)]
    return add(o)
def box_():
    z = -.300; o = [warp(panel(.58, .24, .52, 'stone', 0xb8b4aa, .018, .12), lambda P: P + np.stack([wob(P, 6, .012, 3), wob(P, 5, .008, 4), wob(P, 6, .012, 5)], 1)).at(.05, -.01, z)]
    o += [panel(.40, 1.02, .36, 'tin', OLIVE, .010, .10, .016, .02).at(.05, .62, z), panel(.455, .022, .420, 'tin', OLIVE, .005, .10, .014, .10).at(.05, 1.146, z + .004, 0, .045), panel(.455, .050, .012, 'tin', OLIVE, .004, .10, .012, .12).at(.05, 1.118, z + .208)]
    f = z + .18; o += [panel(.335, .70, .014, 'tin', OLIVE, .005, .08, .014, .04).at(.05, .50, f + .004)] + [add([worn(rod(.009, .085, 10, 'rusty', 0x9c9086).at(-.122, y - .04, f + .012), .4), panel(.05, .06, .005, 'rusty', 0x9c9086, .002).at(-.095, y, f + .013)]) for y in (.25, .75)]
    o += [worn(slab([(-.085, .0), (.085, .0), (.080, .012), (-.080, .012)], .010, 'tin', OLIVE, .002).at(.05, .66 + i * .030, f + .015, 0, -.6), .4) for i in range(5)]
    o += [turned([(.0, 0), (.020, 0), (.020, .008), (.012, .012), (0, .013)], 18, 'bare', 0x9a9a96).at(.175, .50, f + .010, rx=H), worn(tube(curve([(.175, .50, f + .026), (.175, .47, f + .030), (.176, .435, f + .026)], 7), .0055, 8, 'bare', 0x9a9a96), .4), worn(ring(.015, .0035, 16, 6, 'bare', 0x9a9a96).at(.176, .418, f + .026, 0, H), .3), panel(.034, .030, .014, 'bronze', 0xffffff, .003).at(.176, .394, f + .026)]
    o += [screws([(.05 + sx * .185, y, f) for sx in (-1, 1) for y in (.16, .42, .90, 1.06)], .0075, .005), turned([(.0, 0), (.072, 0), (.076, .005), (.076, .030), (.050, .040), (.045, .075), (.034, .080)], 24, 'tin', BLACK_, [(.076, .02), (.05, .04)], .015, .012, .2).at(0, 1.04, f - .002, rx=H), screws([(math.cos(a) * .060, 1.04 + math.sin(a) * .060, f + .030) for a in np.arange(6) / 6 * TAU], .0060, .005)]
    o += [pipe_([(.16, .10, f + .015), (.165, .05, f + .05), (.20, -.02, f + .10), (.24, -.08, f + .16)], 9, .014, 'bare', 0x8c8c88, 10, .4), pipe_([(.255, .92, z + .05), (.33, .90, z + .05), (.36, .70, z + .04), (.35, .30, z + .06), (.36, .02, z + .07), (.37, -.08, z + .08)], 16, .010)]
    o += [turned([(.0, 0), (.032, 0), (.032, .05), (.027, .056), (0, .057)], 16, 'bare', 0x9a9a96).at(.255, .92, z + .05, rz=-H)]
    return add(o)
def rest(): # the iron fork the end of the barrier lies in. 0 is on the ground
    o = [warp(turned([(.15, -.10), (.145, .02), (.13, .035), (0, .04)], 8, 'stone', 0xb8b4aa), lambda P: P + np.stack([wob(P, 9, .012, 6)] * 3, 1) * np.array([[1, .4, 1]])), worn(tube([(0, 0, 0), (.004, .5, 0), (0, .905, 0)], .026, 14, 'tin', WHITE), .3)]; o[1] = tint_at(o[1], lambda p: hexc(WHITE if p[1] > .3 else BLACK_))
    o += [worn(tube(curve([(0, 1.16, sz * .070), (0, 1.02, sz * .052), (0, .955, sz * .040), (0, .925, sz * .018), (0, .918, 0)], 12), .013, 9, 'rusty', 0x9c9086, 1, True, .6, (1, 0, 0)), .35) for sz in (-1, 1)] + [turned([(.026, .86), (.034, .862), (.034, .90), (.026, .915), (0, .92)], 14, 'rusty', 0x9c9086, base=.3)]
    return add(o)

# ---- a piece of the line, ten metres of it. 0 is the middle, level with the road. Rails at z = -.75 and .75
def track(far=False):
    o = []; prof = [(-.070, -.150), (-.0085, -.120), (-.0085, -.048), (-.0365, -.030), (-.030, -.0012), (-.012, .0), (.012, .0), (.030, -.0012), (.0365, -.030), (.0085, -.048), (.0085, -.120), (.070, -.150)] if far else [(-.070, -.150), (-.070, -.140), (-.020, -.126), (-.0085, -.112), (-.0085, -.048), (-.033, -.036), (-.0365, -.030), (-.0365, -.008), (-.030, -.0012), (-.012, .0), (.012, .0), (.030, -.0012), (.0365, -.008), (.0365, -.030), (.033, -.036), (.0085, -.048), (.0085, -.112), (.020, -.126), (.070, -.140), (.070, -.150)]
    for z in (-.75, .75):
        P = []; N = []; U = []; F = []; K = []; W = []; q = np.array(prof); run = 0
        for i in range(len(q) - 1):
            d = q[i + 1] - q[i]; l = np.linalg.norm(d); n = np.array([-d[1], d[0]]) / l; top = q[i][1] > -.004 and q[i + 1][1] > -.004; b = len(P)
            for x in (-5, 4.996) if far else (-5, -2.5, 0, 2.5, 4.996):
                for e in (0, 1): p = q[i + e]; P.append((x, p[1], z + p[0])); N.append((0, n[1], n[0])); U.append((x, run + e * l)); K.append(L['bright' if top else 'rusty']); W.append(.5)
            for x in range(1 if far else 4): k = b + x * 2; F += [(k, k + 1, k + 3), (k, k + 3, k + 2)]
            run += l
        s = make(P, N, U, F, 'rusty', 0x9a8a7e); s.K = np.array(K); s.C[s.K == L['bright']] = hexc(0xb8b8b4); k = np.argmax(s.P[:, 1]); s.N = -s.N if s.N[k, 1] < 0 else s.N; o.append(worn(face(s), np.array(W)))
        for sz in () if far else (-1, 1): o += [panel(.62, .075, .014, 'rusty', 0x94867a, .004, .2).at(4.99, -.082, z + sz * .020), screws([(4.99 + x, -.080, z + sz * .027) for x in (-.23, -.09, .09, .23)], .014, .012, (0, 0, sz))]
    r = np.random.default_rng(5)
    for i in range(16):
        x = -4.7 + i * .625 + r.uniform(-.03, .03); s = block(.235, .13, 2.45, 'beam', (.42 + r.uniform(-.10, .1),) * 3, 0 if far else .014, .9, 1, 9 if far else 1.3); o.append(s.at(x, -.222, r.uniform(-.05, .05), r.uniform(-.02, .02)))
        for z in () if far else (-.75, .75): o += [block(.15, .014, .32, 'rusty', 0x94867a, 0, .3).at(x, -.152, z)] + [block(.030, .034, .030, 'rusty', 0x94867a, 0, .4).at(x + sx * .045, -.136, z + sz * .090) for sx, sz in ((-1, -1), (1, 1), (1, -1), (-1, 1))]
    return add(o)
def deck(): # the planks in the road. x as on the map, 0 of z is the middle of the line
    o = []; r = np.random.default_rng(8)
    for z in [-.75 - .16 - i * .262 for i in range(3)] + [-.75 + .195 + i * .2775 for i in range(5)] + [.75 + .16 + i * .262 for i in range(3)]:
        wide = .262 if abs(z) < .75 else .248; cut = r.uniform(-3, .6)
        for a, b in ((-4.72, cut), (cut, 2.34)):
            l = b - a - .012; s = panel(l, .11, wide, 'beam', (.54 + r.uniform(-.12, .10),) * 3, .010, .85, .022, r.uniform(0, .25)); h = r.uniform(-.006, .008); o.append(warp(s, lambda P: P + np.stack([0 * P[:, 0], wob(P * (1, 1, 2) + z * 9 + a, 2.2, .007, 4) - .012 * np.exp(-np.abs(P[:, 0] * 1. + (a + b) / 2 + .4 - .72 * np.sign(P[:, 0] + (a + b) / 2 + .4)) / .2), 0 * P[:, 0]], 1)).at((a + b) / 2, -.052 + h, z, r.uniform(-.002, .002)))
            o.append(screws([(x + r.uniform(-.02, .02), .004 + h, z + s_ * wide * .24) for x in np.arange(a + .18, b - .1, 1.6) for s_ in (-1, 1)], .017, .005, (0, 1, 0)))
    o += [panel(7.06, .012, .055, 'rusty', 0x94867a, .003, .5).at(-1.19, -.002, sz * z) for sz in (-1, 1) for z in (.636, 1.585)]
    return add(o)

# ---- the sign that leans, a pole of the telephone, a white post at the edge of the road
def sign():
    o = [warp(panel(.095, 3.2, .095, 'beam', (.8,) * 3, .008, .2), lambda P: P + np.stack([wob(P, 1.5, .014, 2), 0 * P[:, 0], wob(P, 1.5, .012, 3)], 1)).at(0, 1.40, 0)]; o[0].U = o[0].U[:, ::-1]
    for a, z in ((.62, .062), (-.62, .086)):
        b = panel(1.24, .17, .022, 'board', WHITE, .004, .05, .02, .10); k = (np.abs(b.P[:, 1]) > .066) | (np.abs(b.P[:, 0]) > .60); b = tint_at(b, lambda p: hexc(BLACK_ if abs(p[1]) > .0655 or abs(p[0]) > .600 else WHITE)); o.append(warp(b, lambda P: P + np.stack([0 * P[:, 0], 0 * P[:, 0], .016 * P[:, 0] ** 2 + wob(P, 4, .004, 5)], 1)).at(0, 2.42, z, 0, 0, a))
    return add(o + [nut(0, 2.42, .098, .017, .012, (0, 0, 1)), screws([(math.cos(a) * r, 2.42 + math.sin(a) * r, .073 + (.024 if a < 0 else 0)) for a in (.62, -.62) for r in (-.30, .30)], .009, .006), panel(.26, .16, .003, 'tin', WHITE, .001, .05, .012, .3).at(0, 1.72, .051, 0, 0, -.06)])
def pole():
    o = [warp(turned([(.150, -.2), (.140, .4), (.128, 2.5), (.112, 5), (.098, 7.3), (.090, 7.42), (0, 7.45)], 10, 'beam', (.72,) * 3, step=1.3), lambda P: P + np.stack([wob(P * (1, .4, 1), 1.2, .05, 2), 0 * P[:, 0], wob(P * (1, .4, 1), 1.2, .04, 3)], 1))]; o[0].U = o[0].U[:, ::-1]
    for y, w in ((7.05, 1.7), (6.55, 1.5)):
        a = block(w, .10, .085, 'beam', (.66,) * 3, .008); o += [a.at(0, y, .125)] + [add([worn(rod(.009, .10, 5, 'rusty', 0x9c9086).at(x, y + .05, .125), .4), turned([(.030, .0), (.036, .012), (.030, .030), (.036, .040), (.028, .062), (0, .088)], 8, 'stone', 0xe8e4da, step=9, uv=2).at(x, y + .10, .125)]) for x in np.array([-.44, -.30, .30, .44]) * w] + [beam((sx * .42, y - .04, .12), (sx * .02, y - .42, .115), .028, .006, 'rusty', 0x9c9086) for sx in (-1, 1)] + [nut(0, y, .17, .015, .012, (0, 0, 1))]
    return add(o)
def kerb(): s = block(.115, .98, .095, 'stone', WHITE, .012, .1, 1, .09).at(0, .37, 0); s = tint_at(s, lambda p: hexc(BLACK_ if .55 < p[1] < .74 else 0xc8c4b8)); return add([s, panel(.052, .10, .006, 'eye', 0xb8b8b4, .0015).at(0, .645, .050)])

# ---- the train. A wagon stands on y = 0, the top of the rail, its front end at x = 0 and its back at 11, 0 of z is the middle
WL, WH, WW = 11.0, 3.70, 2.9
def wheels(x):
    o = []
    for sz in (-1, 1): o += [lathe([(.0, -.055), (.10, -.055), (.36, -.022), (.40, -.04), (.462, -.040), (.462, .062), (.492, .072), (.490, .095), (.39, .095), (.14, .060), (0, .09)], 26, 'rusty', 0x6a625c).at(x, .462, sz * -.76, rx=sz * -H)]
    o += [rod(.075, 1.5, 8, 'rusty', 0x6a625c).at(x, .462, -.75, rx=H)]
    for sz in (-1, 1):
        o += [block(.30, .30, .12, 'rusty', 0x5c554f, .02).at(x, .50, sz * 1.02), lathe([(0, 0), (.10, 0), (.10, .02), (.07, .035), (0, .04)], 12, 'rusty', 0x6a625c).at(x, .47, sz * 1.08, rx=sz * H)] + [block(1.24 - .15 * k, .019, .09, 'rusty', 0x5c554f, .003).at(x, .850 - .021 * k, sz * 1.04) for k in range(5)]
        o += [slab([(sx * -.52, .86), (sx * -.42, .86), (sx * -.17, .34), (sx * -.24, .30)], .02, 'rusty', 0x5c554f, .003).at(x, 0, sz * 1.10) for sx in (-1, 1)]
    return add(o)
def wagon():
    T_, B_ = 3.38, 1.10; o = [block(WL, .24, .12, 'rusty', 0x5c554f, .008).at(WL / 2, .98, sz * 1.18) for sz in (-1, 1)] + [block(.14, .30, 2.6, 'rusty', 0x5c554f, .01).at(x, .98, 0) for x in (.07, WL - .07)] + [block(WL - .1, .08, 2.5, 'beam', (.5,) * 3, .01).at(WL / 2, 1.06, 0)]
    o += [wheels(1.9), wheels(WL - 1.9)]
    r = np.random.default_rng(12)
    for sz in (-1, 1): # the walls: planks between iron ribs, a door in the middle that slides
        y = B_ + .02; Z = sz * (WW / 2 - .10)
        while y < T_ - .05: h = min(.205 + r.uniform(-.01, .01), T_ - y); s = block(WL - .06, h - .008, .045, 'board', np.array([.30, .27, .25]) * r.uniform(.70, 1.2), .007, r.uniform(.1, .45)); o.append(s.at(WL / 2, y + h / 2, Z + r.uniform(-.004, .004))); y += h
        for x in [.08, 1.05, 2.02, 2.99, 3.96, 7.04, 8.01, 8.98, 9.95, WL - .08]: o += [block(.085, T_ - B_ + .06, .075, 'rusty', 0x6a625c, .010).at(x, (T_ + B_) / 2, Z + sz * .055), block(.15, .16, .03, 'rusty', 0x6a625c, .004, .3).at(x, B_ + .02, Z + sz * .05)] + [block(.024, .024, .016, 'rusty', 0x7a7068, .006, .4).at(x + a, B_ + b, Z + sz * .070) for a in (-.05, .05) for b in (-.02, .06)]
        for a, b in (((1.05, B_), (2.99, T_)), ((2.99, B_), (1.05, T_)), ((8.01, B_), (9.95, T_)), ((9.95, B_), (8.01, T_))): o.append(worn(beam((a[0], a[1], Z + sz * .040), (b[0], b[1], Z + sz * .040), .07, .018, 'rusty', 0x6a625c, .003), .2))
        D = Z + sz * .115; o += [block(2.42 / 9 - .008, T_ - B_ + .02, .05, 'board', np.array([.29, .26, .24]) * r.uniform(.75, 1.15), .006, r.uniform(.15, .4)).at(WL / 2 + .1 - 1.21 + (k + .5) * 2.42 / 9, (T_ + B_) / 2 - .01, D) for k in range(9)] + [block(.09, T_ - B_ + .02, .035, 'rusty', 0x6a625c, .008).at(WL / 2 + .1 + x, (T_ + B_) / 2 - .01, D + sz * .035) for x in (-1.16, 0, 1.16)] + [block(2.42, .09, .035, 'rusty', 0x6a625c, .008).at(WL / 2 + .1, y_, D + sz * .036) for y_ in (B_ + .05, 2.20, T_ - .06)] + [block(5.2, .05, .06, 'rusty', 0x6a625c, .006).at(WL / 2 + .8, y_, D) for y_ in (B_ - .06, T_ + .03)] + [worn(tube([(WL / 2 - .92, 1.55, D + sz * .06), (WL / 2 - .92, 1.60, D + sz * .11), (WL / 2 - .92, 1.95, D + sz * .11), (WL / 2 - .92, 2.0, D + sz * .06)], .013, 6, 'rusty', 0x9c9086), .4)]
        o += [block(.30, .42, .010, 'tin', 0x6e6a60, .002, .3).at(4.45, 1.42, Z + sz * .032)] + [block(.46, .05, .22, 'beam', (.55,) * 3, .006).at(x, .60, sz * 1.36) for x in (.42, WL - .42)] + [worn(tube([(x, .60, sz * 1.40), (x, .98, sz * 1.27)], .014, 5, 'rusty', 0x6a625c), .3) for x in (.24, .60, WL - .60, WL - .24)]
    for x, sx in ((.03, -1), (WL - .03, 1)): # the ends, which stand in the light between two wagons
        o += [block(.05, (T_ - B_) / 11 - .008, WW - .22, 'board', np.array([.29, .26, .24]) * r.uniform(.75, 1.15), .006, .3).at(x, B_ + (k + .5) * (T_ - B_) / 11, 0) for k in range(11)] + [block(.09, T_ - B_ + .04, .08, 'rusty', 0x6a625c, .010).at(x + sx * .055, (T_ + B_) / 2, z) for z in (-.62, .62)]
        for sz in (-1, 1): o += [worn(lathe([(.075, .0), (.085, .02), (.085, .16), (.055, .17), (.05, .40), (.17, .41), (.185, .42), (.18, .445), (0, .47)], 16, 'rusty', 0x6a625c), .2).at(x + sx * .02 - sx * .10, 1.0, sz * .88, rz=-sx * H)]
        o += [worn(tube(curve([(x + sx * .02, .98, .0), (x + sx * .22, .92, 0), (x + sx * .45, .80, 0), (x + sx * .72, .86, 0)], 7), .024, 6, 'rusty', 0x6a625c), .3)] + [pipe_([(x, 1.0, sz * .32), (x + sx * .22, .74, sz * .32), (x + sx * .55, .56, sz * .26), (x + sx * .80, .60, sz * .2)], 7, .026, sides=6) for sz in (-1, 1)] + [worn(tube([(x + sx * .11, y_, 1.12), (x + sx * .11, y_, 1.42 - .1)], .012, 5, 'rusty', 0x6a625c), .3) for y_ in np.arange(1.3, 3.3, .36)]
    roof = grid(lambda u, v: (-.06 + u * (WL + .12), T_ + .02 + .31 * math.sqrt(max(0, 1 - abs(2 * v - 1) ** 2.2)), (v * 2 - 1) * (WW / 2 - .02)), 6, 14, 'tin', 0x34332f, 1, (WL, 3.2)); o += [worn(roof, .35)] + [block(WL + .14, .05, .05, 'rusty', 0x5c554f, .006).at(WL / 2, T_ + .02, sz * (WW / 2 - .03)) for sz in (-1, 1)] + [worn(tube([(x, T_ + .03 + .31 * math.sqrt(max(0, 1 - abs(k) ** 2.2)), k * (WW / 2 - .02)) for k in np.linspace(-1, 1, 11)], .016, 5, 'rusty', 0x5c554f), .3) for x in np.linspace(.05, WL - .05, 6)]
    return add(o)
def plain(): # a wagon far off, and what throws the shadow of a near one: a little inside of the real one
    T_, B_ = 3.36, 1.12; o = [block(WL - .12, T_ - B_, 2.60, 'board', (.28, .25, .23), 0).at(WL / 2, (T_ + B_) / 2, 0), block(WL - .1, .20, 2.30, 'rusty', 0x5c554f, 0).at(WL / 2, .98, 0)]
    for sz in (-1, 1): Z = sz * (WW / 2 - .10); o += [block(.07, T_ - B_, .06, 'rusty', 0x6a625c, 0).at(x, (T_ + B_) / 2, Z + sz * .048) for x in [.12, 1.05, 2.02, 2.99, 3.96, 7.04, 8.01, 8.98, 9.95, WL - .12]] + [block(2.38, T_ - B_, .04, 'board', (.27, .24, .22), 0).at(WL / 2 + .1, (T_ + B_) / 2, Z + sz * .112)]
    o += [block(.05, T_ - B_, .06, 'rusty', 0x6a625c, 0).at(x, (T_ + B_) / 2, z) for x in (-.01, WL + .01) for z in (-.62, .62)] + [lathe([(0, -.04), (.45, -.04), (.45, .08), (0, .08)], 12, 'rusty', 0x6a625c).at(x, .462, sz * -.76, rx=sz * -H) for x in (1.9, WL - 1.9) for sz in (-1, 1)]
    return add(o + [worn(grid(lambda u, v: (-.04 + u * (WL + .08), T_ + .29 * math.sqrt(max(0, 1 - abs(2 * v - 1) ** 2.2)), (v * 2 - 1) * (WW / 2 - .05)), 1, 8, 'tin', 0x34332f, 1, (WL, 3.2)), .35)])
def front(): # what the first one carries on its nose: a big lamp in an iron case, two irons over the rails. 0 as for the wagon
    o = [panel(.34, .52, .56, 'tin', BLACK_, .02, .1, .02, .2).at(-.20, 2.55, 0), panel(.12, .10, 1.2, 'rusty', 0x6a625c, .01, .3).at(-.06, 2.24, 0), turned([(.255, -.02), (.285, .0), (.29, .04), (.27, .055), (.245, .05)], 36, 'bare', 0x8a8a88, base=.2).at(-.38, 2.55, 0, rz=H), turned([(.25, .02), (.20, -.05), (.10, -.10), (0, -.11)], 30, 'bright', 0xb8b8b4).at(-.38, 2.55, 0, rz=H)]
    o += [worn(beam((-.10, .95, sz * .74), (-.42, .16, sz * .74), .10, .03, 'rusty', 0x6a625c), .3) for sz in (-1, 1)] + [panel(.10, .34, 2.7, 'tin', RED_, .01, .4, .02, .35).at(-.12, 1.0, 0)]
    return add(o)
def mast(): # the lamp beyond the rails: 0 is on the ground, the middle of its glass at y 4.8, it looks to +z
    o = [warp(turned([(.30, -.1), (.29, .06), (.12, .09), (0, .09)], 8, 'stone', 0xb8b4aa), lambda P: P), worn(tube([(0, 0, -.2), (0, 2.4, -.2), (0, 5.15, -.2)], [.070, .062, .050], 12, 'tin', WHITE), .3), turned([(.05, 5.13), (.07, 5.15), (.05, 5.20), (.02, 5.23), (.02, 5.32), (0, 5.34)], 12, 'tin', BLACK_).at(0, 0, -.2)]
    o += [turned([(.0, -.17), (.09, -.17), (.12, -.13), (.145, 0), (.150, .02), (.125, .025)], 28, 'tin', BLACK_, base=.2).at(0, 4.8, 0, rx=H), turned([(.12, -.004), (.27, -.004), (.28, .002), (.27, .008), (.14, .006)], 40, 'tin', BLACK_, [(.28, .002)], .03, base=.12).at(0, 4.8, -.01, rx=H)]
    o += [worn(grid(lambda u, v: (math.sin((u * 2 - 1) * 1.9) * .150, 4.8 + math.cos((u * 2 - 1) * 1.9) * .150, v * .26 * (1 - .6 * abs(u * 2 - 1) ** 2)), 24, 4, 'tin', BLACK_, 1, (.5, .26)), .2)] + [worn(tube([(sx * .16, .3, -.36), (sx * .16, 4.6, -.30)], .014, 6, 'rusty', 0x9c9086), .3) for sx in (-1, 1)] + [worn(tube([(-.16, y, -.33), (.16, y, -.33)], .010, 5, 'rusty', 0x9c9086), .3) for y in np.arange(.5, 4.5, .30)] + [beam((sx * .1, 4.8, -.10), (0, 4.8, -.2), .04, .03, 'rusty', 0x9c9086) for sx in (-1, 1)]
    return add(o)

# ---- darker where things meet, and out into the file
r_ = np.random.default_rng(1); D = r_.normal(size=(24, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
def shade_(s, near, reach, floor):
    a = add(near); V = a.P.tolist(); F = a.F.tolist()
    if floor is not None: o = len(V); V += [(-60, floor, -60), (60, floor, -60), (60, floor, 60), (-60, floor, 60)]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    bv = BVHTree.FromPolygons(V, F); key = np.concatenate([np.round(s.P / .003), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx))
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; q = Vector(p + m * .003); d = D + m * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0
        for v in d:
            h = bv.ray_cast(q, Vector(v), reach)[3]
            if h is not None: hit += 1 - h / reach
        out[n] = hit / len(D)
    return (1 - np.clip(out * 1.35, 0, .94))[inv.reshape(-1)]
UV = 24; meta = {}; blob = bytearray(); total = 0
def write(name, s, reach=.2, floor=None, near=None, low=0, under=True):
    global total
    a, b, c = (s.P[s.F[:, i]] for i in range(3)); n = np.cross(b - a, c - a); l = np.linalg.norm(n, axis=1); s.F = s.F[(l > 1e-9) & (under | (n[:, 1] > -.7 * l))]
    if s.U.max() > UV: s.U = np.minimum(s.U, UV); print('   uv too far', name)
    ao = shade_(s, near or [s], reach, floor); w = np.floor(s.C[:, 0] / 2); C = s.C.copy(); C[:, 0] -= w * 2; C = np.clip(C, 0, 1); w = np.clip(w / 50, 0, 1)
    key = np.concatenate([np.round(s.P * 2e4), np.round(s.N * 60), np.round(s.U * 4096), np.round(C * 90), s.K[:, None], np.round(np.stack([ao, w], 1) * 60)], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), np.clip(np.round(s.U[idx] / UV * 65535), 0, 65535).astype('<u2'), np.round(np.stack([ao, w], 1)[idx] * 65535).astype('<u2'), np.concatenate([np.round(C[idx] * 255), s.K[idx][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob)}; total += len(F)
    for x in a: blob.extend(x.tobytes())
    if low:
        cell = np.concatenate([np.round(s.P[idx] / low), s.K[idx][:, None]], 1).astype(np.int64); _, one, to = np.unique(cell, axis=0, return_index=True, return_inverse=True); G = to.reshape(-1)[F]; G = G[(G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])]; _, k = np.unique(np.sort(G, 1), axis=0, return_index=True); G = G[k]; a = [x[one] for x in a[:5]] + [G.astype('<u4')]; meta[name + '_'] = {'v': len(one), 'f': len(G), 'at': len(blob)}; total += len(G); print(f'{name + "_":8}{len(G):7} tris', end='  ')
        for x in a: blob.extend(x.tobytes())
    print(f'{name:8}{len(F):7} tris {len(idx):7} points  {np.round(s.P.min(0), 2)} {np.round(s.P.max(0), 2)}  {time.time() - t0:.1f} s', flush=True)
po, lm = post(), lamp(); L_ = [lm.at(sx * .46, 2.02, .10, -.5) for sx in (-1, 1)]
write('post', po, .16, 0, [po, *L_], .030); write('lamp', lm, .07, low=.022); write('bell', bell(), .10, low=.020); write('hammer', hammer(), .04); write('arm', arm(), .12, low=.035); write('box', box_(), .16, 0, low=.040); write('rest', rest(), .12, 0, low=.030); write('track', track(), .25, -.20, under=False); write('track_', track(True), .25, -.20, under=False); write('deck', deck(), .10, -.10, under=False); write('sign', sign(), .15, 0, low=.045); write('pole', pole(), .3, 0); write('kerb', kerb(), .2, 0); write('wagon', wagon(), .5); write('wagon_', plain(), .5); write('front', front(), .3); write('mast', mast(), .25, 0)
open(OUT + 'crossing.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'crossing.json', 'w')); print('total', total, round(time.time() - t0, 1), 's')
