# Puts every room together, darkens the corners, and writes out/props.bin for pack.mjs. b.sh props/build.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things import *
import time
t0 = time.time(); PI = math.pi; W, E, N_, S_ = H, -H, 0, PI # which way a thing on that wall has to turn
JACKET, BAND = np.array([1, .75, .40]), np.array([.95, .97, 1]) # the player's own jacket, as in art/her
S1, S2, S3 = (sack(i, 1000) for i in (1, 2, 3))
rooms = {}; moves = {}
# ---- office
P = parcel
rooms['office'] = [counter().at(-2.9, 0, 18.3), book().at(-1.72, 1.05, 18.36, .12), bell().at(-2.12, 1.05, 18.46), tube([(-1.42, 1.05, 18.5), (-1.36, 1.055, 18.36)], .004, 5, 'wood', 0x3a2a20), stove().at(-4.4, 0, 16.9, .7), clock().at(-2.45, 2.60, 16.37), pigeon().at(-2.45, 1.70, 16.3), radiator().at(1.4, 0, 16.3), mirror(1.2, 2.1).at(1.45, 1.2, 21, S_), headblock().at(3.05, 1.82, 20.87, S_),
    pegs(4, .95).at(-.65, 1.66, 21, S_), cap(0x5a5040).at(-.53, 1.63, 20.90, S_, -1.15), sign('still', .42, .42, 0xe8dcc0).at(2.48, 1.60, 20.985, S_, 0, .04), bolts([(2.48, 1.79, 20.985)], .008, .006, 'iron', RED, (0, 0, -1)), broom().at(4.55, .27, 20.88, S_ + .3, .10), stock('bucket', 900).at(4.68, 0, 20.62, .5),
    folded(.40, .30, 4, 5).at(-4.2, 1.05, 18.25, .3), P(.30, .16, .24, 77, .6).at(-3.7, 1.05, 18.22, .25)]
# ---- hall
SH = (4.0, 5.5) # the line shaft under the roof, along z
rooms['hall'] = [carder().at(4, 0, -1.5), press().at(-3, 0, 8.5), bales().at(-5, 0, -6.5), belt(SH, .24, (4.0, .85), .34, .085, -.775, sag=0), belt(SH, .30, (-2.14, 1.72), .26, .085, 9.10, sag=.05, n=9),
    *[add([box(.09, 1.46, .07, 'cast', 0x6a645e, .01).at(4, 6.25, z), box(.20, .16, .11, 'cast', 0x6a645e, .02).at(4, 5.5, z), box(.36, .05, .20, 'cast', 0x6a645e).at(4, 6.96, z)]) for z in (-2.75, 1, 4.75, 8.5)],
    shelf(2.4, 2.1, .31, 1).at(-12, 0, 6.625, W), shelf(2.4, 2.1, .31, 2).at(-12, 0, 10.375, W), shelf(2.4, 2.1, .31, 3).at(12, 0, 2.875, E), shelf(2.0, 2.1, .31, 4).at(-6.2, 0, 16, S_),
    ladder(4.2).at(-7.6, 0, -13.80, 0, -.035), pallet().at(-3.9, .50, -13.93, 0, -.05, .05), pallet().at(-3.75, .52, -13.78, 0, -.07, -.03), *[roll(.13 + .02 * (i % 2), 1.35 + .13 * (i % 3), i).at(1.2 + i * .31, 0, -13.84 + .01 * i, i) for i in range(5)], stock('truck', 1600).at(k=1).at(6.4, 0, -13.68, 0, -.02),
    *[stock('rope', 700).at(k=.21).at(rx=H).at(-11.85, 1.55, z, W) for z in (13.85, 14.45)], *[hook().at(-11.98, 1.72, z, W) for z in (13.85, 14.45)], hoist(7, 4.15).at(9, 4.0, 12.25, .5), hoist(7, 3.75).at(-5, 3.6, -6.5, 1.1),
    straw(1.5, 1.7, .03, 140, 1).at(5.9, 0, -1.5), straw(1.2, 1.4, .03, 80, 8).at(2.1, 0, -1.6), straw(2.4, 1.5, .03, 110, 2).at(-3.0, 0, 9.4), straw(2.4, 1.6, .03, 110, 3).at(-4.6, 0, -5.8), box(1.3, .16, .30, 'wood', 0x6a5440, .01).at(-9.4, .08, 15.84), *[roll(.12, .9 + .1 * i, 9 + i).at(-9.85 + i * .30, .16, 15.85, i) for i in range(4)],
    add([button_box().at(6.45, 1.42, 16, S_), sign('door', .38, .19).at(6.44, 1.80, 15.895, S_)]), gearbox().at(6.45, 1.15, 15.85, S_), box(.41, .22, .015, 'planks', 0x8a7a64, .003).at(6.44, 1.80, 15.906)]
