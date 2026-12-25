"""The inside of the van: every part of it, sorted by what it is made of.   art/b.sh cab/build.py   gives out/cab.blend"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *
reset(); CX = .40
def mirrored(objs):
    for o in objs:
        c = o.copy(); bpy.context.collection.objects.link(c); c.scale = (-1, 1, 1); c.location = (2 * CX - o.location.x, o.location.y, o.location.z); c.name = o.name + '_r'; PARTS[o['surface']].append(c)
made = lambda f: (lambda before: (f(), [o for l in PARTS.values() for o in l if o.name not in before])[1])({o.name for l in PARTS.values() for o in l})

# ---- the windscreen: one bent pane with round corners, everything in front of her follows it
def W(u, v): u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return np.stack([CX + u * (.80 - .11 * v), -.297 + .59 * v, -.87 + .235 * v + .13 * np.abs(u) ** 2.6 - .012 * np.sin(np.pi * np.clip(v, 0, 1))], -1)
def WN(u, v): e = 1e-3; return unit(np.cross(W(u + e, v) - W(u - e, v), W(u, v + e) - W(u, v - e)))
def dense(pts, step):
    out = []; pts = np.asarray(pts, float)
    for a, b in zip(pts, np.roll(pts, -1, 0)): n = max(1, int(np.linalg.norm(b - a) / step)); out += [a + (b - a) * i / n for i in range(n)]
    return np.array(out)
def off(pts, d): t = unit(np.roll(pts, -1, 0) - np.roll(pts, 1, 0)); return pts + np.stack([t[:, 1], -t[:, 0]], 1) * d
rim = dense(rounded(1.5, .635, .105, 9), .035)
on = lambda q, h=0: W(q[:, 0] / .75, q[:, 1] / .635 + .5) + WN(q[:, 0] / .75, q[:, 1] / .635 + .5) * h
def around(name, surface, section, sharp=50): grid(name, surface, np.stack([on(off(rim, d), h) for d, h in section], 1), True, False, sharp=sharp)
around('frame', 'paint', [(-.002, -.012), (-.002, .011), (.002, .016), (.008, .0175), (.026, .019), (.046, .026), (.062, .031), (.072, .030), (.079, .023), (.082, .008), (.084, -.03)])
around('gum', 'black', [(.004, .0), (.004, .013), (0, .0185), (-.006, .0205), (-.012, .0185), (-.0165, .013), (-.019, .005), (-.019, -.003)])
n = 48; U, Vv = np.meshgrid(np.linspace(-1.02, 1.02, n), np.linspace(-.01, 1.01, 20)); grid('screen', 'glass', W(U, Vv), uv=lambda i, j: (j / (n - 1), i / 19))

# ---- roof: cloth pulled over three bows, a seam at each
def roof(x, z): return .388 - .125 * np.abs((x - CX) / .80) ** 3.6 - .010 * np.abs(np.sin((z + .60) / .345 * np.pi)) ** .6 - .024 * smooth(-.52, -.60, z)
xs, zs = np.meshgrid(CX + np.sin(np.linspace(-1.44, 1.44, 44)) * .80, np.linspace(-.603, .47, 60)); w = np.array([[noise.noise((x * 5, z * 5, 3)) * .003 + noise.noise((x * 17, z * 3, 8)) * .0012 for x, z in zip(a, b)] for a, b in zip(xs, zs)]); grid('lining', 'cloth', np.stack([xs, roof(xs, zs) + w, zs], -1), flip=True, uv=lambda i, j: (xs[i, j], zs[i, j]))
for z in (-.255, .09): x = CX + np.sin(np.linspace(-1.4, 1.4, 40)) * .795; sweep('seam', 'cloth', np.stack([x, roof(x, np.full(40, z)) - .001, np.full(40, z)], 1), ring(.0035, 6), (0, -1, 0))
x = np.linspace(-.30, 1.10, 36); sweep('bead', 'paint', np.stack([x, .357 - .10 * np.abs((x - CX) / .74) ** 5, -.592 + .05 * np.abs((x - CX) / .74) ** 3], 1), ring(.011, 8, 1.5, .8), (0, -1, .35))
F = frame((0, -1, 0), (0, 0, 1)); lathe('dome', 'steel', [(.0, .010), (.040, .010), (.047, .008), (.055, .002), (.056, -.01)], (CX, .381, -.10), F); lathe('domeglass', 'milk', [(0, .024), (.018, .022), (.034, .016), (.0415, .008)], (CX, .381, -.10), F)

# ---- doors
def fillet(pts, r, n=5, closed=True):
    out = []; P = np.asarray(pts, float); m = len(P); r = np.broadcast_to(r, m)
    for i in range(m):
        if not closed and i in (0, m - 1): out.append(P[i]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]; u, v = unit(a - b), unit(c - b); cos = np.clip(u.dot(v), -1, 1); half = math.acos(cos) / 2; d = min(r[i] / math.tan(half), np.linalg.norm(a - b) * .49, np.linalg.norm(c - b) * .49)
        for t in np.linspace(0, 1, n + 1): s, e = b + u * d, b + v * d; out.append((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e)
    return np.array(out)
lean = lambda y: -.515 + np.maximum(np.asarray(y, float) + .30, 0) * .26
D = lambda z, y, h=0: np.stack([lean(y) + h * .967, np.asarray(y, float) - h * .25 * (np.asarray(y) > -.3), np.asarray(z, float)], -1)  # a point of the door, h metres into the cab
def door():
    hole = dense(fillet([(-.652, -.272), (-.478, .283), (.236, .283), (.236, -.272)], [.035, .05, .06, .035]), .03) # (z, y), clockwise seen from inside
    skin = lambda name, s, sec, sharp=50: grid(name, s, np.stack([D(*off(hole, -d).T, h) for d, h in sec], 1), True, False, flip=True, sharp=sharp)
    skin('doorframe', 'paint', [(0, -.02), (0, .010), (.003, .0145), (.009, .016), (.034, .016), (.040, .0145), (.044, .010), (.046, -.02)]); skin('doorgum', 'black', [(.002, .002), (.001, .011), (-.004, .0135), (-.010, .011), (-.0125, .003), (-.0125, -.004)])
    # the little window in front, its own frame and catch
    bar = np.array([(-.352, -.272), (-.330, .283)]); a = dense([*bar], .05)[:12]; sweep('qbar', 'steel', D(a[:, 0], a[:, 1], .002), [(-.011, -.006), (-.011, .008), (-.007, .011), (.007, .011), (.011, .008), (.011, -.006)], (1, -.25, 0)); sweep('qgum', 'black', D(a[:, 0] - .014, a[:, 1], .001), ring(.006, 6), (1, 0, 0))
    q = dense(fillet([(-.640, -.262), (-.476, .262), (-.352, .268), (-.372, -.262)], [.03, .03, .012, .012]), .03); grid('qframe', 'steel', np.stack([D(*off(q, -d).T, h) for d, h in ((-.007, -.002), (-.0065, .006), (-.004, .009), (.002, .009), (.004, .006), (.004, -.002))], 1), True, False, flip=True)
    c = D(-.392, -.12); box('catch', 'steel', c + [.018, 0, 0], (.016, .050, .013), .004, turn('X', -8)); rod('catchpin', 'steel', [c, c + [.02, 0, 0]], .006); rod('catcharm', 'steel', [c + [.024, .015, 0], c + [.030, .0, .006], c + [.028, -.040, .010]], [.006, .0055, .0035], n=8)
    for name, z in (('qpane', [(-.655, -.275), (-.477, .285), (-.330, .285), (-.352, -.275)]), ('pane', [(-.352, -.275), (-.330, .285), (.24, .285), (.24, -.275)])):
        (z0, y0), (z1, y1), (z2, y2), (z3, y3) = z; t = np.linspace(0, 1, 9); G = np.array([[D(lerp(lerp(z0, z1, b), lerp(z3, z2, b), a), lerp(y0, y1, b), -.004) for a in t] for b in t]); grid(name, 'glass2', G, uv=lambda i, j, G=G: (G[i, j, 2], G[i, j, 1]), flip=True)
    # sill, trim board, crank, handle, arm rest
    p = fillet([(-.57, -.40), (-.57, -.296), (-.452, -.300), (-.446, -.330), (-.474, -.345)], [.005, .008, .012, .008, .005], 4, False); z = np.linspace(-.70, .33, 26); sweep('sill', 'paint', np.stack([np.zeros(26), np.zeros(26), z], 1), [(-x, y) for x, y in p], (0, 1, 0), closed_profile=False)
    sweep('wipe', 'black', np.stack([np.full(20, -.503), np.full(20, -.290), np.linspace(-.64, .235, 20)], 1), ring(.0065, 6, 1, 1.3), (0, 1, 0))
    slab('board', 'vinyl', fillet([(-.47, .325), (.45, .325), (.45, -.325), (-.47, -.325)], .035, 5), .03, (-.462, -.655, -.17), np.stack([(0, 0, -1), (0, 1, 0), (1, 0, 0)], 1), bevel=.007, seg=3)
    slab('kick', 'paint', fillet([(-.52, .11), (.50, .11), (.50, -.11), (-.52, -.11)], .01, 2), .03, (-.480, -1.02, -.17), np.stack([(0, 0, -1), (0, 1, 0), (1, 0, 0)], 1), bevel=.004)
    for y in (-.415, -.43, -.80): sweep('strip', 'steel' if y != -.43 else 'black', np.stack([np.full(24, -.461), np.full(24, y), np.linspace(-.605, .265, 24)], 1), ring(.0042, 6), (0, 1, 0))
    c = np.array([-.459, -.515, -.27]); X = frame((1, 0, 0)); lathe('boss', 'steel', [(0, .021), (.013, .021), (.016, .018), (.017, .010), (.026, .007), (.029, .003), (.029, -.004)], c, X, 20); a = unit([.0, .62, -.78]); rod('crank', 'steel', [c + [.012, 0, 0], c + [.022, 0, 0] + a * .02, c + [.030, 0, 0] + a * .07, c + [.030, 0, 0] + a * .115], [.008, .0085, .0075, .007], n=14); k = c + [.030, 0, 0] + a * .112
    lathe('crankknob', 'black', [(0, .052), (.007, .051), (.0115, .046), (.0125, .038), (.0105, .026), (.009, .012), (.0105, .005), (.010, 0), (0, 0)], k, X, 16)
    c = np.array([-.459, -.505, .04]); lathe('plate', 'steel', [(0, .008), (.018, .008), (.024, .005), (.026, -.002)], c, X, 20); rod('handle', 'steel', [c, c + [.028, 0, 0], c + [.036, .002, -.03], c + [.030, .004, -.075], c + [.022, .003, -.115]], [.009, .010, .009, .0075, .006], n=18)
    P = np.array([[(-.462 + .070 * math.sin(a) ** .55 if 0 < a < math.pi else -.462, -.640 + .030 * -math.cos(a), lerp(-.27, .14, t)) for a in np.linspace(0, math.pi, 12)] for t in np.linspace(0, 1, 18)]); e = np.abs(np.linspace(-1, 1, 18)) ** 6; P[:, :, 0] -= (P[:, :, 0] + .462) * e[:, None] * .85; grid('rest', 'vinyl', P, sharp=70)
    rod('pin', 'black', [(-.488, -.30, .16), (-.488, -.262, .16)], [.0045, .0055], 8)
    rod('rail', 'paint', [(-.285, .318, -.545), (-.335, .322, -.30), (-.352, .322, 0), (-.356, .318, .36)], .020, 10, n=26) # over the door
    slab('post', 'paint', [(-.07, 1.45), (.07, 1.45), (.085, 0), (-.085, 0)], .05, (-.46, -1.12, .33), np.stack([(0, 0, -1), unit((.115, 1, 0)), unit(np.cross((0, 0, -1), unit((.115, 1, 0))))], 1), bevel=.012, seg=3)
mirrored(made(door))

# ---- dashboard: one long pressed sheet, a shelf in front of the glass and a rolled lip
def face(x, y): return -.660 + (-.322 - y) * .15 + .012 * ((x - CX) / .9) ** 2  # z of the dashboard's face
def section(x):
    u = np.clip(abs(x - CX) / .80, 0, 1.12); b = -.868 + .13 * u ** 2.6 + .012 * ((x - CX) / .9) ** 2 * 0; c = .012 * ((x - CX) / .9) ** 2
    return fillet([(-.306, min(b, -.70)), (-.303, -.700 + c), (-.284, -.672 + c), (-.293, -.644 + c), (-.324, -.6585 + c), (-.470, -.6378 + c), (-.496, -.6240 + c), (-.512, -.650 + c), (-.505, -.82)], [0, .02, .012, .012, .006, .02, .010, .012, 0], 4, False)
xs = np.linspace(-.505, 1.305, 84); S = np.array([section(x) for x in xs]); more = []  # finer across the shelf and the face, for the light
for j in range(S.shape[1] - 1): k = max(1, int(np.linalg.norm(S[0, j + 1] - S[0, j]) / .022)); more += [S[:, j] + (S[:, j + 1] - S[:, j]) * i / k for i in range(k)]
S = np.stack(more + [S[:, -1]], 1); P = np.concatenate([np.broadcast_to(xs[:, None, None], (*S.shape[:2], 1)), S], 2); P[:, :, 1] += .0012 * np.array([[noise.noise((p[0] * 4, p[1] * 9, p[2] * 9)) for p in r] for r in P]); grid('dash', 'paint', P, flip=True, uv=lambda i, j: (P[i, j, 0], j * .022), sharp=60)
sweep('trim', 'steel', np.array([(x, -.3365, face(x, -.3365) + .001) for x in np.linspace(.17, 1.29, 50)]), [(-.0045, -.002), (-.0045, .002), (-.002, .0038), (.002, .0038), (.0045, .002), (.0045, -.002)], (0, .1, 1))
slot = frame((0, 1, .02), (0, 0, -1))
for x in (.02, .40, .78):  # warm air for the glass comes out of rows of short slits pressed into the shelf
    for i in range(-5, 6): q = x + i * .0195; z = -.845 + .13 * abs((q - CX) / .8) ** 2.6 + .046; slab('slot', 'pit', rounded(.0065, .030, .003, 3), .002, (q, -.3036, z), slot, bevel=0)

# the two instruments in their black pod
TILT = math.radians(15); A = np.stack([(1, 0, 0), (0, math.cos(TILT), -math.sin(TILT)), (0, math.sin(TILT), math.cos(TILT))], 1); O = np.array([0, -.311, -.612])  # the pod's own axes: right, up, towards her
at = lambda x, y, z: O + A @ np.array([x, y, z])
o = np.array(rounded(.306, .142, .066, 9)); pod = [(-.004, -.030), (-.002, -.004), (.0, .004), (.003, .0085), (.008, .010), (.012, .007), (.0135, 0), (.013, -.05), (.010, -.17)]
top = lambda y: .016 * smooth(-.02, .07, y)  # the hood reaches further out over the dials
def podring(d, h): q = off(dense(o, .02), -d if d < 0 else d); q = off(dense(o, .02), d); return np.array([at(x, y, h + (top(y) if h > -.02 else 0)) for x, y in q])
grid('pod', 'crackle', np.stack([podring(d, h) for d, h in pod], 1), True, False, sharp=50); slab('podback', 'crackle', o * .985, .004, at(0, 0, -.024), A, bevel=0)
for x in (-.069, .069): lathe('bezel', 'steel', [(.0475, -.012), (.0478, -.002), (.0495, .002), (.0525, .003), (.055, .0005), (.056, -.006), (.056, -.02)], at(x, .002, -.016), A, 48); decal(slab('dial', 'dials', [(.049 * math.cos(a), .049 * math.sin(a)) for a in np.linspace(0, math.tau, 40, endpoint=False)], .001, at(x, .002, -.0215), A, bevel=0), at(x, .002, 0), A, (.098, .098), (2, 2, 318, 318) if x < 0 else (322, 2, 638, 318))
for y in (.034, .012, -.012, -.034): lathe('jewel', 'steel', [(.0042, .003), (.0052, .0025), (.0058, 0)], at(0, y, -.024), A, 14); lathe('jewel', 'lamp', [(0, .0045), (.0025, .004), (.0042, .002)], at(0, y, -.024), A, 12)

# radio, vent, knobs, glove box, plate
def flat(x, y): t = math.atan(.15); return np.array([x, y, face(x, y)]), np.stack([(1, 0, 0), (0, math.cos(t), -math.sin(t)), (0, math.sin(t), math.cos(t))], 1)
c, B = flat(.375, -.385); at2 = lambda x, y, z: c + B @ np.array([x, y, z])
slab('radio', 'crackle', rounded(.196, .066, .010), .02, at2(0, 0, .010), B, holes=[rounded(.116, .030, .004)[::-1]] , bevel=.003); hole = np.array([(x, y + .008) for x, y in rounded(.116, .030, .004)])
for l in [o for o in PARTS['crackle'] if o.name.startswith('radio')]: pass
sweep('radiorim', 'steel', np.array([at2(x, y, .0105) for x, y in dense(rounded(.119, .033, .006), .01)]), ring(.0024, 6), B[:, 2], closed=True); decal(slab('scale', 'dials', rounded(.117, .031, .004), .001, at2(0, 0, .004), B, bevel=0), at2(0, 0, 0), B, (.117, .031), (644, 4, 1020, 100)); sweep('radioedge', 'steel', np.array([at2(x, y, .008) for x, y in dense(rounded(.199, .069, .012), .012)]), ring(.0024, 6), B[:, 2], closed=True)
for x in (-.078, .078): lathe('knob', 'bone', [(0, .026), (.008, .0255), (.0115, .023), (.0125, .018), (.0132, .004), (.0150, .002), (.0150, 0)], at2(x, .002, .011), B, 24); lathe('knobcap', 'steel', [(0, .0275), (.0055, .027), (.0066, .0255)], at2(x, .002, .011), B, 16)
for i in range(5): box('push', 'bone', at2((i - 2) * .0215, -.0245, .014), (.0175, .008, .012), .002, B)
c, B = flat(.62, -.392); at3 = lambda x, y, z, c=c, B=B: c + B @ np.array([x, y, z]); slab('ventback', 'pit', rounded(.150, .074, .010), .001, at3(0, 0, .001), B, bevel=0); sweep('ventrim', 'steel', np.array([at3(x, y, .003) for x, y in dense(rounded(.156, .080, .013), .012)]), [(-.005, -.003), (-.005, .003), (-.002, .006), (.002, .006), (.005, .002), (.005, -.003)], B[:, 2], closed=True)
for i in range(5): box('louvre', 'paint', at3(0, -.028 + i * .014, .003), (.146, .0095, .0022), .0008, B @ turn('X', 38))
box('ventlever', 'black', at3(.050, .0, .012), (.010, .020, .010), .003, B)
for x, y in ((.198, -.352), (.198, -.398), (.198, -.444), (.255, -.444)):
    c, B = flat(x, y); lathe('pullbase', 'steel', [(.0125, .004), (.0145, .002), (.015, 0)], c, B, 20); lathe('pull', 'black', [(0, .034), (.007, .0335), (.0115, .031), (.0125, .027), (.011, .023), (.0055, .017), (.0048, .002)], c, B, 20)
c, B = flat(.985, -.402); slab('glove', 'paint', rounded(.36, .125, .018), .006, c + B[:, 2] * .009, B, bevel=.004, seg=3); sweep('glovegap', 'pit', np.array([c + B @ np.array([x, y, .0015]) for x, y in dense(rounded(.364, .129, .02), .02)]), ring(.0025, 5), B[:, 2], closed=True); lathe('latch', 'steel', [(0, .020), (.012, .019), (.0155, .015), (.0145, .009), (.016, .007)], c + B @ np.array([0, .045, .0]), B, 20)
c, B = flat(.255, -.368); decal(slab('plate2', 'paper', rounded(.066, .030, .003), .001, c + B[:, 2] * .0015, B, bevel=.0004), c, B, (.066, .030), (492, 324, 642, 392))

# ---- column and stalk (the wheel itself is a thing of its own)
WC = np.array([0, -.365, -.42]); WT = math.radians(35); WF = np.stack([(1, 0, 0), (0, math.cos(WT), -math.sin(WT)), (0, math.sin(WT), math.cos(WT))], 1)
q = lambda x, y, z: WC + WF @ np.array([x, y, z]); lathe('column', 'paint', [(.021, -.055), (.026, -.058), (.0275, -.066), (.0275, -.36)], [0, 0, 0] + WC, WF, 24); lathe('collar', 'black', [(.022, -.052), (.031, -.056), (.035, -.064), (.035, -.10), (.031, -.108), (.027, -.11)], WC, WF, 24)
rod('stalk', 'steel', [q(-.03, 0, -.085), q(-.09, .012, -.082), q(-.165, .030, -.070)], [.0045, .004, .0035], n=12); lathe('stalkknob', 'black', [(0, .016), (.005, .015), (.0075, .010), (.0075, .004), (.005, -.004), (.0035, -.008)], q(-.165, .030, -.070), frame(q(-.165, .030, -.070) - q(-.12, .02, -.077)), 14)

# ---- visors, folded down a little. Hers holds the delivery slips
def visor(x0, x1, drop, name):
    h = np.array([(x0 + x1) / 2, .322, -.566]); d = unit([0, -math.sin(math.radians(drop)), math.cos(math.radians(drop))]); G = np.stack([(1, 0, 0), -d, np.cross((1, 0, 0), -d)], 1)
    slab(name, 'cloth', rounded(x1 - x0, .155, .03), .016, h + d * .085 + G[:, 2] * .008, G, bevel=.007, seg=3); rod(name + 'rod', 'steel', [h + [(x0 - x1) / 2 - .02, 0, 0], h + [(x1 - x0) / 2 + .02, 0, 0]], .0045, 8); [box(name + 'clip', 'black', h + [s * (x1 - x0) * .42, .008, -.004], (.022, .030, .020), .004, None) for s in (-1, 1)]; return h, d, G
h, d, G = visor(-.300, .030, 58, 'visor'); visor(.60, 1.02, 14, 'visor2'); on_v = lambda x, y, z=0: h + d * y + G[:, 0] * x + G[:, 2] * z
for k, (x, y, r, s) in enumerate(((-.085, .098, 4, 0), (-.01, .090, -7, 1), (.062, .102, 3, 2), (.02, .080, -1, 3))): # slips of paper: curled at the free end
    a = np.linspace(-.5, .5, 9); R = turn('Z', r); P = np.array([[on_v(*( (R @ np.array([u * .095, v * .150, 0]))[:2] + [x, y]), .0100 + .0011 * k + .010 * max(0, v * 2 - .25) ** 2 * (1 + u) + .0013 * math.sin(u * 5 + k)) for u in a] for v in a]); grid('slip', 'paper', P, uv=lambda i, j, s=s: cell((644 + 95 * s, 104, 736 + 95 * s, 318), j / 8, 1 - i / 8))
b = np.array([(-.150, -.0095), (-.1645, -.0085), (-.1665, 0), (-.1640, .0088), (-.150, .0100), *((x, .0155) for x in np.linspace(-.128, .108, 14)), (.150, .0100), (.1640, .0088), (.1665, 0), (.1645, -.0085), (.150, -.0095)]); t = unit(np.gradient(b, axis=0)); sweep('band', 'black', np.array([on_v(x, .046 + .0015 * math.sin(x * 30), z) for x, z in b]), [(-.0040, -.0005), (-.0040, .0005), (.0040, .0005), (.0040, -.0005)], -t[:, 1:] * G[:, 0] + t[:, :1] * G[:, 2])  # the elastic that holds them goes round the visor
for k, q in enumerate(off(rim, .067)): k % 9 == 4 and lathe('screw', 'steel', [(0, .0030), (.0035, .0027), (.0056, .0008), (.0060, -.001)], on(q[None], .0308)[0], frame(WN(q[0] / .75, q[1] / .635 + .5)), 12)

# ---- the mirror: housing and arm (its glass is a thing of its own)
MC = np.array([.235, .197, -.50]); MF = frame((-.173, -.2155, .961)); m = lambda x, y, z: MC + MF @ np.array([x, y, z]); o = dense(rounded(.446, .131, .056, 9), .02); grid('mirrorback', 'crackle', np.stack([np.array([m(x, y, h) for x, y in off(o, d)]) for d, h in ((-.0035, .001), (-.003, .004), (0, .0055), (.0035, .004), (.0045, 0), (.003, -.010), (-.006, -.018), (-.030, -.022), (-.055, -.022))], 1), True, False, sharp=50)
rod('mirrorarm', 'steel', [m(.02, .02, -.022), m(.02, .05, -.040), (.262, .30, -.572), (.265, .345, -.597)], [.011, .0075, .007, .008], n=14); lathe('mirrorfoot', 'steel', [(0, .010), (.014, .009), (.022, .004), (.024, -.004)], (.265, .342, -.596), frame((0, -.6, .8)), 20)
bpy.ops.wm.save_as_mainfile(filepath=WORK + '/front.blend', copy=True); print('FRONT', {k: (len(v), sum(len(o.data.polygons) for o in v)) for k, v in PARTS.items()})
exec(open(HERE + '/build2.py').read())
