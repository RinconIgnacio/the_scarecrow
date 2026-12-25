# What a village puts against its walls: a cart, pots, benches, the ladder from hanging up the bulbs, and paper flowers over the doors. All of it outside of where anybody walks. art/b.sh plaza/dress.py. out/dress.bin
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stalls import *
R3 = np.random.default_rng(61); u3, n3 = R3.uniform, R3.normal; CLAY, LEAF = lin(0x8a4c32), [lin(v) for v in (0x3f5a30, 0x4d6a38, 0x2f4a2c)]
def turned(prof, sides, lay, col, w=.3): return bake(lathe(prof, sides, lay, 0xffffff, 1.), col, w)
def cart(): # its shafts lie on the ground, x is the way it goes
    o = []; R0 = .60; W2 = .60; tip = .245; bed = []
    for s_ in (-1, 1):
        o += [bake(ring(R0 - .035, .036, 22, 4, 'wood').at(0, R0, s_ * W2, 0, PI / 2), OLD * 1.05, .7), turned([(0, -.09), (.055, -.09), (.075, -.05), (.075, .05), (.055, .09), (0, .09)], 8, 'wood', OLD * .9, .7).at(0, R0, s_ * W2, 0, PI / 2)]
        for i in range(10): a = i / 10 * TAU + .2 + s_; d = V3(math.cos(a), math.sin(a), 0); o.append(lath(V3(0, R0, s_ * W2) + d * .06, V3(0, R0, s_ * W2) + d * (R0 - .06), .046, .03, (0, 0, 1), OLD * 1.1, .7))
        bed += [log((-.92, .06, s_ * .36), (2.42, .06, s_ * .33), (.036, .028), 6, 5, OLD * 1.1), lath((-.86, .40, s_ * .485), (.88, .40, s_ * .485), .11, .024, (0, 1, 0), lin(0x3d6663) * .8, .7), lath((-.86, .24, s_ * .485), (.88, .24, s_ * .485), .11, .024, (0, 1, 0), lin(0x3d6663) * .8, .7)]; bed += [lath((x, .02, s_ * .455), (x, .52, s_ * .46), .045, .04, (0, 0, 1), OLD, .7) for x in (-.80, .0, .80)]
    o.append(log((0, R0, -W2 - .1), (0, R0, W2 + .1), (.036, .036), 6, 2, OLD)); bed += [lath((-.88, .11, z), (.88, .11, z), .172, .026, (0, 1, 0), OLD * 1.15, .8) for z in np.linspace(-.36, .36, 5)]; bed.append(lath((-.87, .30, -.46), (-.87, .30, .46), .26, .024, (0, 1, 0), lin(0x3d6663) * .8, .7))
    n = 78; q = np.stack([u3(-.75, .25, n), .16 + .30 * np.sqrt(u3(0, 1, n)), n3(size=n) * .19], 1); bed.append(strips(q, np.stack([np.where(u3(size=n) < .7, 1., -1.), u3(.0, .25, n), n3(size=n) * .16], 1), u3(.55, 1.15, n), u3(.025, .055, n), HUSK + [lin(0x6d7440)], .5)); bed += [lump_(1.3, .24, .74, 'straw', lin(0x8a7a48), .8, 6, 3, .03, .3).at(-.05, .24, 0)] + [pebble(r_, c, 'skin', 9, 5, .72, .2).at(x, y, z) for r_, x, y, z, c in ((.150, .52, .29, -.18, 0x8e4a1c), (.125, .60, .27, .20, 0x9a5a20), (.135, .30, .46, .10, 0x86421a))]
    return add(o + [add(bed).m(mat(0, R0 + .03, 0, 0, 0, -tip))])