# ---- plant room
rooms['plant'] = [box(2.16, .16, 1.76, 'rust', 0x8a7f78, .01).at(-19.2, .16, 1.7), boiler().at(-19.2, .08, 1.7, PI - .5), generator().at(-17, .12, -4.7), motorbase().at(-12.3, 0, 1.0, E), breaker().at(-21, 1.35, -1.5, W),
    stock('bucket', 900).at(-12.66, 0, -5.66, 1), add([tube([(0, .28, 0), (.0, 1.25, -.05)], .016, 7, 'wood', 0x8a7258), slab([(-.11, .30), (.11, .30), (.12, .06), (.07, 0), (-.07, 0), (-.12, .06)], .008, 'cast', 0x6a625a)]).at(-20.55, .02, -5.83, .15, -.03), lump(.7, .16, .5, 'jute', 0x3c3836, .7, 10, 8, .10, 12, 2).at(-20.4, .05, -5.6)]
# ---- his room
A, B_ = 15.4, 16.62
def sewn(): # what is under the needle: the sleeve that jacket has not got yet
    def f(u, v): x = -.13 + (u - .5) * .20 + .02 * math.sin(v * 5); z = -.12 + v * .58; e = .31; y = .052 + .010 * math.sin(u * 9 + v * 6) if z < e else .046 - (z - e) * 2.4; return np.array([x + (.05 * (z - e) if z > e else 0), y, min(z, e + .012 + .02 * math.sin(u * 8) * (z > e))])
    g = grid(f, 12, 26, 'cloth', JACKET, 2.4, (.2, .6)); g.F = g.F[:, ::-1]; g = g.smooth(); v = np.repeat(np.arange(27), 13); g.C[(v > 16) & (v < 21)] = BAND; return g
one = add([machine(), sewn()]); handw = (A + .225, 1.05, -10.05); tread = (A + .225, .33, -10.05)
rooms['loft'] = [table(3.0, .60).at(15.4, 0, -10.05), one.at(A, .88, -10.05), machine().at(B_, .88, -10.05), handwheel().at(B_ + .225, 1.05, -10.05), *[treadle().at(k=1).at(x, 0, -10.05) for x in (A + .06, B_ + .06)], belt((0, 0), .145, (0, .72), .068, .012, 0, n=8).lay('leather').at(*tread, H), belt((0, 0), .145, (0, .72), .068, .012, 0, n=8).lay('leather').at(B_ + .225, .33, -10.05, H), pulley(.145, .02, 6, 'cast', 0x5c5650, .014, 20).at(B_ + .225, .33, -10.05, H), pedal().at(B_ + .06, .13, -10.05, 0, .12),
    form().at(14.12, 0, -10.72, .15), coat(3, .28, 2000).at(14.12, 0, -10.72, .15), form().at(15.98, 0, -10.72, -.08), coat(5, .88, 1700, 'cloth', JACKET, (1, 0), .5, stripe=BAND, neck=0x34383e).at(15.98, 0, -10.72, -.08), form().at(14.98, 0, -10.74, .06), coat(7, .42, 1700, 'cloth', 0x2c2826, (0, 1), .4).at(14.98, 0, -10.74, .06),
    spoolrack().at(15.35, 1.92, -11), stock('doll', 1000).at(k=.17).at(14.12, .88, -9.98, .25), add([box(.34, .012, .22, 'wood', 0x8a6a4a, .003), *[box(.34, .05, .012, 'wood', 0x7a5c42, .003).at(0, .025, s_ * .11) for s_ in (-1, 1)], *[box(.012, .05, .22, 'wood', 0x7a5c42, .003).at(s_ * .17, .025) for s_ in (-1, 1)]]).at(16.08, .886, -9.92, .2), *[spool(.034, .09).at(16.08 + x, .92, -9.92 + z, 0, a, a) for x, z, a in ((-.08, 0, .5), (.03, .04, -.8), (.07, -.04, 1.2), (-.02, -.05, .9))], *[spool(.030, .085).at(x, .88, z) for x, z in ((14.62, -9.90), (14.70, -10.02), (14.78, -9.88), (14.92, -10.10))], shears(1.2, .5).at(rx=-H).at(14.78, .892, -10.0 + .22, .6), stock('can', 900).at(k=.8).at(17.0 - .22, .88, -9.9, 1.0),
    parcels().at(19.8, 0, -3), crankboard().at(21, 1.5, -6.5, E), hook().at(12.3, 1.9, -5.2, W),
    box(2.62, .16, .03, 'planks', 0x8a7a64, .005).at(18.24, 1.72, -10.985), *[headblock().at(17.10 + i * .38, 1.86, -10.87) for i in range(7)], *[(S1, S2, S3)[i % 3].tint(np.ones(3) * (1 - .055 * i)).at(17.10 + i * .38, 1.86 + .008 * (i % 2), -10.87, .10 * math.sin(i * 2.3)) for i in range(6)],
    straw(1.5, .9, .20, 160, 5).at(20.45, 0, -10.6), straw(3.0, 2.4, .03, 150, 6).at(16.8, 0, -6.4, .4), straw(3.2, .9, .10, 130, 7).at(15.4, 0, -10.0), straw(1.6, 1.4, .03, 110, 9).at(18.4, 0, -3.6),
    sign('pattern', .62, 1.24, 0xf0e4cc).at(13.6, 1.62, -2.012, S_, 0, .03), sign('pattern', .62, 1.24, 0xc0b498).at(14.32, 1.55, -2.010, S_, 0, -.05), box(1.5, .5, .02, 'planks', 0x8a7a64, .005).at(15.62, 1.70, -2.01, S_), *[add([shears(1.0 + .28 * i, .10 + .05 * (i % 3)), nail().at(0, .13 * (1 + .28 * i), -.02)]).at(16.2 - i * .27 - .02 * i * i, 1.78 - .02 * i, -2.04, S_) for i in range(5)],
    shelf(2.4, 2.1, .31, 6).at(12.3, 0, -9.35, W)]
