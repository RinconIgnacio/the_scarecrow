# The houses round the square and the chapel: art/b.sh plaza/fronts.py. out/fronts.bin
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop3 import *
K = np.random.default_rng(21); u_ = K.uniform; BLACK = np.full(3, .0025); GREY = lin(0x6f665a); OLD = lin(0x57493b); IRON = lin(0x2b2724)
C = dict(rose=0xab7a6c, ochre=0xac8850, sky=0x7a9296, bone=0xa89e8a, clay=0x9a614a, sage=0x869472, straw=0xad965f, white=0xaca492, dust=0xa39680); C = {k: lin(v) for k, v in C.items()} # sixty summers have been at them
def plank(p, q, w, t, up, col, lay='wood', wear=.6, n=1, bow=.004): # one that is seen from all sides
    s = stick(p, q, w, t, up, 'wood', col, .006, n); s.K[:] = L[lay]; return worn(rough(s, bow, 1.6), wear)
def fp(p, q, w, d, col, lay='paint', wear=.6): return worn(face_(p, q, w, d, (0, 0, 1), lay, col), wear)
def lit_(s, k): s.C[:, 1] = s.C[:, 1] % 2 + 2 * np.round(np.clip(k, 0, 1) * 50); return s # 0: rays find out later
def deep_(s, x0, x1, y0, y1): # what lies back in an opening sees only the piece of the evening that the opening leaves it. Planks have points at their ends alone: rays from there would call the whole door black
    x, y, d = s.P[:, 0], s.P[:, 1], np.maximum(.03, -s.P[:, 2]); f = lambda a: np.clip(a, 0, 9) / np.hypot(a, d); a = .5 * (f(x - x0) + f(x1 - x)) * .5 * (f(y - y0) + f(y1 - y)); return lit_(s, np.where(s.P[:, 2] < -.02, .16 + .84 * a, 0))
def leaf(w, h, col, wear, seed): # half a door: upright planks on two ledges, seen from the street, x from 0 to w
    r = np.random.default_rng(seed); n = max(2, int(round(w / .17))); o = []; a = 0; ws = r.uniform(.8, 1.2, n); ws = ws / ws.sum() * w
    for i in range(n): b = a + ws[i]; m = a / 2 + b / 2; z = r.uniform(-.004, .004); o.append(fp((m + r.normal() * .002, .015 + abs(r.normal() * .008), z), (m, h - abs(r.normal() * .006), z), ws[i] - .006, .03, col * r.uniform(.82, 1.14), 'paint', wear + r.uniform(-.1, .14))); a = b
    for y in (.32, h * .52, h - .30): o.append(fp((.02, y, .030), (w - .02, y + r.normal() * .008, .030), .11, .03, col * .92, 'paint', wear + .1)); o.append(worn(studs([(x, y, .030) for x in np.linspace(.08, w - .08, 3)], .015, .012, IRON * 1.3), .75))
    return add(o)
def jamb(x0, x1, y0, y1, w, col, lay='lime', t=.04, wear=.18): # a raised band of plaster round an opening, its corners mitred
    pr = [(-w, -.02), (-w, t - .014), (-w + .014, t), (-.016, t), (-.002, t - .014), (-.002, -.05)][::-1]; go = lambda p, q, n, m: worn(sweep(pr, (*p, 0), (*q, 0), (0, 0, 1), lay, col, n, 1 / 2.6, (0, 0), m, False, .024), wear); o = [go((x0, y0), (x0, y1), 2, (0 if y0 <= 0 else 1, -1)), go((x0, y1), (x1, y1), 1, (1, -1)), go((x1, y1), (x1, y0), 2, (1, 0 if y0 <= 0 else -1))]
    if y0 > 0: o.append(go((x1, y0), (x0, y0), 1, (1, -1)))
    return lit_(rough(add(o), .007, 1.7), .92)