def jar(h, r, col, sides=11): return turned([(0, 0), (.55 * r, 0), (.82 * r, .13 * h), (r, .40 * h), (.93 * r, .64 * h), (.54 * r, .85 * h), (.50 * r, .92 * h), (.64 * r, h), (.52 * r, .985 * h), (.42 * r, .82 * h), (0, .80 * h)], sides, 'clay', col, .25)
def tub(h, r, col, sides=11): return add([turned([(0, 0), (.70 * r, 0), (.96 * r, .80 * h), (1.08 * r, .82 * h), (1.10 * r, h), (.96 * r, h), (.93 * r, .84 * h)], sides, 'clay', col, .25), turned([(.95 * r, .86 * h), (0, .90 * h)], sides, 'earth', 0x3a2c20)])
def agave(r=.42, n=13): # grey points, all round
    o = []
    for i in range(n):
        a = i * 2.4; e = .35 + .95 * (1 - i / n); l = r * u3(.8, 1.1) * (.7 + .3 * e); d = V3(math.cos(a) * math.sin(e), math.cos(e), math.sin(a) * math.sin(e)); s_ = V3(-math.sin(a), 0, math.cos(a)); up = np.cross(s_, d); up *= np.sign(up[1] + 1e-6); G = [[d * l * t + up * l * (.16 * t * t) + s_ * k * w_ * r + up * abs(k) * w_ * r * .55 for k in (-1, 0, 1)] for t, w_ in ((.0, .10), (.35, .13), (.72, .08), (1., .004))]; o.append(net(np.array(G), np.zeros((4, 3, 2)) + np.stack(np.meshgrid([0, .05, .1], [0, .1, .2, .3]), -1), 'skin', lin(0x5d7460) * u3(.75, 1.1), up))
    return worn(add(o), .3)
def geranium(r=.17, n=30, m=6): # more leaves than anybody counts, and red heads over them
    a = u3(0, TAU, n); q = np.sqrt(u3(0, 1, n)); D = np.stack([np.cos(a) * q, .35 + .5 * (1 - q), np.sin(a) * q], 1); o = [strips(D * [r * .7, r * .9, r * .7], D + n3(size=(n, 3)) * .2, u3(.09, .15, n), u3(.055, .085, n), LEAF, .4, 'paper', 0.)]
    for i in range(m): a = i * 2.4; c = V3(math.cos(a) * r * u3(.3, .95), r * u3(1.25, 1.75), math.sin(a) * r * u3(.3, .95)); d = n3(size=(7, 3)) + [0, .6, 0]; o += [strips(np.tile(c, (7, 1)), d, np.full(7, .034), np.full(7, .030), [lin(0x9c1c22), lin(0xa0303a)], 0., 'paper', 0.), strips(c[None] * [.5, .4, .5], (c * [.5, .6, .5])[None], np.array([.16]), np.array([.008]), LEAF[:1], 0., 'straw')]
    return add(o)
def bench(l=1.7): return add([board((-l / 2, .43, .17), (l / 2, .435, .17), .29, .05, (0, 1, 0), OLD * 1.2, .8, 3)] + [board((x, 0, .17), (x + .02, .41, .17), .045, .24, (1, 0, 0), OLD, .7, 1) for x in (-l / 2 + .22, l / 2 - .22)] + [board((-l / 2 + .22, .22, .17), (l / 2 - .22, .21, .17), .08, .03, (0, 1, 0), OLD, .7, 1)])
def ladder(h=4.3): return add([log((s_ * .23, 0, 0), (s_ * .17, h, 0), (.030, .024), 6, 4, OLD * 1.2) for s_ in (-1, 1)] + [log((-.24, y, 0), (.24, y + n3() * .015, 0), (.017, .017), 5, 2, RAW) for y in np.arange(.32, h - .1, .34)])
def barrel(h=.78, r=.29): return add([turned([(0, 0), (.80 * r, 0), (.95 * r, .25 * h), (r, .5 * h), (.95 * r, .75 * h), (.82 * r, h), (.75 * r, h), (.74 * r, .93 * h), (0, .93 * h)], 11, 'wood', OLD * 1.1, .6)] + [turned([(k * r - .01, y - .024), (k * r + .008, y - .012), (k * r + .008, y + .012), (k * r - .01, y + .024)], 11, 'metal', IRON * 1.3, .8) for k, y in ((.905, .14 * h), (.985, .36 * h), (.92, .86 * h))])
def bloom(p, r, col, look, seed): # twisted out of two sheets of paper
    look = unit(V3(*look)); a = unit(np.cross(look, V3(.1, .9, .3))); b = np.cross(look, a); o = []
    for q, h, m, k in ((1., .06, 16, .9), (.70, .34, 12, 1.15), (.34, .55, 7, 1.4)): t = np.arange(m) / m * TAU + seed; e = np.where(np.arange(m) % 2, 1., .80) * (1 + .10 * np.sin(t * 2 + seed * 5)); C_, S_ = (np.cos(t) * e)[:, None] * a, (np.sin(t) * e)[:, None] * b; P = np.concatenate([p + (C_ + S_) * r * q + look * r * (h + .45 * (e[:, None] - .8)), [p + look * r * (h - .16)]]); N = np.concatenate([(C_ + S_) * .7 + look, [look]]); s = make2(P, N / np.linalg.norm(N, axis=1, keepdims=True), np.zeros((m + 1, 2)) + .3, [(i, (i + 1) % m, m) for i in range(m)], 'paper', col * k); s.C[-1] *= .35; o.append(s)
    return worn(add(o), 0.)
