"""Everything hard, and what is woven or wound, in his workshop. Numbers only, no Blender.   PY art/gear/hard.py   reads out/map.json (box.mjs), writes out/hard.npz
Parts named after a room stand where they belong, in metres of the map. All others have their own origin and are placed and moved by src/gear.js."""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from shape import *
T0 = time.time(); HERE = os.path.dirname(os.path.abspath(__file__)); M = json.load(open(HERE + '/out/map.json')); BOX = M['BOXES']; parts = {k: [] for k in ('table', 'cotton', 'gallery', 'press', 'choir')}; H = PI / 2
JAPAN = dict(col=(.013, .013, .014), rough=.22, kind='japan'); IRON = dict(col=(.034, .033, .032), rough=.50, metal=.55, kind='iron'); STEEL = dict(col=(.40, .40, .385), rough=.30, metal=1, kind='metal'); BRASS = dict(col=(.40, .25, .085), rough=.32, metal=1, kind='metal'); GOLD = dict(col=(.30, .19, .06), rough=.45, metal=.6, kind='metal')
wood = lambda c, r=.62: dict(col=c, rough=r, kind='wood'); PINE, OAK, DARK, BEECH = wood((.27, .185, .105), .78), wood((.150, .086, .044), .48), wood((.062, .034, .018), .36), wood((.30, .20, .115), .5); boards = lambda c, w, r=.75: dict(col=c, rough=r, kind='boards', W=w)
LINEN = dict(col=(.38, .345, .275), rough=.95, kind='linen'); WHITE = dict(col=(.44, .425, .385), rough=.95, kind='linen'); THREAD = dict(col=(.44, .425, .37), rough=.9, kind='wire'); COTTON = dict(col=(.50, .49, .455), rough=1, kind='cotton'); ROPE = dict(col=(.215, .160, .088), rough=.95, kind='rope'); CORD = dict(col=(.27, .215, .135), rough=.95, kind='rope'); LEATHER = dict(col=(.060, .034, .018), rough=.55, kind='leather'); RUSH = dict(col=(.27, .20, .105), rough=.8, kind='rush'); WICKER = dict(col=(.235, .150, .072), rough=.7, kind='wicker')
put = lambda room, *l: parts[room].extend(l)
def screws(at, r=.004, h=.0018, up=0, **k): return [lathe([(r, 0), (r, h * .6), (r * .7, h), (0, h)], 8, **{**STEEL, **k}).at(*p, rx=up) for p in at]
def turned(pr, n=12, **k): return lathe(pr, n, **k)

# ---- his treadle machine. Built round the needle at 0 0 0, moved to its place at the end. x to the right of him who sits before it on +z
nx, ny, nz = M['NEEDLE']; mx, mz, mw, md, mh = BOX['machine']; TOP = mh - ny; Z0 = mz - nz; o = []
bed = -.012 # the plate the cloth lies on
def section(cx, cy, tx, ty, a, b, p=2.6, n=18): # a rounded cross section at cx cy, across the way (tx, ty): a half height, b half depth
    s = []; [s.append((cx - ty * a * np.sign(math.sin(t)) * abs(math.sin(t)) ** (2 / p), cy + tx * a * np.sign(math.sin(t)) * abs(math.sin(t)) ** (2 / p), b * np.sign(math.cos(t)) * abs(math.cos(t)) ** (2 / p))) for t in np.linspace(0, TAU, n, endpoint=False)]; return s
o.append(plank(.420, .040, .178, .007, **JAPAN).at(.105, bed - .021)); o.append(plank(.404, .012, .164, .004, **JAPAN).at(.105, bed - .0465))
way = curve([(.262, -.012, 0), (.262, .050, 0), (.258, .110, 0), (.232, .168, 0), (.170, .194, 0), (.095, .196, 0), (.030, .200, 0), (-.012, .203, 0)], 17); d = unit(np.gradient(way, axis=0)); q = np.linspace(0, 1, 17); A = np.interp(q, [0, .10, .30, .45, .6, .8, .92, 1], [.050, .038, .032, .031, .029, .027, .031, .033]); B = np.interp(q, [0, .10, .30, .45, .6, .8, .92, 1], [.048, .036, .031, .030, .027, .024, .027, .029])
arm = np.array([section(p[0], p[1], t[0], t[1], a, b) for p, t, a, b in zip(way, d, A, B)]); o.append(rings(arm, caps=(0, 1), deg=60, **JAPAN))
o.append(rings([[(-.030 + dx * a, y, dz * a) for dx, dz in ((.026, .030), (0, .036), (-.026, .030), (-.030, 0), (-.026, -.030), (0, -.034), (.026, -.030), (.030, 0))] for y, a in ((.092, .80), (.096, .95), (.120, 1), (.200, 1), (.226, .96), (.236, .78))][::-1], caps=(1, 1), deg=50, **JAPAN).at(.030))
o.append(plank(.004, .118, .046, .0015, up=1, **STEEL).at(-.0315, .162)); o += screws([(-.0335, .210, 0), (-.0335, .112, 0)], .0045, up=0); [s.at(0, 0, 0) for s in o[-2:]]
o += [lathe([(.0085, .070), (.0085, .094)], 10, **STEEL), rod((-.018, .040, 0), (-.018, .096, 0), .0042, 8, **STEEL), plank(.010, .016, .012, .002, **STEEL).at(-.018, .046), plank(.004, .034, .008, .001, up=1, **STEEL).at(-.014, .024), plank(.0055, .0022, .034, .0008, **STEEL).at(-.0055, bed + .0045, .004), plank(.0055, .0022, .034, .0008, **STEEL).at(.0055, bed + .0045, .004), plank(.0165, .0022, .012, .0008, **STEEL).at(0, bed + .0055, -.009), lathe([(.0055, 0), (.0055, .010), (.0040, .012), (0, .012)], 10, **BRASS).at(-.024, .046, 0, rz=H)] # presser bar, foot, its screw
o += [plank(.052, .0016, .058, .0006, **STEEL).at(.004, bed + .0006, 0), plank(.078, .0014, .060, .0006, **STEEL).at(-.066, bed + .0004, 0), plank(.004, .0010, .0016, 0, col=(.002, .002, .002), rough=1, kind='iron').at(0, bed + .0016, 0)] + screws([(.022, bed + .001, .021), (.022, bed + .001, -.021)], .0032, .0010)
o += [lathe([(.0145, 0), (.0150, .0015), (.0060, .0035), (.0060, .0050), (.0150, .0065), (.0145, .0080), (.0050, .0085), (.0050, .017), (.0085, .018), (.0085, .024), (0, .025)], 16, **STEEL).at(.052, .186, .024, rx=H), bent([(-.004, .140, .034), (-.006, .160, .040), (-.004, .178, .038), (-.001, .196, .034)], .0016, 5, **STEEL), ring(.0032, .0011, 10, 4, **STEEL).at(-.004, .1385, .034), rod((.150, .222, 0), (.150, .262, 0), .0028, 6, **STEEL), lathe([(.013, 0), (.013, .002), (.003, .003)], 12, **STEEL).at(.150, .223)] # tension, take-up, spool pin
o += [lathe([(.0145, 0), (.0145, .003), (.0085, .005), (.0125, .010), (.0128, .030), (.0085, .035), (.0145, .037), (.0145, .040), (0, .040)], 14, **{**THREAD, 'col': (.17, .16, .13)}).at(.150, .226)]
thread = curve([(.150 - .0125, .247, .004), (.100, .2325, .012), (.060, .214, .020), (.051, .186, .0315), (.020, .172, .036), (-.004, .1385, .036), (.004, .110, .036), (0, .072, .010), (0, .012, .0032)], 26); o.append(tube(thread, .00045, 3, (0, 0), **THREAD))
# gold lines: two round the bed, a vine along the arm
for m, w in ((.007, .0011), (.0125, .0006)): x0, x1, z = .105 - .210 + m, .105 + .210 - m, .089 - m; o += [ribbon([(x0, bed + .0003, s * z), (.105, bed + .0003, s * z), (x1, bed + .0003, s * z)], w, (0, 1, 0), **GOLD) for s in (-1, 1)] + [ribbon([(x, bed + .0003, -z), (x, bed + .0003, z)], w, (0, 1, 0), **GOLD) for x in (x0, x1)]
face = lambda u, v: np.array([np.interp(u, q, way[:, 0]) - np.interp(u, q, d[:, 1]) * v * np.interp(u, q, A), np.interp(u, q, way[:, 1]) + np.interp(u, q, d[:, 0]) * v * np.interp(u, q, A), (np.interp(u, q, B) * max(0, 1 - abs(v) ** 2.6) ** (1 / 2.6)) + .0006]) # the front of the arm
for s in (-1, 1): o.append(ribbon([face(u, s * .74) for u in np.linspace(.13, .93, 20)], .0010, (0, .3 * s, 1), **GOLD))
vine = [face(u, .36 * math.sin(u * 44)) for u in np.linspace(.42, .90, 44)]; o.append(ribbon(vine, .0013, (0, 0, 1), **GOLD))
for i, u in enumerate(np.linspace(.45, .88, 13)): v = .36 * math.sin(u * 44); a = np.array([face(u, v), face(u + .012, -v * .4 + .1 * (-1) ** i), face(u + .020, -v * .9)]); o.append(ribbon(a, [.0008, .0050, .0006], (0, 0, 1), **GOLD))
for x in np.linspace(-.075, .285, 13): o.append(ribbon([(x - .009, bed + .0003, .068), (x, bed + .0003, .0665), (x + .009, bed + .0003, .068)], [.0004, .0036, .0004], (0, 1, 0), **GOLD))
o.append(lathe([(.017, 0), (.017, .0015), (.0155, .0020), (0, .0020)], 22, **BRASS).at(.262, .058, .0345, rx=H)) # a plate with nothing on it
o += [lathe([(.020, 0), (.020, .026), (.016, .030), (0, .030)], 14, **JAPAN).at(.285, .150, 0, rz=-H)]
# the table: a board, three drawers on each side, a frame
WD = wood((.105, .056, .027), .34); o.append(plank(mw, .034, md, .006, **WD).at(-nx, TOP - .017, Z0)); o.append(plank(.448, .006, .200, .002, **DARK).at(.105, TOP - .0005, 0))
for s in (-1, 1):
    X = s * (mw / 2 - .115)
    o += [plank(.205, .200, md - .06, .004, **WD).at(X, TOP - .136, Z0)] + [plank(.180, .084, .012, .003, **WD).at(X, TOP - .087 - .096 * i, Z0 + md / 2 - .026) for i in range(2)]
    for i in range(2): o += [bent(([(X - .026, TOP - .083 - .096 * i, Z0 + md / 2 - .019), (X - .024, TOP - .090 - .096 * i, Z0 + md / 2 - .003), (X, TOP - .097 - .096 * i, Z0 + md / 2 + .002), (X + .024, TOP - .090 - .096 * i, Z0 + md / 2 - .003), (X + .026, TOP - .083 - .096 * i, Z0 + md / 2 - .019)], 9), .0028, 6, **BRASS), plank(.066, .022, .002, .0008, **BRASS).at(X, TOP - .084 - .096 * i, Z0 + md / 2 - .019)]