# ---- what moves, each round its own middle: name -> (soup, place)
box_new = parcel(.46, .32, .36, 200, .0, False, True) + sign('label', .22, .11).at(.05, .17, .1885) + sign('label', .20, .10).at(rx=-H).at(-.02, .3255, .03, .15)
moves = {'box': (box_new, (-2.62, 1.05, 18.28)), 'sack': (S1, (3.05, 1.82, 20.87)), 'lever': (lever(), (-20.87, 1.35, -1.5)), 'button': (button(), (6.45, 1.42, 15.915)), 'crank': (crank(), (6.45, 1.15, 15.82)),
    'drum': (roller(.52, 1.12, 34, 16) + pulley(.34, .07, 5, 'cast', 0x6a645e).at(z=.725), (4, .85, -1.5)), 'worker': (roller(.095, 1.12, 9, 16, h=.026), (0, 0, 0)), 'doffer': (roller(.27, 1.12, 22, 14, h=.024), (4.95, .62, -1.5)),
    'fly': (flywheel(), (-12.57, .98, .35)), 'rotor': (pulley(.10, .09, 4, 'iron', STEEL, .02, 16) + rod(.02, .12, 8, 'iron', STEEL).at(rx=H, z=-.10), (-12.57, .42, 1.65)), 'presswheel': (pulley(.26, .08, 5, 'cast', 0x6a645e), (-2.14, 1.72, 9.10)),
    'shaft': (add([tube([(0, 0, -5.6 - 0), (0, 0, 6.8)], .032, 10, 'iron', STEEL), pulley(.24, .10, 5, 'cast', 0x6a645e).at(z=-2.775 - .0), pulley(.30, .10, 5, 'cast', 0x6a645e).at(z=7.10 - .0), pulley(.34, .10, 6, 'cast', 0x6a645e).at(z=2.0)]), (4, 5.5, 2.0)),
    'window': (window(), (1.4, 1.625, 16.15)),
    'tread': (pulley(.145, .02, 6, 'cast', 0x5c5650, .014, 20).at(ry=H) + rod(.012, .10, 6, 'iron', STEEL).at(rz=H, x=.0), tread), 'hand': (handwheel(), handw), 'needle': (rod(.0022, .05, 5, 'iron', STEEL, .0005) + rod(.0065, .06, 6, 'iron', STEEL).at(y=.045), (A - .13, .935, -10.05)), 'pedal': (pedal(), (A + .06, .13, -10.05))}

