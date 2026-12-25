# Every thing, built round its own origin: middle of its foot on the floor, front to +z unless it says otherwise.
from cloth import *
GREEN, IRON, STEEL, BRASS, COPPER, RED, DARK, CREAM, BLACK = 0x6f8a74, 0x5a5652, 0xb8b4ae, 0xc89a4c, 0xc0713c, 0xff2c18, 0x4a3c30, 0xc8bfa4, 0x2c2a29
H = math.pi / 2
def beam(p, q, w, d, lay='wood', col=0xffffff, b=.005, roll=0): # a block from point to point
    p, q = np.array(p, float), np.array(q, float); v = q - p; l = np.linalg.norm(v); y = v / l; ref = np.array([0, 0, 1.]) if abs(y[2]) < .9 else np.array([1., 0, 0]); x = np.cross(y, ref); x /= np.linalg.norm(x); z = np.cross(x, y); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z, (p + q) / 2
    return box(w, l, d, lay, col, b).at(ry=roll).m(M)
def pipe(pts, r, col=IRON, lay='iron', flange=True): # square turns with collars
    P = [np.array(p, float) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1:i + 2]; u = (a - b) / np.linalg.norm(a - b); v = (c - b) / np.linalg.norm(c - b); k = r * 2.2; out += [b + u * k * (1 - t) ** 2 + v * k * t ** 2 for t in (0, .33, .67, 1)]
    out.append(P[-1]); o = [tube(out, r, 10, lay, col, 1)]
    if flange:
        for i in range(1, len(P) - 1):
            for q in (P[i - 1], P[i + 1]): u = (q - P[i]) / np.linalg.norm(q - P[i]); a = P[i] + u * r * 2.4; o.append(tube([a - u * r * .3, a + u * r * .5], r * 1.35, 8, lay, col, 1))
    return add(o)
def wheel(R, r=.012, spokes=5, lay='paint', col=RED): return add([ring(R, r, 24, 6, lay, col), rod(R * .2, r * 3, 10, lay, col).at(y=-r * 1.5)] + [tube([(0, 0, 0), (math.cos(a) * R, 0, math.sin(a) * R)], r * .75, 5, lay, col, 1, False) for a in np.arange(spokes) / spokes * TAU])
def spool(r=.022, h=.055, col=0x141212, lay='cloth'): return add([lathe([(0, 0), (r, 0), (r, h * .08), (r * .55, h * .14), (r * .55, h * .86), (r, h * .92), (r, h), (0, h)], 10, 'wood', 0x9a7a55, 4), lathe([(r * .6, h * .13), (r * .92, h * .2), (r * .92, h * .8), (r * .6, h * .87)], 10, lay, col, 14)])
def shears(k=1.0, open_=.22): # tailor's shears lying in xy, points down
    bl = [(-.006, .0), (.012, .01), (.016, -.03), (.006, -.17), (-.004, -.185), (-.006, -.1)]; one = slab([(x, y) for x, y in bl], .004, 'iron', STEEL, .0012, 3); grip = tube(curve([(.004, .0, 0), (.022, .05, 0), (.030, .085, 0), (.052, .115, 0), (.040, .15, 0), (.014, .145, 0), (.010, .11, 0), (.028, .08, 0)], 18), .0065, 6, 'iron', BLACK, 2)
    a = add([one, grip]); return add([a.at(rz=open_ / 2, z=.003), a.m(np.diag([-1., 1, 1, 1])).at(rz=-open_ / 2, z=-.003), rod(.007, .014, 8, 'iron', BRASS).at(rx=H, z=-.007)]).at(k=k)
def nail(): return rod(.003, .03, 5, 'iron', IRON, .001).at(rx=H)
def folded(w, d, n, seed=0, lay='burlap', h=.045): # a pile of folded sacks: rounded rings of cloth, a top only on the last one
    r = np.random.default_rng(seed); o = []; y = 0; m = 10
    for i in range(n):
        t = h * r.uniform(.8, 1.3); W, D, ph, tilt = w / 2 * r.uniform(.9, 1), d / 2 * r.uniform(.9, 1), r.uniform(0, 6), r.normal(0, .02); last = i == n - 1; P = []; U = []; F = []
        rows = [(.91, 0), (1, .45), (.91, 1)] + ([(.55, 1.06), (0, 1.0)] if last else [])
        for k, v in rows:
            for j in range(m + 1): g = j / m * TAU; c, q = math.cos(g), math.sin(g); e = 1 / (abs(c) ** 5 + abs(q) ** 5) ** .2; x, z = c * e * W * k, q * e * D * k; P.append((x, v * t + .006 * math.sin(3 * g + ph) + tilt * x, z)); U.append((x + z * .3, z + v * t + x * .2) if k < .95 else (j / m * 2 * (W + D) * 2, v * t))
        for a in range(len(rows) - 1):
            for j in range(m): q = a * (m + 1) + j; F += [(q, q + 1, q + m + 2), (q, q + m + 2, q + m + 1)]
        p = make(P, np.zeros((len(P), 3)), np.array(U) * 2.2 + r.uniform(0, 1, 2), F, lay, np.ones(3) * r.uniform(.6, 1)); p.F = p.F[:, ::-1]; o.append(p.smooth().at(r.normal(0, .012), y, r.normal(0, .008), r.normal(0, .06))); y += t * .93
    return add(o)
def cap(col=0x4a4238, kind=0): # a driver's cap, brim to +z
    if kind == 1: c = lathe([(.092, 0), (.098, .012), (.098, .05), (.094, .055), (.095, .10), (.075, .145), (.03, .165), (0, .167)], 16, 'cloth', col, 6, 60).at(k=1.0); return add([c, lathe([(.099, .004), (.106, .012), (.106, .046), (.099, .052)], 16, 'cloth', np.asarray(hexc(col)) * .8, 9)])
    top = lathe([(.088, 0), (.092, .028), (.122, .058), (.125, .072), (.09, .092), (.03, .097), (0, .096)], 20, 'cloth', col, 5, 60) if kind == 0 else lathe([(.09, 0), (.096, .03), (.092, .075), (.06, .112), (.02, .122), (0, .122)], 16, 'canvas', col, 5, 60)
    top = top.bend(lambda P: np.stack([P[:, 0], P[:, 1] + (P[:, 2] * .16 if kind == 0 else 0) * (P[:, 1] > .02) + wob(P, 14, .008, col % 97), P[:, 2] * 1.12], 1))
    br = grid(lambda u, v: np.array([math.sin((u - .5) * 2.5) * (.088 + .058 * v * math.cos((u - .5) * 2.5) ** .5), .010 - .022 * v - .022 * (abs(u - .5) * 2) ** 2, math.cos((u - .5) * 2.5) * (.098 + .062 * v)]), 10, 3, 'leather' if kind == 0 else 'canvas', 0x3a322c if kind == 0 else col, 5, (.2, .06)); band = lathe([(.0895, .002), (.0925, .026)], 20, 'leather', 0x2c2622, 5).m(np.diag([1, 1, 1.12, 1])); return add([top, br, band, *([rod(.009, .006, 8, 'iron', BRASS).at(rx=H, y=.034, z=.104)] if kind == 0 else [])])
def parcel(w, h, d, seed, age=.5, label=True, tape=False): # front to +z
    r = np.random.default_rng(seed); g = 1 - .60 * age; b = lump(w, h, d, 'paper', np.array([1, 1 - .06 * age, 1 - .14 * age]) * g, .035, 5, seed, .010 + .02 * age, 6, 2, .02 * age * h).at(y=h / 2); o = [b]
    for ax in (0, 1):
        if tape: o.append(box(w * 1.006, h * 1.006, .05, 'leather', 0xb89868, .01).at(y=h / 2) if ax == 0 else None); continue
        q = (r.uniform(-.12, .12)) * (w if ax else d); a = (w / 2 if ax == 0 else d / 2) + .004; t = h / 2 + .004; pts = [(-a, -t), (0, -t), (a, -t), (a, 0), (a, t), (0, t + .001), (-a, t), (-a, 0), (-a, -t)]; o.append(rope([(p, y + h / 2, q) if ax == 0 else (q, y + h / 2, p) for p, y in pts], .0042, 4, 'cord', 0xc0b498))
    if label: lw = min(.20, w * .62); o.append(sign('label', lw, lw / 2, np.ones(3) * (1 - .35 * age)).at(r.uniform(-.1, .1) * w + (.04 if not tape else 0), h * .56, d / 2 + .009 + .008 * age, 0, 0, r.normal(0, .05)))
    return add(o)