HOOD = [(-.05, -.045), (.04, -.045), (.06, -.02), (.10, -.005), (.105, .03), (.07, .045), (-.05, .05)]
def hood(x0, x1, y, col, wear=.3): return lit_(worn(rough(sweep(HOOD, (x0, y, 0), (x1, y, 0), (0, 1, 0), 'lime', col, 2, 1 / 2.6, (1, 1)), .008, 1.9), wear), .92)
def ashlar(x0, x1, y1, w, col, seed): # blocks of stone round a door, long and short, and a key over it
    r = np.random.default_rng(seed); o = []; n = 5; b = lambda xa, xb, ya, yb, t: o.append(worn(rough(sweep([(-(xb - xa) / 2, -.03), (-(xb - xa) / 2, t - .016), (-(xb - xa) / 2 + .016, t), ((xb - xa) / 2 - .016, t), ((xb - xa) / 2, t - .016), ((xb - xa) / 2, -.03)], ((xa + xb) / 2, ya + .005, 0), ((xa + xb) / 2, yb - .005, 0), (0, 0, 1), 'stone', col * r.uniform(.82, 1.12), 1, 1., (0, 1), (0, 0), True, .024), .006, 3), .4))
    for i in range(n): k = w * (1.32 if i % 2 else .94); y = [y1 * j / n for j in (i, i + 1)]; b(x0 - k, x0 + .004, *y, .05); b(x1 - .004, x1 + k, *y, .05)
    m = 5; xs = np.linspace(x0 - w * 1.2, x1 + w * 1.2, m + 1); [b(xs[i], xs[i + 1] - .008, y1 - .004, y1 + (.34 if i == m // 2 else .27), .075 if i == m // 2 else .05) for i in range(m)]; return add(o)
def door(x0, x1, y1, seed, col, wear=.45, deep=.26, style='beam', trim=None): # two leaves in a frame, a beam or a band over it, a worn stone before it
    w = x1 - x0; r = np.random.default_rng(seed); o = [leaf(w / 2 - .055, y1 - .10, col, wear, seed).at(x0 + .05, .02, -deep), leaf(w / 2 - .055, y1 - .10, col, wear, seed + 1).at(x0 + w / 2 + .005, .02, -deep)]
    for x in (x0 + .035, x1 - .035): o.append(fp((x, 0, -deep + .07), (x, y1, -deep + .07), .08, .10, col * .8, 'paint', wear + .1))
    o.append(fp((x0, y1 - .045, -deep + .07), (x1, y1 - .045, -deep + .07), .09, .10, col * .8, 'paint', wear)); o.append(fp((x0 + w / 2, .04, -deep + .055), (x0 + w / 2, y1 - .10, -deep + .055), .06, .05, col * .86, 'paint', wear))
    o = [deep_(add(o), x0, x1, -9, y1)]
    if style == 'beam': o.append(plank((x0 - .24 - r.uniform(0, .1), y1 + .085, -.005), (x1 + .24 + r.uniform(0, .1), y1 + .085 + r.normal() * .02, -.005), .06, .17, (0, 1, 0), OLD * r.uniform(.8, 1.2), 'wood', .8, 3, .014))
    elif style == 'stone': o.append(ashlar(x0, x1, y1, .20, lin(0x857a68), seed))
    else: o += [jamb(x0, x1, 0, y1, .15, trim), hood(x0 - .22, x1 + .22, y1 + .19, trim)]
    o.append(worn(rough(sweep(rect(.42, .13, .03), (x0 - .10, .035, .02), (x1 + .10, .035, .02), (0, 1, 0), 'stone', lin(0x7d7466) * r.uniform(.85, 1.1), 3, 1.), .014, 2.4), .5))
    o.append(worn(ring(.05, .007, 8, 3, 'metal').at(x0 + w / 2 + .085, 1.08, -deep + .06, 0, 1.45), .8)); o[-1].C[:, 1:] = IRON[1:]; o[-1].C[:, 0] += IRON[0] - 1; return add(o)
def window(x0, x1, y0, y1, seed, col, bars='wood', deep=.24, wear=.5, style='beam', trim=None): # shutters behind bars. Nobody is at home, everybody is out here
    w, h = x1 - x0, y1 - y0; r = np.random.default_rng(seed); o = []; n = int(round(w / .14))
    for i in range(1, n):
        x = x0 + i * w / n
        if bars == 'wood': c = col * r.uniform(.8, 1.1); s = tube([(x, y0 + t * h, -.045) for t in (0, .16, .34, .66, .84, 1)], [.018, .018, .026, .026, .018, .018], 4, 'paint', 0xffffff, 1, False); s.C[:] = c; o.append(worn(s, wear + .1))
        else: s = tube([(x + r.normal() * .003, y0, -.05), (x + r.normal() * .006, y0 + h / 2, -.05), (x, y1, -.05)], .0095, 4, 'metal', 0xffffff, 1, False); s.C[:] = IRON; o.append(worn(s, .7))
    for y in ((y0 + .03, y1 - .03) if bars == 'wood' else (y0 + h * .3, y0 + h * .7)): o.append(fp((x0, y, -.028), (x1, y, -.028), .045 if bars == 'wood' else .034, .034, col * .9 if bars == 'wood' else IRON, 'paint' if bars == 'wood' else 'metal', wear))
    for a, b in ((x0 + .01, x0 + w / 2 - .004), (x0 + w / 2 + .004, x1 - .01)):
        for t in (0, 1 / 2): p = a + (b - a) * t; o.append(fp((p + (b - a) / 4, y0 + .01, -deep + .02 + r.uniform(0, .015)), (p + (b - a) / 4, y1 - .01, -deep + .02), (b - a) / 2 - .008, .026, col * r.uniform(.6, .85), 'paint', wear + .15))
    o = [deep_(add(o), x0, x1, y0, y1)]
    if style == 'beam': o.append(plank((x0 - .06, y0 - .02, .015), (x1 + .06, y0 - .02 + r.normal() * .006, .015), .16, .05, (0, 1, 0), OLD * 1.1, 'wood', .8, 1))
    else: o += [jamb(x0, x1, y0, y1, .12, trim), hood(x0 - .17, x1 + .17, y1 + .15, trim), hood(x0 - .17, x1 + .17, y0 - .13, trim)]
    g = grid(lambda a, b: np.array([x0 + a * w, y0 + b * h, -deep - .01]), 1, 1, 'dark'); g.C[:] = BLACK; g.N[:] = (0, 0, 1); o.append(face(g))
    if style == 'beam' and r.uniform() < .8: o.append(fp((x0 - .2, y1 + .075, .012), (x1 + .2, y1 + .075 + r.normal() * .015, .012), .14, .03, OLD * r.uniform(.8, 1.15), 'wood', .8))
    return add(o)
def eaves(w, y, seed, out=.42, rows=1): # clay tiles on poles: seen from below, their round ends one after another
    r = np.random.default_rng(seed); o = []; n = int(round(w / .22)); d = w / n; slope = .36
    for i in range(int(w / .62) + 1): x = min(.12 + i * .62, w - .1); o.append(worn(rough(tube([(x, y - .10 - .0 * slope, -.1), (x + r.normal() * .02, y - .10 - (out - .08) * slope, out - .08)], [.042, .036], 5, 'wood', 0xffffff, 1).tint(OLD * r.uniform(.8, 1.2)), .006, 5), .7))
    g = net(np.array([[(0, y - .055 + .3 * slope, -.3), (w, y - .055 + .3 * slope, -.3)], [(0, y - .055 - (out - .05) * slope, out - .05), (w, y - .055 - (out - .05) * slope, out - .05)]]), np.array([[(0, 0), (w, 0)], [(0, .8), (w, .8)]]), 'straw', lin(0x5a4a34), (0, -1, 0)); o.append(worn(g, .5))
    for i in range(n): # one that lies with its hollow up, and one over the joint
        for hollow in (1, 0):
            x = (i + (.5 if hollow else 1.0)) * d
            if x > w - .02: continue
            sag = .03 * math.sin(i * .5 + seed) + r.normal() * .008
            for k in range(rows):
                z1 = out - k * .34 + r.normal() * .015 - (0 if hollow else .02); z0 = z1 - .42; y1, y0 = (y - z1 * slope + sag + k * .012, y - z0 * slope + sag + k * .012 - .022); R0 = d * .50 if hollow else d * .46; m = 3; A = np.linspace(-1.25, 1.25, m + 1); c = lin(0x7c4a34) * r.uniform(.62, 1.25) * [1, r.uniform(.9, 1.1), r.uniform(.8, 1.2)]; P = []
                for (yy, zz, k_) in ((y1, z1, 1.05), (y0, z0, .92)): P.append([(x + math.sin(a) * R0 * k_, yy + (math.cos(a) - .55) * R0 * k_ * (-1 if hollow else 1) + (.02 if hollow else .045), zz) for a in A])
                s = net(np.array(P), np.array([[(a * R0 + .3, 0) for a in A], [(a * R0 + .3, .42) for a in A]]), 'clay', c, (0, -1 if hollow else 1, .3)); o.append(worn(s, r.uniform(.2, .7)))
                if k == 0: P = np.array([P[0], [(x + math.sin(a) * R0 * .86, y1 + (math.cos(a) - .55) * R0 * .86 * (-1 if hollow else 1) + (.02 if hollow else .045), z1) for a in A]]); o.append(worn(net(P, np.zeros((2, m + 1, 2)) + [[[.1, .1]], [[.1, .13]]], 'clay', c * .8, (0, 0, 1)), .4)) # how thick it is
    return add(o)
def spout(x, y, seed): r = np.random.default_rng(seed); a = np.linspace(-1.5, 1.5, 5); g = net(np.array([[(x + math.sin(q) * .055, y - math.cos(q) * .055 - t * .07, t * .42 - .05) for q in a] for t in (0, 1)]), np.array([[(q * .1 + .3, t * .4) for q in a] for t in (0, 1)]), 'wood', OLD * r.uniform(.8, 1.2), (0, -1, 0)); return worn(add([g, Soup(g.P + [0, .012, 0], -g.N, g.U, g.C, g.K, g.F[:, ::-1])]), .8)
def cornice(w, y, prof, col, x=0., wear=.4): return worn(rough(sweep(prof, (x, y, -.01), (x + w, y, -.01), (0, 1, 0), 'lime', col, max(2, int(w / .9)), 1 / 2.6, (1, 1)), .016, 1.6, 5), wear) # the side of a profile that goes east looks to the south
LEDGE = [(-.05, -.10), (.03, -.10), (.055, -.05), (.10, -.03), (.115, .03), (.08, .06), (-.05, .07)]

def house(w, h, seed, col, band=None, doors=(), windows=(), paint=lin(0x46564e), bars='wood', tiles=False, spouts=(), ledge=False, wear=.05, calm=0., back=(.45, .45), wood=None, style='beam', trim=None):
    holes = [(a, b, 0, y, 0, .34) for a, b, y in doors] + [(a, b, y0, y1, 0, .30) for a, b, y0, y1 in windows]; s = front(w, h, holes, seed, col, band, back, wear=wear, calm=calm, edge=.02 if tiles else .10 * (1 - .5 * calm), step=.84); o = [s]
    for i, (a, b, y) in enumerate(doors): o.append(door(a, b, y, seed + i, wood[i % len(wood)] if wood else paint, .4 + .2 * u_(), style=style, trim=trim))
    for i, (a, b, y0, y1) in enumerate(windows): o.append(window(a, b, y0, y1, seed + 40 + i, paint, bars, style='band' if style == 'stone' else style, trim=trim))
    if tiles: o.append(eaves(w + .1, h + .02, seed).at(-.05))
    if ledge: o.append(cornice(w + .06, h - .24, LEDGE, col * .96, -.03))
    o += [spout(x, h - .30 if not ledge else h - .42, seed + i) for i, x in enumerate(spouts)]; return add(o)

TEAL, GREEN, RED, BLUE, BROWN = (lin(v) for v in (0x3d6663, 0x47603f, 0x6e3126, 0x35506b, 0x5a4230))
Z0, Z1, XE = -10.9, 18.4, 12.6
# as one sees them from the square, from left to right. The gaps in the corners are lanes
N = [(5.5, house(5.5, 5.3, 1, C['ochre'], 0, [(1.0, 2.15, 2.35)], [(3.4, 4.5, 1.15, 2.55)], TEAL, spouts=(.9, 4.2), back=(3.2, .4), style='band', trim=lin(0xa39c8c))), (5.3, house(5.3, 5.75, 2, C['rose'], 1, (), (), RED, ledge=True)), (5.2, house(5.2, 5.2, 3, C['bone'], None, (), (), RED, spouts=(1.3, 3.9))), (6.0, house(6.0, 4.75, 4, C['sky'], 2, [(3.6, 4.8, 2.4)], [(1.1, 2.3, 1.1, 2.5)], BROWN, tiles=True, back=(.4, 3.2)))]
E = [(5.6, house(5.6, 5.4, 11, C['straw'], 3, (), [(3.4, 4.4, 1.2, 2.5)], GREEN, spouts=(3.2,), back=(.4, .5))), (5.0, house(5.0, 5.0, 12, C['clay'], 4, [(2.9, 4.0, 2.3)], [(.9, 1.9, 1.2, 2.5)], BLUE, tiles=True, style='band', trim=lin(0x9c8f78))), (6.2, house(6.2, 5.5, 13, C['bone'], 1, [(2.4, 3.75, 2.55)], [(.7, 1.7, 1.2, 2.6), (4.5, 5.5, 1.2, 2.6)], TEAL, 'iron', ledge=True, style='stone', trim=lin(0x94886f))), (5.6, house(5.6, 5.1, 14, C['sage'], 0, [(.9, 2.0, 2.3)], [(3.3, 4.4, 1.15, 2.45)], RED, spouts=(2.7, 4.9))), (5.2, house(5.2, 5.25, 15, C['rose'], 2, [(2.9, 4.05, 2.35)], [(1.0, 2.0, 1.2, 2.5)], BROWN, tiles=True, style='band', trim=lin(0xa39c8c))), (6.2, house(6.2, 5.6, 16, C['dust'], None, [(1.2, 2.4, 2.4)], (), GREEN))]
Wst = [(6.2, house(6.2, 5.5, 21, C['dust'], 1, [(3.7, 4.9, 2.4)], (), GREEN, spouts=(3.0,))), (5.4, house(5.4, 5.05, 22, C['sky'], 4, [(1.0, 2.1, 2.3)], [(3.3, 4.3, 1.2, 2.5)], RED, tiles=True, style='band', trim=lin(0xa39c8c))), (6.0, house(6.0, 5.55, 23, C['ochre'], 3, [(3.7, 5.0, 2.5)], [(1.1, 2.2, 1.15, 2.55)], BLUE, 'iron', ledge=True, style='stone', trim=lin(0x9a8a6c))), (5.6, house(5.6, 5.0, 24, C['white'], 1, [(1.1, 2.2, 2.3)], [(3.4, 4.5, 1.2, 2.5)], TEAL, spouts=(2.7, 5.0))), (5.2, house(5.2, 5.4, 25, C['clay'], 0, [(3.0, 4.1, 2.35)], [(1.0, 2.0, 1.2, 2.45)], BROWN, tiles=True)), (5.6, house(5.6, 5.2, 26, C['straw'], 2, (), [(1.8, 2.9, 1.2, 2.5)], GREEN, back=(.5, .4), style='band', trim=lin(0x5f7480)))]
def row(l, x, ry, at): # sets them side by side. x: where the first begins, seen from the square
    o = []
    for w, s in l: o.append(s.at(x + .02, 0, u_(-.05, 0))); x += w
    return add(o).at(*at, ry=ry)
north = row(N, -11.0, 0, (0, 0, Z0)); east = row(E, -13.6 - 0, -PI / 2, (XE, 0, 0)); west = row(Wst, -20.6, PI / 2, (-XE, 0, 0)) # east: left is north; west: left is south

# ---- the south: nothing but pale walls for the shadows, and the chapel
PALE, LIME = lin(0xa29a88), lin(0xa39d8f); XC = 2.75
s1 = house(8.3, 5.35, 31, PALE, None, [(5.3, 6.45, 2.35)], [(1.5, 2.5, 1.25, 2.5)], BROWN, calm=1, wear=.04, back=(3.2, .3), style='band', trim=PALE * .92); s2 = house(8.3, 5.2, 32, lin(0x9f9686), None, [(1.8, 2.95, 2.35)], [(5.6, 6.6, 1.25, 2.5)], BLUE, calm=1, wear=.05, back=(.3, 3.2), style='stone', trim=PALE * .9)
def curl(x): # the gable of the chapel: a shoulder, a hollow curve, and a bow over the bell
    t = np.abs(np.asarray(x, float) - XC); return np.where(t > 1.95, 6.05 + .22 * smoothstep(2.0, 2.75, t), np.where(t > .98, 6.05 + 1.35 * (1 - np.sqrt(np.clip(1 - ((1.95 - t) / .97) ** 2, 0, 1))), 7.4 + 1.55 * np.sqrt(np.clip(1 - (t / .98) ** 2, 0, 1)) ** .8 * 1.0))
BELL, DOOR_ = (XC - .42, XC + .42, 5.2, 5.65, .25, .50), (XC - .80, XC + .80, 0, 2.25, .72, .36)
c = [front(2 * XC, 7.0, [DOOR_, BELL, (XC - .30, XC + .30, 3.85, 4.2, .26, .34)], 41, LIME, None, (.35, .35), .06, .30, .03, .04, 1., .02, curl)]
def rim(pts, prof, col, lay='lime'): # a moulding along a line on the wall. prof: (to its left, towards you)
    pts = [np.array(p, float) for p in pts]; pr = np.array(prof, float); P = []
    for i, p in enumerate(pts): t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.array([-t[1], t[0], 0]); P.append([p + a * u + np.array([0, 0, v]) for u, v in pr])
    P = np.array(P); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]); q = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]); return worn(net(P, np.stack([np.repeat(l[:, None] / 2.6 + .2, len(pr), 1), np.repeat(q[None] / 2.6 + 1.3, len(P), 0)], -1), lay, col, (0, 0, 1)), .3)
