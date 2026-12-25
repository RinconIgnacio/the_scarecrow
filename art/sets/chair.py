# The wing chair: a cloth stretched over a frame in panels, cord along every seam, brass nails, wood where the hands end.   art/b.sh sets/chair.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loom import *
R = Region(0, 0, 1024, 1024); r = np.random.default_rng(3); o = []; seat = []; a_ = np.array
xb = spl([(.10, .294), (.30, .299), (.45, .306), (.60, .316), (.75, .329), (.90, .341), (1.0, .347), (1.12, .348)]) # half as wide as the back is, seen from behind
yt = spl([(0, 1.120), (.08, 1.119), (.16, 1.111), (.23, 1.095), (.28, 1.076), (.315, 1.055), (.35, 1.026), (.39, .99)]) # its upper edge
zo = lambda y: -.365 - .080 * (np.asarray(y) - .14) / .98
torn = lambda x, y, X, Y, w, h, seed: np.exp(-(((x - X) / w) ** 2 + ((y - Y) / h) ** 2) * (1 + .5 * np.sin(np.arctan2(y - Y, x - X) * 5 + seed)))

# ---- behind: one cloth from the top to the floor, nailed along its edges
def back(u, v):
    a = 2 * u - 1; w = xb(.14 + v * .98) * (1 - .05 * soft(.93, 1.02, v) ** 2); x = a * w; y = .135 + v * (yt(np.abs(x)) - .135); e = np.abs(a); z = zo(y) + .006 * (1 - a * a) * soft(.2, .6, v) - .013 * bump(y - .31, .13) * (1 - a ** 4) + .010 * soft(.93, 1.0, e) ** 2 + .014 * soft(.955, 1.0, v) ** 2
    return np.stack([x, y, z], -1)
def back_h(u, v, P):
    a = 2 * u - 1; x, y = P[..., 0], P[..., 1]; e = (1 - np.abs(a)) * xb(y); t = (1 - v) * .98; n = np.exp(-e / .011) * (.5 + .5 * np.cos(TAU * y / .031)) + np.exp(-t / .011) * (.5 + .5 * np.cos(TAU * x / .031)); H, W = u.shape; w = 0
    for s in (-1, 1): d = np.hypot(x - s * .30, y - 1.03); g = np.arctan2(y - 1.03, (x - s * .30) * -s); w = w + .0017 * np.exp(-d / .20) * np.sin(g * 15 + d * 9 + s) * soft(.01, .06, d); d = np.hypot(x - s * .27, y - .15); g = np.arctan2(y - .15, (x - s * .27) * -s); w = w + .0015 * np.exp(-d / .14) * np.sin(g * 11 + d * 14) * soft(.01, .05, d)
    return -.0014 * n + w + .0011 * np.sin(TAU * x / .115 + 2.2 * np.sin(y * 6)) * soft(.75, .25, y) - .0016 * bump(y - .455, .007) + .0010 * soft(.462, .455, y) + .0007 * fog(H, W, 9, 5) + .0009 * fog(H, W, 24, 6)
def back_c(u, v, P): x, y = P[:, 0], P[:, 1]; return np.clip(.62 * soft(.90, 1.0, v) + .35 * soft(.90, 1.0, np.abs(2 * u - 1)) + .18, 0, 1), np.clip(.55 * soft(.45, .14, y) + .25 * soft(.9, 1.08, y), 0, 1), .92 * torn(x, y, -.283, .200, .034, .050, 1)
o += [R.panel(back, np.concatenate([[0, .012, .04], np.linspace(.09, .91, 13), [.96, .988, 1]]), np.concatenate([np.linspace(0, .9, 13), [.94, .967, .985, 1]]), 'cloth', lambda u, v, P: (P[:, 0] + .5, P[:, 1] + .02), back_h, 470, back_c, -1)]
edge = [back(np.array([u]), np.array([v]))[0] for u, v in [(0, q) for q in np.linspace(0, .93, 20)] + [(q, 1) for q in np.linspace(0, 1, 21)] + [(1, q) for q in np.linspace(.93, 0, 20)]]; edge = [e + (0, 0, .002) for e in edge]; edge[20:41] = [e + (0, .002, .004) for e in edge[20:41]]; o += [cord(curve(edge, 74), .0050, .42, 1)]
def along_(f, n, skip=()): # evenly along a line
    q = a_([f(t) for t in np.linspace(0, 1, 200)]); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); return [a_([np.interp(t, l, q[:, i]) for i in range(3)]) for j, t in enumerate(np.linspace(.010, l[-1] - .010, n)) if j not in skip]