def face_disc(name, r, col=0xffffff): # a round dial
    x0, y0, x1, y1 = SIGN[name]; a = np.arange(24) / 24 * TAU; P = np.concatenate([[(0, 0, 0)], np.stack([np.cos(a) * r, np.sin(a) * r, a * 0], 1)]); k = .485; return make(P, np.tile((0., 0, 1), (25, 1)), np.stack([((x0 + x1) / 2 + P[:, 0] / r * k * (x1 - x0)) / 512, ((y0 + y1) / 2 - P[:, 1] / r * k * (y1 - y0)) / 512], 1), [(0, i + 1, (i + 1) % 24 + 1) for i in range(24)], 'signs', col)
# ---- the office ----------------------------------------------------------------------------------------------------------
def counter(): # 3.2 x .7 x 1.05
    o = [box(3.2, .045, .72, 'plank', 0xd8c4a8, .01, 1.3).at(y=1.028), box(3.14, .05, .64, 'wood', 0x7a5c40, .004).at(y=.98), box(3.1, .11, .60, 'wood', 0x4a3626, .004).at(y=.055)]
    for s in (-1, 1): o.append(box(.04, .9, .62, 'plank', 0x9a7a5a, .004).at(s * 1.55, .53))
    for i in range(5): # panelled front, towards the door
        x = -1.24 + i * .62; o += [box(.62, .84, .02, 'plank', 0x86664a, .002, 1.4).at(x, .53, .29), box(.055, .86, .035, 'wood', 0x70543a, .005).at(x - .31, .53, .305)]
        for y in (.16, .90): o.append(box(.57, .075, .035, 'wood', 0x70543a, .005).at(x, y, .305))
        o.append(box(.40, .52, .012, 'plank', 0x94745a, .005, 1.2).at(x, .53, .302))
    o += [box(.055, .86, .035, 'wood', 0x70543a, .005).at(1.55, .53, .305), box(3.0, .02, .5, 'plank', 0x5a4634, .003).at(y=.5, z=-.02)]
    return add(o)
def book(): # open on the counter, read from the door side
    o = [box(.50, .012, .33, 'leather', 0x3c2820, .004, 3).at(y=.006)]
    for s in (-1, 1): o.append(grid(lambda u, v, s=s: np.array([s * u * .235, .012 + .028 * math.sin(min(1, u * 1.35) * 2.2) + .003 * u, (v - .5) * .30]), 6, 1, 'paper', 0xf0e6d0, 3))
    p = o[-1]; p.F = p.F[:, ::-1]; o[-1] = p.smooth()
    for s in (-1, 1):
        p = o[-1 if s == 1 else -2]; x0, y0, x1, y1 = SIGN['book']; mx = 256; P = p.P + [0, .0012, 0]; u = np.abs(P[:, 0]) / .235; U = np.stack([(mx + s * u * 250) / 512, (y0 + 3 + (P[:, 2] / .30 + .5) * 122) / 512], 1); q = make(P, p.N, U, p.F, 'signs', 0xe8dcc4); q.N = np.abs(q.N) * [1, 1, 1]; q.N[:, 0] = p.N[:, 0]; o.append(q)
    return add(o)
def bell(): return add([lathe([(0, 0), (.045, 0), (.045, .008), (.02, .014)], 18, 'iron', 0x5a4a3a), lathe([(.046, .018), (.045, .026), (.038, .046), (.02, .058), (0, .060)], 20, 'iron', BRASS, 2, 60), rod(.006, .016, 8, 'iron', STEEL).at(y=.058)])
def clock(): # the front to +z, hands stopped
    o = [lathe([(0, 0), (.235, 0), (.25, .02), (.25, .05), (.232, .07), (.215, .062)], 36, 'wood', 0x5a3c28, 2, 40).at(rx=H), face_disc('clock', .214, 0xf0e8d4).at(z=.052), ring(.212, .008, 36, 6, 'iron', BRASS).at(rx=H, z=.062)]
    for a, l, w in ((-math.radians(3.55 * 30), .10, .012), (-math.radians(33 * 6), .165, .008)): o.append(slab([(-w, -.03), (w, -.03), (w * .8, l * .8), (0, l), (-w * .8, l * .8)], .002, 'iron', 0x201c1a, .0005).at(z=.060, rz=a))
    return add([*o, rod(.009, .008, 10, 'iron', BRASS).at(rx=H, z=.058)])
def pigeon(): # shelf of pigeon holes with parcels and samples, 2.4 x 1.1 x .28, hung, back at z = 0
    o = [box(2.4, 1.1, .014, 'plank', 0x5c4838, .001, 1.4).at(z=.008)]
    for i in range(7): o.append(box(.022, 1.1, .27, 'wood', 0x6c5038, .003).at(-1.19 + i * .3967, 0, .14))
    for j in range(5): o.append(box(2.42, .022, .28, 'wood', 0x7a5c42, .003).at(0, -.54 + j * .27, .14))
    r = np.random.default_rng(8)
    for i in range(6):
        for j in range(4):
            x, y = -.99 + i * .3967, -.525 + j * .27; k = r.random()
            if k < .28: o.append(folded(.30, .22, r.integers(2, 5), i * 7 + j, 'burlap', .042).at(x, y, .14))
            elif k < .46: o.append(parcel(.26, r.uniform(.09, .17), .2, i * 9 + j, r.uniform(.6, .9), False).at(x + r.normal(0, .02), y, .14, r.normal(0, .15)))
            elif k < .62:
                for m in range(r.integers(3, 7)): o.append(box(.19, .008, .25, 'paper', np.ones(3) * r.uniform(.5, .85), .002, 3).at(x + r.normal(0, .012), y + .006 + m * .010, .135 + r.normal(0, .008), r.normal(0, .08)))
            elif k < .75: o += [spool(.05, .14).at(x - .06, y, .15)]
    return add(o)
def stove(): # .8 x .8 x 1.3, pot-bellied, the pipe goes on up
    o = [box(.8, .03, .8, 'cast', 0x504a44, .006).at(y=.015), lathe([(.20, .16), (.24, .18), (.25, .26), (.23, .30), (.29, .40), (.33, .54), (.32, .68), (.25, .84), (.22, .90), (.26, .92), (.26, .95), (.20, .98), (.10, 1.01), (.085, 1.02)], 26, 'cast', 0x4c4844, 1.4, 30), lathe([(.336, .53), (.348, .54), (.336, .56)], 26, 'iron', 0x55504a), rod(.085, 1.98, 14, 'rust', 0xa09088, .002, 1, 4).at(y=1.02), ring(.09, .012, 16, 6, 'iron', IRON).at(y=1.32), ring(.09, .012, 16, 6, 'iron', IRON).at(y=2.1)]
    for i in range(4): a = i * TAU / 4 + .78; o.append(tube(curve([(math.cos(a) * .18, .2, math.sin(a) * .18), (math.cos(a) * .27, .16, math.sin(a) * .27), (math.cos(a) * .24, .07, math.sin(a) * .24), (math.cos(a) * .30, .035, math.sin(a) * .30)], 8), [.035, .035, .03, .026, .022, .02, .024, .03], 6, 'cast', 0x4c4844))
    d = slab(round_poly(.24, .20, .03), .022, 'cast', 0x565048, .005); o += [d.at(0, .56, .335), rod(.012, .05, 8, 'iron', STEEL).at(rx=H, x=.09, y=.56, z=.34), add([box(.15, .008, .012, 'jute', 0x100c0a, .001).at(0, .52 + i * .026, .348) for i in range(4)]), box(.22, .02, .10, 'cast', 0x565048, .004).at(0, .215, .27)]
    return add(o)
