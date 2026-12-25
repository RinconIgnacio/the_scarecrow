# The carton: as she carries it, open round the new set, and two flat ones at the wall. The middle of every face lies at 1, 1 of the cloth, so that the shader knows where the print, the tape and the label are.   art/b.sh sets/carton.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loom import *
from mathutils.geometry import delaunay_2d_cdt
R = Region(1024, 0, 1024, 640); W, H, D = .30, .27, .28; PX = 540; BAD = a_([-W, H, D]) # the corner she knocks with
def soften(P): # a carton that has been lifted by many hands: its faces are not flat, and one corner is pushed in
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a, b, c = x / W, y / H, z / D; f = lambda q: 1 - np.clip(np.abs(q), 0, 1) ** 2.4; dx = a ** 9 * .0050 * f(b) * f(c); dy = np.where(b > 0, b ** 9 * (-.0050 * f(a) * f(c)), b ** 9 * .002); dz = c ** 9 * .0055 * f(a) * f(b); q = P - BAD; d = np.linalg.norm(q, axis=-1); k = np.exp(-(d / .062) ** 2); g = np.sin(x * 130 + z * 90) * np.sin(y * 110 - x * 60)
    return P + np.stack([dx + k * (.026 + .006 * g), dy - k * (.034 + .005 * g), dz - k * (.030 + .006 * g)], -1)
def skin_(o, n, a, hw, hh): # a face: n outwards, a to the right as one sees it. u, v 0..1
    o, n, a = a_(o, float), a_(n, float), a_(a, float); b = np.cross(n, a)
    def f(u, v):
        s, t = (2 * u - 1) * hw, (2 * v - 1) * hh; r_ = .0042; e = np.maximum(np.maximum(np.abs(s) - hw + r_, np.abs(t) - hh + r_), 0) / r_; return soften(o + np.multiply.outer(s, a) + np.multiply.outer(t, b) - np.multiply.outer(r_ * .30 * e ** 2, n) - np.multiply.outer(np.sign(s) * np.maximum(np.abs(s) - hw + r_, 0) * .30, a) - np.multiply.outer(np.sign(t) * np.maximum(np.abs(t) - hh + r_, 0) * .30, b))
    return f, lambda u, v, P: (1 + (2 * u - 1) * hw, 1 + (2 * v - 1) * hh)
def fine(hw, hh, seed, lid=False, side=False): # dents, folds that were folded before, the seam under the tape
    def h(u, v, P):
        s, t = (2 * u - 1) * hw, (2 * v - 1) * hh; n = u.shape; e = np.minimum(hw - np.abs(s), hh - np.abs(t)); d = np.linalg.norm(P - BAD, axis=-1); r_ = np.random.default_rng(seed); o = .0010 * fog(*n, 26, seed) + .00035 * fog(*n, 6, seed + 1) - .0011 * np.exp(-((e - .012) / .006) ** 2) * (.4 + .6 * (fog(*n, 14, seed + 2) > 0))
        for i in range(7): x, y, g, l, k = r_.uniform(-hw, hw), r_.uniform(-hh, hh), r_.uniform(0, PI), r_.uniform(.01, .05), r_.uniform(.0006, .0016); p = (s - x) * math.cos(g) + (t - y) * math.sin(g); q = (t - y) * math.cos(g) - (s - x) * math.sin(g); o = o - k * np.exp(-(p / l) ** 2 - (q / .0035) ** 2) # knocks
        g = np.arctan2(t - hh * np.sign(t), s - hw * np.sign(s)); tri = lambda q: np.abs((q / TAU) % 1 - .5) * 4 - 1; o = o + .0052 * np.exp(-(d / .080) ** 4) * tri(g * 6 + d * 34 + 1) + .0022 * np.exp(-(d / .13) ** 4) * tri(g * 11 - d * 60) - .0026 * np.exp(-np.abs(d - .078 - .010 * np.sin(g * 5)) / .0035) # board breaks, it does not ripple
        if lid: o = o + .0014 * np.tanh(t / .0022) * soft(hw, hw - .05, np.abs(s)) * np.sin(s * 9 + 1) - .0022 * np.exp(-(t / .0022) ** 2) + .0009 * np.exp(-(np.abs(t) / .024) ** 8) # two flaps that do not lie level, and the tape over them
        if side: o = o + .0007 * np.exp(-(np.abs(s) / .024) ** 8) * (t > hh - .095) - .0016 * np.exp(-((t - hh + .014) / .0030) ** 2)
        return o
    return h