at = lambda u, v: back(a_([u]), a_([v]))[0]
for p in along_(lambda t: at(.028, t * .955), 30, (4, 5, 17)) + along_(lambda t: at(1 - .028, t * .955), 30, (2, 21, 22)) + along_(lambda t: at(.05 + .90 * t, .982), 21, (9,)): o += [dome(p + (0, 0, -.0006), (r.normal(0, .12), r.normal(0, .12), -1))]

# ---- the wings: two faces and a round edge between them
T = .056; rr = T / 2; E = path(curve([(-.437, 1.005), (-.40, 1.030), (-.33, 1.033), (-.24, 1.012), (-.15, .972), (-.075, .915), (-.022, .845), (0, .775), (-.004, .715), (-.022, .668), (-.030, .630), (-.026, .590)], 60)) # z, y of the edge seen from the side
def frame(t): p = E(t); d = E(np.minimum(t + .004, 1)) - E(np.maximum(t - .004, 0)); d /= np.linalg.norm(d, axis=-1, keepdims=True); return p, np.stack([-d[..., 1], d[..., 0]], -1) # and what points out of it
out_x = lambda y, z: xb(y) + .004 + .016 * soft(-.42, .02, z) + .004 * np.sin(np.clip((y - .6) / .42, 0, 1) * PI)
B = path([(-.43, .985), (-.43, .93), (-.42, .86), (-.41, .78), (-.402, .70), (-.40, .63), (-.40, .585)])
def wing_out(u, v): p, n = frame(v); q = B(v); e = p - n * rr; z, y = [e[..., i] * u + q[..., i] * (1 - u) for i in (0, 1)]; return np.stack([out_x(y, z), y, z], -1)
def wing_edge(u, v): p, n = frame(v); c = p - n * rr; g = u * PI; z, y = [c[..., i] + n[..., i] * np.sin(g) * rr for i in (0, 1)]; return np.stack([out_x(c[..., 1], c[..., 0]) - rr + np.cos(g) * rr * 1.04, y, z], -1)
def wing_in(u, v): p, n = frame(v); q = B(v) + a_([.10, 0]); e = p - n * rr; z, y = [e[..., i] * (1 - u) + q[..., i] * u for i in (0, 1)]; return np.stack([out_x(y, z) - T - .013 * np.sin(np.clip(u, 0, 1) * PI) ** .8 * np.sin(np.clip(v * 1.05, 0, 1) * PI) ** .6, y, z], -1)
def fold_(k, lx, ly, seed): return lambda u, v, P: k * (fog(*u.shape, 7, seed) * .5 + fog(*u.shape, 20, seed + 1)) + k * 1.4 * np.sin(P[..., 1] * lx + 2.5 * np.sin(P[..., 2] * ly) + seed) * np.exp(-((1 - np.abs(2 * u - 1)) / .5) ** 2)
zy = lambda u, v, P: (P[:, 2] + .6, P[:, 1] + .02); E_ = np.concatenate([np.linspace(0, .2, 4), np.linspace(.3, 1, 11)]); w_ = [R.panel(wing_out, [0, .25, .5, .75, 1], E_, 'cloth', zy, fold_(.0010, 46, 11, 21), 330, lambda u, v, P: (.16 + .3 * soft(.8, 1, u), .10 + .22 * soft(.75, .6, P[:, 1]), 0)),
    R.panel(wing_edge, 5, E_, 'cloth', lambda u, v, P: (.30 + .088 * u, .20 + .74 * v), lambda u, v, P: .0012 * np.sin(v * 90 + 3 * np.sin(v * 23)) * (.4 + .6 * np.sin(v * 7) ** 2) * np.sin(u * PI) ** 2 + .0006 * fog(*u.shape, 5, 24), 330, lambda u, v, P: (.42 + .40 * bump(P[:, 1] - .80, .10), .32 * bump(P[:, 1] - .80, .13), 0)),
    R.panel(wing_in, [0, .2, .45, .7, 1], E_, 'cloth', zy, fold_(.0012, 38, 9, 26), 330, lambda u, v, P: (.22 + .3 * bump(P[:, 1] - .88, .08), .15 + .45 * bump(np.hypot(P[:, 1] - .93, P[:, 2] + .16), .09), 0))]
q_ = [wing_out(a_([1.]), a_([t]))[0] + (.002, 0, 0) for t in np.linspace(0, 1, 26)]; w_ += [cord(q_, .0043, .38, 3)]