o.append(plank(mw - .44, .055, .018, .003, **WD).at(0, TOP - .062, Z0 + md / 2 - .035))
# iron legs: scrolls and a ring in each side, bars between them, feet
FL = -ny; fx = .345
for s in (-1, 1):
    x = s * fx; c = lambda l, r, n=11, k=6: o.append(tube(curve([(x, FL + y, Z0 + z) for z, y in l], n), r, k, **IRON))
    for g in (-1, 1): c([(g * .165, .885), (g * .150, .70), (g * .085, .50), (g * .080, .33), (g * .150, .16), (g * .215, .030)], .0125, 13); c([(g * .145, .66), (g * .060, .70), (g * .035, .62), (g * .070, .575), (g * .100, .61)], .0075, 11, 5); c([(g * .100, .27), (g * .040, .20), (g * .030, .13), (g * .075, .115), (g * .090, .165)], .0075, 11, 5); o.append(plank(.034, .030, .062, .006, **IRON).at(x, FL + .015, Z0 + g * .212))
    o += [ring(.062, .0085, 16, 5, **IRON).at(x, FL + .415, Z0), ring(.026, .006, 10, 5, **IRON).at(x, FL + .415, Z0), plank(.022, .020, .36, .004, **IRON).at(x, FL + .880, Z0), plank(.018, .016, .20, .004, **IRON).at(x, FL + .070, Z0)] + [rod((x, FL + .415 + .026 * math.cos(a), Z0 + .026 * math.sin(a)), (x, FL + .415 + .058 * math.cos(a), Z0 + .058 * math.sin(a)), .0055, 5, **IRON) for a in np.arange(6) / 6 * TAU]
o += [rod((-fx, FL + y, Z0 + z), (fx, FL + y, Z0 + z), r, 7, **IRON) for y, z, r in ((.10, -.02, .010), (.41, -.075, .009), (.62, -.10, .009))] + [ribbon(curve([(-fx, FL + .60, Z0 - .10), (-.16, FL + .50, Z0 - .10), (0, FL + .565, Z0 - .10), (.16, FL + .50, Z0 - .10), (fx, FL + .60, Z0 - .10)], 15), .014, (0, 0, 1), **IRON)]
# the belt between the wheels, at x .30: outside of both grooves
WX, WY, WR, HX, HY, HR = .300, FL + .400, .165, .318, .150, .040; WZ = Z0 - .02
o += [tube([(WX, WY + .01, WZ + s * WR), (WX + .003, TOP - .02, WZ + s * (WR + (HR - WR) * (TOP - .02 - WY) / (HY - WY))), (HX, HY, s * HR)], .0038, 5, (0, 0), **LEATHER) for s in (-1, 1)]
# the linen he works on, over the bed and down in front of the table
g_ = np.linspace(0, 1, 13); fold = []
for v in np.linspace(0, 1, 15):
    row = []
    for u in g_:
        x = -.215 + .30 * u + .010 * math.sin(v * 5 + u * 2); l = v * .52; w = .006 * math.sin(u * 17 + v * 3) * min(1, v * 2) + .004 * math.sin(u * 31 - v * 6) * v; z0 = -.075 + l
        if z0 < .100: z, y = z0, bed + .0030 + abs(w) * .9 + .002 * u * v
        elif z0 < .150 + 0 * u: t = (z0 - .100) / .05; z, y = z0, bed + .003 - .048 * t * t * (3 - 2 * t) + abs(w)
        else: z, y = min(z0, Z0 + md / 2 + .012 + .6 * w + .014 * v), 0; over = max(0, z0 - (Z0 + md / 2 + .004)); y = TOP + .004 + abs(w) - over
        row.append((x, y, z))
    fold.append(row)
o.append(sheet(np.array(fold), U=[(u * .30 + .1, v * .52 + .1) for v in np.linspace(0, 1, 15) for u in g_], deg=70, **LINEN)); put('table', *[s.at(nx, ny, nz) for s in o])
# what turns. wheel, hand: axis x. needle: its point at 0. pedal: turns about its axis x. rod: from its foot at 0 up along y, 1 long
parts['wheel'] = [ring(WR - .004, .010, 34, 8, wide=.013, **IRON), ring(.022, .010, 12, 6, wide=.016, **IRON), rod((-.05, 0, 0), (.03, 0, 0), .009, 8, caps=(1, 1), **STEEL)] + [bent(([(0, .020 * math.cos(a), .020 * math.sin(a)), (0, .080 * math.cos(a + .22), .080 * math.sin(a + .22)), (0, (WR - .010) * math.cos(a + .10), (WR - .010) * math.sin(a + .10))], 7), .0065, 5, **IRON) for a in np.arange(6) / 6 * TAU] + [rod((-.03, .032, 0), (.005, .032, 0), .006, 7, caps=(1, 1), **STEEL)]
parts['hand'] = [rings([[(x, r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, TAU, 28, endpoint=False)] for x, r in ((-.014, .034), (-.014, .044), (-.008, .044), (-.004, .0385), (.000, .044), (.004, .060), (.004, .066), (.010, .068), (.016, .066), (.017, .058), (.010, .050), (.010, .022), (.018, .020), (.018, 0.0005))], caps=(1, 0), deg=35, **STEEL)]
parts['needle'] = [rod((0, .040, 0), (0, .118, 0), .0048, 8, caps=(1, 0), **STEEL), plank(.009, .014, .010, .002, **STEEL).at(0, .042, 0), rod((0, .036, 0), (0, .012, 0), .0010, 5, **STEEL), rod((0, .012, 0), (0, 0, 0), .0010, 5, .0002, **STEEL), lathe([(.004, 0), (.004, .008), (0, .009)], 8, **BRASS).at(.005, .043, 0, rz=-H)]
L = [plank(.31, .010, .016, .003, **IRON).at(0, 0, z) for z in (-.112, .112)] + [plank(.016, .010, .24, .003, **IRON).at(x, 0, 0) for x in (-.147, .147)]
for i in range(-4, 5): L.append(plank(.008, .008, .216, .002, **IRON).at(i * .031, 0, 0))
L += [plank(.29, .007, .007, .0015, **IRON).at(0, .0005, z) for z in (-.056, 0, .056)] + [rod((-.17, -.008, 0), (.17, -.008, 0), .008, 7, caps=(1, 1), **STEEL)]; parts['pedal'] = L
parts['rod'] = [rod((0, 0, 0), (0, 1, 0), .0055, 6, caps=(1, 1), **IRON)]
json.dump(dict(wheel=[nx + WX, ny + WY, nz + WZ], hand=[nx + HX, ny + HY, nz], pedal=[nx, ny + FL + .10, nz + Z0 + .10], crank=.032, ratio=WR / HR, back=.115, foot=.20), open(HERE + '/out/machine.json', 'w'))

