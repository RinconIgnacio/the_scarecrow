# The front of the house and its porch: clapboards, door, windows, posts, swing, chime
from shop2 import *
PAINT, TRIM, SKY_, GREY = np.array([.64, .625, .575]), np.array([.62, .605, .555]), np.array([.40, .47, .45]), np.array([.155, .165, .155]) # white that has been white for twenty years; the ceiling of a porch is pale blue; floor paint
OUTER, INNER, DOOR, WIN, PANE = 0., -.16, (-.48, .48, 0, 2.06), (-3.30, -1.40, .85, 2.15), (2.2, 3.0, 1.0, 2.0); X0, X1, POSTS = -7.4, 4.0, (-7.2, -4.2, -1.5, 1.5, 3.8)
def weather(s, base, low=.30, seed=None): # paint goes first near the ground, and here and there. From far away the house has to be calm and pale
    P = s.P; w = base * .55 + .06 * wob(P, .8, 1., 7) + .05 * wob(P, 4, 1., 8) + low * np.exp(-np.maximum(P[:, 1], 0) / .22); s.C = s.C * (1 + .05 * wob(P, .7, 1., 9))[:, None]; return worn(s, w)
def clap(x0, x1, y, high, base, n=.5, ends=(0, 0)): # one board of the front. Its lower edge stands away from the wall. Most of them have kept their paint, one in twenty has lost it. ends: where something stands against it, and shades it
    l = x1 - x0; m = max(1, int(round(l / n))); e = min(.06 / l, .3); cut = {0, 1, *(k / m for k in range(1, m)), *((e,) if ends[0] else ()), *((1 - e,) if ends[1] else ())}
    s = sweep([(0, 0), (.0165, 0), (.0188, .0028), (.0068, high + .008)], (x0, y, OUTER + R.normal(0, .0007)), (x1, y + R.normal(0, .0016), OUTER + R.normal(0, .0007)), (0, 1, 0), 'white', PAINT * R.uniform(.93, 1.05), sorted(cut), 1, (0, 0), (0, 0), False)
    h = (s.P[:, 1] - y) / high; k = R.uniform(); s = weather(s, base + (0 if k < .72 else R.uniform(.10, .28) if k < .95 else R.uniform(.40, .60)) + .14 * (h < .15), .22); t = (s.P[:, 0] - x0) / l; under = s.P[:, 1] < 2.6
    s.ao = np.where(s.N[:, 1] < -.5, .35, np.where(h > .5, .74, 1.)) * (1 - .48 * ends[0] * (t < 1e-4)) * (1 - .48 * ends[1] * (t > 1 - 1e-4)) * np.where(under, (1 - .45 * np.exp(-(2.5 - s.P[:, 1]) / .22)) * (1 - .35 * np.exp(-s.P[:, 1] / .12)), 1.); return s # by hand: long boards have too few points for what the rays find
def front():
    o = []; y = .09; holes = [(-.572, .572, 0, 2.160), (-3.386, -1.314, .81, 2.262), (2.114, 3.086, .93, 2.06)]; e = .1035
    while y < 2.50: # under the porch
        cut = sorted(h[:2] for h in holes if y + e > h[2] + .008 and y < h[3] - .008); a = X0 + .10
        for h in [*cut, (X1 - .10, 0)]:
            b = h[0]
            first = True
            while b - a > .02: c = b if b - a < 3.3 else a + R.uniform(1.5, 3.0); o.append(clap(a, c - (.0016 if c < b else 0), y, e, .13, ends=(first, c == b))); a = c; first = False
            a = h[1]
        y += e
    o += [weather(sweep(rect(.028, .10, .004), (X0, .045, .012), (X1, .045, .012), (0, 1, 0), 'white', TRIM, 16), .42, .3)]
    # above it: the gable of the house, and the low wing beside it
    top = lambda y: (-4.4, 4.0) if y < 4.7 else (-.2 - 4.2 * (8.9 - y) / 4.2, -.2 + 4.2 * (8.9 - y) / 4.2); y = 2.9; e = .128; up = [(-2.31, -1.19, 4.18, 5.84), (.79, 1.91, 4.18, 5.84), (-.58, .18, 6.75, 7.77)]
    while y < 8.7:
        a, z = top(y + e * .6); a += .10 if y < 4.7 else 0; z -= .10 if y < 4.7 else 0
        for h in [*sorted(h[:2] for h in up if y + e > h[2] + .01 and y < h[3] - .01), (z, 0)]:
            if h[0] - a > .02: o.append(clap(a, h[0], y, e, .16, 1.9))
            a = h[1]
        if y < 3.72: o.append(clap(X0 + .10, -4.4, y, e, .16, 1.9))
        y += e
    for x, h in ((X0 + .05, 3.86), (-4.35, 4.72), (X1 - .05, 4.72)): o.append(weather(sweep(rect(.10, .034, .004), (x, .02 if x != -4.35 else 2.9, .014), (x, h, .014), (0, 0, 1), 'white', TRIM, 7), .34)) # corner boards
    for s in (-1, 1): # the edge of the roof: a board, what is under it, and the shingles on top
        a, b = np.array([-.2 + s * .02, 8.98, 0]), np.array([-.2 + s * 4.62, 4.37, 0]); d = (b - a) / np.linalg.norm(b - a); nn = np.array([-d[1] * s, d[0] * s, 0]) * 1.; nn = nn if nn[1] > 0 else -nn
        o += [weather(sweep(rect(.19, .030, .004), a + [0, 0, .30] - nn * .02, b + [0, 0, .30] - nn * .02, (0, 0, 1), 'white', TRIM, 6), .34, 0), dim(sweep(rect(.42, .050, .006), a + [0, 0, .12] + nn * .105, b + [0, 0, .12] + nn * .105, nn, 'roof', lin(0x4a4a4c), 8), 1), weather(sweep(rect(.31, .016, .002), a + [0, 0, .15] - nn * .10, b + [0, 0, .15] - nn * .10, nn, 'white', TRIM * .8, 5), .3, 0)]
    f = grid(lambda u, v: np.array([-7.78 + 3.40 * u, 3.74 + 2.5 * v + .015 * math.sin(u * 5), .36 - 4.1 * v]), 7, 9, 'roof', 0xffffff, 1., (3.4, 4.8)); f.C[:] = lin(0x4a4a4c); f = f if f.N[:, 1].mean() > 0 else Soup(f.P, -f.N, f.U, f.C, f.K, f.F[:, ::-1]); o += [f, weather(sweep(rect(.028, .15, .004), (-7.78, 3.68, .35), (-4.40, 3.68, .35), (0, 1, 0), 'white', TRIM, 4), .36, 0), weather(sweep(rect(.36, .016, .002), (-7.78, 3.62, .17), (-4.40, 3.62, .17), (0, 1, 0), 'white', TRIM * .8, 4), .3, 0)]
    c = lin(0x5a3a2c); o += [grain(box(.62, 1.5, .62, 'plaster', 0xffffff, .02).at(1.75, 8.35, -3.0)), box(.74, .12, .74, 'plaster', 0xffffff, .02).at(1.75, 9.12, -3.0)]; o[-1].C[:] = c; o[-2].C[:] = c
    for h, bars in ((up[0], 1), (up[1], 1)): o.append(small_window((h[0] + .105, h[1] - .105, h[2] + .10, h[3] - .085), 2, 4, 2))
    a, b, c_, d = -.50, .10, 6.84, 7.70; o.append(casing((a, b, c_, d), .10, .30, n=1)) # a louvre under the ridge
    for y in np.arange(c_ + .05, d, .095): o.append(weather(sweep(rect(.085, .012, .002), (a, y, -.02), (b, y, -.02), (0, 1, .85), 'white', TRIM * .8, 1), .35, 0))
    o.append(dark((a + b) / 2, (c_ + d) / 2, -.075, b - a, d - c_)); bo = [q for q in o if hasattr(q, 'ao')]; return add(bo), np.concatenate([q.ao for q in bo]), add([q for q in o if not hasattr(q, 'ao')])