# ---- the arms: a panel, a seam, a roll, and down inside
prof = path([(.3165, .150), (.322, .25), (.328, .38), (.3315, .47), (.3335, .503)] + [(.341 + .0575 * math.cos(g), .577 + .0575 * math.sin(g)) for g in np.radians(np.linspace(-80, 186, 26))] + [(.2822, .53), (.2835, .45), (.287, .36)]); ARM = .268
def arm(u, v):
    q = prof(u); x, y = q[..., 0], q[..., 1]; z0 = zo(y) + .010; z = z0 + (ARM - z0) * v; k = soft(0, .30, v) ** .8; flat_ = xb(y) + .003 - .045 * soft(.62, 1, u); x = mix(np.minimum(flat_, .40), x, k); y = y - .010 * (1 - k) * soft(.60, .635, y); top = soft(.60, .634, y); y = y - .006 * top * bump(z + .02, .07) + .0025 * top * bump(z - .20, .06); return np.stack([x + .004 * np.sin(z * 9) * (u < .35), y, z], -1)
def arm_h(u, v, P): z, y = P[..., 2], P[..., 1]; g = np.where((u > .42) & (u < .86), 1., 0.); g = blur(g, 6); return .0007 * np.sin(z * 95 + 3 * np.sin(z * 37) + 5 * u + 2 * np.sin(u * 23)) * g * (.25 + .75 * soft(.05, .26, np.abs(z - .10))) + .0016 * np.exp(-(ARM - z) / .020) * np.cos(u * 120) * g + (1 - g) * .0014 * np.sin(y * 30 + 2.6 * np.sin(z * 8)) * soft(.1, .4, v) + .0009 * fog(*u.shape, 14, 31) + .0005 * fog(*u.shape, 5, 32)
def arm_c(u, v, P): top = soft(.585, .63, P[:, 1]); z = P[:, 2]; hand_ = top * bump(z - .17, .15); return np.clip(.16 + .55 * top * soft(-.35, .1, z) + .85 * hand_, 0, 1), np.clip(.16 * hand_ + .35 * soft(.42, .15, P[:, 1]) * (u < .3), 0, 1), 1.0 * torn(z, u, .232, .665, .032, .050, 2)
us = np.concatenate([np.linspace(0, .30, 5), np.linspace(.345, .80, 15), [.90, 1]]); w_ += [R.panel(arm, us, [0, .10, .20, .30, .45, .6, .75, .88, .96, 1], 'cloth', lambda u, v, P: (P[:, 2] + .6, prof(u)[:, 1] * (u < .4) + (u >= .4) * (.50 + (u - .4) * .80) + .02), arm_h, 330, arm_c, 1)]
w_ += [cord([arm(a_([.327]), a_([t]))[0] + (.004, .004, 0) for t in np.linspace(.12, 1, 18)], .0042, .3, 5)]
hands = lambda P: np.clip(1.05 * bump(P[:, 2] - .355, .085) * soft(.60, .648, P[:, 1]) + .16 + .10 * wob(P, 20, 1, 3), 0, 1); DARK = 0xb08a78
knob = [((.341, .580, .250), .0640, .0655), ((.341, .581, .264), .0650, .0665), ((.341, .583, .276), .0625, .0650), ((.341, .590, .300), .056, .0605), ((.341, .596, .330), .0505, .0545), ((.341, .5975, .360), .0480, .0525), ((.341, .595, .388), .0465, .0505), ((.341, .588, .410), .0430, .0460), ((.341, .579, .424), .0350, .0370), ((.341, .573, .431), .0200, .0210)]
w_ += [loft([oval(c, X, Y, w, h, 2.3) for c, w, h in knob], 'veneer', DARK, hands)]
post = [(.560, .318, .034, .040), (.520, .322, .031, .031), (.46, .326, .029, .024), (.38, .324, .028, .022), (.30, .322, .029, .023), (.22, .326, .030, .026), (.165, .333, .031, .030), (.12, .343, .028, .026), (.06, .356, .022, .021), (.012, .372, .020, .024), (.0, .372, .018, .022)]
w_ += [loft([oval((.322 + .010 * (y < .2) * (1 - y / .2), y, z), X, Z, w, d, 3.6, 12) for y, z, w, d in post], 'veneer', DARK, lambda P: np.clip(.20 + .55 * soft(.12, .0, P[:, 1]) + .25 * wob(P, 14, 1, 8), 0, 1))]
w_ += [loft([oval((x, y, z), X, Z, w, w * 1.1, 5, 8) for y, x, z, w in ((.30, .270, -.345, .021), (.17, .271, -.348, .021), (.10, .275, -.362, .018), (.004, .281, -.388, .0145), (0, .281, -.388, .013))], 'veneer', DARK, .35), solid(tube([(.275, .092, -.352), (.296, .092, 0), (.318, .096, .335)], .0105, 6, 'veneer', 0xffffff, 1), 'veneer', DARK, .3)]
half = add(w_); o += [half, mirror(half)]; o += [solid(tube([(-.296, .092, 0), (.296, .092, 0)], .0105, 6, 'veneer', 0xffffff, 1), 'veneer', DARK, .3)]