# ---- his stool, the little table at his right with what lies on it
x, z, w, _, h = BOX['stool']; put('table', disc(w / 2 - .008, 20, h, **OAK).at(x, 0, z), lathe([(w / 2 - .02, h - .034), (w / 2 - .002, h - .024), (w / 2, h - .008), (w / 2 - .008, h)], 20, **OAK).at(x, 0, z), *[rod((x + a * .10, h - .03, z + b * .10), (x + a * .155, 0, z + b * .155), .017, 7, .012, **OAK) for a in (-1, 1) for b in (-1, 1)], *[rod((x + a * .13, .20, z - b * .13), (x + b * .13, .20, z + a * .13), .009, 6, **OAK) for a, b in ((1, 1), (-1, 1), (1, -1), (-1, -1))])
x, z, w, d_, h = BOX['tools']; sx, sy, sz = M['SPOT']['shears']; pad = sy - h - .001
put('table', plank(w, .026, d_, .005, **OAK).at(x, h - .013, z), *[plank(w - .10, .075, .016, .003, **OAK).at(x, h - .064, z + s * (d_ / 2 - .040)) for s in (-1, 1)], *[plank(.016, .075, d_ - .10, .003, **OAK).at(x + s * (w / 2 - .045), h - .064, z) for s in (-1, 1)], *[turned([(.016, 0), (.012, .05), (.018, .16), (.014, .20), (.021, .48), (.021, h - .11)], 9, **OAK).at(x + a * (w / 2 - .045), 0, z + b * (d_ / 2 - .040)) for a in (-1, 1) for b in (-1, 1)], *[plank(.046, .100, .046, .003, up=1, **OAK).at(x + a * (w / 2 - .047), h - .076, z + b * (d_ / 2 - .042)) for a in (-1, 1) for b in (-1, 1)])
for i in range(4): put('table', plank(.300 - .004 * i, pad / 4 - .0004, .235 - .003 * (i % 2), min(.0058, pad / 9), **(WHITE if i % 2 else LINEN)).at(sx + .002 * i, h + pad / 4 * (i + .5), sz + .02, ry=.012 * (i - 1.5))) # folded linen, the shears lie on it
spool = lambda c, r=.019, l=.046, n=12: [lathe([(r, 0), (r, .003), (r * .62, .006)], n, **BEECH), lathe([(r * .62, .005), (r * .90, .010), (r * .92, l - .010), (r * .62, l - .005)], n, **{**THREAD, 'col': c}), lathe([(r * .62, l - .006), (r, l - .003), (r, l), (.004, l), (.004, l - .004)], n, **BEECH)]
for i, c in enumerate([(.44, .425, .37), (.40, .37, .30), (.012, .012, .013), (.44, .425, .37), (.20, .185, .16)]): put('table', *[s.at(x + .075 + .052 * i, h, z - .175) for s in spool(c)])
put('table', lathe([(.034, 0), (.036, .002), (.036, .018), (.034, .020), (.031, .0195), (.031, .010), (0, .010)], 20, **BRASS).at(x + .245, h, z + .02), *[rod((x + .245 + .020 * math.cos(a), h + .012, z + .02 + .020 * math.sin(a)), (x + .245 + .029 * math.cos(a + .5), h + .021, z + .02 + .029 * math.sin(a + .5)), .0005, 3, **STEEL) for a in np.arange(9) * .7], lathe([(.0088, 0), (.0080, .010), (.0068, .019), (.0035, .022), (0, .0225)], 12, **STEEL).at(x + .315, h, z + .125)) # pins in a tin, a thimble
put('table', *[tube([((.004 + .0011 * a) * math.cos(a) + x + .17, h + .007, (.004 + .0011 * a) * math.sin(a) + z + .13) for a in np.linspace(0, 6 * PI, 40)], .0008, 4, flat=8, up=(0, 1, 0), **{**LINEN, 'col': (.34, .27, .12)})]) # a rolled tape
put('table', plank(.052, .009, .030, .003, col=(.42, .42, .41), rough=1, kind='chalk', W=.01).at(x + .25, h + .0045, z + .150, ry=.5))

# ---- crates and chests. outer size as in the map
def crate(w, d, h, seed=0, lid=True, col=(.270, .190, .112), y0=0, bw=.125):
    B_ = boards(col, bw); P_ = wood(tuple(np.array(col) * .92), .78); t = .020; l = [plank(w - 2 * t, h - .03, d - 2 * t, 0, up=0 if w > d else 2, **B_).at(0, y0 + (h - .03) / 2 + .004)]; top = y0 + h
    l.append(plank(w, .026, d, .004, up=0 if w > d else 2, **B_).at(0, top - .013))
    for s in (-1, 1):
        for y in (y0 + .038, top - .066): l += [plank(w - .002, .070, t, .003, **P_).at(0, y, s * (d - t) / 2), plank(t, .070, d - 2 * t, .003, **P_).at(s * (w - t) / 2, y, 0)]
        for e in (-1, 1): l += [plank(.070, h - .175, t, .003, **P_).at(e * (w / 2 - .036), y0 + h / 2 - .014, s * (d - t) / 2), plank(t, h - .175, .070, .003, **P_).at(e * (w - t) / 2, y0 + h / 2 - .014, s * (d / 2 - .056))]
    return l
def chest(w, d, h, col=(.105, .060, .031)): # a linen chest: iron bands, a lock, a lid with a round edge
    P_ = wood(col, .42); l = [plank(w - .03, h - .16, d - .03, .004, **P_).at(0, .045 + (h - .16) / 2), plank(w, .05, d, .008, **P_).at(0, .025), plank(w, .062, d, .012, **P_).at(0, h - .064 - .018 + .031 - .010), plank(w - .05, .032, d - .05, .012, **P_).at(0, h - .017)]
    along = w >= d
    for s in (-.36, .36):
        if along: l += [plank(.052, .004, d - .04, .001, **IRON).at(s * w, h - .0016), plank(.052, h - .10, .004, .001, **IRON).at(s * w, h / 2 - .01, d / 2 - .0142), plank(.052, h - .10, .004, .001, **IRON).at(s * w, h / 2 - .01, -d / 2 + .0142)]
        else: l += [plank(w - .04, .004, .052, .001, **IRON).at(0, h - .0016, s * d), plank(.004, h - .10, .052, .001, **IRON).at(w / 2 - .0142, h / 2 - .01, s * d), plank(.004, h - .10, .052, .001, **IRON).at(-w / 2 + .0142, h / 2 - .01, s * d)]
    f = d / 2 - .010 if along else w / 2 - .010; lock = [plank(.085, .110, .004, .0015, **IRON).at(0, h - .150, 0), ring(.020, .0045, 14, 6, **BRASS).at(0, h - .165, .010, ry=H)]; hand = [bent(([(-.055, h * .52, .004), (-.05, h * .50, .008), (0, h * .47, .008), (.05, h * .50, .008), (.055, h * .52, .004)], 9), .006, 6, **IRON)]
    for s in (-1, 1): l += [p.at(0, 0, f, ry=0) if s > 0 else p for p in lock] if along and s > 0 else [p.at(f * s, 0, 0, ry=s * H) for p in lock] if not along and s > 0 else []
    return l
def drawers(w, d, h, rows=4, cols=3): # shallow drawers for buttons, needles, thread. Fronts to +z
    P_ = wood((.135, .076, .038), .42); l = [plank(w - .02, h - .07, d - .02, .004, **P_).at(0, .045 + (h - .07) / 2), plank(w, .028, d, .006, **P_).at(0, h - .014), plank(w - .01, .05, d - .01, .006, **P_).at(0, .025)]; ch = (h - .115) / rows; cw = (w - .06) / cols
    for i in range(rows):
        for j in range(cols): X, Y = (j - (cols - 1) / 2) * cw, .070 + ch * (i + .5); l += [plank(cw - .014, ch - .014, .012, .003, **P_).at(X, Y, d / 2 - .008), lathe([(.006, 0), (.006, .008), (.013, .014), (.011, .020), (0, .022)], 8, **BRASS).at(X, Y, d / 2 - .012, rx=H, k=.55)]
    return l
def stack(*sizes): # crates on each other, neatly
    l = []; y = 0
    for w, d, h, c in sizes: l += crate(w, d, h, col=c, y0=y); y += h
    return l
PALE, SOFT, GREY = (.300, .218, .132), (.255, .170, .094), (.215, .172, .120)
where = dict(t1=('table', crate(.9, 1.2, 1.0, col=PALE)), t2=('table', drawers(*[BOX['t2'][i] for i in (2, 3, 4)])), t3=('table', chest(*[BOX['t3'][i] for i in (2, 3, 4)])), t4=('table', crate(1.1, 1.1, 1.1, col=SOFT)), g1=('gallery', crate(1.6, 1.0, 1.1, col=GREY)), g2=('gallery', chest(*[BOX['g2'][i] for i in (2, 3, 4)])), p1=('press', crate(1.6, 1.1, 1.1, col=PALE)), p2=('press', stack((1.0, 1.6, 1.1, SOFT), (1.0, 1.6, 1.1, PALE))), p5=('press', crate(1.6, 1.0, 1.1, col=SOFT)), p6=('press', crate(1.4, .9, 1.1, col=GREY)), c1=('choir', crate(1.0, 1.8, 1.1, col=PALE)), c2=('choir', stack((2.0, 1.0, .95, GREY), (2.0, 1.0, .95, SOFT))), c3=('choir', chest(*[BOX['c3'][i] for i in (2, 3, 4)])), c4=('choir', crate(1.4, .9, 1.1, col=PALE)))
for k, (room, l) in where.items(): assert abs(add(l).P[:, 1].max() - BOX[k][4]) < .004, k; put(room, *[s.at(BOX[k][0], 0, BOX[k][1]) for s in l])