def radiator(w=2.2, h=.66): # cast iron, against a wall, back at z = 0
    n = int(w / .085); s = add([tube(curve([(0, .06, z), (0, h * .5, z), (0, h - .02, z)], 3), .022, 5, 'paint', 0x9a9484, 1.2, False) for z in (.05, .13)] + [box(.05, .04, .13, 'paint', 0x9a9484, .012).at(0, y, .09) for y in (.07, h - .03)]); return add([s.at((i - (n - 1) / 2) * .085) for i in range(n)] + [pipe([(w / 2, .08, .09), (w / 2 + .10, .08, .09), (w / 2 + .10, .0, .09)], .014)])
def pegs(n, w): # row of wooden pegs, back at z = 0
    return add([box(w, .10, .022, 'wood', 0x6a4e36, .005).at(z=.011)] + [add([tube([(0, 0, .02), (0, .012, .09)], [.011, .009], 8, 'wood', 0x8a6a4a, 3), lathe([(0, 0), (.016, .004), (.016, .014), (0, .02)], 8, 'wood', 0x8a6a4a, 3).at(rx=H, y=.012, z=.088)]).at((i - (n - 1) / 2) * w / n) for i in range(n)])
def hook(): return tube(curve([(0, .06, .004), (0, .02, .012), (0, -.03, .03), (0, -.045, .065), (0, -.02, .09), (0, .015, .095)], 12), .006, 6, 'iron', IRON, 2) + slab(round_poly(.045, .12, .012), .006, 'iron', IRON).at(z=.003, y=.03)
def broom(): return add([stock('broom', 500, ('bristles',)).at(k=1), lathe([(.02, -.02), (.035, .0), (.03, .02)], 10, 'cord'), lathe([(.16, -.24), (.12, -.14), (.05, -.02), (.03, .02)], 14, 'jute', 0xc0b090, 3, 60).m(np.diag([1, 1, .35, 1]))])
def mirror(w, h): # the frame only, back at z = 0. The glass is live and sits in it
    o = []; f = .085
    prof = [(-f / 2, 0), (-f / 2, .035), (-f * .3, .05), (0, .042), (f * .22, .055), (f / 2, .03), (f / 2, 0)]
    for s in (-1, 1):
        for sx, l, r in ((s * (w / 2 + f * .4), h + f * 1.8, 0), (s * (h / 2 + f * .4), w + f * 1.8, 1)):
            b = add([box(f, l, .030, 'wood', 0x3c2a20, .006, 1.6).at(z=.015), box(f * .5, l, .028, 'wood', 0x4c3426, .012, 1.6).at(x=s * f * .12, z=.036), box(.010, l - f * 1.6, .012, 'iron', 0x8a6c3c, .003).at(x=-s * f * .46, z=.034)]); o.append(b.at(sx) if not r else b.at(rz=0).m(mat(0, sx, 0, 0, 0, H) if False else mat(0, sx, 0, 0, 0, 0) @ np.array([[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]])))
    top = [(-w * .42, 0), (-w * .40, .05), (-w * .28, .06), (-w * .18, .10), (-w * .08, .13), (0, .15)]; top = top + [(-x, y) for x, y in top[-2::-1]]; o.append(slab(top, .03, 'wood', 0x44301f, .006, 1.4).at(0, h / 2 + f * .8, .02)); o += [lathe([(0, 0), (.028, 0), (.022, .012), (.026, .018), (0, .03)], 12, 'wood', 0x5a4028).at(rx=H, y=h / 2 + f * .8 + .07, z=.035)]
    for s in (-1, 1): o.append(box(.09, .16, .05, 'wood', 0x3c2a20, .01).at(s * (w / 2 + .02), -h / 2 - .10, .025))
    return add(o)
def headblock(): return add([lathe([(0, -.236), (.05, -.232), (.074, -.19), (.084, -.118), (.070, -.05), (.036, -.01), (0, -.002)], 14, 'wood', 0x8a6846, 2, 60), tube([(0, -.13, 0), (0, -.15, -.13)], .022, 8, 'wood', 0x6a4e36, 2), slab(round_poly(.12, .18, .02), .02, 'wood', 0x6a4e36).at(0, -.15, -.12)])

def window(): # iron frame of the wired glass, 3.6 x 1.65, round its middle
    o = [box(3.60, .05, .12, 'cast', 0x5a625c, .006).at(0, s * .80) for s in (-1, 1)] + [box(.05, 1.6, .12, 'cast', 0x5a625c, .006).at(s * 1.775) for s in (-1, 1)] + [add([box(.034, 1.58, .06, 'cast', 0x5a625c, .005), box(.014, 1.58, .10, 'cast', 0x5a625c, .003)]).at(s * .60) for s in (-1, 1)]
    return add(o + [box(3.9, .035, .22, 'planks', 0x8a7a64, .006).at(0, -.835, .11)])
# ---- the big machines ----------------------------------------------------------------------------------------------------
def carder(): # 3 x 1.4 x 1.8, long way along x. Rollers are made apart
    o = []; G = 0x5f7a66
    for s in (-1, 1): # side frames: one cast arch with windows
        arch = [(-1.48, 0), (-1.30, 0), (-1.22, .30), (-.62, .30), (-.52, 0), (-.30, 0), (-.22, .16), (.22, .16), (.30, 0), (.52, 0), (.62, .22), (1.20, .22), (1.28, 0), (1.48, 0), (1.48, .62), (1.32, .74), (.96, .80)] + [(math.cos(a) * .70, .85 + math.sin(a) * .70) for a in np.linspace(.12, math.pi - .12, 13)] + [(-.96, .84), (-1.32, .80), (-1.48, .74)]
        holes = [[(math.cos(a) * .50, .85 + math.sin(a) * .50) for a in np.linspace(a0 + .13, a0 + TAU / 5 - .13, 5)] + [(math.cos(a) * .16, .85 + math.sin(a) * .16) for a in np.linspace(a0 + TAU / 5 - .35, a0 + .35, 3)] for a0 in np.arange(5) * TAU / 5 + .3]
        o += [slab(arch, .05, 'paint', G, .008, 1, holes).at(z=s * .60), ring(.115, .02, 18, 6, 'iron', IRON).at(rx=H, y=.85, z=s * .64)]
        o.append(bolts([(x, y, 0) for x, y in ((-1.38, .12), (-1.38, .62), (1.38, .12), (1.38, .5), (-.9, .72), (.9, .70), (-.4, .06), (.4, .06))], .018, .014).at(z=s * .625, ry=0 if s > 0 else math.pi))
        for a in np.radians((22, 56, 90, 124, 158)): c, q = math.cos(a), math.sin(a); o += [beam((c * .66, .85 + q * .66, s * .63), (c * .80, .85 + q * .80, s * .63), .05, .035, 'iron', IRON), rod(.03, .05, 10, 'iron', BRASS).at(rx=H, x=c * .735, y=.85 + q * .735, z=s * .655 - .025)]
    for x, y in ((-1.38, .3), (1.38, .3), (-.42, .10), (.42, .10), (-1.38, .7)): o.append(tube([(x, y, -.6), (x, y, .6)], .022, 8, 'iron', IRON))
    # feed: a slatted apron with jute on it. Out: a comb, and a veil of fibre into a can
    o += [box(.62, .03, 1.12, 'planks', 0x9a8468, .004).at(-1.18, .74), *[box(.02, .012, 1.1, 'wood', 0x8a6a48, .002).at(-1.46 + i * .062, .762) for i in range(10)], lump(.50, .12, 1.0, 'jute', 0xffffff, .5, 12, 4, .07, 9, 1.4).at(-1.18, .82)]
    veil = grid(lambda u, v: np.array([1.27 + .10 * v + .03 * math.sin(u * 9), .78 - .60 * v ** 1.4 + .02 * math.sin(u * 14), (u - .5) * (1.02 - .5 * v)]), 14, 8, 'jute', 0xf0e4c8, 1.2, (1, .7)); o += [veil, lump(.26, .20, .62, 'jute', 0xe8d8b8, .6, 9, 6, .08, 10, 1.4).at(1.34, .12), beam((1.24, .80, -.58), (1.24, .80, .58), .03, .06, 'iron', STEEL)]
    # gears and the driven wheel on the side the belt comes down
    o += [gear(.20, 26, .03, 'iron', IRON, .25, 5).at(.95, .62, .67), gear(.09, 12, .03, 'iron', STEEL).at(.70, .47, .67), gear(.14, 18, .03, 'iron', IRON, .25, 4).at(-.86, .62, .67)]
    o += [sign('stencil', .22, .22, GREEN).at(1.38, .32, .627)] if False else []
    return add(o)