def rubbed(hw, hh, seed, wet=0., low=.0): # worn, damp
    def c(u, v, P): s, t = (2 * u - 1) * hw, (2 * v - 1) * hh; e = np.minimum(hw - np.abs(s), hh - np.abs(t)); d = np.linalg.norm(P - BAD, axis=-1); return np.clip(.30 + .50 * np.exp(-e / .010) + .8 * np.exp(-(d / .055) ** 2) + .16 * np.sin(s * 23 + seed) * np.sin(t * 19 + 2 * seed), 0, 1), np.clip(wet + low * soft(-hh + .13, -hh, t) + .42 * bump(np.hypot(s - .06, t - .02), .15) * (seed == 1), 0, 1), 0 * s
    return c
lines = lambda n, k=1.: np.unique(np.concatenate([[0, .007, .02], np.linspace(.06, .94, n), [.98, .993, 1]])); G = lines(9), lines(8)
face_ = lambda o, n, a, hw, hh, kind, seed, **k: (lambda f, uv: R.panel(f, *G, kind, uv, fine(hw, hh, seed, kind == 'lid', kind == 'side'), PX, rubbed(hw, hh, seed, **k), 1))(*skin_(o, n, a, hw, hh))
lid = face_((0, H, 0), Y, -X, W, D, 'lid', 1); far = face_((0, 0, D), Z, X, W, H, 'print', 2, low=.5); near = face_((0, 0, -D), -Z, -X, W, H, 'print', 3, low=.5); east = face_((W, 0, 0), X, -Z, D, H, 'side', 4, low=.6)
west = R.panel(skin_((-W, 0, 0), -X, Z, D, H)[0], *G, 'side', skin_((-W, 0, 0), -X, Z, D, H)[1], None, 40, rubbed(D, H, 5, low=.6), 1); west.C[:, 3:] = np.stack([east.C[:, 3], east.C[:, 4]], 1) # its own dent, the other one's folds
under = R.panel(skin_((0, -H, 0), -Y, X, W, D)[0], 4, 4, 'card', skin_((0, -H, 0), -Y, X, W, D)[1], None, 40, (.5, .5, 0), 1)
def cut(p, q, n=16): # the open edge of a board: one sees into its waves
    a, b = a_(p, float), a_(q, float); t = np.linspace(0, 1, n + 1)[:, None]; P = a + (b - a) * t; w = band([soften(P) + (np.sign(p[0]) * .0008, .0004, 0), soften(P - (0, .0046, 0)) + (np.sign(p[0]) * .0008, .0004, 0)], 'torn', shut=False, ref=(np.sign(p[0]), 0, 0)); w.C[:, 3:] = (R.at[0] + 1020.5) / SHEET[0], (R.at[1] + 636.5) / SHEET[1]; w.C[:, :3] = (.2, 0, 0); return w
edges = [cut((s * W, H, -D + .006), (s * W, H, D - .006)) for s in (-1, 1)]; box_ = add([lid, far, near, east, west, under] + edges)

# ---- open: what is left of the front stands round the hole, the rest has come down. Both have the same edge: along the waves of the board a tear runs straight, across them it goes in steps. It stands as she put it down: the side that looked at her looks into the room
half = lambda P: P * (-1, 1, -1); r_ = np.random.default_rng(23); WAVE = .0076; FOOT = -H + .012; THICK = .0045
def front_(q, out=0.): return half(soften(half(np.concatenate([q, np.full((len(q), 1), D)], 1)))) + (0, 0, 1) * np.broadcast_to(np.asarray(out, float).reshape(-1, 1), (len(q), 1))
def side_(k, first): # from the top down. k: how far in
    o, y = [], first
    while y > FOOT + .035: e = max(y - r_.uniform(.03, .13), FOOT + .014); o += [(W - k, y), (W - k + r_.uniform(-.0012, .0012), e)]; y = e - r_.uniform(.002, .007); k = float(np.clip(k + r_.choice((-1, 1)) * r_.integers(1, 4) * WAVE, .012, .046))
    return a_(o + [(o[-1][0], FOOT)])