# ---- darker where things meet. Rays from every point, against the room and everything in it
FL = [((-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60))]
def walls(x0, x1, z0, z1, h): return [((x0, 0, z0), (x1, 0, z0), (x1, h, z0), (x0, h, z0)), ((x0, 0, z1), (x1, 0, z1), (x1, h, z1), (x0, h, z1)), ((x0, 0, z0), (x0, 0, z1), (x0, h, z1), (x0, h, z0)), ((x1, 0, z0), (x1, 0, z1), (x1, h, z1), (x1, h, z0))]
WALLS = {'office': (-5, 5, 16.3, 21, 3), 'hall': (-12, 12, -14, 16, 7), 'plant': (-21, -12.3, -6, 3, 3.6), 'loft': (12.3, 21, -11, -2, 6.4)}
r = np.random.default_rng(1); D = r.normal(size=(20, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
def shade(s, near, reach=.55): # near: soups that throw it
    a = add(near); q = [p for p in FL]; V = a.P.tolist(); F = a.F.tolist()
    for f in q: o = len(V); V += list(f); F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    bv = BVHTree.FromPolygons(V, F); key = np.concatenate([np.round(s.P / .004), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx))
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; o = Vector(p + m * .006); d = D + m * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0
        for v in d:
            h = bv.ray_cast(o, Vector(v), reach)[3]
            if h is not None: hit += 1 - h / reach
        out[n] = hit / len(D)
    k = 1 - np.clip(out * 1.35, 0, .93); k = k[inv.reshape(-1)]; e = np.linalg.norm(s.P[s.F] - s.P[np.roll(s.F, 1, 1)], axis=2).max(1); big = np.zeros(len(s.P)); [np.maximum.at(big, s.F[:, i], e) for i in range(3)]; k = np.maximum(k, .55 * np.clip((big - .12) / .2, 0, 1)); up = np.clip(s.N[:, 1], 0, 1); dirt = 1 - .22 * np.clip(1 - s.P[:, 1] / .5, 0, 1); s = s.copy(); cloth = np.isin(s.K, [L['signs'], L['signs2']]); s.C = np.clip(s.C, 0, 1) * np.sqrt(k * dirt)[:, None] * (1 + .10 * np.clip(wob(s.P, 2.2, 1, 5), -1, 1) * ~cloth)[:, None]; return s
def seen(s, near, reach=.10): # drops every triangle shut in on all sides: against a wall, under a pile, in a joint
    a = add(near); bv = BVHTree.FromPolygons(a.P.tolist(), a.F.tolist()); T = s.P[s.F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); keep = np.zeros(len(T), bool)
    for i, (t, m) in enumerate(zip(T, n)):
        for w in ((.34, .33, .33), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8)):
            p = Vector(w @ t + m * .002)
            if any(bv.ray_cast(p, Vector(d), reach)[3] is None for d in D + m * 1.05): keep[i] = True; break
    s = s.copy(); s.F = s.F[keep]; print(f'    hidden {(~keep).sum()}', flush=True); return s
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
UV = 24 # how many tiles the 16 bits of a place on the surface span; the same number is in props.js
meta = {}; blob = bytearray(); total = 0
def write(name, s, pivot):
    global total
    if s.U.max() > UV: print('   uv too far', s.U.max(), [k for k, v in L.items() if s.K[s.U.max(1).argmax()] == v])
    s.C = np.clip(s.C, 0, 1); key = np.concatenate([np.round(s.P * 2e4), np.round(s.N * 60), np.round(s.U * 4096), np.round(s.C * 90), s.K[:, None]], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), np.clip(np.round(s.U[idx] / UV * 65535), 0, 65535).astype('<u2'), np.concatenate([np.round(s.C[idx] * 255), s.K[idx][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob), 'pivot': list(map(float, pivot))}; total += len(F)
    for x in a: blob.extend(x.tobytes())
    lo, hi = s.P.min(0) + pivot * (name in moves), s.P.max(0) + pivot * (name in moves); print(f'{name:11}{len(F):7} tris {len(idx):7} points  {np.round(lo, 2)} {np.round(hi, 2)}', flush=True)
for k, l in rooms.items():
    s = add(l); wall = add([make(f, np.zeros((4, 3)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)], 'wood', 0xffffff) for f in walls(*WALLS[k])]); ground = make(FL[0], np.zeros((4, 3)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)], 'wood', 0xffffff); write(k, seen(shade(s, [s, wall] + [m.at(*p) for m, p in moves.values()]), [s, wall, ground]), np.zeros(3)); print('   ', round(time.time() - t0, 1), 's', flush=True)
for k, (s, p) in moves.items(): s = shade(s.at(0, 9, 0), [s.at(0, 9, 0)], .25).at(0, -9, 0); write(k, seen(s, [s]), np.array(p, float))
open(OUT + 'props.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'props.json', 'w')); print('total', total, round(time.time() - t0, 1), 's')