# ---- cotton store: the frame under the heap, the bench with the carding drum
x, z, w, d_, h = BOX['heap']; hy = .62
put('cotton', *[plank(.075, hy, .075, .005, **PINE).at(x + a * (w / 2 - .06), hy / 2, z + b * (d_ / 2 - .06)) for a in (-1, 0, 1) for b in (-1, 1)], *[plank(w - .04, .11, .028, .004, **PINE).at(x, hy + .035, z + s * (d_ / 2 - .035)) for s in (-1, 1)], *[plank(.028, .11, d_ - .10, .004, **PINE).at(x + s * (w / 2 - .035), hy + .035, z) for s in (-1, 1)], *[plank(.05, .022, d_ - .12, .003, **PINE).at(x + i * .2, hy - .006, z) for i in range(-7, 8)])
r3 = np.random.default_rng(8); U_, V_ = np.linspace(-1, 1, 25), np.linspace(-1, 1, 13); lump = lambda u, v: .030 * math.sin(u * 13 + 2 * math.sin(v * 5)) * math.cos(v * 9 + u * 3) + .018 * math.sin(u * 23 - v * 17) + .012 * math.sin(u * 37 + v * 29); mound = lambda u, v: max(0, 1 - abs(u) ** 3.2) ** .8 * max(0, 1 - abs(v) ** 2.6) ** .8
put('cotton', sheet([[(x + u * (w / 2 - .052), min(h - .004, hy + .062 + mound(u, v) * (.185 + .030 * math.sin(u * 5 + 1) + lump(u, v) * 1.2)), z + v * (d_ / 2 - .052)) for u in U_] for v in V_], U=[(u * 1.6 + 2, v * .65 + 2) for v in V_ for u in U_], deg=85, **COTTON), plank(w - .10, .010, d_ - .10, 0, col=(.30, .27, .21), rough=.95, kind='linen').at(x, hy + .010, z))
def bale(l, w, h, bands): # pressed cotton, tied: it swells between the twines
    xs = [(-l / 2, .060), (-l / 2 + .016, .016)]
    for i, b in enumerate(bands): xs += [(b, .017)] + ([((b + bands[i + 1]) / 2, .0)] if i + 1 < len(bands) else [])
    xs += [(l / 2 - .016, .016), (l / 2, .060)]; R = [] # flat where it stands, its top a little into the next one
    for i, (X, inn) in enumerate(xs): b = w / 2 - inn; R.append([(X, max(-h / 2 + (.02 if inn > .05 else .0), (h / 2 - inn) * np.sign(math.sin(t)) * abs(math.sin(t)) ** .36 + r3.normal(0, .0035) - (inn if math.sin(t) < -.5 and inn < .05 else 0)), b * np.sign(math.cos(t)) * abs(math.cos(t)) ** .36 + r3.normal(0, .0035)) for t in np.linspace(0, TAU, 12, endpoint=False) + TAU / 24])
    s = rings(R, caps=(1, 1), deg=88, **{**COTTON, 'kind': 'bale'}); k = np.clip(abs(s.P).max(0) / [l / 2, h / 2, w / 2], 1, 9); s.P = s.P / k; return [s]
parts['long'] = bale(1.3, .9, .55, [-.50, -.25, 0, .25, .50]); parts['square'] = bale(.9, .9, .60, [-.30, 0, .30])

x, z, w, d_, h = BOX['bench']; DY, DR = .505, .262; parts['card'] = []; parts['roller'] = []; C_ = dict(col=(.115, .108, .098), rough=.42, metal=.7, kind='wire')
L = [plank(.090, .055, d_ - .02, .005, **OAK).at(s * (w / 2 - .055), .215) for s in (-1, 1)] + [plank(.085, .235, .085, .005, up=1, **OAK).at(s * (w / 2 - .055), .1175, g * (d_ / 2 - .055)) for s in (-1, 1) for g in (-1, 1)] + [plank(w - .02, .055, .075, .005, **OAK).at(0, .215, g * (d_ / 2 - .055)) for g in (-1, 1)]
for g in (-1, 1): # an iron arch at each end carries the drum and the small rollers over it
    q = g * (d_ / 2 - .13); a_ = np.linspace(-.12, PI + .12, 17); L += [tube([(math.cos(a) * .325, DY + math.sin(a) * .325 - .012, q) for a in a_], .020, 7, up=(0, 0, 1), **IRON), plank(.62, .030, .040, .005, **IRON).at(0, .258, q), lathe([(.045, 0), (.045, .05), (.030, .062), (0, .062)], 14, **IRON).at(0, DY, q - .02 * g, rx=g * H), bent(([(-.27, .27, q), (-.20, .42, q), (0, DY, q)], 9), .014, 6, **IRON), bent(([(.27, .27, q), (.20, .42, q), (0, DY, q)], 9), .014, 6, **IRON)] + [lathe([(.016, 0), (.016, .036), (0, .038)], 8, **BRASS).at(math.cos(a) * .318, DY + math.sin(a) * .318, q - .016 * g, rx=g * H) for a in (.62, 1.18, 1.96, 2.52)]
L += [plank(.022, .11, d_ - .32, .003, **OAK).at(w / 2 - .025, .37, 0), plank(.13, .016, d_ - .32, .003, **OAK).at(w / 2 - .075, .425, 0, rz=.12)] # the board the cotton slides in on
put('cotton', *[s.at(x, 0, z) for s in L]); LEN = d_ - .34
parts['card'] += [rings([[(DR * math.cos(a), DR * math.sin(a), g) for a in np.linspace(0, TAU, 36, endpoint=False)] for g in (-LEN / 2, -LEN / 6, LEN / 6, LEN / 2)], deg=60, **C_)] + [rings([[(r * math.cos(a), r * math.sin(a), g) for a in np.linspace(0, TAU, 36, endpoint=False)] for r in (DR, DR - .018, .05)], look=(0, 0, g), **IRON) for g in (-LEN / 2, LEN / 2)] + [rod((0, 0, -d_ / 2 + .05), (0, 0, d_ / 2 - .035), .016, 9, caps=(1, 1), **STEEL)]
q = d_ / 2 - .045; parts['card'] += [tube([(0, 0, q), (.075, .02, q), (.150, .04, q)], [.013, .010, .012], 7, **IRON), lathe([(.010, 0), (.016, .012), (.017, .035), (.012, .065), (0, .068)], 10, **BEECH).at(.150, .04, q - .062, rx=H)]
parts['roller'] = [rings([[(.036 * math.cos(a), .036 * math.sin(a), g) for a in np.linspace(0, TAU, 14, endpoint=False)] for g in (-LEN / 2, LEN / 2)], caps=(1, 1), deg=50, **C_), rod((0, 0, -d_ / 2 + .11), (0, 0, d_ / 2 - .11), .010, 6, **STEEL)]
fl = []; a_ = np.linspace(-.35, 2.0, 16) # a fleece of combed cotton lies on the drum
for i, a in enumerate(a_): r = DR + .010 + .010 * math.sin(i * 1.9) ** 2 - .012 * (i in (0, 15)); fl.append([(r * math.cos(a) + .002 * math.sin(j * 2.3), r * math.sin(a) + .004 * math.sin(i * 2 + j * 1.7), g + .012 * math.sin(i * 1.3) * (j in (0, 8))) for j, g in enumerate(np.linspace(-LEN / 2 + .05, LEN / 2 - .22, 9))])
parts['card'].append(sheet(fl, U=[(a * DR + 1, g + 1) for a in a_ for g in np.linspace(-LEN / 2, LEN / 2, 9)], deg=70, **COTTON)); lap = sheet([[(w / 2 - .02 - .13 * t + .004 * math.sin(j), .440 + .012 * math.sin(t * PI) + .008 * math.sin(j * 1.7 + t * 5) - .016 * (1 - t) ** 4, g) for j, g in enumerate(np.linspace(-.52, .40, 12))] for t in np.linspace(0, 1, 5)], U=[(t * .13 + 1, g + 1) for t in np.linspace(0, 1, 5) for g in np.linspace(-.52, .40, 12)], deg=70, **COTTON); put('cotton', lap.at(x, 0, z))
json.dump(dict(at=[x, DY, z], r=DR + .044, rollers=[.62, 1.18, 1.96, 2.52]), open(HERE + '/out/drum.json', 'w'))

# ---- gallery: two rails, a shelf of bobbins, the cutting table, a basket
for k in ('coatsA', 'coatsB'):
    x, z, w, d_, h = BOX[k]; Y = h - .055
    put('gallery', rod((x, Y, z - d_ / 2 + .02), (x, Y, z + d_ / 2 - .02), .0165, 10, caps=(1, 1), **STEEL))
    for g in (-1, 1): q = z + g * (d_ / 2 - .055); put('gallery', *[tube([(x + s * .020, Y - .02, q), (x + s * .06, Y - .20, q), (x + s * (w / 2 - .035), .035, q)], .0155, 8, **IRON) for s in (-1, 1)], plank(w - .01, .028, .055, .006, **IRON).at(x, .014, q), lathe([(.030, -.022), (.034, -.012), (.034, .012), (.030, .022)], 12, caps=(1, 1), **IRON).at(x, Y, q, rx=H), rod((x - .19, .42, q), (x + .19, .42, q), .009, 6, **IRON))
    put('gallery', rod((x, .42, z - d_ / 2 + .06), (x, .42, z + d_ / 2 - .06), .009, 6, **IRON))
x, z, w, d_, h = BOX['shelf']; lev = [.10, .47, .79, 1.10, 1.42, 1.74]; P_ = wood((.215, .140, .076), .6)
put('gallery', *[plank(w, .024, d_ - .06, .003, **P_).at(x, y - .012, z) for y in lev], plank(w, .028, d_, .005, **P_).at(x, h - .014, z), *[plank(w - .01, h - .03, .030, .004, up=1, **P_).at(x, h / 2 - .014, z + s * (d_ / 2 - .016)) for s in (-1, 0, 1)], plank(.012, h - .06, d_ - .06, 0, up=1, **boards((.215, .140, .076), .12, .7)).at(x - w / 2 + .007, h / 2, z), plank(.022, .085, d_ - .07, .004, **P_).at(x + w / 2 - .02, .045, z))
by = M['BOBBINS'][0]; put('gallery', plank(by[0] + .056 - x - w / 2, .014, .24, .003, **BEECH).at((by[0] + .056 + x + w / 2) / 2, by[1] - .057, by[2])) # a board pulled out of the shelf: one bobbin stands ready on it
def bobbin(n=9, far=False): # stands on its end, origin in its middle, 10 cm high
    c = THREAD; l = [lathe([(.0365, -.050), (.0365, -.0425), (.0295, -.0415)], n, **BEECH), lathe([(.0300, -.0420), (.0318, .0), (.0300, .0420)], n, **c), lathe([(.0365, .0425), (.0365, .050), (.008, .050)], n, **BEECH), disc(.0085, 5, .0504, col=(.03, .02, .012), rough=1, kind='iron')]
    if not far: l = [lathe([(.009, -.050), (.036, -.050), (.037, -.048), (.037, -.045), (.035, -.0425), (.016, -.041)], n, caps=(0, 0), **BEECH), lathe([(.017, -.042), (.026, -.039), (.0305, -.030), (.0325, -.012), (.0328, .010), (.0310, .028), (.026, .039), (.017, .042)], n, **c), lathe([(.016, .041), (.035, .0425), (.037, .045), (.037, .048), (.036, .050), (.0095, .050), (.0085, .046), (.0085, .02), (0, .02)], n, **BEECH), tube([(.0318 * math.sin(a), .010 + .006 * a, .0318 * math.cos(a)) for a in np.linspace(0, 2.2, 7)] + [(.036, .035, -.012), (.0375, .020, -.02)], .0008, 3, **c)]
    return l