right, left = side_(.020, H - .036), side_(.030, H - .030) * (-1, 1); top_ = []; x = left[0, 0] + .001
while x < right[0, 0] - .004: w = min(WAVE * r_.choice((1, 1.5, 2, 3, 5)), right[0, 0] - .001 - x); y = H - np.clip(.017 + .012 * math.sin(x * 13 + 1) + r_.exponential(.007) + .014 * (r_.random() < .10), .009, .050); top_ += [(x, y + r_.uniform(-.003, .003)), (x + w - .0007, y + r_.uniform(-.003, .003))]; x += w
tear = np.concatenate([right[::-1], a_(top_)[::-1], left]); far_ = lambda q: np.min([np.linalg.norm(q - (a + np.clip(((q - a) @ (b - a)) / max((b - a) @ (b - a), 1e-12), 0, 1)[:, None] * (b - a)), axis=1) for a, b in zip(tear[:-1], tear[1:])], 0)
def inside(q, l): x, y = q.T; c = np.zeros(len(q), bool); [c.__ixor__(((a[1] > y) != (b[1] > y)) & (x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) or 1e-12) + a[0])) for a, b in zip(l, np.roll(l, -1, 0))]; return c
even = lambda q, out=0.: np.concatenate([q, D + np.broadcast_to(np.asarray(out, float).reshape(-1, 1), (len(q), 1))], 1)
def flat_(loops, pts, folds, keep_, out, lay=front_): # a piece of the front: its edges, points on it, lines it is folded along. The colour: worn, damp, and blue how near the tear is, 1 at it, 0 from 3 cm on
    P = [tuple(p) for l in loops for p in l] + [tuple(p) for p in pts]; E = []; k = 0
    for l in loops: E += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]; k += len(l)
    for a, b in folds: E.append((len(P), len(P) + 1)); P += [a, b]
    v, _, f, *_ = delaunay_2d_cdt([Vector(p) for p in P], E, [], 0, 1e-6); q = a_([tuple(p) for p in v]); f = a_([t for t in f]); f = f[keep_(q[f].mean(1))]; s = make(lay(q, out(q)), np.tile((0., 0, 1), (len(q), 1)), q + 1, f, 'print', a_([1., 1, 1])); s.U = q + 1; d = far_(q); s.C[:, :3] = np.stack([.35 + .3 * np.exp(-d / .012), .3 * soft(-.14, -.27, q[:, 1]), np.maximum(.03, 1 - d / .03)], 1); return face(s)
def cut_(line, out, s=1, lay=front_): # its thickness along the tear
    o = []
    for a, b in zip(line[:-1], line[1:]):
        t = b - a; n = a_((t[1], -t[0], 0.)); n = s * n / max(np.linalg.norm(n), 1e-9); q = np.stack([a, b, b, a]); z = out(q) - a_((0, 0, THICK, THICK)); o.append(face(make(lay(q, z), np.tile(n, (4, 1)), q + 1, [(0, 1, 2), (0, 2, 3)], 'torn', a_([.25, 0., 1.])))); o[-1].U = q + 1
    return add(o)
blank = lambda s: (s.C.__setitem__((slice(None), slice(3, 5)), a_(((R.at[0] + 1020.5) / SHEET[0], (R.at[1] + 636.5) / SHEET[1]))), s)[1]
def under_(s, q): # where in the second picture the front's own folds are
    x0, y0, w, t = R.todo[2][:4]; s.C[:, 3] = (R.at[0] + x0 + .5 + (q[:, 0] / (2 * W) + .5) * (w - 1)) / SHEET[0]; s.C[:, 4] = (R.at[1] + y0 + .5 + (q[:, 1] / (2 * H) + .5) * (t - 1)) / SHEET[1]; return s