BEAD = [(.06, -.03), (.045, .065), (-.045, .065), (-.06, -.03)]; xs = np.concatenate([[-.04], np.linspace(.1, .8, 5), XC - np.linspace(1.95, .99, 7), XC - .98 * np.cos(np.linspace(0, math.pi, 15)), XC + np.linspace(.99, 1.95, 7), np.linspace(2 * XC - .8, 2 * XC - .1, 5), [2 * XC + .04]])
c.append(rim([(x, float(curl(np.clip(x, 0, 2 * XC))) - .10, -.06) for x in xs], BEAD, LIME * .98)); c.append(cornice(2 * XC + .10, 4.98, [(a, b) for a, b in LEDGE], LIME * .97, -.05))
for x in (.30, 1.10, 2 * XC - 1.10, 2 * XC - .30): c.append(worn(rough(sweep([(-.14, -.05), (-.14, .05), (-.11, .07), (.11, .07), (.14, .05), (.14, -.05)], (x, 0, -.0), (x, 4.90, -.05), (0, 0, 1), 'lime', LIME, 4, 1 / 2.6), .01, 2, 9), .25)); c.append(worn(rough(sweep(rect(.36, .10, .02), (x - .0, 4.78, .03), (x, 4.90, .03), (0, 0, 1), 'lime', LIME, 1, 1 / 2.6), .006, 3), .3)); c.append(worn(rough(sweep(rect(.38, .14, .03), (x, 0, .03), (x, .42, .03), (0, 0, 1), 'lime', LIME * .9, 2, 1 / 2.6), .012, 3), .5))
arch = lambda x: 2.25 + .72 * math.sqrt(max(0, 1 - ((x - XC) / .80) ** 2)); c.append(rim([(XC - .92, .02, 0), (XC - .92, 1.2, 0), (XC - .92, 2.24, 0)] + [(XC - .92 * math.cos(a), 2.25 + .84 * math.sin(a), 0) for a in np.linspace(.12, math.pi - .12, 13)] + [(XC + .92, 2.24, 0), (XC + .92, 1.2, 0), (XC + .92, .02, 0)], [(u, v) for u, v in BEAD], LIME))
n = 10 # the door under its arch
for i in range(n): x = XC - .78 + (i + .5) * 1.56 / n; c.append(fp((x, .02, -.25), (x, arch(x) - .02, -.25), 1.56 / n - (.005 if i != 4 else .014), .045, BROWN * u_(.8, 1.1), 'paint', .45))
for y in (.30, 1.25, 2.12): c.append(worn(studs([(XC - .70 + k * .155, y, -.238) for k in range(10)], .020, .016, IRON * 1.4), .7)); c.append(fp((XC - .77, y, -.238), (XC + .77, y, -.238), .07, .012, IRON, 'metal', .8))
g = grid(lambda a, b: np.array([XC + (a - .5) * .7, 3.7 + b * 1.15, -.30]), 1, 1, 'dark'); g.C[:] = BLACK; g.N[:] = (0, 0, 1); c.append(face(g))
bell = lathe([(.0, .50), (.05, .50), (.10, .47), (.13, .40), (.145, .25), (.175, .12), (.235, .02), (.25, 0), (.225, .012), (.16, .12), (.0, .3)], 12, 'metal', 0xffffff, 1.); bell.C[:] = lin(0x7a5c30); c.append(worn(bell.at(XC, 6.52, -.24), .45)); c.append(plank((XC - .50, 7.10, -.24), (XC + .50, 7.10, -.24), .12, .13, (0, 1, 0), OLD, 'wood', .8)); c.append(worn(tube([(XC, 6.62, -.24), (XC + .02, 6.2, -.22), (XC + .10, 4.9, .05), (XC + .13, 3.2, .06)], .007, 4, 'rope', 0xffffff, 1.5).tint(lin(0x8a7a5a)), .5))
for p, q in (((XC, 8.92, -.05), (XC, 9.40, -.05)), ((XC - .15, 9.22, -.05), (XC + .15, 9.22, -.05))): c.append(worn(stick(p, q, .035, .035, (0, 0, 1), 'metal', IRON, .006), .7))
for i, (d, t) in enumerate(((.30, .15), (.0, .0))): i or c.append(worn(rough(sweep(rect(.34, .13, .03), (XC - 1.15, .035, .02), (XC + 1.15, .035, .02), (0, 1, 0), 'stone', lin(0x8a8274), 6, 1.), .012, 2.4), .4))
c = [c[0], *(lit_(v, .92) if v.K[0] == 0 and v.C[0, 1] < 2 else v for v in c[1:])] # its mouldings are white like the wall: as shade on so wide a net they would be dirt
south = add([s1.at(-11.05, 0, 0), add(c).at(-XC, 0, .10), s2.at(2.75, 0, 0)]).at(0, 0, Z1, ry=PI) # x turns round: left is east
def dark(x0, x1, h=4.5): g = grid(lambda a, b: np.array([x0 + (x1 - x0) * a, h * b, -.62]), 1, 1, 'dark'); g.C[:] = BLACK; g.N[:] = (0, 0, 1); return face(g) # what is behind the fronts: no sky between two houses
def lane(seed): # in each corner one goes out between two walls. Somebody's wall closes it, too far back to make out
    o = []
    for k in (-1, 1): P = np.array([[(k * x, y * (1 + .05 * wave(x, 2.1, seed + k)), -5.1) for x in np.linspace(10.8, 14.6, 5)] for y in (0, 1.5, 3, 4.2)]); o.append(worn(net(P, np.abs(P[..., :2]) / 2.6, 'lime', C['dust'], (0, 0, 1)), .3))
    return add(o)