def spikes(r, l, na, nl, h=.035, w=.007, col=STEEL): # small teeth over a roller, axis z
    P = []; N = []; F = []
    for j in range(nl):
        for i in range(na):
            a = (i + (j % 2) * .5) / na * TAU; z = (j + .5) / nl * l - l / 2; c, s = math.cos(a), math.sin(a); rad = np.array([c, s, 0]); tan = np.array([-s, c, 0]); o = len(P); base = [rad * r + tan * w * math.cos(g) + np.array([0, 0, w * math.sin(g)]) for g in (0, TAU / 3, 2 * TAU / 3)]; P += [*(b + [0, 0, z] for b in base), rad * (r + h) + tan * h * .35 + [0, 0, z]]; N += [tan, -tan + [0, 0, .5], -tan - [0, 0, .5], rad]; F += [(o, o + 1, o + 3), (o + 1, o + 2, o + 3), (o + 2, o, o + 3)]
    return face(make(P, N, np.zeros((len(P), 2)) + .3, F, 'iron', col))
def roller(r, l, na, nl, col=0x6a625a, h=.035): return add([rod(r, l, 24, 'rust', 0xb0a49c, .004, 1, 4).at(rx=H, z=-l / 2), rod(min(.03, r * .4), l + .22, 10, 'iron', STEEL).at(rx=H, z=-l / 2 - .11), spikes(r, l * .96, na, nl, h), *[tube(curve([(math.cos(a) * r * 1.03, math.sin(a) * r * 1.03, z + .03 * math.sin(a * 2)) for a in np.linspace(a0, a0 + sp, 8)], 14), .014, 5, 'jute', 0xe0d0b0, 3) for a0, sp, z in ((.4, 2.6, -l * .2), (2.4, 2.0, l * .28), (4.0, 1.7, l * .02))]])
def press(): # baling press 2 x 1.4 x 2.2, front to +z
    G = 0x6a5f52; o = [box(1.98, .22, 1.3, 'paint', 0x5f7a66, .015).at(y=.11), box(1.7, .06, 1.1, 'iron', IRON, .008).at(y=.25), box(1.96, .26, .60, 'paint', 0x5f7a66, .02).at(y=2.05), box(1.9, .05, .72, 'iron', IRON, .008).at(y=1.91)]
    for s in (-1, 1):
        for z in (-.24, .24): o += [rod(.062, 1.66, 14, 'iron', 0x8a8680, .004, 1, 4).at(s * .80, .24, z), lathe([(.062, 0), (.10, 0), (.10, .05), (.062, .06)], 12, 'iron', IRON).at(s * .80, .24, z), lathe([(.05, 0), (.085, 0), (.085, .05), (.05, .055)], 6, 'iron', IRON).at(s * .80, 1.84, z)]
        o.append(bolts([(s * x, y, 0) for x in (.55, .72, .9) for y in (1.97, 2.12)], .018, .014).at(z=.30))
    th = [(.075 + (.012 if i % 2 else 0), 1.16 + i * .024) for i in range(33)]; o += [lathe(th, 14, 'iron', 0x9a948a, 1, 20), lathe([(.10, 1.93), (.20, 1.93), (.20, 2.0), (.10, 2.02)], 6, 'iron', IRON)] # the screw
    o += [box(1.44, .10, .98, 'paint', 0x5f7a66, .012).at(y=1.16), box(1.36, .05, .92, 'planks', 0xa08c70, .004).at(y=1.085)] + [box(.07, .10, .94, 'iron', IRON, .008).at(x, 1.25, 0) for x in (-.5, .5, -.2, .2)]
    b = lump(1.28, .80, .90, 'jute', 0xf0e0c0, .10, 11, 12, .035, 6, 1.3).at(y=.67); b.P[:, 0] *= 1 + .05 * np.cos((b.P[:, 1] - .67) * 4); o.append(b.smooth())
    for x in (-.42, 0, .42): o.append(rope([(x, .27, .47), (x + .01, .5, .505), (x, .80, .50), (x, 1.06, .465)], .011, 6))
    # what went in with the jute: a sleeve, and the glove at the end of it
    o.append(tube(curve([(.20, .74, .40), (.23, .73, .52), (.26, .64, .60), (.27, .50, .615), (.275, .40, .60)], 12), [.065, .066, .060, .064, .056, .060, .054, .058, .052, .054, .050, .052], 10, 'cloth', 0x5c4a34, 5, True, .7)); o.append(tube([(.275, .41, .60), (.276, .36, .602), (.278, .325, .61)], [.030, .038, .034], 8, 'leather', 0x6a4c34, 5, True, .5)); o += [tube(curve([(.255 + i * .015, .335, .612), (.252 + i * .017, .29, .622 + .004 * i), (.255 + i * .016, .255 + .006 * abs(i - 1.5), .612)], 5), [.0095, .0095, .009, .0085, .006], 5, 'leather', 0x6a4c34, 5) for i in range(4)]
    o += [gear(.26, 30, .05, 'iron', IRON, .2, 5).at(rx=0, x=0, y=0).at(.86, 1.72, .46), gear(.09, 11, .05, 'iron', STEEL).at(.86, 1.38, .46), tube([(.86, 1.72, -.3), (.86, 1.72, .56)], .028, 10, 'iron', STEEL), tube([(.86, 1.38, .30), (.86, 1.38, .60)], .02, 8, 'iron', STEEL)]
    o += [sign('stencil', .34, .34, 0xc8b890).at(-.55, 2.06, .302)] if False else []
    return add(o)
def bale(w, h, d, seed): # tied jute, front to +z
    b = lump(w, h, d, 'jute', np.array([1, .95, .84]) * np.random.default_rng(seed).uniform(.62, .95), .12, 9, seed, .034, 5, 1.4); xs = [(-.3) * w, 0, .3 * w]; near = np.min([np.abs(b.P[:, 0] - x) for x in xs], 0); k = 1 - .05 * np.exp(-(near / .045) ** 2); b.P[:, 1:] *= k[:, None]; b = b.smooth(); o = [b]; e = .955
    for x in xs: a, t = d / 2 * e, h / 2 * e; o.append(rope([(x, -t, -a), (x, -t, a * .9), (x + .004, -t * .8, a * 1.01), (x, 0, a * 1.03), (x, t * .8, a * 1.01), (x, t, a * .9), (x, t * 1.02, 0), (x, t, -a * .9), (x, 0, -a), (x, -t, -a)], .010, 5, 'cord', 0xb0a080))
    return add(o).at(y=h / 2)