curl = lambda q: np.exp(-(far_(q) / .016) ** 2) * (.0015 + .0085 * np.sin(q[:, 0] * 31 + q[:, 1] * 23) ** 2) * (q[:, 1] > FOOT + .01) # what stands at the edge has been bent out
rim_q = np.concatenate([np.stack([np.linspace(-1, 1, 7)[:-1] * W, np.full(6, -H)], 1), np.stack([np.full(6, W), np.linspace(-1, 1, 7)[:-1] * H], 1), np.stack([np.linspace(1, -1, 7)[:-1] * W, np.full(6, H)], 1), np.stack([np.full(6, -W), np.linspace(1, -1, 7)[:-1] * H], 1)])
rag = flat_([rim_q, tear], [], [], lambda c: ~inside(c, tear) & (np.abs(c[:, 0]) < W) & (np.abs(c[:, 1]) < H), curl); rag = add([under_(rag, rag.U - 1), blank(cut_(right, curl, -1)), blank(cut_(left, curl, 1))])
at_y = lambda l, y: np.interp(y, l[::-1, 1], l[::-1, 0]); lr = lambda y, e: (at_y(left, y) + e, at_y(right, y) - e); under_top = lambda x: np.interp(x, a_(top_)[:, 0], a_(top_)[:, 1])
FOLDS = [(lambda x: .17 + .10 * x), (lambda x: .36 - .16 * x)]; lines_ = [] # as src/sets.js bends it: twice across, and a corner
for f in FOLDS: x0, x1 = lr(f(0) - H, .003); lines_.append(((x0, f(x0) - H), (x1, f(x1) - H)))
x1 = lr(.13, .003)[1]; lines_.append(((x1, (.47 - .6 * x1) / .8 - H), ((.47 - .8 * (under_top(.13) + H - .004)) / .6, under_top(.13) - .004)))
pts = [(x, y) for y in np.linspace(FOOT + .008, H - .10, 14) for x in np.linspace(*lr(y, .030), 5)] + [(x, under_top(x) - .030) for x in np.linspace(-.22, .22, 9)]
flap = add([blank(flat_([tear], pts, lines_, lambda c: inside(c, tear), lambda q: 0., even)), blank(cut_(tear, lambda q: np.zeros(len(q)), 1, even))]).at(y=H) # flat: src/sets.js bends it
hole = solid(lathe([(.019, 0), (.0186, .0006), (0, .0008)], 12, 'dark', uv=0), 'dark', 0x030303).at(.14, H - .0040, -.03)
N_ = skin_((0, 0, -D), -Z, -X, W, H); front = R.panel(N_[0], lines(3), lines(3), 'print', N_[1], None, 40, rubbed(W, H, 3, low=.5), 1).at(ry=PI); front = under_(front, front.P[:, :2]); front.C[:, 2] = .012 # it is there until she tears it. Below .02 is the mark for that, above it what comes off
crate = add([add([lid, far, east, west] + edges).at(ry=PI), hole]).at(y=H)

R.bake(tree([box_], False), .12)
new_ = np.load(OUT + 'tv.npz'); within = R.panel(lambda u, v: np.stack([(2 * u - 1) * (W - .004), 0 * u + .0055, D - .002 - v * 2 * (D - .004)], -1), 3, 3, 'card', lambda u, v, P: (1 + P[..., 0], 1 + P[..., 2]), lambda u, v, P: -.0018 * np.exp(-((P[..., 0] - .012) / .003) ** 2) + .0009 * fog(*u.shape, 9, 77), 220, (.35, .3, 0), 1); R.bake(tree([crate, Soup(new_['fresh/P'], new_['fresh/N'], new_['fresh/U'], new_['fresh/C'], new_['fresh/K'], new_['fresh/F'])], False), .22); crate = add([crate, within]) # its floor, under the set