parts['bobbin'] = bobbin(16); parts['far'] = bobbin(9, True); rows = []
sh = [y for y in lev]; n = 0
for i, y in enumerate(sh):
    for j in range(24 if i < 5 else 24):
        if j % 2 == (i % 2): continue
        g = -d_ / 2 + .10 + (d_ - .20) * (j + .0) / 23
        if abs(g) < .055: g = .075 * (1 if g >= 0 else -1)
        if n == 60 or (i == 3 and abs(z + g - by[2]) < .16): continue
        rows.append([x + w / 2 - .075, y + .050, z + g, rng.uniform(0, 6), rng.uniform(.80, 1.02)]); n += 1
x, z, w, d_, h = BOX['cut']; put('gallery', *[plank(w, .040, d_ / 4 - .002, .004, **BEECH).at(x, h - .030, z + (i - 1.5) * d_ / 4) for i in range(4)], *[plank(.085, h - .05, .085, .006, up=1, **BEECH).at(x + a * (w / 2 - .13), (h - .05) / 2, z + b * (d_ / 2 - .11)) for a in (-1, 1) for b in (-1, 1)], *[plank(w - .30, .09, .026, .004, **BEECH).at(x, h - .095, z + s * (d_ / 2 - .11)) for s in (-1, 1)], *[plank(.026, .09, d_ - .26, .004, **BEECH).at(x + s * (w / 2 - .13), h - .095, z) for s in (-1, 1)])
WOOL = dict(col=(.066, .072, .086), rough=.95, kind='linen'); CHALK = dict(col=(.42, .42, .40), rough=1, kind='chalk'); g0 = np.linspace(-1, 1, 31); g1 = np.linspace(-1, 1, 11)
def lie(u, v): # the cloth on the cutting table: flat, and over the front edge
    e = v * .60; over = max(0, e - (d_ / 2 + .004)); return (x + u * 1.12 + .006 * math.sin(v * 4), h - .0066 + .0010 * math.sin(u * 9 + v * 3) * (over == 0) - over * .96, z + min(e, d_ / 2 + .002) - .02 * 0)
put('gallery', sheet([[lie(u, v) for u in g0] for v in np.concatenate([np.linspace(-.80, .90, 8), [.925, .94, 1.0, 1.08]])], U=[(u * 1.12 + 2, v * .6 + 2) for v in np.concatenate([np.linspace(-.80, .90, 8), [.925, .94, 1.0, 1.08]]) for u in g0], deg=80, **WOOL))
def chalk(pts, n=22, close=False): c = curve(pts, n); return ribbon([(x + a, h - .0055 + .0010 * math.sin(a / 1.12 * 9 + b / .6 * 3), z + b) for a, b in c], .0048, (0, 1, 0), **CHALK)
body = [(-.62, -.17), (-.60, -.10), (-.56, .0), (-.60, .10), (-.62, .17)] # a back, a front and two sleeves, laid out as a cutter does. The back is as broad as a woman's
for pts, k in (([(-.94, -.02), (-.98, -.10), (-.93, -.20), (-.70, -.235), (-.40, -.20), (-.10, -.265), (.10, -.30)], 26), ([(.10, -.30), (.12, -.15), (.10, 0)], 9), ([(.10, 0), (-.40, 0), (-.94, -.02)], 9), ([(-.90, .10), (-.97, .17), (-.93, .26), (-.70, .30), (-.40, .27), (-.10, .33), (.08, .36)], 26), ([(.08, .36), (.10, .22), (.08, .08)], 9), ([(.08, .08), (-.40, .08), (-.90, .10)], 9), ([(.30, -.22), (.38, -.33), (.52, -.30), (.70, -.24), (.96, -.20)], 18), ([(.96, -.20), (.97, -.10), (.95, -.03)], 7), ([(.95, -.03), (.70, -.02), (.52, .0), (.38, .02), (.30, -.08), (.30, -.22)], 18), ([(.30, .16), (.38, .06), (.52, .09), (.70, .13), (.96, .16)], 18), ([(.96, .16), (.97, .25), (.95, .33)], 7), ([(.95, .33), (.70, .35), (.52, .37), (.38, .38), (.30, .29), (.30, .16)], 18)): put('gallery', chalk(pts, k))
for a, b in ((-.70, -.12), (-.30, -.12), (.62, -.14), (-.66, .20), (.62, .23)): put('gallery', chalk([(a - .06, b), (a, b + .002), (a + .06, b)], 3), chalk([(a - .0, b - .03), (a, b), (a, b + .03)], 3))
put('gallery', plank(.92, .007, .036, .001, **BEECH).at(x + .62, h - .0035, z - .42, ry=.02), plank(.045, .010, .028, .003, col=(.42, .42, .40), rough=1, kind='chalk', W=.01).at(x + .22, h - .002, z + .06, ry=.7), *[s.at(x + a, h - .009, z + b) for a, b in ((-.52, -.12), (-.30, .20), (.72, -.13)) for s in (lathe([(.036, 0), (.038, .004), (.038, .018), (.034, .023), (.012, .025), (.009, .034), (.013, .042), (.008, .048), (0, .049)], 16, **IRON),)])
x, z, w, d_, h = BOX['basket']
def oval_(y, k, n=30): return [(x + k * (w / 2 - .035) * np.sign(math.sin(t)) * abs(math.sin(t)) ** .62, y, z + k * (d_ / 2 - .035) * np.sign(math.cos(t)) * abs(math.cos(t)) ** .62) for t in np.linspace(0, TAU, n, endpoint=False)]
put('gallery', rings([oval_(y, k) for y, k in ((.02, .82), (.20, .88), (.45, .94), (.70, .985), (.86, 1.0))], deg=60, **WICKER), rings([oval_(y, k) for y, k in ((.86, .975), (.60, .95))], look=(0, 0, 0), **WICKER), *[tube(oval_(y, k, 40) + oval_(y, k, 40)[:1], r, 7, (0, 0), **{**WICKER, 'kind': 'rush'}) for y, k, r in ((.87, .99, .024), (.028, .83, .022), (.45, .945, .012))])
for s in (-1, 1): put('gallery', bent(([(x + s * (w / 2 - .035), .72, z - .13), (x + s * (w / 2 - .018), .80, z - .10), (x + s * (w / 2 - .016), .83, z), (x + s * (w / 2 - .018), .80, z + .10), (x + s * (w / 2 - .035), .72, z + .13)], 13), .014, 6, **{**WICKER, 'kind': 'rush'}))
r2 = np.random.default_rng(3)
for i in range(4): # folded linen in it, four piles
    a, b = x + (-.25 if i % 2 else .25), z + (-.21 if i < 2 else .21)
    for j in range(4): t = .032; put('gallery', plank(.44 - .006 * j, t - .002, .36 - .008 * (j % 2), .013, **(WHITE if (i + j) % 3 else LINEN)).at(a + r2.uniform(-.006, .006), .800 + (j + .5) * t, b + r2.uniform(-.006, .006), ry=r2.uniform(-.025, .025)))

# ---- press hall. The bale press: four posts, an iron box at waist height open at the front, a screw, a plate
x, z, w, d_, h = BOX['press']; px, pz = w / 2 - .15, d_ / 2 - .15; L = []; rivets = lambda pts, ax: [lathe([(.013, 0), (.011, .006), (0, .009)], 6, **IRON).at(*p, rx=H * (ax[2]), rz=-H * ax[0]) for p in pts]
for a in (-1, 1):
    for b in (-1, 1): L += [plank(.018, h - .06, .17, .003, **IRON).at(a * px, h / 2, b * pz), plank(.15, h - .06, .016, .003, **IRON).at(a * px, h / 2, b * pz + .078), plank(.15, h - .06, .016, .003, **IRON).at(a * px, h / 2, b * pz - .078), plank(.29, .040, .29, .008, **IRON).at(a * px, .020, b * pz)] + [lathe([(.022, 0), (.022, .020), (.010, .026), (0, .026)], 6, deg=20, **IRON).at(a * px + i * .105, .040, b * pz + j * .105) for i in (-1, 1) for j in (-1, 1)]