def bales(): return add([bale(1.0, .52, .92, 1).at(-.50, 0, .0, .02), bale(.98, .50, .90, 2).at(.50, 0, .02, -.03), bale(1.0, .5, .92, 3).at(-.36, .505, .0, .05), bale(.98, .48, .86, 4).at(.52, .49, -.02, -.06, .02, .0), bale(.96, .47, .84, 5).at(.05, 1.0, 0, .12)])
def boiler(): # 2.2 x 1.8 x 2.8, upright, fire door to +z
    R = .80; o = [lathe([(R + .02, .16), (R + .02, .34), (R, .36), (R, 1.02), (R + .014, 1.03), (R + .014, 1.10), (R, 1.11), (R, 1.72), (R + .014, 1.73), (R + .014, 1.80), (R, 1.81), (R, 2.22), (R * .97, 2.32), (R * .82, 2.46), (R * .5, 2.56), (.20, 2.60), (.20, 2.80)], 36, 'rust', 0xc8beb4, .8, 28)]
    for y in (1.065, 1.765, .30): o.append(add([lathe([(.015, 0), (.012, .008), (0, .011)], 5, 'iron', 0x8a7c70).at(rz=-H).at(R + (.034 if y > .5 else .02) - .006, y, 0).at(ry=i / 36 * TAU) for i in range(36)]))
    fz = R - .02; o += [slab(round_poly(.56, .50, .06), .06, 'cast', 0x5a534c, .01).at(0, .72, fz + .02)]
    d = add([slab(round_poly(.42, .36, .05), .035, 'iron', 0x5a534c, .008), bolts([(x, y, .018) for x in (-.17, .17) for y in (-.14, .14)], .014, .01), rod(.012, .05, 8, 'iron', STEEL).at(rx=H, x=.13, z=.015), box(.12, .02, .015, 'iron', STEEL).at(.16, 0, .065), box(.44, .035, .012, 'iron', IRON).at(-.02, .10, .022), box(.44, .035, .012, 'iron', IRON).at(-.02, -.10, .022)]).at(x=.21); o += [slab(round_poly(.40, .34, .05), .012, 'jute', 0x0c0908, .001).at(0, .72, fz + .055), d.at(-.21, .72, fz + .075, -.55), slab(round_poly(.42, .16, .02), .04, 'cast', 0x5a534c, .008).at(0, .32, fz + .04), *[box(.36, .010, .01, 'jute', 0x0c0908, .001).at(0, .28 + i * .025, fz + .062) for i in range(4)]]
    o.append(lump(.5, .05, .28, 'jute', 0x4a4440, .7, 9, 3, .1, 12, 2).at(.02, .17, fz + .16))
    g = add([lathe([(0, 0), (.13, 0), (.14, .012), (.14, .05), (.122, .056), (.12, .044)], 28, 'iron', BRASS, 1, 40).at(rx=H), face_disc('steam', .121).at(z=.046), rod(.02, .12, 8, 'iron', BRASS).at(y=-.26)]); o.append(g.at(.0, 1.52, R + .02)); o.append(g.at(k=.66).at(.33, 1.50, R - .06, .4))
    o += [tube([(-.34, 1.15, R - .04), (-.34, 1.62, R - .04)], .014, 8, 'iron', 0xa8b8b4), *[box(.06, .05, .08, 'iron', BRASS, .008).at(-.34, y, R - .06) for y in (1.15, 1.62)]]
    v = stock('valve', 1500); o += [v.at(k=.20).at(.90, 1.30, .0), pipe([(.70, 1.40, 0), (.82, 1.40, 0)], .035, flange=False), pipe([(1.0, 1.40, 0), (1.08, 1.40, 0), (1.08, 3.55, 0)], .035), lathe([(.20, 2.76), (.25, 2.77), (.25, 2.82), (.12, 2.83)], 20, 'iron', IRON), bolts([(math.cos(a) * .225, 2.82, math.sin(a) * .225) for a in np.arange(8) / 8 * TAU], .014, .012, axis=(0, 1, 0))]
    o += [wheel(.10, col=0x7a7468).at(rx=H, x=-.52, y=1.38, z=R - .10, ry=-.55), tube([(-.42, 1.38, R - .28), (-.52, 1.38, R - .10)], .014, 6, 'iron', STEEL)]
    return add(o)
def generator(): # 2.4 x 1.3 x 1.5 along x, front to +z: the old engine on a skid, a dead thing with its hood off
    e = stock('engine', 5000); s = 1.36; o = [e.at(ry=H, k=s).at(-.02, .10, 0)]
    for z in (-.42, .42): o.append(box(2.36, .10, .10, 'paint', 0x6a6a60, .008).at(0, .05, z))
    for x in (-1.0, 0, 1.0): o.append(box(.10, .07, .9, 'paint', 0x6a6a60, .008).at(x, .065, 0))
    o += [box(.40, .17, .20, 'paint', 0x5a6a78, .008).at(.92, .185, .40, .25), box(.42, .02, .21, 'paint', 0x5a6a78, .006).at(.92, .28, .40, .25), tube(curve([(.82, .29, .43), (.86, .34, .42), (.98, .34, .39), (1.02, .29, .38)], 8), .008, 5), rope(curve([(-.9, .30, .40), (-1.05, .14, .52), (-.7, .115, .56), (-.3, .115, .50), (.2, .115, .56)], 18), .014, 6, 'leather', 0x2a2624), stock('can', 900).at(k=1.0).at(-.75, .10, .45, .7)]
    return add(o)
def motorbase(): # the drive for the rail, against a wall: back at z = 0. The big wheel turns at x = -.65, y = .98, the motor at x = .65, y = .42
    F, M_ = -.65, .65; o = [box(.74, .10, .33, 'rust', 0x9a9088, .01).at(M_, .05, .17), box(.9, .10, .30, 'rust', 0x9a9088, .01).at(F, .05, .16)]
    o += [lathe([(.05, 0), (.24, .0), (.29, .03), (.29, .08), (.27, .09), (.27, .14), (.29, .15), (.29, .19), (.24, .22), (.10, .225), (.09, .24), (0, .24)], 26, 'paint', 0x66806c, 1, 30).at(rx=H).at(M_, .42, 0), box(.62, .05, .20, 'iron', IRON, .006).at(M_, .125, .13), *[box(.05, .14, .18, 'iron', IRON, .006).at(M_ + s_ * .22, .19, .12) for s_ in (-1, 1)], *[box(.02, .02, .19, 'iron', IRON, .004).at(M_ + math.cos(a) * .285, .42 + math.sin(a) * .285, .11) for a in np.arange(12) / 12 * TAU], box(.16, .12, .12, 'iron', IRON, .01).at(M_, .75, .12), pipe([(M_, .80, .10), (M_, 3.6, .10)], .018, STEEL)]
    for s_ in (-1, 1): o.append(beam((F + s_ * .30, .10, .05), (F, .98, .05), .07, .05, 'paint', 0x66806c))
    return add([*o, box(.20, .13, .07, 'iron', IRON, .01).at(F, .98, .06), bolts([(F + s_ * .075, .98, .095) for s_ in (-1, 1)], .014, .012), belt((M_, .42), .10, (F, .98), .70, .085, .27, sag=.0, n=14), belt((F, .98), .13, (F, 3.12), .20, .07, .14, sag=0, n=10), pulley(.20, .08, 5, 'iron', IRON).at(F, 3.12, .14), box(.16, .30, .06, 'iron', IRON, .008).at(F, 3.28, .05), tube([(F, 3.12, .02), (F, 3.12, .24)], .025, 8, 'iron', STEEL)])