# ---- two that are flat, on edge at the west wall, north of the pile: two sides, and over and under them the flaps, cut apart. Those above have been bent so often that they do not stay up
FW, FH = 1.16, 1.10; V0, V1, U1 = .255, .745, .517; US, VS = [0, .10, .26, .40, U1 - .0045, U1 + .0045, .66, .83, 1], [0, .12, V0, .42, .58, V1, .765, .87, 1]
def bow(k, a, b): # a, b: how far the two flaps lean out, in radians
    def f(u, v): t = np.maximum(0, v - V1) * FH; g = np.where(u < U1, a, b) * soft(V1, V1 + .02, v) * (1 + .15 * np.sin(u * 11)); return np.stack([(u - .5) * FW, v * FH - t * (1 - np.cos(g)), k * (np.sin(u * PI) * .022 + .010 * np.sin(v * PI)) + t * np.sin(g) + .004 * np.cos((u - U1) * 60) * np.exp(-((u - U1) / .02) ** 2)], -1)
    return f
def flat_h(u, v, P): s, t = u * FW, v * FH; l = lambda x, w=.0028: np.exp(-(x / w) ** 2); n = u.shape; return -.0030 * l(s - .60) - .0030 * (l(t - V0 * FH) + l(t - V1 * FH)) + .0011 * fog(*n, 18, 61) + .0006 * fog(*n, 5, 62)
def open_(s, *uv): # without what the slots have taken
    m = len(US) - 1; k = np.arange(len(s.F)) // 2; i, j = k % m, k // m; s.F = s.F[~((np.array(US)[i] > .5) & (np.array(US)[i] < U1) & ((j < 2) | (j > 4)))]; return s
def flat__(k, a, b, first=None):
    f = bow(k, a, b); s = open_(R.panel(f, US, VS, 'print', lambda u, v, P: (.70 + u * FW, .45 + v * FH), flat_h if first is None else None, 270 if first is None else 30, lambda u, v, P: (np.clip(.30 + .34 * np.exp(-np.minimum(np.minimum(np.minimum(u, 1 - u) * FW, np.minimum(v, 1 - v) * FH), np.minimum(np.abs(v - V1), np.abs(v - V0)) * FH) / .010), 0, 1), np.clip(.65 * soft(.22, .0, v) + .3 * bump(u - .8, .15) * bump(v - .5, .3), 0, 1), 0), 1))
    if first is not None: s.C[:, 3:] = first.C[:, 3:]
    q = np.concatenate([f(np.linspace(0, 1, 7, False), np.zeros(7)), f(np.ones(8), a_(VS)[:-1]), f(a_(US)[:4:-1], np.ones(4)), f(np.full(2, U1 + .0045), a_([1, V1])), f(np.full(2, U1 - .0045), a_([V1, 1])), f(a_(US)[3::-1], np.ones(4)), f(np.zeros(8), a_(VS)[:0:-1])]); e = band([q + (0, 0, .0002), q - (0, 0, .0046)], 'torn', shut=True); e.U = q[np.r_[np.arange(len(q)), 0, np.arange(len(q)), 0]][:, :2] * .5 + 1.; e.C[:, :3] = (.6, 0, 0); return s, blank(e)
one, rim1 = flat__(1., .30, .13); two, rim2 = flat__(.8, .10, .42, one)
flats = add([add([one, rim1]).m(mat(-7.075, 0, -6.16, PI / 2 + .03, -.095)), add([two, rim2]).m(mat(-6.985, 0, -6.02, PI / 2 - .05, -.150, .030))])
R.bake(tree([one], False), .05)
for s in (crate, box_, flap, flats): s.C[:, 3:] = np.clip(s.C[:, 3:], 0, 1)
bv = tree([add([lid, near, east, west]).at(y=H)]); keep('carton', {'box': dim(box_, bv), 'fresh': dim(crate, tree([add([lid, far, east, west]).at(ry=PI, y=H)])), 'front': front.at(y=H), 'rag': rag.at(y=H), 'flap': flap, 'dead': flats}, R)