for y in (h - .16, ): L += [plank(w - .02, .30, .05, .006, **IRON).at(0, y, s * .13) for s in (-1, 1)] + [plank(.05, .24, d_ - .02, .006, **IRON).at(s * px, y - .0, 0) for s in (-1, 1)] + [plank(w - .04, .026, .44, .004, **IRON).at(0, y + s * .145, 0) for s in (-1, 1)]
L += rivets([(px * s + g * .05, h - .16 + v * .09, .156) for s in (-1, 1) for g in (-1, 1) for v in (-1, 1)] + [(i * .22, h - .16 + v * .115, .156) for i in range(-3, 4) for v in (-1, 1)], (0, 0, 1))
L += [lathe([(.049, h - .640), (.118, h - .640), (.125, h - .632), (.125, h - .600), (.105, h - .590), (.105, h - .30)], 20, **IRON), lathe([(.17, h - .345), (.17, h - .315), (.10, h - .312)], 20, **IRON)] # the cylinder in the head
# the box: planks inside, iron outside, the front only up to the bed
bx, bz, b0, b1, bf = px - .06, pz - .03, .30, 1.16, .62; BD = boards((.105, .062, .034), .16, .55); parts['bed'] = []
L += [plank(2 * bx, .06, 2 * bz, .004, **BD).at(0, b0, 0), plank(2 * bx, b1 - b0, .045, .003, up=0, **BD).at(0, (b0 + b1) / 2, -bz)] + [plank(.045, b1 - b0, 2 * bz, .003, up=2, **BD).at(s * bx, (b0 + b1) / 2, 0) for s in (-1, 1)] + [plank(2 * bx, bf - b0, .045, .003, up=0, **BD).at(0, (b0 + bf) / 2, bz)]
for y in (b0 + .08, bf - .05, b1 - .04): L += [plank(.014, .065, 2 * bz + .06, .003, **IRON).at(s * (bx + .029), y, 0) for s in (-1, 1)] + [plank(2 * bx + .07, .065, .014, .003, **IRON).at(0, y, -bz - .029)] + ([plank(2 * bx + .07, .065, .014, .003, **IRON).at(0, y, bz + .029)] if y < bf else []) + rivets([(i * .3, y, bz + .036) for i in range(-3, 4)] if y < bf else [], (0, 0, 1))
L += [plank(.10, b0, .10, .006, up=1, **IRON).at(a * .5, b0 / 2, b * .55) for a in (-1, 1) for b in (-1, 1)]
nn = (17, 11); bedc = [[(u * (bx - .03), .545 + .030 * math.cos(u * 1.4) * math.cos(v * 1.4) + .014 * math.sin(u * 11 + v * 5) + .011 * math.sin(v * 13 - u * 4), v * (bz - .03)) for u in np.linspace(-1, 1, nn[0])] for v in np.linspace(-1, 1, nn[1])]; L.append(sheet(bedc, U=[(u * bx + 2, v * bz + 2) for v in np.linspace(-1, 1, nn[1]) for u in np.linspace(-1, 1, nn[0])], deg=80, **COTTON))
# a wheel at its side, a belt pulley, the shaft over the head
L += [rod((-w / 2 + .03, h - .05, 0), (w / 2 - .005, h - .05, 0), .024, 10, caps=(1, 1), **STEEL)]; L += [s.at(w / 2 - .055, 1.78, 0) for s in [ring(.40, .022, 32, 6, wide=.030, **IRON), ring(.055, .020, 14, 6, wide=.035, **IRON)] + [tube([(0, .05 * math.cos(a), .05 * math.sin(a)), (0, .39 * math.cos(a), .39 * math.sin(a))], [.018, .012], 6, **IRON) for a in np.arange(6) / 6 * TAU]]
put('press', *[s.at(x, 0, z) for s in L])
parts['ram'] = [rod((0, 0, 0), (0, 1, 0), .046, 14, **STEEL)] # as long as src/gear.js makes it
parts['plate'] = [plank(2 * bx - .07, .050, 2 * bz - .06, .005, **IRON).at(0, .025, 0)] + [plank(2 * bx - .16, .085, .040, .005, **IRON).at(0, .092, s * .42) for s in (-1, 0, 1)] + [plank(.040, .085, 2 * bz - .16, .005, **IRON).at(s * .62, .092, 0) for s in (-1, 0, 1)] + [lathe([(.15, .05), (.15, .16), (.10, .20), (.075, .27), (0, .27)], 18, **IRON)] + [plank(.012, .016, 2 * bz - .062, .002, col=(.007, .007, .007), rough=.9, kind='iron').at(i * .32, -.004, 0) for i in range(-3, 4)]
json.dump(dict(at=[x, 0, z], up=1.92, down=.93, bed=[x, .58, z]), open(HERE + '/out/press.json', 'w'))
# the belt that carries cotton to it: open below
x, z, w, d_, h = BOX['belt']; R_ = .052; y = h - R_ - .006; ex = w / 2 - R_ - .03; BELT = dict(col=(.175, .140, .092), rough=.8, kind='linen')
L = [plank(w, .105, .026, .004, **PINE).at(0, h - .068, s * (d_ / 2 - .014)) for s in (-1, 1)] + [plank(.080, h - .02, .080, .005, up=1, **PINE).at(a * (w / 2 - .34) * k, (h - .02) / 2, b * (d_ / 2 - .068)) for a, k in ((-1, 1), (1, 1), (0, 1)) for b in (-1, 1)] + [plank(.050, .075, d_ - .12, .004, **PINE).at(a * (w / 2 - .34), h - .225, 0) for a in (-1, 0, 1)]
for s in (-1, 1): L += [rod((s * ex, y, -d_ / 2 + .005), (s * ex, y, d_ / 2 - .005), .016, 8, caps=(1, 1), **STEEL), rod((s * ex, y, -d_ / 2 + .035), (s * ex, y, d_ / 2 - .035), R_ - .004, 14, caps=(1, 1), **PINE)] + [plank(.09, .09, .016, .004, **IRON).at(s * ex, y, g * (d_ / 2 - .006)) for g in (-1, 1)]
a_ = np.linspace(H, -H, 7); loop = [(ex + R_ * math.cos(a), y + R_ * math.sin(a)) for a in a_] + [(0, y - R_ - .012)] + [(-ex - R_ * math.cos(a), y - R_ * math.sin(a)) for a in a_] + [(0, y + R_ - .004)]; loop.append(loop[0]); s_ = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(loop), axis=0).T))]); s_ = s_ / s_[-1] * 7.8
for face_ in (0, .004): b = sheet([[(X, Y, g) for g in np.linspace(-d_ / 2 + .05, d_ / 2 - .05, 3)] for X, Y in loop], U=[(g + 1, t) for t in s_ for g in np.linspace(-d_ / 2 + .05, d_ / 2 - .05, 3)], deg=50, **BELT); L.append(b)
L[-1].F = L[-1].F[:, ::-1]; L[-1].N = -L[-1].N; L += [plank(.010, .012, d_ - .11, .003, **IRON).at(i * .62 + .2, h - .003 - .006, 0) for i in range(-3, 3)]
put('press', *[s.at(x, 0, z) for s in L])
# the bin of seeds
x, z, w, d_, h = BOX['bin']; BD = boards((.235, .160, .090), .17, .72); t = .034
put('press', *[plank(w - .05, h - .05, t, .003, up=0, **BD).at(x, h / 2 + .015, z + s * (d_ / 2 - .045)) for s in (-1, 1)], *[plank(t, h - .05, d_ - .10, .003, up=2, **BD).at(x + s * (w / 2 - .045), h / 2 + .015, z) for s in (-1, 1)], *[plank(.075, h, .075, .005, up=1, **PINE).at(x + a * (w / 2 - .038), h / 2, z + b * (d_ / 2 - .038)) for a in (-1, 1) for b in (-1, 1)], *[plank(.020, .055, d_ - .14, .002, **IRON).at(x + s * (w / 2 - .016), y, z) for s in (-1, 1) for y in (.26, h - .20)], *[plank(w - .14, .055, .020, .002, **IRON).at(x, y, z + s * (d_ / 2 - .016)) for s in (-1, 1) for y in (.26, h - .20)], sheet([[(x + u * (w / 2 - .055), h - .20 + .10 * math.exp(-(u * 1.4) ** 2 - (v * 1.5) ** 2) + .012 * math.sin(u * 9 + v * 7), z + v * (d_ / 2 - .055)) for u in np.linspace(-1, 1, 13)] for v in np.linspace(-1, 1, 15)], U=[(u + 1, v + 1.5) for v in np.linspace(-1, 1, 15) for u in np.linspace(-1, 1, 13)], deg=80, col=(.115, .098, .070), rough=.9, kind='seeds'))
# the hoist: a platform on a carriage that runs in two rails at the wall, a counterweight, wheels under the ceiling
P = M['PLATFORM']; cx, cz = (P['x0'] + P['x1']) / 2, (P['z0'] + P['z1']) / 2; W_, D_ = P['x1'] - P['x0'], P['z1'] - P['z0']; rx, _, rz = M['ROPE']; KX, KZ = -11.6, -12.7
RX = P['x0'] - .055; L = [plank(.05, 5.18, .070, .004, **IRON).at(RX - .045, 2.59, cz + s * .62) for s in (-1, 1)] + [plank(.035, 5.18, .016, .002, **IRON).at(RX - .010, 2.59, cz + s * .62 + g * .03) for s in (-1, 1) for g in (-1, 1)] + [plank(.05, .05, 1.34, .004, **IRON).at(RX - .045, y, cz) for y in (1.7, 3.4, 5.13)]
def sheave(X, Y, Z, yaw, r=.115): return [s.at(X, Y, Z, ry=yaw) for s in [ring(r, .020, 20, 6, wide=.024, **IRON), ring(.022, .016, 10, 5, wide=.026, **IRON), rod((-.06, 0, 0), (.06, 0, 0), .012, 7, caps=(1, 1), **STEEL)] + [rod((0, .02 * math.cos(a), .02 * math.sin(a)), (0, (r - .01) * math.cos(a), (r - .01) * math.sin(a)), .010, 5, **IRON) for a in np.arange(5) / 5 * TAU] + [plank(.012, .30, .06, .003, **IRON).at(s_ * .045, .09, 0) for s_ in (-1, 1)] + [plank(.14, .020, .12, .004, **IRON).at(0, .232, 0)]]
yaw = math.atan2(KX - rx, KZ - rz); SY = 4.95; L += sheave(rx + .115 * math.sin(yaw), SY, rz + .115 * math.cos(yaw), yaw) + sheave(KX - .115 * math.sin(yaw), SY, KZ - .115 * math.cos(yaw) + .0, yaw)
L += [tube([(rx + .115 * math.sin(yaw), SY + .118, rz + .115 * math.cos(yaw)), (KX - .115 * math.sin(yaw), SY + .118, KZ - .115 * math.cos(yaw))], .024, 8, (0, 0), **ROPE)]
L += sheave(P['x0'] - .02 + .115, SY, cz, H) + sheave(KX - .215, SY, KZ, H) + [tube([(P['x0'] - .02 + .115, SY + .118, cz), (KX - .215, SY + .118, KZ)], .008, 6, (0, 0), **{**STEEL, 'col': (.10, .10, .10)})] # the wire from the weight to the carriage
L += [ring(.050, .011, 18, 7, **IRON).at(rx, .062, rz, ry=.7), plank(.20, .018, .14, .004, **IRON).at(rx, .009, rz)] + screws([(rx + a * .08, .018, rz + b * .05) for a in (-1, 1) for b in (-1, 1)], .011, .008, **IRON) # a ring in the floor
for k, (r, y, a0) in enumerate(((.034, .105, 0), (.036, .148, 1.4), (.034, .190, 2.6))): L.append(tube([(rx + r * math.cos(a0 + a), y + .006 * math.sin(a * 2) + .004 * a, rz + r * math.sin(a0 + a)) for a in np.linspace(0, TAU * 1.02, 15)], .021, 7, **ROPE)) # the knot
L.append(tube(curve([(rx + .03, .10, rz), (rx + .055, .062, rz + .02), (rx + .02, .040, rz + .05), (rx - .03, .070, rz + .02), (rx, .11, rz)], 11), .022, 7, **ROPE)); L.append(tube(curve([(rx - .02, .15, rz + .03), (rx - .07, .11, rz + .06), (rx - .10, .035, rz + .10), (rx - .17, .024, rz + .20), (rx - .16, .024, rz + .30)], 13), .021, 7, **ROPE))
L += [plank(.045, 5.0, .045, .003, **IRON).at(KX + s * .235, 2.5, KZ) for s in (-1, 1)]
put('press', *L)
parts['platform'] = [plank(W_ - .02, .030, .152, .003, **boards((.235, .165, .098), .5, .7)).at(0, .032, -D_ / 2 + .085 + i * (D_ - .17) / 12) for i in range(13)] + [plank(.055, .11, D_, .004, **IRON).at(s * (W_ / 2 - .16), -.040, 0) for s in (-1, 1)] + [plank(W_, .070, .018, .003, **IRON).at(0, .010, s * (D_ / 2 + .001)) for s in (-1, 1)] + [plank(.018, .070, D_, .003, **IRON).at(s * (W_ / 2 + .001), .010, 0) for s in (-1, 1)]
parts['platform'] += [plank(.05, 1.16, .05, .004, **IRON).at(-W_ / 2 - .005, .58, s * .62) for s in (-1, 1)] + [plank(.05, .06, 1.30, .004, **IRON).at(-W_ / 2 - .005, 1.13, 0), plank(.05, .05, 1.25, .004, **IRON).at(-W_ / 2 - .005, .55, 0)] + [rod((-W_ / 2 - .005, 1.10, s * .66), (W_ / 2 - .05, .045, s * (D_ / 2 - .02)), .011, 7, **IRON) for s in (-1, 1)] + [lathe([(.030, -.014), (.034, 0), (.030, .014)], 12, caps=(1, 1), **STEEL).at(-W_ / 2 - .055, y, s * .62, rx=H) for s in (-1, 1) for y in (.10, 1.05)] + [ring(.030, .008, 12, 5, **IRON).at(-W_ / 2 - .005, 1.18, 0)]
parts['weight'] = [plank(.40, .145, .30, .012, **IRON).at(0, -.225 + .15 * i, 0) for i in range(4)] + [rod((0, -.31, 0), (0, .40, 0), .014, 8, caps=(1, 1), **STEEL), ring(.032, .009, 12, 5, **IRON).at(0, .42, 0)] + [plank(.075, .05, .05, .004, **IRON).at(s * .225, .15, .0) for s in (-1, 1)]
parts['rope'] = [tube([(0, y, 0) for y in np.linspace(0, 1, 4)], .0245, 9, (0, 0), **ROPE)]; parts['cable'] = [rod((0, 0, 0), (0, 1, 0), .007, 6, **{**STEEL, 'col': (.10, .10, .10)})]
json.dump(dict(platform=[cx, 0, cz], weight=[KX, 4.2, KZ], sheave=SY, carriage=[P['x0'] - .005, 1.2, cz], wire=[KX, KZ]), open(HERE + '/out/hoist.json', 'w'))