def flywheel(R=.70): # axis z
    rim = lathe([(R - .075, -.045), (R - .008, -.05), (R, -.044), (R, .044), (R - .008, .05), (R - .075, .045), (R - .085, 0), (R - .075, -.045)], 44, 'iron', 0x8a847c, 1, 30).at(rx=H); o = [rim, rod(.13, .13, 18, 'iron', IRON).at(rx=H, z=-.10), rod(.035, .26, 12, 'iron', STEEL).at(rx=H, z=-.20)]
    for i in range(6): a = i / 6 * TAU; o.append(tube(curve([(math.cos(a) * .09, math.sin(a) * .09, 0), (math.cos(a + .10) * R * .5, math.sin(a + .10) * R * .5, 0), (math.cos(a) * (R - .07), math.sin(a) * (R - .07), 0)], 6), [.046, .040, .034, .032, .034, .042], 8, 'paint', 0x66806c, 1, False, .6))
    o.append(slab([(math.cos(a) * r, math.sin(a) * r) for a, r in ((-.25, .56), (.25, .56), (.25, .42), (-.25, .42))], .05, 'iron', IRON)); return add(o)

# ---- things to use -------------------------------------------------------------------------------------------------------
def breaker(): # on a wall, back at z = 0, the lever turns at y = 0, z = .13. Shut when it is down: jaws below, fuses above
    o = [box(.94, 1.50, .05, 'planks', 0x8a7a68, .006).at(y=.10, z=.025), slab(round_poly(.80, 1.36, .02), .035, 'cast', 0x3c3a38, .006).at(y=.10, z=.066)]
    for s in (-1, 1): o += [box(.035, 1.42, .05, 'iron', IRON, .006).at(s * .42, .10, .07), bolts([(s * .42, y, .096) for y in (-.54, .10, .74)], .014, .01)]
    for y in (-.60, .80): o.append(box(.86, .035, .05, 'iron', IRON, .006).at(0, y, .07))
    for x in (-.20, 0, .20):
        for y, h in ((-.20, .10), (0, .06)): o += [box(.10, .09, .025, 'iron', COPPER, .004).at(x, y, .092), box(.008, h, .06, 'iron', COPPER, .002).at(x - .016, y, .125), box(.008, h, .06, 'iron', COPPER, .002).at(x + .016, y, .125)]
        o += [bolts([(x - .034, -.20, .104), (x + .034, -.20, .104)], .009, .01, 'iron', BRASS), rod(.020, .10, 10, 'leather', 0x8a7a60, .004, 4).at(x, .20, .10), box(.05, .03, .04, 'iron', COPPER, .004).at(x, .19, .10), box(.05, .03, .04, 'iron', COPPER, .004).at(x, .31, .10), tube(curve([(x, .05, .10), (x, .12, .125), (x, .18, .115)], 6), .009, 5, 'iron', COPPER), tube(curve([(x, -.25, .10), (x * .9, -.38, .12), (x * .6, -.60, .10)], 6), .012, 5, 'leather', 0x2a2422), tube(curve([(x, .33, .10), (x, .40, .115), (x * 1.1, .45, .075)], 5), .010, 5, 'leather', 0x2a2422)]
    o += [lathe([(0, 0), (.10, 0), (.105, .01), (.105, .04), (.09, .045), (.088, .034)], 24, 'iron', BRASS, 1, 40).at(rx=H, x=-.24, y=.60, z=.08), face_disc('volts', .089).at(-.24, .60, .116), sign('rail', .44, .22).at(.13, .635, .088), rod(.030, .02, 14, 'iron', BRASS).at(rx=H, x=.32, y=.05, z=.08)]
    for x in (-.3, -.15, 0, .15, .3): o.append(pipe([(x, .84, .05), (x, 2.25, .05)], .020 if x else .032, STEEL if x else IRON, 'iron', False))
    return add([*o, box(.86, .04, .03, 'iron', IRON).at(0, 1.25, .06), box(.86, .04, .03, 'iron', IRON).at(0, 1.85, .06), tube([(-.26, 0, .13), (.26, 0, .13)], .010, 8, 'iron', STEEL)])
def lever(): # turns round x at the origin, points along +z when level: blades, a cross bar, and one big red handle
    o = [box(.010, .032, .235, 'iron', COPPER, .003).at(x, 0, .105) for x in (-.20, 0, .20)] + [box(.50, .045, .035, 'wood', 0x3a2a20, .008).at(0, 0, .225), box(.47, .02, .012, 'iron', BRASS, .003).at(0, 0, .248)]
    for x in (-.14, .14): o.append(tube(curve([(x, 0, .22), (x * .8, 0, .29), (x * .35, 0, .345), (0, 0, .355)], 7), .014, 7, 'iron', STEEL))
    o.append(lathe([(0, 0), (.026, 0), (.030, .02), (.026, .045), (.030, .10), (.034, .16), (.030, .20), (.014, .215), (0, .216)], 14, 'paint', RED, 3, 50).at(rx=H, z=.345)); return add(o)
def button_box(): # back at z = 0, round the button at the origin
    return add([box(.17, .27, .085, 'paint', 0xe0a828, .014, 1.6).at(0, .02, .043), box(.185, .012, .092, 'iron', IRON, .003).at(0, .158, .046), lathe([(.044, 0), (.044, .012), (.036, .016), (.034, .010)], 20, 'iron', STEEL).at(rx=H, z=.085), bolts([(x, y, .085) for x in (-.066, .066) for y in (-.09, .13)], .008, .006), pipe([(0, .15, .06), (0, .24, .06)], .018, STEEL, 'iron', False), rod(.017, .014, 10, 'iron', BRASS).at(rx=H, y=.092, z=.085)])
def button(): return add([rod(.018, .03, 12, 'iron', STEEL).at(rx=H, z=-.005), lathe([(0, 0), (.030, 0), (.034, .006), (.032, .016), (.018, .022), (0, .024)], 22, 'paint', RED, 5, 50).at(rx=H, z=.022)])
def gearbox(): # the crank socket: the square shaft end is at the origin, back at z = -.15
    o = [slab(round_poly(.30, .34, .03), .02, 'rust', 0xa09890, .004).at(z=-.14), slab(round_poly(.22, .25, .04), .09, 'paint', 0x6a7a80, .012).at(z=-.09), lathe([(.02, 0), (.078, 0), (.078, .012), (.060, .018), (.040, .018), (.036, .008)], 24, 'iron', STEEL).at(rx=H, z=-.047), ring(.068, .0065, 28, 6, 'paint', RED).at(rx=H, z=-.034), box(.026, .026, .075, 'iron', BRASS, .003).at(z=-.012), bolts([(x, y, -.13) for x in (-.125, .125) for y in (-.145, .145)], .012, .010)]
    # up to the drum of the shutter: a chain in a guard
    o += [box(.075, 1.98, .045, 'paint', 0x6a7a80, .008).at(-.32, 1.11, -.12), box(.24, .07, .05, 'iron', IRON, .01).at(-.22, .12, -.12), lathe([(.02, 0), (.11, 0), (.12, .01), (.12, .05), (.02, .06)], 20, 'iron', IRON).at(rx=H, x=-.32, y=2.12, z=-.15), tube([(-.32, 2.12, -.10), (-.62, 2.20, -.10)], .02, 8, 'iron', STEEL)]
    return add(o)
def crank(): # the thing to look for. The hub is at the origin on a shaft along z, the arm goes up y, the grip sticks out to +z
    P = 'paint'; R = .30; o = [lathe([(.016, 0), (.044, 0), (.048, .005), (.048, .055), (.042, .06), (.016, .06)], 18, P, RED, 3).at(rx=H, z=-.03), lathe([(.016, 0), (.032, 0), (.032, .006)], 14, 'iron', STEEL).at(rx=H, z=.03), slab([(-.040, -.01), (.040, -.01), (.034, .12), (.028, R), (-.028, R), (-.034, .12)], .024, P, RED, .006, 2.6), rod(.040, .042, 16, P, RED, .006, 3).at(rx=H, y=R, z=-.021), rod(.012, .19, 10, 'iron', STEEL).at(rx=H, y=R, z=0), lathe([(.012, 0), (.023, .004), (.027, .04), (.024, .08), (.028, .125), (.022, .148), (0, .152)], 14, 'wood', 0xd0a878, 4, 50).at(rx=H, y=R, z=.03)]
    return add(o)