def dark(x, y, z, w, h): s = grid(lambda u, v: np.array([x + (u - .5) * w, y + (.5 - v) * h, z]), 1, 1, 'gloss'); s.C[:] = .006; s.N[:] = (0, 0, 1); return face(s)
CASE = [(0, -.004), (0, .024), (.004, .028), (.074, .028), (.079, .036), (.094, .036), (.098, .031), (.098, -.004)] # the board round an opening: from its edge outwards, and towards you
def casing(h, wide=.098, base=.26, sill=True, z=0., to=1, lay='white', col=TRIM, head=.13, n=5, over=.012): # h: x0, x1, y0, y1. to: the side it looks to. over: how far its head goes past the sides
    x0, x1, y0, y1 = h; k = wide / .098; prof = [(a * k, b) for a, b in CASE]; o = []; foot = y0 if sill else .0; up = (0, 0, to); fin = (lambda s: weather(s, base)) if lay == 'white' else grain
    for x, s in ((x0, -1), (x1, 1)): d = 1 if s * to > 0 else -1; p, q = (x, foot, z), (x, y1 + .002, z); p, q = (p, q) if d > 0 else (q, p); o.append(fin(rough(sweep(prof, p, q, up, lay, col * R.uniform(.95, 1.05), n), .0007, 3)))
    H_ = [(0, -.004), (0, .026), (.004, .030), (head - .022, .030), (head - .018, .052), (head - .010, .058), (head, .058), (head + .006, -.004)]; p, q = ((x0 - wide - over, y1, z), (x1 + wide + over, y1, z)); p, q = (p, q) if to < 0 else (q, p); o.append(fin(rough(sweep(H_, p, q, up, lay, col, n), .0007, 3)))
    if sill: o.append(fin(sweep([(-.10, -.030), (.050, -.034), (.056, -.028), (.056, -.010), (.050, -.003), (-.10, .006)] if to > 0 else [(.10, -.030), (-.055, -.030), (-.061, -.024), (-.061, -.006), (-.055, .0), (.10, .0)], (x0 - wide - .02, y0, z), (x1 + wide + .02, y0, z), (0, 1, 0), lay, col, n))); o.append(fin(sweep(rect(.030, .075, .003), (x0 - wide, y0 - .070, z + to * .013), (x1 + wide, y0 - .070, z + to * .013), (0, 1, 0), lay, col, n))) # the board under it stands out as far as the casing
    return add(o)
def lined(h, z0, z1, lay='white', col=TRIM, base=.22, floor=False, t=.0): # the inside of an opening, four boards
    x0, x1, y0, y1 = h; o = []; n = 3
    for p, q, up in (((x0, y0, 0), (x0, y1, 0), (1, 0, 0)), ((x1, y0, 0), (x1, y1, 0), (-1, 0, 0)), ((x0, y1, 0), (x1, y1, 0), (0, -1, 0))) + ((((x0, y0, 0), (x1, y0, 0), (0, 1, 0)),) if floor else ()): c = (z0 + z1) / 2; w = z1 - z0; s = sweep([(-w / 2, 0), (w / 2, 0)], (p[0], p[1], c), (q[0], q[1], c), up, lay, col, n, 1, (0, 0), (0, 0), False); s = s if (s.N @ np.array(up, float)).mean() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); o.append(weather(s, base) if lay == 'white' else grain(s))
    return add(o)