# ---- choir room: the bench, the harmonium
x, z, w, d_, h = BOX['bench2']; P_ = wood((.165, .098, .052), .45); n = 3 # its back to the choir? They sit with their faces to the south, to the singers
put('choir', plank(w, .034, .33, .007, **P_).at(x, .445, z + .045), plank(w, .032, .10, .005, **P_).at(x, h - .05, z - d_ / 2 + .045), plank(w - .04, .27, .020, .004, **P_).at(x, .74, z - d_ / 2 + .045), plank(w - .04, .055, .024, .004, **P_).at(x, .535, z - d_ / 2 + .048), *[plank(.045, .44, .36, .006, up=1, **P_).at(x + g, .215, z + .03) for g in (-w / 2 + .04, 0, w / 2 - .04)], *[plank(.045, h - .02, .062, .006, up=1, **P_).at(x + g, h / 2 - .01, z - d_ / 2 + .035) for g in (-w / 2 + .04, 0, w / 2 - .04)], plank(w - .2, .050, .025, .004, **P_).at(x, .14, z + .03))
x, z, w, d_, h = BOX['harmonium']; P_ = wood((.092, .047, .022), .36); f = -d_ / 2; IV = dict(col=(.40, .37, .29), rough=.35, kind='ivory'); L = [plank(w - .04, h - .46, .29, .005, **P_).at(0, .43 + (h - .46) / 2, d_ / 2 - .16), plank(w, .034, .36, .008, **P_).at(0, h - .017, d_ / 2 - .18), plank(w - .04, .10, d_ - .04, .006, **P_).at(0, .655, .01), plank(w, .06, d_, .008, **P_).at(0, .03, 0), plank(w - .10, .56, .30, .004, **P_).at(0, .34, d_ / 2 - .19)]
L += [plank(.048, .31, d_ - .04, .008, **P_).at(s * (w / 2 - .034), .765, -.005) for s in (-1, 1)] + [turned([(.030, .06), (.030, .10), (.018, .13), (.028, .22), (.030, .34), (.018, .46), (.028, .52), (.030, .61)], 10, **P_).at(s * (w / 2 - .05), 0, f + .055) for s in (-1, 1)] + [plank(w - .11, .018, .030, .003, **P_).at(0, .716, f + .035)]
K = 35; kw = (w - .15) / K; L += [plank(kw - .0012, .018, .132, .0012, **IV).at((i - (K - 1) / 2) * kw, .722, f + .118) for i in range(K)] + [plank(kw * .52, .012, .084, .002, col=(.010, .009, .009), rough=.35, kind='japan').at((i - (K - 1) / 2 + .5) * kw, .737, f + .142) for i in range(K - 1) if i % 7 not in (2, 6)]
L += [plank(w - .12, .10, .016, .004, **P_).at(0, .80, f + .200, rx=-.25)] + [s.at(X, .800, f + .188, rx=-H - .25) for X in np.linspace(-.52, .52, 9) for s in (lathe([(.008, 0), (.008, .014), (.0165, .018), (.0165, .024), (.012, .028), (0, .029)], 10, **IV),)]
L += [plank(w - .30, .20, .010, .003, **P_).at(0, 1.035, f + .350, rx=-.16), plank(w - .30, .022, .040, .004, **P_).at(0, .932, f + .345)] + [plank(.012, .16, .006, .001, **BRASS).at(i * .30, 1.035, f + .343, rx=-.16) for i in (-1, 1)] + [plank(.29, .014, .22, .003, **P_).at(s * .19, .13, f + .16, rx=.32) for s in (-1, 1)] + [plank(.27, .004, .20, .001, col=(.060, .046, .036), rough=.95, kind='linen').at(s * .19, .139, f + .157, rx=.32) for s in (-1, 1)] + [plank(.40, .32, .008, .002, col=(.090, .035, .028), rough=.95, kind='linen').at(s * .33, .37, d_ / 2 - .345) for s in (-1, 1)] + [plank(.03, .36, .014, .003, up=1, **P_).at(X, .37, d_ / 2 - .350) for X in (-.55, -.11, .11, .55)] + [plank(1.13, .03, .014, .003, **P_).at(0, Y, d_ / 2 - .350) for Y in (.195, .545)]
L += [bent(([(s * .42, .37 - .13, f + .346), (s * .33, .37 - .03, f + .345), (s * .24, .37 + .13, f + .346)], 9), .010, 5, **P_) for s in (-1, 1)] + [bent(([(s * .24, .37 - .13, f + .346), (s * .33, .37 + .03, f + .345), (s * .42, .37 + .13, f + .346)], 9), .010, 5, **P_) for s in (-1, 1)]
L += [q for s in (-1, 1) for q in (tube([(s * .62, .93, f + .33), (s * .64, .955, f + .27), (s * .64, .985, f + .25)], .006, 6, **BRASS), lathe([(.030, 0), (.034, .005), (.012, .008), (.012, .022), (.0095, .022)], 12, **BRASS).at(s * .64, .985, f + .25), lathe([(.0095, .02), (.0090, .085), (.004, .088), (0, .088)], 9, col=(.42, .40, .33), rough=.6, kind='ivory').at(s * .64, .985, f + .25))]
put('choir', *[s.at(x, 0, z) for s in L])