# ---- in front: the rail, and the back he leans on
def rail(u, v): x = (2 * u - 1) * .294; y = .150 + .185 * v; return np.stack([x, y, .305 + .014 * np.sin(v * PI) ** .6 * (1 - (2 * u - 1) ** 6) + .004], -1)
o += [R.panel(rail, 6, 5, 'cloth', lambda u, v, P: (P[:, 0] + .5, P[:, 1] + .02), lambda u, v, P: .0013 * np.sin(P[..., 0] * 60 + 2 * np.sin(P[..., 1] * 30)) * np.exp(-v / .3) + .0011 * fog(*u.shape, 10, 41), 330, lambda u, v, P: (.2 + .5 * soft(.75, 1, v), .5 * soft(.5, 0, v), .9 * torn(P[:, 0], P[:, 1], .10, .165, .05, .022, 3)))]
o += [cord([rail(a_([t]), a_([0.]))[0] + (0, 0, .003) for t in np.linspace(0, 1, 14)], .0045, .35, 7)]
side = path([(-.205, .400), (-.212, .50), (-.224, .62), (-.244, .76), (-.268, .88), (-.292, .98), (-.312, 1.045), (-.334, 1.088), (-.362, 1.112), (-.394, 1.119), (-.420, 1.114), (-.436, 1.100)]); BUT = [(-.10, .60), (.10, .60), (-.19, .745), (0, .745), (.19, .745), (-.105, .885), (.105, .885)]
def inner(u, v):
    a = 2 * u - 1; p = side(v); z, y = p[..., 0], p[..., 1]; w = mix(xb(y) - .036, .354, soft(.97, 1.05, y)); w = np.where(y < .62, np.minimum(w, .284), w); x = a * w; k = soft(.98, 1.10, y); y = y + (yt(np.abs(x)) - 1.120) * k; z = z + .012 * (np.abs(a) ** 4) * (1 - k) + .012 * (np.abs(a) ** 6) * k
    d = np.zeros_like(x)
    for X_, Y_ in BUT: q = np.hypot(x - X_, (y - Y_) * 1.0); d = d + .017 * np.exp(-q / .024)
    puff = .009 * np.sin(np.clip((y - .44) / .52, 0, 1) * PI) * (1 - a ** 4); head = .021 * np.exp(-((x / .092) ** 2 + ((y - .985) / .072) ** 2) ** 1.2); return np.stack([x, y, z + puff - d - head], -1)
def inner_h(u, v, P):
    x, y = P[..., 0], P[..., 1]; h = 0
    for i, (X_, Y_) in enumerate(BUT): q = np.hypot(x - X_, y - Y_); g = np.arctan2(y - Y_, x - X_); h = h + .0024 * np.exp(-q / .040) * np.cos(g * 7 + i * 2.1 + q * 12) * soft(.004, .02, q)
    for i, j in ((0, 2), (0, 3), (1, 3), (1, 4), (2, 5), (3, 5), (3, 6), (4, 6)): a, b = a_(BUT[i]), a_(BUT[j]); d = b - a; l = np.linalg.norm(d); d = d / l; s = (x - a[0]) * d[0] + (y - a[1]) * d[1]; t = np.abs((x - a[0]) * d[1] - (y - a[1]) * d[0]); h = h - .0026 * np.exp(-(t / .0075) ** 2) * soft(-.005, .02, s) * soft(l + .005, l - .02, s) # a fold runs from button to button
    q = np.hypot(x, y - .985); g = np.arctan2(y - .985, x); return h + .0011 * np.sin(g * 9 + q * 30) * bump(q - .10, .04) + .0009 * fog(*u.shape, 9, 45) + .0008 * fog(*u.shape, 22, 46)