def garland(pts, n, r=.115, look=(0, 0, 1), first=0): # a string of them along a line, leaves between
    q = np.array(curve(pts, 80)); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); P = np.stack([np.interp(np.linspace(0, l[-1], n), l, q[:, i]) for i in range(3)], 1); o = [bloom(p, r * u3(.85, 1.15), CREPE[(i + first) % 6], V3(*look) + n3(size=3) * .18, i * 1.7) for i, p in enumerate(P)]; o.append(cord(q[::6], .007, 0x55603a, 3)); q = np.repeat(P, 3, 0) + n3(size=(3 * n, 3)) * .012; return add(o + [strips(q, n3(size=(3 * n, 3)) + V3(*look) * .3, u3(.15, .23, 3 * n), u3(.045, .07, 3 * n), LEAF, .3, 'paper', 0.)])
def swag(x0, x1, y, drop=.22, n=11, first=0): m = (x0 + x1) / 2; return garland([(x0 - .16, y - .42, .10), (x0 - .13, y + .02, .11), ((x0 + m) / 2, y + .02 - drop * .7, .12), (m, y + .06, .12), ((x1 + m) / 2, y + .02 - drop * .7, .12), (x1 + .13, y + .02, .11), (x1 + .16, y - .42, .10)], n, first=first)
W, E_, N_, XW, XE, ZN = PI / 2, -PI / 2, 0, -12.5, 12.5, -10.8
all_ = [cart().at(-11.05, 0, 14.5, 1.95), jar(.66, .25, CLAY).at(-12.15, 0, 11.75, .4), add([tub(.27, .19, CLAY * .8), geranium().at(y=.24)]).at(-12.18, 0, 13.75, 1.), # in the south-west, where she first looks
    bench().at(XW, 0, 2.75, W), add([tub(.30, .22, CLAY * .9), agave().at(y=.27)]).at(-12.12, 0, .45, .3), swag(-.55, .55, 2.55, first=2).at(XW, 0, 1.35, W),
    ladder().m(mat(-5.95, 0, -9.62, .06, -.235)), jar(.52, .22, CLAY * .8).at(-8.45, 0, -10.42, 1.), swag(-.575, .575, 2.62, first=4).at(-9.42, 0, ZN, 0),
    barrel().at(4.85, 0, -10.36, .5), barrel(.70, .27).at(5.38, 0, -10.22, 1.9), crate(.52, .30, .36, 5).at(5.95, 0, -10.36, .16), add([tub(.32, .24, CLAY), agave(.46, 14).at(y=.29)]).at(8.05, 0, -10.40, 2.),
    bench(1.5).at(XE, 0, -1.75, E_), add([tub(.29, .21, CLAY * .85), geranium(.19, 34, 7).at(y=.26)]).at(12.14, 0, -.92, .5), jar(.70, .26, CLAY * .9).at(12.10, 0, 1.12, 2.), swag(-.67, .67, 2.86, .24, 13, 1).at(XE, 0, .075, E_), add([tub(.27, .20, CLAY), geranium(.17, 28).at(y=.24)]).at(12.15, 0, -3.75, 1.),
    swag(-.57, .57, 2.62, first=3).at(XE, 0, 12.27, E_), jar(.58, .23, CLAY).at(12.12, 0, 11.4, 0),
    garland([(-1.08, 1.25, .135), (-1.08, 2.2, .135), *[(-1.10 * math.cos(a), 2.27 + 1.02 * math.sin(a), .135) for a in np.linspace(.35, PI - .35, 6)], (1.08, 2.2, .135), (1.08, 1.25, .135)], 25, .105).at(0, 0, 18.4, PI)] # round the door of the chapel
if __name__ == '__main__':
    earth = grid(lambda a, b: np.array([-20 + 40 * a, -.001, -18 + 44 * b]), 1, 1, 'dark'); s = add(all_); print([(p.tris) for p in all_]); write('dress', s, .45, [s, earth]); put('dress')