# ---- a chair. Faces +z, 14 of them. Seat of rushes at .465, legs at .19
C = BEECH_ = wood((.120, .066, .033), .46); parts['chair'] = [tube([(s * .190, 0, -.190), (s * .190, .46, -.190), (s * .188, .72, -.200), (s * .184, .945, -.222)], [.0150, .0185, .0170, .0125], 7, **C) for s in (-1, 1)] + [tube([(s * .190, 0, .190), (s * .190, .22, .190), (s * .190, .462, .190)], [.0135, .0190, .0185], 7, **C) for s in (-1, 1)]
parts['chair'] += [plank(.375, hh, .012, .003, **C).at(0, y, zz, rx=-.09) for y, hh, zz in ((.885, .080, -.221), (.745, .062, -.206), (.610, .055, -.199))] + [rod(a, b, .0095, 5, **C) for a, b in [((-.19, y, .19), (.19, y, .19)) for y in (.16, .30)] + [((s * .19, y, -.19), (s * .19, y, .19)) for s in (-1, 1) for y in (.13, .26)] + [((-.19, .20, -.19), (.19, .20, -.19))]]
S4 = .208; seat = [[(u * S4 * (1 - .0 * v), .465 - .012 * (1 - u * u) * (1 - v * v) - .016 * (max(abs(u), abs(v)) > .99), v * S4) for u in (-1, -.93, -.5, 0, .5, .93, 1)] for v in (-1, -.93, -.5, 0, .5, .93, 1)]; parts['chair'] += [sheet(seat, U=[(u + 1, v + 1) for v in (-1, -.93, -.5, 0, .5, .93, 1) for u in (-1, -.93, -.5, 0, .5, .93, 1)], deg=80, **RUSH)] + [plank(.40, .030, .40, .012, **RUSH).at(0, .437, 0)]
parts['string'] = [tube(curve([(-.035, 0, 0), (-.030, .035, .004), (0, .062, .010), (.030, .035, .004), (.035, 0, 0)], 11), .0009, 4, **CORD)]
# a coat hanger, its hook over a rail that runs along z
parts['hanger'] = [tube(curve([(-.0185, -.004, 0), (-.0132, .0135, 0), (0, .0187, 0), (.0135, .0130, 0), (.0186, -.001, 0), (.012, -.016, 0), (0, -.028, 0), (0, -.098, 0)], 15), .0020, 5, **STEEL), tube(curve([(-.195, -.205, .008), (-.11, -.150, 0), (0, -.106, -.006), (.11, -.150, 0), (.195, -.205, .008)], 9), [.006, .009, .011, .012, .012, .012, .011, .009, .006], 6, **BEECH)]

# ---- his shears, 24 cm. Two halves on a screw at 0 0 0, points to +z. They lie on y = 0
def blade(s, y): # the half whose blade opens towards s. Its edge looks to the other one
    k = 13; t = np.linspace(0, 1, k); zz = -.014 + .141 * t; edge = -s * (.0030 - .0022 * t); back = s * (.0178 * (1 - t ** 2.4) + .0010) * np.interp(t, [0, .12, 1], [.92, 1, 1]); T_ = np.interp(t, [0, .1, 1], [.0044, .0042, .0020]); R_ = []
    for a, e, b, h_ in zip(zz, edge, back, T_): m_ = e + (b - e) * .30; R_.append([(e, y + .0003, a), (m_, y + h_, a), (b - s * .0008, y + h_, a), (b, y + h_ * .6, a), (b, y, a), (e, y, a)])
    steel = rings(R_, caps=(1, 1), deg=22, **STEEL); o = [steel]
    hand = -s; big = s > 0; ln = .070 if big else .052; hw = .0205 if big else .0175; rows = 9 # the shank bends up and out into its bow
    shank = curve([(s * .004, y + .0025, -.010), (hand * .004, y + .0040, -.024), (hand * .0105, y + .0085 , -.036), (hand * .0135, .0115, -.044)], rows); w0 = np.linspace(.0085, .0052, rows); o.append(tube(shank, w0, 9, (1, 0), flat=.45, up=(0, 0, 1) if 0 else (1, 0, 0), **JAPAN) if 0 else rings([[(c[0] + a * math.cos(q) * w_ - 0, c[1] + math.sin(q) * .0034, c[2]) for q in np.linspace(0, TAU, 10, endpoint=False)] for (c, w_, a) in ((c, w_, 1) for c, w_ in zip(shank, w0))], caps=(1, 1), deg=60, **JAPAN))
    zc = -.040 - ln / 2; pts = [(hand * (hw + .0010) + hand * hw * math.sin(q) * (1 + .10 * math.cos(q)), .0115 + .0010 * math.cos(q), zc + ln / 2 * math.cos(q)) for q in np.linspace(0, TAU, 27)]; o.append(rings([[(p[0] + nx_ * .0050 * math.cos(a), p[1] + .0062 * math.sin(a), p[2] + nz_ * .0050 * math.cos(a)) for a in np.linspace(0, TAU, 8, endpoint=False)] for p, nx_, nz_ in ((p, math.sin(q) * hand, math.cos(q)) for p, q in zip(pts, np.linspace(0, TAU, 27)))], caps=(0, 0), deg=70, **JAPAN))
    return o
parts['shearA'] = blade(-1, .0002); parts['shearB'] = blade(1, .0046) + [lathe([(.0062, 0), (.0062, .0014), (.0045, .0024), (0, .0024)], 16, **BRASS).at(0, .0086, 0), plank(.0100, .0006, .0010, 0, col=(.02, .015, .008), rough=.8, kind='iron').at(0, .0111, 0, ry=.6)]

json.dump(dict(rows=rows), open(HERE + '/out/shelf.json', 'w'))
# ---- his small lamp. Origin at the top of the wire handle, foot at -.365
TIN = dict(col=(.20, .125, .046), rough=.36, metal=1, kind='metal'); F0 = -.365; l = [lathe([(.050, 0), (.054, .003), (.055, .008), (.055, .040), (.052, .046), (.040, .053), (.026, .058), (.024, .064), (.024, .070)], 26, **TIN).at(0, F0), disc(.050, 20, 0, col=(.05, .03, .012), rough=.5, metal=1, kind='metal').at(0, F0 + .0003, rx=PI), lathe([(.0545, .0375), (.0563, .040), (.0545, .0425)], 26, **TIN).at(0, F0), lathe([(.010, 0), (.010, .008), (.007, .010), (0, .010)], 10, **TIN).at(.036, F0 + .050, 0, rz=-.25)]
l += [lathe([(.024, .068), (.031, .071), (.033, .076), (.033, .082), (.029, .086), (.013, .090), (.010, .097), (.007, .097), (.0065, .090)], 22, **TIN).at(0, F0), plank(.0085, .010, .0016, 0, col=(.02, .017, .014), rough=1, kind='linen').at(0, F0 + .098, 0), rod((.028, F0 + .078, 0), (.052, F0 + .078, 0), .0014, 5, **TIN), lathe([(.0075, 0), (.0080, .0015), (.0075, .003), (0, .003)], 12, **TIN).at(.052, F0 + .078, 0, rz=-H)]
l += [lathe([(.022, .196), (.029, .199), (.031, .204), (.028, .210), (.019, .217), (.019, .228), (.027, .231), (.028, .235), (.020, .243), (.006, .247), (0, .247)], 22, **TIN).at(0, F0), lathe([(.021, .197), (.018, .206), (.018, .215)], 18, look=(0, -1, 0), col=(.02, .014, .008), rough=.8, metal=.4, kind='iron').at(0, F0)]
for s in (-1, 1): l += [tube(curve([(s * .046, F0 + .046, 0), (s * .058, F0 + .066, 0), (s * .060, F0 + .120, 0), (s * .057, F0 + .180, 0), (s * .042, F0 + .213, 0), (s * .018, F0 + .222, 0)], 15), .0052, 8, **TIN), ring(.0052, .0014, 10, 5, **STEEL).at(s * .0655, F0 + .186, 0)]
for y, r in ((.108, .0385), (.170, .0365)): l.append(ring(r, .0009, 26, 4, **STEEL).at(0, F0 + y, 0, rz=H)) # wires round the glass
l.append(tube(curve([(-.0655, F0 + .186, 0), (-.0690, F0 + .235, .004), (-.055, F0 + .305, .003), (-.022, -.010, 0), (0, -.0030, 0), (.022, -.010, 0), (.055, F0 + .305, .003), (.0690, F0 + .235, .004), (.0655, F0 + .186, 0)], 27), .0016, 6, **STEEL)); l.append(rod((-.026, -.0075, 0), (.026, -.0075, 0), .0062, 10, caps=(1, 1), **BEECH)); parts['lamp'] = l
GL = [(.0255, .085), (.030, .092), (.0365, .108), (.0385, .125), (.0375, .145), (.033, .168), (.0265, .186), (.0235, .197)]; parts['glass'] = [lathe(GL, 28, col=(1, 1, 1), rough=.05, kind='iron', deg=80).at(0, F0)]
fz = [(.0008, 0), (.0042, .003), (.0058, .008), (.0056, .014), (.0042, .022), (.0022, .031), (.0004, .038)]; parts['flame'] = [rings([[(r * 1.35 * math.cos(a), y, r * .62 * math.sin(a)) for a in np.linspace(0, TAU, 12, endpoint=False)] for r, y in fz], col=(1, 1, 1), rough=1, kind='iron', deg=80).at(0, F0 + .102)]

out = {}; tot = {}
for k, l in parts.items():
    if not l: continue
    s = add(l); tot[k] = len(s.F)
    for a in 'PNUCMAF': out[f'{k}.{a}'] = getattr(s, a)
np.savez(HERE + '/out/hard.npz', **out); print(tot, sum(tot.values()), round(time.time() - T0, 1), 's')