def inner_c(u, v, P): x, y = P[:, 0], P[:, 1]; q = np.hypot(x / 1.15, y - .985); return np.clip(.20 + .30 * bump(q, .11) + .5 * soft(1.07, 1.12, y), 0, 1), np.clip(1.15 * bump(q, .085) + .28 * bump(np.hypot(x, y - .70), .16), 0, 1), 0 * x
o += [R.panel(inner, np.linspace(0, 1, 23), np.concatenate([np.linspace(0, .74, 19), np.linspace(.79, 1, 8)]), 'cloth', lambda u, v, P: (P[:, 0] + .5, v * .86 + .03), inner_h, 420, inner_c, 1)]
for X_, Y_ in BUT[1:]: # one of them has come off
    k = np.linspace(0, 1, 400); vv = k[np.argmin(np.abs(inner(np.full(400, .5 + X_ / .56), k)[:, 1] - Y_))]; uu = k[np.argmin(np.abs(inner(k, np.full(400, vv))[:, 0] - X_))]; b = lathe([(.0125, 0), (.0118, .0035), (.007, .0062), (0, .0070)], 9, 'felt').at(rx=PI / 2); b = solid(b, 'felt', (.42, .39, .26), .5); o += [b.at(*(inner(a_([uu]), a_([vv]))[0] + (0, 0, .0005)))]

# ---- the cushion, by itself: it goes up and down
W, D, ZM = .271, .272, .036
def round_(a, b, e=9.): m = np.maximum(np.abs(a), np.abs(b)); n = np.where(m < 1e-9, 1, m); k = (1 + (np.minimum(np.abs(a), np.abs(b)) / n) ** e) ** (-1 / e); return a * k, b * k
def top(u, v): a, b = round_(2 * u - 1, 2 * v - 1); e = np.maximum(np.abs(2 * u - 1), np.abs(2 * v - 1)); return np.stack([a * W, .434 + .027 * (1 - np.abs(a) ** 3) * (1 - np.abs(b) ** 3) - .003 * soft(.9, 1, e), ZM + b * D], -1)
def top_h(u, v, P): x, z = P[..., 0], P[..., 2] - ZM; e = np.minimum(W - np.abs(x), D - np.abs(z)); return .0015 * np.exp(-e / .022) * (np.sin(x * 210 + 2 * np.sin(z * 40)) * (np.abs(z) / D > np.abs(x) / W) + np.sin(z * 210 + 2 * np.sin(x * 40)) * (np.abs(z) / D <= np.abs(x) / W)) + .0013 * fog(*u.shape, 12, 51) + .0014 * fog(*u.shape, 30, 52)
g = np.concatenate([[0, .02], np.linspace(.06, .94, 17), [.98, 1]]); seat += [R.panel(top, g, g, 'seat', lambda u, v, P: (P[:, 0] + .5, .9 - P[:, 2]), top_h, 420, lambda u, v, P: (np.clip(.22 + .55 * soft(.10, .30, P[:, 2]) + .35 * bump(np.hypot(P[:, 0], P[:, 2] + .03), .15), 0, 1), .45 * bump(np.hypot(P[:, 0], P[:, 2] - .02), .17), 1.0 * torn(P[:, 0], P[:, 2], .13, .292, .055, .020, 4)), -1)]
def rim(t): # once round
    t = np.asarray(t) % 1 * 4; k = np.floor(t).astype(int); s = 2 * (t - k) - 1; a, b = np.choose(k, [s, 1 + 0 * s, -s, -1 + 0 * s]), np.choose(k, [-1 + 0 * s, s, 1 + 0 * s, -s]); return round_(a, b)
def border(u, v): a, b = rim(u * .99999); k = 1 + .020 * np.sin(v * PI); return np.stack([a * W * k, .340 + .092 * v, ZM + b * D * k], -1)
c4 = np.unique(np.round(np.concatenate([[k / 4 + q / 4 for q in (0, .03, .07, .2, .4, .6, .8, .93, .97)] for k in range(4)] + [[1.]]), 5)); seat += [R.panel(border, c4, 4, 'seat', lambda u, v, P: (u * 2.12, .30 + P[:, 1] - .34), lambda u, v, P: .0015 * np.sin(u * 330 + 2.4 * np.sin(u * 61)) * (np.exp(-v / .22) + np.exp(-(1 - v) / .22)) + .0013 * fog(*u.shape, 9, 55), 300, lambda u, v, P: (.25 + .35 * soft(.7, 1, v) * (P[:, 2] > .2), .2, .9 * torn(P[:, 0], P[:, 1], .13, .43, .06, .02, 4) * (P[:, 2] > .2)), -1)]
for y in (.342, .433): c = [a_([a * W * 1.004, y, ZM + b * D * 1.004]) for a, b in (rim(t) for t in np.unique(np.concatenate([c4, c4[:-1] + np.diff(c4) / 2])))]; seat += [cord(c, .0047, .40, int(y * 100), 5, True)]
c, s_ = add(o), add(seat); bv = tree([c, s_]); R.bake(bv); keep('chair', {'chair': dim(c, bv), 'seat': dim(s_, bv)}, R)