def crankboard(): # where the handle hangs: a dark board, its shape painted on in cream. Back at z = 0
    out = lambda e: [(-.075 - e, -.20 - e), (.075 + e, -.20 - e), (.080 + e, -.08), (.060 + e, .10), (.062 + e, .20 + e), (-.062 - e, .20 + e), (-.060 - e, .10), (-.080 - e, -.08)]
    o = [box(.50, .74, .028, 'planks', 0x5a5248, .006, 1.3).at(z=.014), box(.54, .04, .05, 'wood', 0x4a3a2c, .006).at(y=.37, z=.02), box(.54, .04, .05, 'wood', 0x4a3a2c, .006).at(y=-.37, z=.02)]
    o += [slab(out(.03), .003, 'canvas', 0xb8a884, .001).at(z=.0295), rod(.014, .075, 8, 'iron', IRON).at(rx=H, y=-.15, z=.02)] + [tube(curve([(x, .10, .02), (x, .10, .065), (x, .115, .075)], 5), .006, 6, 'iron', IRON) for x in (-.044, .044)]; return add(o)
# ---- his room ------------------------------------------------------------------------------------------------------------
def machine(work=True): # an old sewing machine, needle at x = -.13, z = 0, foot on y = 0. The hand wheel turns apart, at (.215, .17, 0)
    E = 0x2a2827; o = [box(.46, .035, .185, 'wood', 0x5a3c28, .006, 2).at(.02, .018), box(.43, .016, .16, 'enamel', 0xffffff, .006, 2).at(.02, .042)]
    arm = curve([(.15, .05, 0), (.15, .12, 0), (.146, .20, 0), (.10, .245, 0), (.02, .238, 0), (-.06, .240, 0), (-.115, .238, 0)], 18); o.append(tube(arm, [.046, .044, .041, .038, .036, .036, .037, .039, .038, .034, .030, .028, .027, .027, .028, .030, .032, .033], 12, 'enamel', 0xffffff, 2.4, True, .82))
    o += [box(.052, .125, .056, 'enamel', 0xffffff, .014, 3).at(-.13, .215), box(.030, .10, .004, 'iron', STEEL, .001).at(-.13, .215, .031), rod(.008, .055, 8, 'iron', STEEL).at(-.13, .105), rod(.0055, .05, 6, 'iron', STEEL).at(-.112, .065), slab([(-.012, 0), (.014, 0), (.014, .006), (-.012, .006)], .022, 'iron', STEEL, .001).at(-.13, .056), rod(.012, .02, 10, 'iron', BRASS).at(rx=H, x=-.10, y=.20, z=.024), rod(.03, .02, 14, 'iron', E).at(rz=H, x=.21, y=.17)]
    o += [tube(curve([(-.10, .245, .028), (0, .252, .030), (.10, .243, .028), (.132, .20, .032), (.13, .12, .034)], 14), .0022, 4, 'iron', BRASS), rod(.003, .09, 5, 'iron', STEEL).at(.06, .265), spool(.020, .05).at(.06, .275), tube([(.06, .30, .015), (-.03, .285, .02), (-.10, .27, .03), (-.13, .20, .036), (-.13, .075, .012)], .0012, 3, 'cloth', 0x0c0a0a, 1, False)]
    return add(o)
def handwheel(R=.075): return add([ring(R, .009, 24, 6, 'iron', 0x6a645e).at(rz=H), rod(.018, .03, 10, 'iron', BRASS).at(rz=H, x=.015)] + [tube([(0, 0, 0), (0, math.cos(a) * R, math.sin(a) * R)], .006, 5, 'iron', 0x4a4540, 1, False) for a in np.arange(5) / 5 * TAU])
def treadle(): # iron legs under the table, .74 high, the big wheel turns apart at (.20, .33, -.02)
    o = [];
    for s in (-1, 1):
        x = s * .27
        for z in (-1, 1): o += [tube(curve([(x, .74, z * .20), (x, .55, z * .13), (x, .36, z * .05), (x, .18, z * .14), (x, .03, z * .24)], 12), .013, 6, 'cast', 0x5c5650, 1), box(.03, .03, .07, 'iron', IRON).at(x, .015, z * .25)]
        o += [ring(.07, .008, 14, 5, 'cast', 0x5c5650).at(rz=H, x=x, y=.36), ring(.045, .007, 12, 5, 'cast', 0x5c5650).at(rz=H, x=x, y=.60), tube([(x, .04, -.2), (x, .04, .2)], .010, 6, 'cast', 0x5c5650), tube([(x, .70, -.2), (x, .70, .2)], .012, 6, 'cast', 0x5c5650)]
    return add([*o, tube([(-.27, .12, 0), (.27, .12, 0)], .010, 6, 'iron', IRON), tube([(-.27, .36, 0), (.27, .36, 0)], .010, 6, 'iron', IRON)])
def pedal(): return add([slab(round_poly(.36, .22, .02), .012, 'cast', 0x5c5650, .003, 1, [[(x + sx * .012, y + sy * .07) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for x in (-.12, -.06, 0, .06, .12) for y in (0,)]).at(rx=H)])
def table(w, d=.62): # .88 high at the top, back edge at z = -d / 2
    n = 3; o = [box(w, .035, d / n - .004, 'planks', 0xb09478, .005, 1.2).at(0, .8625, (i - 1) * d / n) for i in range(n)] + [box(w - .1, .07, .025, 'wood', 0x6a4e36, .004).at(0, .81, s * (d / 2 - .04)) for s in (-1, 1)]
    for x in (-w / 2 + .06, w / 2 - .06):
        for z in (-d / 2 + .06, d / 2 - .06): o.append(box(.07, .845, .07, 'wood', 0x6a4e36, .006).at(x, .4225, z))
    return add(o)
def lamp(): # hangs: the bulb is at the origin
    return add([lathe([(.165, -.03), (.160, -.025), (.075, .055), (.036, .075), (.032, .13), (0, .135)], 26, 'paint', 0x4a5a50, 1.5, 40), lathe([(.158, -.026), (.072, .050), (.0, .06)], 26, 'paint', 0xe8dcc0, 1.5, 40), rod(.016, .05, 10, 'iron', BRASS).at(y=.02)])
def spoolrack(w=2.2, rows=3): # black thread standing on ledges, back at z = 0
    o = [box(w, .022, .085, 'wood', 0x7a5c42, .003).at(0, j * .15, .043) for j in range(rows)] + [box(.04, rows * .15 + .02, .02, 'wood', 0x5a4230, .004).at(s * w * .5, (rows - 1) * .075, .02) for s in (-1, 1)] + [box(w, .02, .008, 'wood', 0x7a5c42, .002).at(0, j * .15 + .03, .082) for j in range(rows)]; r = np.random.default_rng(4); n = int(w / .098)
    for j in range(rows):
        for i in range(n):
            if r.random() < .84: R, h = .034 + .008 * r.random(), .10; c = 0x141111 if r.random() < .95 else 0x5a1410; x = (i - (n - 1) / 2) * .098; o.append(add([lathe([(R, 0), (R, .012), (R * .6, .014)], 7, 'wood', 0xa88a62, 4), lathe([(R * .8, .012), (R * .95, .03), (R * .95, h - .03), (R * .8, h - .012)], 7, 'cloth', c, 9), lathe([(R * .6, h - .014), (R, h - .012), (R, h), (0, h)], 7, 'wood', 0xa88a62, 4)]).at(x, j * .15 + .011, .042, r.uniform(0, 6)))
    return add(o)
def straw(w, d, h, n, seed=0): # a heap that thins out into loose stalks
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, 4); edge = lambda g: 1 + .16 * math.sin(2 * g + ph[0]) + .13 * math.sin(5 * g + ph[1]) + .10 * math.sin(9 * g + ph[2]) + .06 * math.sin(17 * g + ph[3]); hill = lambda k: h * max(0, 1 - k * k) ** 1.2; P = []; F = []; m = 22; o = []
    if h > .12:
        for i in range(6):
            for j in range(m + 1): g = j / m * TAU; k = i / 5; q = k * edge(g) * .42; P.append((math.cos(g) * q * w, hill(k) * (1 + .3 * math.sin(g * 3 + i)) + .002, math.sin(g) * q * d))
        for i in range(5):
            for j in range(m): a = i * (m + 1) + j; F += [(a, a + m + 2, a + 1), (a, a + m + 1, a + m + 2)]
        P = np.array(P); o.append(make(P, np.zeros_like(P), P[:, [0, 2]] * 2.2, F, 'jute', 0x8a7650).smooth())
    for _ in range(n):
        g, k = r.uniform(0, TAU), r.uniform(0, 1) ** .6 * 1.25; e = edge(g) * .42; x, z = math.cos(g) * k * e * w, math.sin(g) * k * e * d; a, l, y = r.uniform(0, TAU), r.uniform(.06, .20), hill(min(1, k)) + .004 + r.uniform(0, .01); u = r.uniform(0, .05) * (h > .04) + .4 * h * r.random(); q = np.array([-math.sin(a), 0, math.cos(a)]) * .0035; p0, p1 = np.array([x, y, z]), np.array([x + math.cos(a) * l, y + u, z + math.sin(a) * l]); md = (p0 + p1) / 2 + [0, .006, 0] + q * r.uniform(-5, 5)
        t = make([p0 - q, p0 + q, md - q, md + q, p1 - q, p1 + q], np.tile((0., 1, 0), (6, 1)), [(0, 0), (0, .03), (.3, 0), (.3, .03), (.6, 0), (.6, .03)], [(0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4)], 'wood', np.array([1, .86, .55]) * r.uniform(.55, 1.05)); o.append(face(t))
    return add(o)