def small_window(h, nx, ny, n=5): # a window nobody looks through: sashes, bars, black behind
    x0, x1, y0, y1 = h; o = [casing(h, .098, .26, n=n), lined(h, -.10, .0, floor=True)]; z = -.045
    for x in np.linspace(x0, x1, nx + 1): e = .020 if x in (x0, x1) else 0; o.append(weather(sweep(rect(.040 if e else .022, .032, .003), (x + (e if x == x0 else -e), y0, z), (x + (e if x == x0 else -e), y1, z), (0, 0, 1), 'white', TRIM * .92, 1), .34, 0))
    for i, y in enumerate(np.linspace(y0, y1, ny + 1)): e = .022 if i in (0, ny) else 0; o.append(weather(sweep(rect(.044 if e or i == ny // 2 else .022, .034, .003), (x0, y + (e if i == 0 else -e), z), (x1, y + (e if i == 0 else -e), z), (0, 0, 1), 'white', TRIM * .92, 1), .34, 0))
    for s, x in ((-1, x0), (1, x1)): # what is left of curtains in there
        q = grid(lambda u, v: np.array([x - s * (.02 + (.15 + .07 * v - .05 * math.sin(v * 5 + x)) * u), y1 - v * ((y1 - y0) * .97 - .03 * math.sin(u * 9 + x)), -.085 + .010 * math.sin(u * 16.5 + v * 2)]), 8, 3, 'cloth'); q.C[:] = np.outer(.18 + .82 * np.clip((q.P[:, 2] + .095) / .020, 0, 1) ** 1.6, (.105, .098, .080)); q = q if q.N[:, 2].mean() > 0 else Soup(q.P, -q.N, q.U, q.C, q.K, q.F[:, ::-1]); o.append(q)
    o.append(dark((x0 + x1) / 2, (y0 + y1) / 2, -.099, x1 - x0, y1 - y0)); return add(o)

def porch():
    o = []; track = lambda P: .20 + .55 * np.exp(-((P[:, 0] + .02) / .52) ** 2) + .30 * np.exp(-((P[:, 2] - 1.55) / .35) ** 2 - ((P[:, 0] - 2.7) / 1.1) ** 2) + .18 * np.exp(-((P[:, 2] - 2.4) / .30) ** 2) + .14 * wob(P, 1.6, 1., 21) + .12 * wob(P, 6, 1., 22)
    x = X0
    while x < X1 - .01: # floorboards, across. Nobody has cut them to one length
        w = .0925; s = sweep([(w / 2 - .002, -.0035), (w / 2 - .0055, 0), (-w / 2 + .0055, 0), (-w / 2 + .002, -.0035)], (x + w / 2, -abs(R.normal(0, .0011)), -.005), (x + w / 2, -abs(R.normal(0, .0013)), 2.408 + R.normal(0, .005)), (0, 1, 0), 'white', GREY * R.uniform(.82, 1.12), [0, .07, .30, .52, .74, 1], 1, (0, 0), (0, 0), False); o.append(worn(s, track(s.P) + R.normal(0, .07))); x += w
    u = grid(lambda u, v: np.array([X0 + (X1 - X0) * u, -.024, 2.38 * v]), 1, 1, 'gloss'); u.N[:] = (0, 1, 0); u.C[:] = .004; o.append(face(u))
    for z in np.arange(.02, 2.24, .101): s = sweep([(.048, .002), (.044, -.002), (-.044, -.002), (-.048, .002)], (X0, 2.502, z + .05), (X1, 2.502, z + .05), (0, 1, 0), 'white', SKY_ * R.uniform(.92, 1.06), 8, 1, (0, 0), (0, 0), False); o.append(worn(s, .26 + .22 * wob(s.P, 1.2, 1., 31) + .14 * wob(s.P, 5, 1., 32)))
    c = grid(lambda u, v: np.array([X0 + (X1 - X0) * u, 2.512, 2.3 * v]), 1, 1, 'gloss'); c.N[:] = (0, -1, 0); c.C[:] = .01; o.append(face(c))
    o.extend((weather(sweep(rect(.125, .215, .006), (X0 - .02, 2.392, 2.3), (X1 + .02, 2.392, 2.3), (0, 1, 0), 'white', TRIM, 16), .26, 0), weather(sweep(rect(.02, .16, .003), (X0 - .02, 2.565, 2.335), (X1 + .02, 2.565, 2.335), (0, 1, 0), 'white', TRIM * .92, 14), .22, 0))); [o.append(weather(sweep(rect(.10, .19, .006), (x, 2.40, .0), (x, 2.40, 2.24), (0, 1, 0), 'white', TRIM, 4), .28, 0)) for x in (X0 + .04, X1 - .04)]
    f = grid(lambda u, v: np.array([X0 - .28 + (X1 - X0 + .56) * u, 2.80 + .52 * v, 2.76 - 2.78 * v]), 16, 4, 'roof', 0xffffff, 1., (12, 2.8)); f.C[:] = lin(0x47474a); o.append(f if f.N[:, 1].mean() > 0 else Soup(f.P, -f.N, f.U, f.C, f.K, f.F[:, ::-1])); o += [weather(sweep(rect(.026, .165, .004), (X0 - .28, 2.712, 2.745), (X1 + .28, 2.712, 2.745), (0, 1, 0), 'white', TRIM, 14), .28, 0), weather(sweep(rect(.44, .014, .002), (X0 - .28, 2.636, 2.54), (X1 + .28, 2.636, 2.54), (0, 1, 0), 'white', TRIM * .85, 14), .30, 0)]
    for x in (X0 - .02, X1 + .02): q = make2([(x, 2.48, 0), (x, 2.48, 2.7), (x, 2.80, 2.7), (x, 3.30, 0)], [(np.sign(x), 0, 0)] * 4, [(0, 0), (2.7, 0), (2.7, .4), (0, .9)], [(0, 1, 2), (0, 2, 3)], 'white', TRIM); o.append(weather(face(q), .34, 0))
    for i, x in enumerate(POSTS): # square, with a foot, a neck and two brackets
        s = sweep(rect(.118, .118, .012), (x, 0, 2.3), (x + R.normal(0, .004), 2.30, 2.3 + R.normal(0, .003)), (0, 0, 1), 'white', TRIM * R.uniform(.95, 1.05), [0, .1, .3, .5, .75, 1]); near = np.exp(-((s.P[:, 1] - 1.05) / .30) ** 2) * (abs(x) < 2); o.append(weather(s, .26 + .28 * near + .05 * i % .1, .5))
        for y, h, w in ((.10, .20, .150), (.212, .026, .166), (1.93, .022, .146), (2.225, .125, .150), (2.150, .022, .164)): o.append(weather(box(w, h, w, 'white', 0xffffff, .006).tint(TRIM).at(x, y, 2.3), .30, .45))
        for sd in (-1, 1):
            if (i == 0 and sd < 0) or (i == 4 and sd > 0) or (i == 2 and sd > 0 and False): continue
            t = np.linspace(0, 1, 9); poly = [(.055, 2.284), (.055, 1.90), (.075, 1.90)] + [(.080 + .285 * k ** 2.1, 1.915 + .335 * k ** .62 - .016 * math.sin(k * TAU)) for k in t] + [(.372, 2.262), (.372, 2.284)]; b = slab([(a * sd, b_) for a, b_ in poly], .032, 'white', 0xffffff, .004).tint(TRIM).at(x, 0, 2.3); o.append(weather(b, .30, 0))
    def rail(p, q, gone=()): # p, q: its ends on the ground
        p, q = np.array([p[0], 0, p[1]]), np.array([q[0], 0, q[1]]); l = np.linalg.norm(q - p); d = (q - p) / l; o.append(weather(sweep([(-.036, -.022), (.036, -.022), (.040, -.014), (.040, .004), (.030, .016), (.012, .022), (-.012, .022), (-.030, .016), (-.040, .004), (-.040, -.014)], p + [0, .862, 0], q + [0, .862 + R.normal(0, .004), 0], (0, 1, 0), 'white', TRIM, 7), .44, 0)); o.append(weather(sweep(rect(.050, .058, .005), p + [0, .125, 0], q + [0, .125, 0], (0, 1, 0), 'white', TRIM, 7), .46, .3)); n = int(round(l / .122))
        for i in range(n):
            c = p + d * (i + .5) * l / n
            if i in gone: continue
            lean = d * R.normal(0, .004); top = .845 if (i + 3) not in gone else .47; o.append(weather(sweep(rect(.031, .031, .004), c + [0, .150, 0], c + lean + [0, top, 0], d, 'white', TRIM * R.uniform(.92, 1.06), 1, 1, (0, 1 if top < .8 else 0)), .36 + R.normal(0, .08), .25))
    rail((-7.14, 2.3), (-4.26, 2.3), (7, 8)); rail((-4.14, 2.3), (-1.56, 2.3), (15,)); rail((1.56, 2.3), (3.74, 2.3), ()); rail((-7.2, .02), (-7.2, 2.24)); rail((3.8, .02), (3.8, 2.24), (5,))
    # round the door and the two windows
    o += [casing(DOOR, .105, .24, False), lined(DOOR, INNER + .045, .0, base=.20), casing(WIN, .098, .24), lined(WIN, INNER + .02, 0, floor=True, base=.26), small_window(PANE, 2, 2)]; [o.append(weather(box(.118, .19, .040, 'white', 0xffffff, .004).tint(TRIM).at(s * .534, .095, .016), .46, .3)) for s in (-1, 1)] # plinths
    s = sweep([(-.105, 0), (.060, 0), (.066, .004), (.062, .013), (-.10, .017), (-.105, .013)], (-.478, 0, 0), (.478, 0, 0), (0, 1, 0), 'wood', (.105, .085, .062), 8); o.append(grain(rough(s, .0014, 9))) # the sill, trodden hollow
    for x, y0, y1, a in ((-.48, .017, 2.06, 0), (.48, .017, 2.06, 0)): o.append(weather(sweep(rect(.012, .024, .002), (x + (-.006 if x > 0 else .006), y0, -.101), (x + (-.006 if x > 0 else .006), y1, -.101), (0, 0, 1), 'white', TRIM, 3), .3, .3))
    o.append(weather(sweep(rect(.012, .024, .002), (-.48, 2.054, -.101), (.48, 2.054, -.101), (0, 0, 1), 'white', TRIM, 3), .2, 0))
    # a mat of coir, trodden through in the middle
    m = grid(lambda u, v: np.array([(u - .5) * .78 + .004 * math.sin(v * 9), .017 - .0045 * math.exp(-((u - .5) / .26) ** 2 - ((1 - v) / .68) ** 2) + .003 * R.uniform() * (v < 1) + .06 * max(0, abs(u - .5) * 2 - .86) * (v < .3), (1 - v) * (.235 + .004 * math.sin(u * 27))]), 16, 5, 'print', 0xffffff); m = m if m.N[:, 1].mean() > 0 else Soup(m.P, -m.N, m.U, m.C, m.K, m.F[:, ::-1]); m = worn(printed(m, 'coir', m.P[:, 0] / .78 + .5, 1 - m.P[:, 2] / .235), .4); o.append(add([m, m.at(ry=PI), sweep(rect(.772, .012, .004), (0, .0060, -.230), (0, .0060, .230), (0, 1, 0), 'cloth', (.07, .046, .026), 1)]).at(.02, .001, .66, ry=.055))
    ch = chair(); ch = ch.at(0, 0, 0, rz=-1.60, rx=.10); lo = ch.P[:, 1].min(); o.append(ch.at(-5.42, -lo - .002, 1.02, ry=.75)); o.append(leaves())
    return add(o)
def leg(p, q, r0, r1, col, lay='white', w=.45): # a turned stick
    p, q = np.array(p, float), np.array(q, float); v = q - p; l = np.linalg.norm(v); y = v / l; x = np.cross(y, (0, 0, 1) if abs(y[2]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, np.cross(x, y), p; prof = [(r0 * .7, 0), (r0, l * .03), (r0 * .95, l * .16), (r1 * 1.12, l * .30), (r1 * 1.25, l * .34), (r1, l * .38), (r1 * 1.05, l * .62), (r1 * 1.3, l * .68), (r1 * .95, l * .74), (r0 * .8, l)]; s = lathe(prof[1:] if r0 < .0095 else prof, 6, lay, 0xffffff, 3, 50); s.C[:] = col; return worn(s.m(M), w + .2 * wob(s.P, 9, 1., int(p[0] * 99) % 50)) if lay == 'white' else s.m(M)
def chair(): # of the kitchen, painted green once
    c = np.array([.105, .150, .115]); seat = slab([(-.19, -.20), (.19, -.20), (.215, .10), (.20, .20), (-.20, .20), (-.215, .10)], .030, 'white', 0xffffff, .008).at(rx=-H, y=.445); seat.C[:] = c; o = [worn(seat, .52 + .2 * wob(seat.P, 8, 1., 3))]
    for x, z in ((-1, 1), (1, 1), (-1, -1), (1, -1)): o.append(leg((x * .205, 0, z * .205), (x * .150, .435, z * .150), .011, .017, c))
    for a, b in (((-.185, .17, .185), (-.185, .17, -.185)), ((.185, .20, .185), (.185, .20, -.185)), ((-.185, .185, 0), (.185, .19, 0))): o.append(leg(a, b, .008, .010, c))
    for i, x in enumerate(np.linspace(-.165, .165, 6)): o.append(leg((x, .455, -.175), (x * 1.16, .86, -.255 - .02 * (1 - (x / .165) ** 2)), .009, .0075 if 0 < i < 5 else .012, c)) if i != 3 else None
    s = sweep([(-.010, -.034), (.010, -.034), (.013, 0), (.009, .036), (-.009, .036), (-.013, 0)], (-.235, .875, 0), (.235, .875, 0), (0, 1, 0), 'white', c, 8); s = warp(s, lambda P: P + np.stack([P[:, 0] * 0, .02 * (1 - (P[:, 0] / .235) ** 2) * (P[:, 1] > .88), -.255 - .032 * (1 - (P[:, 0] / .235) ** 2)], 1)); o.append(worn(s, .5)); return add(o)
def leaves():
    o = []; q = np.random.default_rng(7)
    def heap(n, f):
        for i in range(n):
            x, z, y = f(); l, w = q.uniform(.045, .085), q.uniform(.026, .042); fold, curl = q.uniform(.15, .7), q.uniform(-.5, 1.1); pts = [(0, 0), (-.55, .30), (-.95, .52), (-.5, .82), (0, 1), (.5, .82), (.95, .52), (.55, .30), (0, .52)]; P = np.array([(a * w * math.cos(fold), abs(a) * w * math.sin(fold) + curl * l * (b - .5) ** 2, (b - .5) * l) for a, b in pts]); F = [(0, 8, 1), (1, 8, 2), (2, 8, 3), (3, 8, 4), (4, 8, 5), (5, 8, 6), (6, 8, 7), (7, 8, 0)]; s = make2(P, np.zeros((9, 3)), np.zeros((9, 2)), F, 'print', ONE * q.uniform(.7, 1.3)); s = printed(s, ('leaf', 'leaf2')[i % 2], np.array([.5 + a * .5 for a, b in pts]), np.array([1 - b for a, b in pts])).smooth(); s = s if s.N[8, 1] > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); s = s.at(x, 0, z, ry=q.uniform(0, 6), rx=q.normal(0, .3), rz=q.normal(0, .35)); s.P[:, 1] += y - s.P[:, 1].min() + .001; o.append(s)
    heap(52, lambda: (lambda a, b: (-7.12 + a, .04 + b, max(0, .05 - .10 * (a + b)) * q.uniform(0, 1)))(q.exponential(.30), q.exponential(.17))); heap(12, lambda: (q.uniform(-6.6, -3.6), .04 + q.exponential(.06), 0)); heap(9, lambda: (q.uniform(-1.2, 1.4), .05 + q.exponential(.10), 0)); heap(12, lambda: (3.70 - q.exponential(.22), .05 + q.exponential(.14), .006)); heap(10, lambda: (q.uniform(-7, 3.6), q.uniform(.3, 2.2), 0)); return add(o)

# ---- what moves: the leaf of the door. 0 is its hinge on the floor, it reaches to x -.96, its outer side is z .045
def leaf():
    W_, T, H0, H1 = .952, .045, .020, 2.052; o = []; x = lambda a: -.004 - a; stile, mid = .112, .100; rails = [(H0, .245), (.835, 1.030), (H1 - .118, H1)] # bottom, lock, top
    col = np.array([.70, .69, .64])
    def piece(p, q, w, up, n): s = sweep(rect(w, T, .0022), p, q, up, 'white', col * R.uniform(.965, 1.03), n); return s
    for a in (stile / 2, W_ - stile / 2): o.append(piece((x(a), H0, T / 2), (x(a), H1, T / 2), stile, (0, 0, 1), 12))
    for y0, y1 in rails: o.append(piece((x(stile), (y0 + y1) / 2, T / 2), (x(W_ - stile), (y0 + y1) / 2, T / 2), y1 - y0, (0, 0, 1), 5))
    for y0, y1 in ((rails[0][1], rails[1][0]), (rails[1][1], rails[2][0])):
        o.append(piece((x(W_ / 2), y0, T / 2), (x(W_ / 2), y1, T / 2), mid, (0, 0, 1), 6))
        for a0, a1 in ((stile, W_ / 2 - mid / 2), (W_ / 2 + mid / 2, W_ - stile)):
            w, h, c = a1 - a0, y1 - y0, ((x(a0) + x(a1)) / 2, (y0 + y1) / 2)
            for sd in (1, -1): # a flat panel lies deeper, a moulding runs round it
                z = T / 2 + sd * (T / 2 - .0135); g = grid(lambda u, v: np.array([(u - .5) * w, (.5 - v) * h, 0]), 5, max(3, int(h / .11)), 'white', 0xffffff, 1., (w, h)); g.U = g.U[:, ::-1].copy(); g.C[:] = col * R.uniform(.98, 1.03); g.N[:] = (0, 0, 1); g = face(g); g = warp(g, lambda P: P + [0, 0, 1] * (wob(P, 6, .0008, 5 + sd))[:, None]); f = frame(w - .040, h - .040, [(-.004, -.002), (-.002, .0040), (.003, .0068), (.009, .0070), (.013, .0098), (.017, .0132), (.020, .0136), (.020, -.002)], 'white', col); g = add([g, f]); o.append(g.at(c[0], c[1], z, ry=0 if sd > 0 else PI))
    s = add(o); P = s.P; edge = np.minimum(np.minimum(-.004 - P[:, 0], P[:, 0] + .956), np.minimum(P[:, 1] - H0, H1 - P[:, 1])); knee = np.exp(-((P[:, 1] - .42) / .16) ** 2 - ((P[:, 0] + .52) / .26) ** 2); hand = np.exp(-((P[:, 0] + .86) / .085) ** 2 - ((P[:, 1] - 1.00) / .17) ** 2); foot = np.exp(-(P[:, 1] - H0) / .10); rim = np.abs(np.abs(P[:, 2] - T / 2) - T / 2) # what is worn: the edges, where a knee pushes it, round the knob, and at the foot where the rain gets
    w = .085 + .26 * np.exp(-np.maximum(edge, 0) / .010) + .50 * knee + .42 * hand + .46 * foot + .05 * wob(P, 3, 1., 5) + .05 * wob(P, 11, 1., 6); s.C = s.C * (1 - .20 * hand - .10 * foot)[:, None] * (1 - np.array([0, .03, .10]) * hand[:, None]); s = worn(s, w); o = [s]
    # the lock: a long plate, a keyhole, a knob that thousands of hands have rubbed, on both sides
    for sd in (1, -1):
        z = T if sd > 0 else 0; pl = slab([(math.cos(a) * .024, math.sin(a) * .024 + .062 * (1 if math.sin(a) > 0 else -1)) for a in np.linspace(0, TAU, 25)[:-1]], .0035, 'metal', 0xffffff, .0012, 3).at(-.875, .952, z + sd * .0017); pl.C[:] = lin(0x5e523c); o.append(worn(pl, .42 - .25 * (np.abs(pl.N[:, 2]) < .8)))
        hole = [(math.cos(a) * .0042, math.sin(a) * .0042) for a in np.linspace(-1.0, PI + 1.0, 10)] + [(-.0023, -.0165), (.0023, -.0165)]; k = slab(hole, .0006, 'cloth', 0, .0001, 3).at(-.875, .915, z + sd * .0037); o.append(k)
        kn = lathe([(.0165, 0), (.0170, .004), (.0110, .008), (.0088, .013), (.0088, .022), (.0125, .027), (.0215, .031), (.0268, .038), (.0282, .046), (.0262, .055), (.0195, .0615), (.0090, .0645), (0, .0650)], 20, 'metal', 0xffffff, 2, 55); kn.C[:] = lin(0x7c6c4a); kn = worn(kn, .12 + .5 * np.exp(-((kn.P[:, 1] - .016) / .010) ** 2)); o.append(kn.at(-.875, .980, z, rx=sd * H)); sc = bolts([(-.875, y, z + sd * .003) for y in (.880, 1.024)], .0042, .0018, 'metal', 0, (0, 0, sd), 7); sc.C[:] = lin(0x4e4432); o.append(worn(sc, .5))
    for y in (.24, 1.02, 1.80): b = rod(.0062, .092, 8, 'metal', 0xffffff, .002).at(.002, y - .046, -.004); b.C[:] = lin(0x4a4038); o.append(worn(b, .7))
    return add(o)

# ---- the swing. 0 is where it hangs, 2.50 m up; the seat is 2.04 below
def links(p, q, pitch=.066, wire=.0044): # a chain from p to q
    p, q = np.array(p, float), np.array(q, float); v = q - p; l = np.linalg.norm(v); n = max(1, int(round(l / pitch))); y = v / l; x = np.cross(y, (0, 0, 1) if abs(y[2]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x); z = np.cross(x, y); one = [(-.0115, .0225, 0), (0, .0365, 0), (.0115, .0225, 0), (.0115, -.0225, 0), (0, -.0365, 0), (-.0115, -.0225, 0)]; o = []
    for i in range(n): M = np.eye(4); a, b = (x, z) if i % 2 else (z, -x); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = a, y, b, p + v * (i + .5) / n; s = tube([*one, one[0]], wire, 3, 'metal', 0xffffff, 6, False); s.C[:] = lin(0x4c443c); o.append(worn(s.m(M), .62))
    return add(o)
def swing():
    c = np.array([.44, .46, .42]); o = []; y0 = -2.045; fin = lambda s, w: worn(s, w + .16 * wob(s.P, 5, 1., 3)); b = lambda p, q, w, t, up=(0, 1, 0), k=.40, n=3: o.append(fin(sweep(rect(w, t, .004), p, q, up, 'white', c * R.uniform(.9, 1.06), n), k))
    for i in range(7): z = -.235 + i * .080; b((-.70, y0 + .010 - .035 * math.sin((z + .235) / .48 * PI), z), (.70, y0 + .010 - .035 * math.sin((z + .235) / .48 * PI) + R.normal(0, .001), z), .066, .019, (0, 1, .10 * math.cos((z + .235) / .48 * PI)), .62, 3) # slats, hollow where people sit
    for x in (-.62, 0, .62): b((x, y0 - .045, -.27), (x, y0 - .045, .27), .040, .058, k=.45)
    for x in (-.66, .66): b((x, y0 - .06, -.245), (x, y0 + .545, -.345), .044, .034, (0, 0, 1)); b((x * 1.045, y0 - .07, .225), (x * 1.045, y0 + .225, .235), .036, .044, (0, 0, 1)); b((x * 1.045, y0 + .240, -.31), (x * 1.045, y0 + .240, .30), .074, .022, k=.66, n=4)
    b((-.69, y0 + .530, -.343), (.69, y0 + .530, -.343), .032, .070, (0, 1, 0), .5, 5); b((-.66, y0 + .13, -.275), (.66, y0 + .13, -.275), .026, .046, n=4)
    for i, x in enumerate(np.linspace(-.58, .58, 11)): b((x, y0 + .12, -.262), (x + R.normal(0, .002), y0 + .515, -.330), .056, .012, (0, 0, 1), .36, 2)
    for x in (-.70, .70): o += [links((x * .97, -.05, 0), (x, -.98, -.02)), links((x, -.98, -.02), (x * 1.0, y0 + .235, .22)), links((x, -.98, -.02), (x * 1.0, y0 + .235, -.24))]; h = tube(curve([(x * .97, .012, 0), (x * .97, -.012, 0), (x * .97 + .014, -.030, 0), (x * .97, -.050, 0), (x * .97 - .012, -.036, 0)], 9), .0045, 5, 'metal', 0xffffff, 5); h.C[:] = lin(0x40382f); o += [worn(h, .8), ]; rr = ring(.017, .0035, 10, 5, 'metal', 0xffffff, 4).at(x, -.985, -.02, rz=H); rr.C[:] = lin(0x4c443c); o.append(worn(rr, .6))
    return add(o)

# ---- the chime. 0 is its hook at 2.46
TUBES = [(i / 6 * TAU, .185 + .020 * i) for i in range(6)] # round the disc, how long
def tin(s, w=.25, c=0x8f9290): s.C[:] = lin(c); return worn(s, w)
def bell(): return add([sweep(rect(.0022, .0022, .0004), (0, .035, 0), (0, -.165, 0), (0, 0, 1), 'cloth', (.10, .08, .05), 1), tin(tube(curve([(0, .045, 0), (0, .012, 0), (.008, 0, 0), (0, -.010, 0), (-.006, -.003, 0)], 9), .0018, 4, 'metal', 0xffffff, 6), .7)]) # the string on its hook
def disc(): # of wood, on three strands
    d = lathe([(0, 0), (.050, 0), (.0535, .003), (.0535, .009), (.050, .012), (0, .012)], 20, 'wood', 0xffffff, 2, 40).at(y=-.226); d.C[:] = (.12, .075, .045); return add([grain(d), *[sweep(rect(.0016, .0016, .0003), (0, -.165, 0), (math.cos(a) * .042, -.214, math.sin(a) * .042), (0, 1, 0), 'cloth', (.10, .08, .05), 1) for a in np.arange(3) / 3 * TAU + .5]])
def pipe_(): # one tube of tin, 1 m long, 0 where it is hung. The game cuts it to length
    o = [tin(lathe([(.0072, -1), (.0092, -1), (.0092, -.5), (.0092, 0), (.0072, 0), (.0072, -1)], 9, 'metal', 0xffffff, 0, 40), .22), tin(sweep(rect(.0012, .10, .0002), (-.009, -.05, 0), (.009, -.05, 0), (0, 1, 0), 'metal', ONE, 1), .3, 0x302c26)]; return add(o)
def clapper(): # hangs in the middle. A disc that strikes, and a leaf of tin the wind takes hold of
    d = lathe([(0, 0), (.024, 0), (.027, .003), (.027, .008), (.024, .011), (0, .011)], 14, 'wood', 0xffffff, 2, 40).at(y=-.165); d.C[:] = (.10, .062, .038); s = slab([(0, .036), (.016, .020), (.021, -.004), (.013, -.026), (0, -.036), (-.013, -.026), (-.021, -.004), (-.016, .020)], .0014, 'metal', 0xffffff, .0004, 4).at(y=-.318); return add([grain(d), sweep(rect(.0014, .0014, .0003), (0, 0, 0), (0, -.284, 0), (0, 0, 1), 'cloth', (.10, .08, .05), 1), tin(s, .35)])
def lump_(): # what a hand has made of it: tubes flattened, bent and driven into each other, the disc broken in two
    q = np.random.default_rng(3); o = []
    for i in range(6): a = i / 6 * TAU; n = 9; way = [np.array([math.cos(a + .5 * math.sin(k * 1.3 + i)) * (.014 + .020 * math.sin(k * .9 + i * 2) ** 2), .070 - .135 * k / (n - 1) * (.80 + .22 * (i % 3)), math.sin(a + .5 * math.cos(k * 1.1 + i)) * (.014 + .020 * math.cos(k * 1.2 + i) ** 2)]) + q.normal(0, .0045, 3) for k in range(n)]; o.append(tin(tube(curve(way, 12), [.0098 * (1 + .25 * math.sin(k * 2.1 + i)) for k in range(12)], 6, 'metal', 0xffffff, 0, True, .36), .30))
    for sd in (-1, 1): d = slab([(math.cos(a) * .052, math.sin(a) * .052) for a in np.linspace(.12, PI - .12, 10)], .011, 'wood', 0xffffff, .002).at(0, .050, sd * .010, ry=.5 * sd, rx=.9 * sd, rz=.7 * sd + (PI if sd < 0 else 0)); d.C[:] = (.12, .075, .045); o.append(grain(d))
    o += [sweep(rect(.0016, .0016, .0003), (0, .15, 0), (x, .055, z), (0, 0, 1), 'cloth', (.10, .08, .05), 1) for x, z in ((.012, .02), (-.02, -.008))]; return add(o).at(0, -.315, 0)

# ---- the big window: five panes by three in one frame. The bars and the glass are already in the pieces they will be in
GRID = (np.linspace(-3.30, -1.40, 6), np.linspace(.85, 2.15, 4)); GZ = -.085; HIT = np.array([-2.35, 1.42])
def sash(): # stays when all else is gone
    x0, x1, y0, y1 = WIN; f = frame(x1 - x0 - .086, y1 - y0 - .086, [(0, -.018), (0, .010), (.006, .016), (.012, .018), (.043, .018), (.043, -.018)], 'white', TRIM); return weather(f.at((x0 + x1) / 2, (y0 + y1) / 2, GZ), .40, 0)
def ragged(prof, p, q, up, ends, seed): # a piece of a bar, broken off in splinters
    q_ = np.random.default_rng(seed); s = sweep(prof, p, q, up, 'white', TRIM * q_.uniform(.94, 1.04), [0, .08, .92, 1], 1.); d = np.array(q, float) - p; l = np.linalg.norm(d); d /= l; t = (s.P - p) @ d; j = .022 * np.sin(s.P[:, 0] * 900 + s.P[:, 1] * 700 + s.P[:, 2] * 1300 + seed) * .5 + .011
    if ends[0]: k = np.exp(-t / .012); s.P += d * (j * k)[:, None]
    if ends[1]: k = np.exp(-(l - t) / .012); s.P -= d * (j * k)[:, None]
    return s
def bars():
    X, Y = GRID; o = []; prof = [(-.011, -.004), (-.0045, -.016), (.0045, -.016), (.011, -.004), (.011, .006), (.0055, .014), (-.0055, .014), (-.011, .006)]; i = 0; x0, x1, y0, y1 = WIN
    for x in X[1:-1]: # upright
        cuts = [y0 + .04, *sorted(R.uniform(y0 + .18, y1 - .18, 2)), y1 - .04]
        for k in range(3): s = ragged(prof, (x, cuts[k], GZ), (x, cuts[k + 1], GZ), (0, 0, 1), (k > 0, k < 2), i); o.append((i, s)); i += 1
    for y in Y[1:-1]: # across, in five
        for k in range(5): a, b = X[k] + (.043 if k == 0 else .010), X[k + 1] - (.043 if k == 4 else .010); s = ragged([(a_, b_) for a_, b_ in prof], (a, y, GZ), (b, y, GZ), (0, 0, 1), (0, 0), i); o.append((i, s)); i += 1
    for i, s in o: worn(s, i / 50)
    return add([s for _, s in o]) # the number of the piece stands where the wear should be
def panes(): # every pane is broken from the point of it that was hit first: long pieces that all point there
    X, Y = GRID; q = np.random.default_rng(9); o = []; i = 0; mid = []
    def cut(poly, p, d): # by a line through p along d
        n = np.array([-d[1], d[0]]); v = (poly - p) @ n; out = ([], [])
        for e in range(len(poly)):
            f = (e + 1) % len(poly); out[int(v[e] > 0)].append(poly[e])
            if (v[e] > 0) != (v[f] > 0): c = poly[e] + (poly[f] - poly[e]) * v[e] / (v[e] - v[f]); out[0].append(c); out[1].append(c)
        return [np.array(k) for k in out if len(k) > 2]
    size = lambda k: abs(np.sum(k[:, 0] * np.roll(k[:, 1], -1) - np.roll(k[:, 0], -1) * k[:, 1])) / 2
    for a in range(5):
        for b in range(3):
            x0, x1, y0, y1 = X[a] + .008, X[a + 1] - .008, Y[b] + .008, Y[b + 1] - .008; c = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); far = np.linalg.norm(c - HIT); hit = np.clip(HIT, [x0 + .07, y0 + .07], [x1 - .07, y1 - .07]) + q.normal(0, .03, 2); parts = [np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])]; n = 5 if far < .45 else 4 if far < .8 else 3; t0_ = q.uniform(0, PI)
            for k in range(n): t = t0_ + (k + q.uniform(-.30, .30)) * PI / n; parts = [z for w in parts for z in cut(w, hit, np.array([math.cos(t), math.sin(t)]))]
            for w in parts: # and across, once or twice, the longer ones
                r = w.mean(0) - hit; l = np.linalg.norm(r); todo = [w]
                for k in ((.45, .95) if far < .8 and size(w) > .006 else (.60,) if size(w) > .004 else ()): t = math.atan2(r[1], r[0]) + H + q.uniform(-.55, .55); todo = [z for v in todo for z in cut(v, hit + r * k * q.uniform(.8, 1.3), np.array([math.cos(t), math.sin(t)]))]
                for poly in todo:
                    if size(poly) < 6e-5: continue
                    m = len(poly); P = np.column_stack([np.vstack([poly.mean(0), poly]), np.full(m + 1, GZ)]); s = face(make2(P, np.tile((0., 0, 1), (m + 1, 1)), P[:, :2] - [x0, y0], [(0, j + 1, (j + 1) % m + 1) for j in range(m)], 'gloss', ONE)); mid.append(np.arange(m + 1) == 0); s.C[:] = ((i % 256) / 255) ** 2 * 1.6, (i // 256 / 255) ** 2 * 1.6, .2; o.append(s); i += 1
    print('shards', i); return add(o), np.concatenate(mid).astype(float) # 1 in the middle of a piece, 0 at its rim: the cut edge shines

def peg(): # of wood, in two halves with a spring. 0 is where it bites, it stands up
    o = []; half = [(-.0045, -.008), (.0008, -.010), (.0012, .012), (.0030, .016), (.0034, .030), (.0075, .058), (.0030, .060), (-.0035, .030), (-.0045, .010)]
    for sd in (-1, 1): h = slab([(-a * 1. - .0010 if sd < 0 else a + .0010 + .0045 - .0045, b) for a, b in half], .0095, 'wood', 0xffffff, .0006); h.C[:] = (.30, .225, .14); o.append(grain(h))
    s = tube(curve([(-.0075, .020, .0052), (0, .024, .0060), (.0075, .020, .0052), (0, .017, -.0060), (-.0075, .020, .0052)], 9), .0010, 3, 'metal', 0xffffff, 6); s.C[:] = lin(0x6a625a); return add([*o, worn(s, .7)]).at(0, 0, 0, rx=.0)