north = add([north, add([dark(-10.8, 10.8), lane(3)]).at(0, 0, Z0)]); south = add([south, add([dark(-10.8, 10.8), lane(5)]).at(0, 0, Z1, ry=PI)]); east = add([east, dark(-10.7, 18.2).at(XE, 0, 0, ry=-PI / 2)]); west = add([west, dark(-18.2, 10.7).at(-XE, 0, 0, ry=PI / 2)])
if __name__ == '__main__':
    earth = grid(lambda a, b: np.array([-20 + 40 * a, -.001, -18 + 44 * b]), 1, 1, 'dark'); mud = lambda s: (s.K == 0) | (s.K > 15)
    for n_, s in (('north', north), ('east', east), ('west', west), ('south', south)): # a wall has its points far apart: only what is as big as itself may darken it, or every beam makes a cloud
        g = np.floor(s.C[:, 1] / 2); s.C[:, 1] -= 2 * g; m = mud(s) & (g == 0); walls = Soup(s.P, s.N, s.U, s.C, s.K, s.F[m[s.F].all(1)]); ao = np.ones(len(s.P)); a, b = np.nonzero(m)[0], np.nonzero(~m)[0]; part = lambda i: Soup(s.P[i], s.N[i], s.U[i], s.C[i], s.K[i], ()); ao[a] = shade_(part(a), [walls, earth], .7); ao[b] = shade_(part(b), [s, earth], .40); ao = np.where(g > 0, g / 50, ao); write(n_, s, ao=ao)
    put('fronts')