def parcels(): # seven, oldest at the bottom, a cap on every one. 1.8 x 1.4 x 1.3, front to -z and -x
    o = []; F = math.pi # labels look to -z, where the player comes from
    L_ = [(-.55, 0, -.32, .62, .42, .56, .95, 0, 0x4a4438), (.12, 0, -.34, .56, .36, .52, .85, 0, 0x3c4438), (.66, 0, -.30, .44, .50, .54, .8, 2, 0x5a4a3a), (-.50, .42, -.30, .50, .34, .46, .7, 0, 0x34302c), (.10, .36, -.32, .50, .34, .44, .55, 1, 0x5a3a30), (.62, .50, -.30, .38, .30, .40, .35, 2, 0x4a5a5c), (-.18, .76, -.30, .46, .28, .38, .12, 0, 0x5c5444)]
    for i, (x, y, z, w, h, d, age, kind, col) in enumerate(L_):
        rot = F + (-.06, .05, .09, .08, -.10, .16, .05)[i]; o.append(parcel(w, h, d, 40 + i, age, True, i == 6).at(x, y, z, rot))
        cx, cy, cz = {0: (-.72, .42, -.45), 1: (.30, .36, -.50), 2: (.66, .50, -.48), 3: (-.56, .76, -.34), 4: (.22, .70, -.36), 5: (.62, .80, -.32), 6: (-.18, 1.04, -.32)}[i]; o.append(cap(col, kind).at(cx, cy, cz, F + (.5, -.4, .3, .7, -.35, -.2, .1)[i], 0, 0))
    o += [folded(.60, .50, 6, 91).at(-.52, 0, .34, .1), folded(.56, .5, 5, 92).at(.12, 0, .36, -.1), folded(.5, .5, 8, 93).at(.62, 0, .34, .05), folded(.5, .44, 4, 94).at(-.45, .26, .36, -.2)]
    return add(o)
def shelf(w=2.2, h=2.1, d=.31, seed=0): # wall shelves with piles of sacks and rolls, back at z = 0
    o = []; r = np.random.default_rng(seed)
    for s in (-1, 0, 1):
        for z in (.03, d - .03): o.append(box(.05, h, .05, 'wood', 0x6a5440, .005).at(s * (w / 2 - .03), h / 2, z))
    ys = [.12, .72, 1.30, 1.88]
    for y in ys: o.append(box(w, .03, d, 'planks', 0x9a866c, .004).at(0, y, d / 2))
    for y in ys:
        x = -w / 2 + .1
        while x < w / 2 - .4:
            k = r.random(); wd = r.uniform(.40, .52)
            if abs(x) < wd and x < 0 < x + wd: x = .04
            if k < .72: o.append(folded(wd, d * .88, int(r.integers(3, 7)), seed * 50 + int(x * 40 + 99) + int(y * 9), 'burlap', .062).at(x + wd / 2, y + .012, d / 2 + .02))
            elif k < .92:
                for i in range(3): R = .07; o.append(add([rod(R, .26, 12, 'burlap', np.ones(3) * r.uniform(.6, .9), .01, 2)]).at(rx=H, x=x + .08 + i * .145, y=y + .015 + R, z=.02))
            x += wd + r.uniform(.03, .12)
    return add(o)
def roll(R, h, seed=0): # burlap on a tube, standing
    return add([lathe([(0, 0), (R, 0), (R * 1.02, h * .3), (R, h * .7), (R * .99, h), (R * .8, h + .004), (R * .78, h - .006), (R * .6, h - .006), (R * .58, h + .004), (.03, h + .002), (.03, h + .06), (0, h + .06)], 18, 'burlap', np.ones(3) * np.random.default_rng(seed).uniform(.55, .9), 2, 30), grid(lambda u, v: np.array([math.cos(u * .5) * (R + .012 * u) * 1.01, v * h * .97 + .01, math.sin(u * .5) * (R + .02 * u) * 1.01]), 4, 6, 'burlap', 0xb0a898, 2, (.1, h))])
def pallet(): return add([box(1.1, .022, .09, 'planks', 0x9a8a74, .004).at(0, -.45 + i * .15, .11) .at(0) for i in range(7)] + [box(.09, .95, .08, 'wood', 0x7a6650, .005).at(x, 0, .055) for x in (-.5, 0, .5)] + [box(1.1, .09, .02, 'planks', 0x8a7a64, .004).at(0, y, .01) for y in (-.42, 0, .42)])
def ladder(h=3.6, w=.42): return add([box(.045, h, .075, 'wood', 0x8a7258, .006).at(s * w / 2, h / 2) for s in (-1, 1)] + [tube([(-w / 2, .3 + i * .29, 0), (w / 2, .3 + i * .29, 0)], .016, 7, 'wood', 0x9a8264) for i in range(int((h - .3) / .29))])
def hoist(top, drop): # block, chain and hook under the roof. Origin at the hook's height
    ch = []; n = int((top - drop) / .055)
    lk = tube([(math.cos(a) * .016, math.sin(a) * .030, 0) for a in np.linspace(0, TAU, 7)], .0058, 3, 'iron', 0x6a625a, 1, False)
    for i in range(n): ch.append(lk.at(0, .30 + i * .046, 0, (i % 2) * H + .3))
    hk = tube(curve([(0, .30, 0), (0, .20, 0), (.004, .13, 0), (.07, .06, 0), (.055, -.03, 0), (-.01, -.06, 0), (-.07, -.02, 0), (-.085, .045, 0)], 20), [.016] * 4 + [.02, .024, .028, .030, .031, .031, .030, .029, .027, .024, .021, .018, .015, .012, .009, .005], 8, 'iron', 0x7a6c60, 2)
    return add([hk, box(.10, .10, .07, 'paint', 0xb08a30, .012).at(y=.27), *ch, box(.20, .26, .16, 'paint', 0xb08a30, .02).at(y=.30 + n * .046 + .1)])
