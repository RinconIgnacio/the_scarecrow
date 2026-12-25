# Everything at the filling station that is no ground, wall, tin sheet or sky, built in the workshop of the props lane: solids with bevels, surfaces from tex/p-all and tex/s-signs. ../b.sh station/build.py
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props')
from things import *
import time, re
t0 = time.time(); PI = math.pi; OUT = HERE_ + '/out/'
for i, n in enumerate(('numb', 'paps', 'wall', 'tins')): L[n] = 32 + i # the four quarters of s-signs
ENAMEL, CREAMY, TIN, WHITE, GALV, RUBBER, POSTW, DUSK = 0x8fa394, 0xd8cfb4, 0x59685f, 0xf2efe4, 0x9a9c98, 0x211f1e, 0x848a8e, 0x4c5a60
POSTS = json.loads(re.search(r'posts: (\[\[.*?\]\])', open(HERE_ + '/../../src/station-map.js').read())[1]) # of the canopy, as the map has them
def plate(x0, y0, x1, y1, w, h, col=0xffffff): # a printed piece of s-signs, places in its 1024 pixels, looking to +z
    q = ('numb', 'paps', 'wall', 'tins')[(x0 >= 512) + 2 * (y0 >= 512)]; ox, oy = x0 // 512 * 512, y0 // 512 * 512; u = [(x0 - ox + 1.5) / 512, (x1 - ox - 1.5) / 512]; v = [(y0 - oy + 1.5) / 512, (y1 - oy - 1.5) / 512]
    return make([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 0, 1)] * 4, [(u[0], v[1]), (u[1], v[1]), (u[1], v[0]), (u[0], v[0])], [(0, 1, 2), (0, 2, 3)], q, col)
def card(x0, y0, x1, y1, w, t=.004, col=0xffffff, back='iron'): h = w * (y1 - y0) / (x1 - x0); return add([box(w + .012, h + .012, t, back, 0x8a8a86, .0015).at(z=t / 2), plate(x0, y0, x1, y1, w, h, col).at(z=t + .0008)]) # a tin plate on a wall
def square(p): return np.array(p, float)

# ---- the pump. Middle of its foot at 0, its face to +z. The game puts the drums behind the slots
FACE = .232 # how far its front is from the middle
def pump():
    W, D = .62, .46; o = [box(W + .03, .13, D + .03, 'cast', 0x5a5a54, .012).at(y=.205), box(W, .86, D - .02, 'paint', ENAMEL, .022, 1.3).at(y=.70)] # it stands on an island of .14
    o += [box(W - .09, .70, .016, 'paint', ENAMEL, .006, 1.6).at(0, .68, FACE - .006), box(W - .16, .012, .006, 'cast', 0x3a3a36, .002).at(0, .985, FACE + .002)] # the door
    o += [slab(round_poly(W - .22, .020, .008, 2), .010, 'cast', 0x2a2a28, .002).at(0, .40 + i * .038, FACE + .006, rx=-.5) for i in range(5)] + [lathe([(.016, 0), (.016, .008), (.010, .012), (0, .012)], 12, 'iron', STEEL).at(rx=H, x=.20, y=.80, z=FACE + .002), slab([(-.003, -.008), (.003, -.008), (.003, .008), (-.003, .008)], .002, 'cast', BLACK, .0003).at(.20, .80, FACE + .0155)]
    o += [bolts([(s * .245, y, FACE + .001) for s in (-1, 1) for y in (.36, 1.0)], .008, .005, 'iron', GALV)]
    o += [box(W + .022, .034, D + .012, 'iron', 0xb0aca4, .008, 2).at(y=1.146)]
    # the head: a box with a big window. sides, back, top and the frame of the window apart, so there is room for the drums
    o += [box(.034, .56, D - .02, 'paint', CREAMY, .012, 1.4).at(s * (W / 2 - .017), 1.442) for s in (-1, 1)] + [box(W - .05, .56, .03, 'paint', CREAMY, .01, 1.4).at(0, 1.442, -.205), box(W - .06, .04, D - .05, 'paint', CREAMY, .01).at(0, 1.70), box(W - .05, .048, .040, 'paint', CREAMY, .012, 1.4).at(0, 1.698, FACE - .032), box(W - .05, .040, .040, 'paint', CREAMY, .012, 1.4).at(0, 1.182, FACE - .032)]
    cap = lathe([(.0, 0), (.5, 0), (.5, .012), (.485, .03), (.44, .043), (.2, .052), (0, .054)], 4, 'paint', CREAMY, 1.2, 50) # a lid like a cushion
    P = cap.P.copy(); a = np.arctan2(P[:, 2], P[:, 0]); r = np.hypot(P[:, 0], P[:, 2]); k = r / np.maximum(np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))), 1e-6)
    o += [grid(lambda u, v: square([(u - .5) * (W + .012), 1.716 + .036 * (1 - abs(2 * u - 1) ** 5) * (1 - abs(2 * v - 1) ** 5), (.5 - v) * (D + .006)]), 14, 12, 'paint', CREAMY, 1.4, (W, D)), box(W + .012, .012, D + .006, 'paint', CREAMY, .004).at(y=1.712)]
    # the window: steel frame, black face with slots
    f = round_poly(W - .066, .50, .03); o += [slab(f, .016, 'iron', 0xc2beb4, .005, 2, [round_poly(W - .112, .452, .02)]).at(0, 1.44, FACE - .004)]
    hole = lambda w, h, y: [(-w / 2, y - h / 2), (w / 2, y - h / 2), (w / 2, y + h / 2), (-w / 2, y + h / 2)]
    dial = slab(round_poly(W - .09, .474, .012), .004, 'numb', 0xffffff, .0008, 1, [hole(.342, .066, .088), hole(.342, .066, -.040), hole(.196, .046, -.150)]); dial.U = np.stack([(404 + (dial.P[:, 0] / (W - .09) + .5) * 104) / 512, (264 + (.5 - dial.P[:, 1] / .474) * 240) / 512], 1); o.append(dial.at(0, 1.44, FACE - .034)) # black enamel out of s-signs
    for y, x0, y0, x1, y1, w in ((.153, 136, 0, 392, 62, .150), (.025, 136, 64, 392, 126, .150), (-.100, 136, 128, 392, 190, .180)): o.append(plate(x0, y0, x1, y1, w, w * (y1 - y0) / (x1 - x0) * .72).at(-.172 + w / 2 if y > -.05 else 0, 1.44 + y, FACE - .0308))
    o += [plate(136, 192, 392, 254, .150, .034).at(.097, 1.593, FACE - .0308)]
    for y, h in ((.088, .066), (-.040, .066), (-.150, .046)): o += [box(.36 if h > .05 else .21, .004, .004, 'iron', STEEL, .001).at(0, 1.44 + y + s * (h / 2 + .002), FACE - .031) for s in (-1, 1)]
    # the hood over the window, with the small lamp in it
    o += [slab([(0, 0), (.066, -.014), (.066, -.022), (.004, -.018), (0, -.05)], W - .13, 'iron', 0xaeb0aa, .002).at(ry=-H, y=1.708, z=FACE), box(.36, .010, .018, 'cast', 0x3a3834, .003).at(0, 1.688, FACE + .038)]
    # what the years stuck on it
    o += [card(136, 260, 392, 384, .30, .003).at(0, .885, FACE + .003), card(400, 0, 512, 112, .11, .003).at(-.20, .50 + .22, FACE + .003), plate(400, 120, 512, 250, .070, .081).at(.19, .70, FACE + .0032, rz=.05)]
    # the side where the nozzle hangs: a peg for the spout, a cast cheek, the lever that starts the motor, and where the hose comes out
    x = W / 2; o += [slab(round_poly(.13, .30, .03), .012, 'cast', 0x55534e, .003).at(ry=H, x=x + .005, y=1.23, z=.08), tube(curve([(x, 1.322, .08), (x + .030, 1.322, .08), (x + .058, 1.322, .08), (x + .066, 1.344, .08)], 8), .0085, 8, 'iron', GALV, 2), lathe([(.02, 0), (.02, .012), (.012, .018)], 10, 'iron', GALV).at(rz=-H, x=x + .008, y=1.322, z=.08)]
    o += [rod(.016, .03, 12, 'iron', GALV).at(rz=-H, x=x, y=1.45, z=-.02), slab(round_poly(.028, .15, .012), .009, 'iron', STEEL, .003).at(ry=H, x=x + .034, y=1.405, z=-.02, rx=.0)]
    o += [lathe([(.030, 0), (.030, .02), (.022, .026), (.022, .06), (.028, .064), (.028, .078), (.018, .084)], 6, 'iron', 0xa89a80, 2).at(rz=-H, x=x - .002, y=1.30, z=-.12)]
    o += [box(.10, .05, .006, 'iron', GALV, .002).at(x + .0, .30, -.1, H), rod(.018, .30, 10, 'rust').at(-.2, 0, -D / 2 - .03), tube(curve([(-.2, .30, -D / 2 - .03), (-.2, .40, -D / 2 - .02), (-.2, .46, -D / 2 + .05)], 8), .018, 10, 'rust')]
    return add(o)
OUTLET = (.31 + .082, 1.30, -.12) # where the hose leaves the pump
# ---- the nozzle. 0 is the middle of the grip, the spout runs to -z and bends down, the hose leaves at (0, 0, .165)
def nozzle():
    A = 0xb4b0a6; o = [tube(curve([(0, 0, .105), (0, .002, .05), (0, .006, -.01), (0, .010, -.065), (0, .010, -.10)], 14), [.0165 + .0045 * math.sin(i / 13 * PI) for i in range(14)], 12, 'iron', A, 2, flat=1.18)]
    o += [rod(.0235, .034, 6, 'iron', 0x8a8478, .003, 2).at(rx=H, z=.100), rod(.019, .040, 12, 'iron', GALV, .003, 2).at(rx=H, z=.128), lathe([(.0215, 0), (.0215, .03), (.0185, .036)], 14, 'leather', RUBBER, 3).at(rx=H, z=.150)] # nut, swivel, the sleeve of the hose
    o += [lathe([(.016, 0), (.026, .004), (.030, .018), (.026, .034), (.016, .040)], 14, 'iron', A, 2, 60).at(0, .004, -.062, rx=-H), rod(.013, .020, 10, 'iron', 0xa08a60).at(0, .026, -.064), rod(.0045, .03, 6, 'iron', STEEL).at(0, .034, -.064)] # the valve
    s = curve([(0, .010, -.10), (0, .012, -.145), (0, .008, -.19), (0, -.010, -.235), (0, -.040, -.268)], 14); o += [tube(s, [.0125] * 13 + [.0118], 12, 'iron', 0xc6c2b8, 2, caps=False), tube(s, .0098, 8, 'cast', 0x14110f, 1).at(), rod(.0165, .014, 12, 'iron', 0x9a8a66).at(0, .010, -.108, rx=-H)]
    g = curve([(0, -.010, .092), (0, -.045, .088), (0, -.066, .055), (0, -.070, .01), (0, -.062, -.038), (0, -.030, -.066), (0, -.006, -.070)], 22); o.append(tube(g, .0062, 6, 'iron', A, 2, flat=.6, up=(1, 0, 0)))
    o.append(tube(curve([(0, -.010, -.060), (0, -.030, -.040), (0, -.036, .0), (0, -.040, .045), (0, -.050, .072)], 12), [.008, .008, .0085, .0085, .008, .008, .008, .008, .0075, .007, .0065, .006], 7, 'iron', 0x8f8b82, 2, flat=.55, up=(1, 0, 0))) # the lever
    return add(o)
# ---- lamps. A shade: 0 is the middle of its rim
RIM = .27
def shade(k=1): return add([lathe([(RIM + .006, .0), (RIM + .008, .006), (RIM + .002, .014), (.245, .034), (.19, .078), (.11, .124), (.062, .146), (.052, .154), (.052, .20), (.044, .212), (.026, .216)], 28, 'paint', TIN, 2.2, 50), ring(.058, .008, 14, 6, 'iron', GALV).at(y=.168), bolts([(math.cos(a) * .054, .186, math.sin(a) * .054) for a in (0, 2.1, 4.2)], .005, .006, 'iron', GALV, (1, 0, 0)),
    tube(curve([(.05, .19, 0), (.15, .15, 0), (.275, .045, 0), (.30, .012, 0)], 9), .007, 6, 'iron', GALV), rod(.024, .022, 10, 'cast', 0x3a3a38).at(.30, -.010, 0), lathe([(0, -.034), (.012, -.032), (.021, -.022), (.024, -.010)], 12, 'enamel', 0xb0b0b0, 1, 70).at(.30, 0, 0)]) # and its eye, that looks down
def glow(): # what shines: the white inside of the shade and the bulb
    inn = lathe([(.026, .150), (.06, .140), (.11, .116), (.187, .070), (.241, .030), (RIM, .0)], 28, 'paint', WHITE, 1, 60); inn.F = inn.F[:, ::-1]; inn.N = -inn.N; return add([inn, lathe([(0, -.006), (.022, .0), (.036, .018), (.038, .036), (.030, .058), (.018, .078), (.016, .11)], 14, 'iron', 0xffffff, 1, 70)])
PX, PZ = 1.0, 1.1 # where the post stands, seen from the middle of its pool
def post():
    u = np.array([PX, PZ]) / math.hypot(PX, PZ); c = lambda d, y: (u[0] * d, y, u[1] * d); D = math.hypot(PX, PZ); f = math.atan2(-u[0], -u[1]) # f: turned towards the pool
    o = [tube([(PX, -.1, PZ), (PX + .004, 1.8, PZ), (PX - .006, 3.8, PZ + .004), (PX + .01, 5.62, PZ + .012)], [.098, .092, .085, .078], 11, 'wood', POSTW, 1), lathe([(.088, 0), (.092, .01), (.05, .05), (0, .055)], 11, 'rust').at(PX + .01, 5.60, PZ + .012)]
    o += [tube(curve([c(D - .06, 5.02), c(D * .86, 5.24), c(D * .60, 5.48), c(D * .28, 5.52), c(D * .06, 5.40), c(0, 5.30), c(0, 5.17)], 22), .019, 9, 'rust', 0xc0b4a8, 2), tube([c(D - .02, 5.56), c(D * .5, 5.505)], .007, 6, 'iron', GALV), shade().at(0, 5.0, 0, f + 2.2)]
    o += [ring(.094, .012, 14, 5, 'iron', GALV, sx=.4).at(PX, y, PZ) for y in (5.0, 5.55, 1.86, 1.52)] + [add([box(.17, .25, .10, 'paint', DUSK, .008, 2).at(0, 0, .05), box(.185, .018, .125, 'paint', DUSK, .004).at(0, .134, .055), rod(.007, .012, 8, 'iron', STEEL).at(rx=H, x=.06, z=.10), plate(400, 260, 512, 330, .07, .044, 0xe8e0c8).at(-.02, .05, .1015)]).at(PX - u[0] * .088, 1.70, PZ - u[1] * .088, f)] # the box with the relay
    s = np.array([-u[1], u[0]]); w = lambda y, d=.094: (PX + s[0] * d, y, PZ + s[1] * d); o += [tube([w(1.82), w(3.4, .09), w(5.0, .084)], .011, 7, 'iron', GALV), tube(curve([w(1.83), (PX - u[0] * .06 + s[0] * .07, 1.80, PZ - u[1] * .06 + s[1] * .07), (PX - u[0] * .12, 1.825, PZ - u[1] * .12)], 6), .011, 7, 'iron', GALV)]
    o += [tube([(PX + s[0] * k * .30, 5.40, PZ + s[1] * k * .30) for k in (-1, 1)], .024, 5, 'wood', POSTW, 1)] + [lathe([(.012, 0), (.012, .03), (.026, .04), (.018, .055), (.026, .07), (.016, .09), (0, .092)], 9, 'enamel', 0xd0d0cc, 2, 60).at(PX + s[0] * k, 5.42, PZ + s[1] * k) for k in (-.26, .26)] # where the wires come in
    return add(o)
def lampost(): return post()
# ---- by the road: a tall frame, letters of tin with bulbs in them. 0 is the middle between its feet, one face to +z, one to -z
SW, SY = 5.0, 5.15
STROKE = {'L': [[(0, 1), (0, 0), (.56, 0)]], 'A': [[(0, 0), (.34, 1), (.68, 0)], [(.13, .34), (.55, .34)]], 'U': [[(0, 1), (0, .16), (.14, 0), (.46, 0), (.60, .16), (.60, 1)]], 'T': [[(0, 1), (.62, 1)], [(.31, 1), (.31, 0)]], 'I': [[(0, 1), (0, 0)]], 'M': [[(0, 0), (0, 1), (.38, .30), (.76, 1), (.76, 0)]], "'": [[(.24, 1.17), (.40, 1.32)]]}
WIDE = {'L': .56, 'A': .68, 'U': .60, 'T': .62, 'I': 0, 'M': .76}
def letters():
    o = []; b = []
    for word, y0, hh in (('LA', 6.68, .96), ('ÚLTIMA', 5.12, .96)):
        gap = .27; w = sum(WIDE[{'Ú': 'U'}.get(ch, ch)] * hh for ch in word) + gap * (len(word) - 1); x = -w / 2
        for ch in word:
            for st in STROKE[{'Ú': 'U'}.get(ch, ch)] + (STROKE["'"] if ch == 'Ú' else []):
                p = [np.array([x + a * hh, y0 + c * hh]) for a, c in st]
                for q, r in zip(p[:-1], p[1:]):
                    d = r - q; l = np.linalg.norm(d); a = math.atan2(d[1], d[0]); m = (q + r) / 2; o.append(box(l + .15, .15, .07, 'paint', 0xd8cfb0, .012, 1.5).at(m[0], m[1], .098 + .0013 * (len(o) % 5), 0, 0, a)) # never two in one plane
                run = 0; dense = []; 
                for q, r in zip(p[:-1], p[1:]): dense += [q + (r - q) * t for t in np.linspace(0, 1, 60)]
                dense = np.array(dense); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))]); n = max(2, int(round(s[-1] / .185)) + 1); b += [tuple(float(np.interp(t, s, dense[:, k])) for k in (0, 1)) for t in np.linspace(0, s[-1], n)]
            x += WIDE[{'Ú': 'U'}.get(ch, ch)] * hh + gap
    return add(o), b
def roadsign():
    o = []; l, b = letters(); half = 1.35 # its feet stand close together, the van passes here on its way out
    for s in (-1, 1):
        for z in (-.16, .16): o.append(box(.07, 8.1, .07, 'rust', 0xb8aca2, .006, 1).at(s * half, 4.05, z))
        o += [beam((s * half, .5 + i * .95, -.16 if i % 2 else .16), (s * half, 1.45 + i * .95, .16 if i % 2 else -.16), .03, .012, 'rust') for i in range(8)] + [box(.55, .30, .60, 'cast', 0x57514a, .03).at(s * half, .02, 0)]
    o += [box(SW + .1, .07, .07, 'rust', 0xb8aca2, .006).at(0, y, z) for y in (4.86, 6.38, 7.98) for z in (-.09, .09)] + [beam((-half, 1.2, 0), (half, 4.7, 0), .035, .012, 'rust'), beam((half, 1.2, 0), (-half, 4.7, 0), .035, .012, 'rust')] + [box(.03, 3.1, .03, 'rust').at(x, 6.42, 0) for x in (-1.3, -.45, .45, 1.3)]
    o += [box(SW - .02, 1.40, .05, 'paint', 0x3f5257, .006, .9).at(0, y, 0) for y in (5.62, 7.18)] # the board between its two faces
    o += [l, l.at(ry=PI), card(0, 512, 512, 640, 2.3, .02).at(0, 4.40, .09), card(0, 512, 512, 640, 2.3, .02).at(0, 4.40, -.09, PI), box(.34, .46, .16, 'paint', DUSK, .01, 1.5).at(half, 1.5, -.26), tube([(half + .05, 1.7, -.22), (half + .05, 4.9, -.21)], .014, 7, 'iron', GALV)]
    return add(o), b
# ---- small things
def socket(): # on its post, face to +z: 0 is where the plug goes in
    return add([box(.13, .19, .055, 'paint', 0xb9b5a6, .012, 2).at(0, .01, -.052), lathe([(.036, 0), (.036, .012), (.030, .014), (.030, .004), (0, .004)], 18, 'enamel', 0x9a9a96, 1).at(rx=H, z=-.026), *[rod(.0045, .002, 8, 'cast', 0x080808, .0005).at(rx=H, x=s * .0095, z=-.022) for s in (-1, 1)], box(.10, .085, .006, 'paint', 0xa8a496, .002, 2).at(0, .087, -.002, rx=-1.15), rod(.005, .10, 6, 'iron', GALV).at(rz=H, x=.05, y=.052, z=-.018), tube([(0, -.085, -.058), (0, -.6, -.058), (0, -1.1, -.06)], .013, 8, 'iron', GALV), tube(curve([(.060, -.055, -.050), (.088, -.062, -.050), (.112, -.105, -.040), (.1291, -.158, -.0225)] + [(.1456 - .0165 * math.cos(t), -.1636, -.0225 + .0165 * math.sin(t)) for t in np.linspace(.35, 4.9, 8)], 26), .0028, 6, 'iron', GALV), # the plug rests in this loop
        bolts([(s * .052, y, -.024) for s in (-1, 1) for y in (-.07, .09)], .005, .004)])
def plug(): return add([lathe([(0, .0), (.017, .0), (.021, .006), (.021, .026), (.014, .036), (.016, .050), (.010, .064), (.008, .070)], 14, 'leather', 0x2a2624, 4, 45).at(rx=H), *[rod(.003, .018, 6, 'iron', 0xc89a4c, .001).at(rx=-H, x=s * .0095) for s in (-1, 1)]]) # pins to -z, the cable leaves at (0, 0, .07)
def speaker(): o = [box(.23, .27, .075, 'paint', 0x6a7470, .014, 2).at(z=.038), slab(disc(.082, 24), .008, 'iron', GALV, .002).at(y=.03, z=.078)] + [box(.150 - abs(i) * .017, .0065, .010, 'cast', 0x171614, .001).at(0, .03 + i * .021, .084) for i in range(-3, 4)]; return add(o + [plate(136, 392, 392, 508, .17, .045, 0xd8d0b8).at(0, -.098, .0762), rod(.010, .008, 10, 'iron', 0xc89a4c).at(rx=H, x=.0, y=-.062, z=.074), tube(curve([(0, .13, .03), (.02, .2, .02), (.0, .34, .012), (.03, .7, .01)], 12), .008, 6, 'leather', 0x2a2624)])
def barrel(col, seed=0, rust=False): return add([lathe([(0, .02), (.27, .02), (.275, 0), (.288, 0), (.288, .03), (.283, .05), (.283, .27), (.292, .285), (.292, .305), (.283, .32), (.283, .56), (.292, .575), (.292, .595), (.283, .61), (.283, .84), (.288, .86), (.288, .885), (.275, .885), (.270, .862), (0, .862)], 26, 'rust' if rust else 'paint', col, 1, 40), lathe([(.03, .862), (.03, .874), (0, .874)], 8, 'iron', GALV).at(.17, 0, .05), lathe([(.015, .862), (.015, .872), (0, .872)], 8, 'iron', GALV).at(-.18, 0, -.08)])
def tyre(R=.33, w=.19): # lying down
    o = [lathe([(R * .60, w * .18), (R * .63, w * .02), (R * .80, 0), (R * .95, w * .08), (R, w * .22), (R, w * .78), (R * .95, w * .92), (R * .80, w), (R * .63, w * .98), (R * .60, w * .82)], 24, 'leather', 0x33302e, 1.6, 40)]; inn = lathe([(R * .60, w * .18), (R * .78, w * .15), (R * .86, w * .5), (R * .78, w * .85), (R * .60, w * .82)], 16, 'leather', 0x141312, 1, 60); inn.F = inn.F[:, ::-1]; inn.N = -inn.N; o.append(inn)
    return add(o + [box(.030, w * .20, .012, 'leather', 0x2a2826, .003).at(math.cos(a) * R, w * (.34 + .32 * (i % 2)), math.sin(a) * R, -a + H, 0, .3 if i % 2 else -.3) for i, a in enumerate(np.arange(34) / 34 * TAU)])
def crate(w=.46, h=.28, d=.34): o = [box(w, .075, .014, 'planks', 0xa8987c, .003).at(0, .05 + i * .092, s * d / 2) for i in range(3) for s in (-1, 1)] + [box(.014, .075, d, 'planks', 0x988a70, .003).at(s * w / 2, .05 + i * .092, 0) for i in range(3) for s in (-1, 1)] + [box(.03, h, .03, 'wood', 0x8a765c, .003).at(s * (w / 2 - .02), h / 2, k * (d / 2 - .02)) for s in (-1, 1) for k in (-1, 1)] + [box(w - .01, .012, .09, 'planks', 0x988a70, .002).at(0, .012, -d / 2 + .06 + i * .11) for i in range(3)]; return add(o)
def chest(): # for ice, 1.25 x .72, its lid to +z
    o = [box(1.25, .78, .70, 'paint', 0xb8c0ba, .03, 1.2).at(y=.47), box(1.28, .06, .73, 'iron', GALV, .012).at(y=.885), box(1.2, .10, .64, 'cast', 0x3c3c3a, .01).at(y=.06), plate(512, 200, 762, 330, .74, .385).at(0, .50, .3515)] + [add([box(.58, .035, .33, 'paint', 0xc4ccc6, .014).at(0, .025, 0), tube(curve([(-.07, .045, .10), (-.05, .075, .12), (.05, .075, .12), (.07, .045, .10)], 8), .007, 6, 'iron', GALV)]).at(s * .30, .915, .14, rx=-.05) for s in (-1, 1)]; return add(o)
def bench(): return add([box(1.35, .045, .12, 'planks', 0x9a8a70, .006).at(0, .44, z) for z in (-.08, .05, .18)] + [box(1.35, .11, .035, 'planks', 0x9a8a70, .006).at(0, .72, -.155, rx=-.12)] + [add([box(.045, .43, .045, 'rust', 0xa89c92, .004).at(0, .215, .17), box(.045, .82, .045, 'rust', 0xa89c92, .004).at(0, .41, -.135, rx=-.10), box(.04, .04, .34, 'rust', 0xa89c92, .004).at(0, .40, .02)]).at(s * .52) for s in (-1, 1)])
def waterpost(): return add([box(.24, .62, .20, 'paint', 0x7a8a90, .015, 1.6).at(y=.86), box(.30, .55, .26, 'cast', 0x8a867c, .02).at(y=.275), lathe([(.17, 0), (.17, .02), (.09, .06), (0, .07)], 16, 'paint', 0x7a8a90, 1.6).at(y=1.17), plate(0, 770, 512, 880, .20, .043).at(0, 1.05, .1012), *[lathe([(.052, 0), (.052, .008), (.046, .010), (0, .010)], 18, 'iron', GALV).at(rx=H, y=.90, z=.10)], ring(.13, .013, 22, 7, 'leather', 0x25211f, 3).at(rx=H, x=.13, y=.72, z=.0, ry=H), ring(.12, .013, 22, 7, 'leather', 0x25211f, 3).at(rx=H, x=.158, y=.70, z=.01, ry=H)])
def pole(): # telephone, 8 m, its arm along z
    o = [tube([(0, -.2, 0), (.01, 2.6, .01), (.0, 5.4, -.01), (.02, 8.1, .0)], [.135, .125, .112, .10], 11, 'wood', 0x8a7c6c, 1), lathe([(.108, 0), (.05, .07), (0, .08)], 11, 'wood', 0x7a6c5c).at(.02, 8.08)]
    o += [box(.10, .12, 1.9, 'wood', 0x787e82, .008).at(.11, 7.55), beam((.11, 6.95, 0), (.13, 7.5, .62), .035, .008, 'iron', GALV), beam((.11, 6.95, 0), (.13, 7.5, -.62), .035, .008, 'iron', GALV)] + [lathe([(.012, 0), (.012, .07), (.030, .08), (.042, .10), (.034, .125), (.044, .145), (.036, .17), (.02, .185), (0, .188)], 7, 'enamel', 0x8aa8a0, 1.5, 60).at(.11, 7.61, z) for z in WIRE] + [tube([(0, y, s * .09), (0, y + .012, s * .20)], .009, 5, 'iron', GALV) for y, s in ((2.6, 1), (3.0, -1), (3.4, 1), (3.8, -1), (4.2, 1), (4.6, -1), (5.0, 1), (5.4, -1), (5.8, 1), (6.2, -1))]
    return add(o)
WIRE = (-.85, -.35, .35, .85)
def stake(): return add([tube([(0, -.1, 0), (.012, .6, .008), (-.008, 1.28, .0)], [.052, .048, .042], 8, 'wood', 0x8c7e6c, 1), lathe([(.043, 0), (.02, .02), (0, .024)], 8, 'wood', 0x6a5e50).at(-.008, 1.27)] + [ring(.05, .004, 7, 3, 'iron', GALV).at(0, y) for y in (.36, .74, 1.12)])
def box_(): # the very parcel she carries at the mill, and what runs out of its corner
    s = parcel(.46, .32, .36, 200, .0, False, True) + sign('label', .22, .11).at(.05, .17, .1885) + sign('label', .20, .10).at(rx=-H).at(-.02, .3255, .03, .15); s.C = s.C * .8; r = np.random.default_rng(6)
    o = [s] + [tube([(-.235 + r.normal(0, .010), .10 + r.normal(0, .02), .17 + r.uniform(-.02, .02)), (-.25 - r.uniform(0, .05), .08 + r.normal(0, .035), .19 + r.uniform(0, .04)), (-.26 - r.uniform(0, .08), .05 - r.uniform(0, .045), .20 + r.uniform(0, .06))], .0014, 3, 'jute', 0xf0dcae, 3, False) for i in range(26)] + [tube([(-.27 - r.uniform(-.06, .10), .004, .22 + r.uniform(-.05, .05)), (-.27 - r.uniform(-.06, .10), .006, .22 + r.uniform(-.05, .05))], .0014, 3, 'jute', 0xe8d4a4, 3, False) for i in range(22)]; return add(o)

# ---- the shop: what is set into its wall (the game builds the wall itself), and the room behind the window
def booth():
    x0, x1, y0, y1, z = -1, 2, 1.02, 2.12, -10; m = (x0 + x1) / 2; w = x1 - x0; o = [box(w + .30, .075, .46, 'cast', 0xa8a294, .014, 1).at(m, .945, z + .10), box(w + .02, .02, .36, 'iron', 0x9a968c, .004, 1.4).at(m, .990, z + .13)] # sill, worn bright by elbows
    for s, xx in ((-1, x0), (1, x1)): o += [box(.055, y1 - y0 + .10, .13, 'paint', DUSK, .006, 1.4).at(xx, (y0 + y1) / 2, z + .0)]
    o += [box(w + .1, .055, .13, 'paint', DUSK, .006, 1.4).at(m, y1 + .02, z), box(w + .1, .035, .13, 'paint', DUSK, .006, 1.4).at(m, y0 - .004, z), box(w + .36, .11, .07, 'cast', 0xa8a294, .012).at(m, y1 + .11, z + .02), box(.05, y1 - y0, .05, 'paint', DUSK, .006, 1.4).at(1.02, (y0 + y1) / 2, z - .03)]
    o += [rod(.0075, y1 - y0 + .06, 7, 'iron', 0x77726a, .001, 1, 3).at(x0 + .115 + i * (w - .23) / 17, y0 - .03, z + .045) for i in range(18)] + [box(w, .030, .008, 'iron', 0x77726a, .002).at(m, y, z + .052) for y in (1.34, 1.80)]
    o += [box(.62, .10, .035, 'iron', GALV, .008).at(.46, 1.075, z + .035), box(.50, .055, .012, 'cast', 0x0c0b0a, .002).at(.46, 1.070, z + .054)] # the slot things are passed through
    o += [card(774, 0, 1024, 190, .40, .004).at(2.44, 1.98, z + .03), card(774, 340, 1024, 512, .15, .003).at(-1.34, 1.36, z + .03), lathe([(.018, 0), (.018, .012), (.008, .016), (0, .016)], 12, 'enamel', 0xf0f0ea, 2).at(rx=H, x=-1.34, y=1.235, z=z + .03)]
    return add(o)
def room():
    o = [box(3.3, .05, .52, 'plank', 0xa08464, .008).at(.5, .96, -10.42), box(3.3, .90, .03, 'plank', 0x7a6248, .004).at(.5, .48, -10.66)]; r = np.random.default_rng(21) # her counter, under the window
    DOOR = (.34, 1.14) # behind her, into the dark: from the pump she is seen against it
    for y in (1.05, 1.42, 1.79, 2.16):
        o += [box(b - a, .028, .30, 'wood', 0x7e684e, .004).at((a + b) / 2, y, -12.42) for a, b in ((-1.6, DOOR[0]), (DOOR[1], 2.98))]; x = -1.45
        while x < 2.8:
            if DOOR[0] - .15 < x < DOOR[1] + .06: x = DOOR[1] + .07; continue
            i = int(r.integers(16)); a, b = 512 + i % 4 * 128, 512 + i // 4 * 128; k = r.random(); w = r.uniform(.075, .13); h = r.uniform(.13, .24)
            if k < .16: x += r.uniform(.08, .24); continue
            for j in range(int(r.integers(1, 4))):
                if x > 2.8 or DOOR[0] - .07 < x < DOOR[1]: break
                if k < .62: c = lathe([(0, 0), (w / 2, 0), (w / 2, h), (0, h)], 12, 'tins', 0xffffff, 0); g = np.arctan2(c.P[:, 2], c.P[:, 0]); c.U = np.stack([(a - 512 + 4 + 120 * ((g / TAU * 2 + 4.5) % 1)) / 512, (b - 512 + 124 - 120 * c.P[:, 1] / h) / 512], 1); c.U[c.N[:, 1] > .9] = (a - 512 + 64) / 512, (b - 512 + 5) / 512; o.append(c.at(x, y + .014, -12.36 + r.normal(0, .012), r.uniform(-.5, .5)))
                else: o.append(add([box(w, h, .07, 'paper', 0xc8b8a0, .003).at(y=h / 2), plate(a, b, a + 128, b + 128, w - .004, h - .004).at(y=h / 2, z=.0362)]).at(x, y + .014, -12.36, r.normal(0, .10)))
                x += w * 1.08
            x += r.uniform(.0, .05)
    o += [box(.045, 1.7, .30, 'wood', 0x7e684e, .004).at(x, 1.55, -12.42) for x in (-1.62, DOOR[0], DOOR[1], 2.98)] + [card(512, 340, 762, 512, .30, .002, back='paper').at(1.62, 1.98, -12.23)]
    o += [box(.352, 1.72, .014, 'plank', (0x9a7c5a, 0x866a4c, 0xa68a64)[i % 3], .003).at(x, 1.56, -12.584) for i, x in enumerate([-1.42 + i * .3155 for i in range(6)] + [1.33 + i * .357 for i in range(5)])] # dark boards behind the tins
    o += [box(.80, 2.4, .01, 'canvas', 0x0c0b0a, .001).at(.74, 1.2, -12.588), box(.86, .10, .12, 'wood', 0x7a624a, .006).at(.74, 2.24, -12.50), rod(.009, .74, 6, 'iron', 0x8a7c60).at(rz=-H, x=.37, y=2.10, z=-12.42)]
    o.append(grid(lambda u, v: np.array([.38 + u * (.27 + .05 * v + .02 * math.sin(v * 5)), 2.10 - v * 2.02, -12.42 - .042 * math.sin(u * 21 + .8 * v) * (.5 + .5 * v) - .02 * math.sin(u * 11 + 2)]), 22, 7, 'canvas', 0x9a5040, 1, (.4, 2.1))) # drawn half across
    o += [box(.34, .20, .16, 'wood', 0x7a4e30, .02, 2).at(1.55, 1.085, -10.45, .12), slab(disc(.055, 20), .006, 'cloth', 0x9a8a6a, .001).at(1.49, 1.09, -10.367, .12), rod(.018, .012, 12, 'iron', 0xc89a4c).at(rx=H, x=1.64, y=1.10, z=-10.387), tube([(1.68, 1.18, -10.47), (1.92, 1.62, -10.50)], .002, 4, 'iron', STEEL)] # her radio
    o += [tube([(1.02, 2.70, -10.62), (1.02, 2.44, -10.62)], .006, 6, 'leather', 0x1c1a18), lathe([(.13, 2.30), (.12, 2.33), (.05, 2.41), (.026, 2.44), (.026, 2.47)], 18, 'enamel', 0xb8c4b8, 1.5, 50).at(1.02, 0, -10.62)] # the shade over her bulb
    for s, x in ((-1, -.98), (1, 1.98)): # curtains, pushed aside
        o.append(grid(lambda u, v, s=s, x=x: np.array([x - s * u * (.26 + .10 * v * v), 2.16 - v * 1.12, -10.12 - .035 * math.sin(u * 19 + s) * (1 - .3 * v) - .02 * v]), 16, 6, 'canvas', 0xa89c80, 1, (.5, 1.1)))
    return add(o).tint(np.ones(3))
def door(): # shut, 1 x 2.12 in the wall at x 3..4
    x, z = 3.5, -10; o = [box(.09, 2.2, .16, 'wood', 0x6a5a48, .008).at(x + s * .54, 1.1, z) for s in (-1, 1)] + [box(1.17, .10, .16, 'wood', 0x6a5a48, .008).at(x, 2.19, z), box(1.0, 2.12, .045, 'paint', 0x6f8a8c, .004, 1.1).at(x, 1.07, z - .03), box(1.05, .05, .22, 'cast', 0xa8a294, .01).at(x, .025, z + .04)]
    o += [box(.86, .56, .016, 'paint', 0x6f8a8c, .005, 1.3).at(x, .42, z - .004), box(.86, .30, .016, 'paint', 0x6f8a8c, .005, 1.3).at(x, .94, z - .004), box(.80, .70, .01, 'cast', 0x10100f, .002).at(x, 1.60, z - .006)] + [box(.022, .74, .02, 'iron', 0x77726a, .003).at(x + i * .125, 1.60, z + .012) for i in range(-3, 4)] + [box(.92, .035, .022, 'paint', 0x6f8a8c, .003).at(x, y, z + .008) for y in (1.23, 1.97)]
    return add(o + [box(.05, .20, .012, 'iron', 0xb89a58, .003).at(x - .43, 1.06, z + .002), tube(curve([(x - .43, 1.09, z + .01), (x - .43, 1.09, z + .055), (x - .40, 1.09, z + .06), (x - .32, 1.085, z + .055)], 9), .0085, 7, 'iron', 0xb89a58, 2), card(0, 890, 512, 1024, .30, .004).at(x + .05, 1.62, z + .024, rz=-.04)])
def canopy(): # posts and beams. The game lays the sheets on it
    o = []; HI = 4.2; X = sorted({x for x, _ in POSTS}) # beams run along z over the posts and stick out at both ends, purlins along x
    for x, z in POSTS:
        o += [tube([(x, .0, z), (x, 2.2, z), (x, HI, z)], .048, 14, 'paint', 0x7c857c, 1.2), lathe([(.13, 0), (.13, .012), (.075, .03), (.066, .10)], 14, 'rust').at(x, .0, z), lathe([(.066, 0), (.085, .03), (.13, .10), (.13, .115)], 4, 'rust').at(x, HI - .115, z, PI / 4), bolts([(x + a * .1, .012, z + b * .1) for a in (-1, 1) for b in (-1, 1)], .011, .012, 'iron', GALV, (0, 1, 0))]
        o += [beam((x, 3.62, z - s * .06), (x, HI + .02, z - s * .62), .05, .05, 'rust', 0xb0a49a) for s in ((1,) if z > 0 else (-1,))] + [beam((x + .06 * (1 if x < 0 else -1), 3.62, z), (x + .62 * (1 if x < 0 else -1), HI + .06, z), .05, .05, 'rust', 0xb0a49a)]
        o += [tube([(x, .02, z), (x, 1.05, z)], .0505, 14, 'paint', 0xc8b060, 1.2)] # yellow as high as a bumper
    for x in X: o += [box(.012, .17, 7.9, 'rust', 0xb0a49a, .002, 1).at(x, HI + .09, 0)] + [box(.10, .012, 7.9, 'rust', 0xb0a49a, .002, 1).at(x, HI + .005 + k * .17, 0) for k in (0, 1)]
    for z in np.linspace(-3.85, 3.85, 7): o += [box(13.9, .075, .05, 'wood', 0x84745f, .005, 1).at(0, HI + .215, z)]
    for s in (-1, 1): o += [box(14.04, .30, .025, 'paint', 0xa8a48e, .004, 1).at(0, HI + .20, s * 4.0), box(14.1, .03, .06, 'iron', GALV, .006).at(0, HI + .36, s * 4.01), box(.025, .30, 8.0, 'paint', 0xa8a48e, .004, 1).at(s * 7.0, HI + .20, 0), box(.06, .03, 8.06, 'iron', GALV, .006).at(s * 7.01, HI + .36, 0)]
    o += [shade().at(-1.2, 4.1, .2, 2.0), box(.10, .05, .9, 'iron', GALV, .004).at(-1.2, 4.345, .2), rod(.03, .05, 10, 'iron', GALV).at(-1.2, 4.30, .2), tube([(-1.2, 4.35, .2), (-1.2, 4.35, 3.0), (3.0, 4.34, 3.06), (3.0, 4.0, 3.075), (3.0, 1.2, 3.075)], .011, 7, 'iron', GALV)]
    return add(o)
def votive(): # a board under the couriers, a red glass for each. The game lights seven
    o = [box(2.86, .026, .14, 'plank', 0x8a745c, .004).at(-3.13, 1.037, -9.925)] + [box(.022, .10, .10, 'rust', 0xa89c92, .003).at(x, .975, -9.945) for x in (-4.3, -3.13, -1.96)]
    for i in range(8):
        c = lathe([(0, .002), (.019, 0), (.0225, .010), (.0245, .070), (.0225, .070), (.0205, .028), (0, .026)], 14, 'tins', 0xb04030, 0); c.U[:] = 20 / 512, 506 / 512; o.append(c.at(-4.3 + (i // 2) * .78 + (-.1, .1)[i % 2], 1.05, -9.915, i))
    return add(o)
def frame(): # round a photograph of .296 x .381, what is left of the gilt on its inner edge
    W, T, m = .35, .435, .027; return add([box(W, m, .024, 'wood', 0x5a3e2a, .005, 1.6).at(y=s * (T - m) / 2) for s in (-1, 1)] + [box(m, T - 2 * m + .003, .023, 'wood', 0x523826, .005, 1.6).at(x=s * (W - m) / 2) for s in (-1, 1)] + [box(W - 2 * m + .006, .005, .012, 'paint', 0xa08a54, .0015).at(0, s * (T / 2 - m - .001), .004) for s in (-1, 1)] + [box(.005, T - 2 * m + .006, .012, 'paint', 0xa08a54, .0015).at(s * (W / 2 - m - .001), 0, .004) for s in (-1, 1)])
def walllamp(): return add([shade().at(1.4, 3.3, -8.2, 1.2), tube(curve([(1.4, 3.12, -9.99), (1.4, 3.42, -9.86), (1.4, 3.78, -9.5), (1.4, 3.90, -9.0), (1.4, 3.86, -8.5), (1.4, 3.72, -8.24), (1.4, 3.6, -8.2), (1.4, 3.47, -8.2)], 24), .019, 9, 'rust', 0xc0b4a8, 2), slab(round_poly(.13, .24, .02), .014, 'cast', 0x6a665e, .004).at(1.4, 3.14, -9.985), tube([(1.4, 3.37, -9.98), (1.4, 3.86, -9.1)], .007, 6, 'iron', GALV), box(.17, .25, .10, 'paint', DUSK, .008, 2).at(1.75, 3.02, -9.93), tube([(1.75, 3.15, -9.95), (1.75, 3.33, -9.95)], .011, 7, 'iron', GALV)])
P0 = (-.7, 0, -1.7)
still = [('pump', pump().at(*P0)), ('canopy', canopy()), ('booth', booth()), ('room', room()), ('door', door()), ('walllamp', walllamp()), ('speaker', speaker().at(-1.34, 1.6, -9.99)), ('socket', socket().at(3, 1.1, 3.16)),
    ('chest', chest().at(5.35, 0, -9.60, .0)), ('barrel', barrel(0x6a7c88).at(6.62, 0, -9.62, 1)), ('tyres', add([tyre().at(-4.62, .19 * i, -9.60, i * 1.1) for i in range(3)] + [tyre(.31, .18).at(-3.98, .315, -9.80, .15, rx=H - .20)])),
    ('votive', votive()), ('bench', bench().at(-2.45, 0, -9.72)), ('water', waterpost().at(6.55, 0, 3.0 + .25, PI)), ('crates', add([crate().at(4.42, 0, -9.70, .08), crate().at(4.40, .285, -9.72, -.10)]))]

# ---- what the mill's van lacks from half a metre: rubber round its windows, door gaps, handles, mirrors, belt, louvres, the neck of its tank. Metres, nose to +z, laid on its skin (van.mjs)
vb = open(OUT + 'van.bin', 'rb').read(); vn, vf = (int(k) for k in np.frombuffer(vb, '<u4', 2)); SKIN = BVHTree.FromPolygons(np.frombuffer(vb, '<f4', vn * 3, 8).reshape(-1, 3).tolist(), np.frombuffer(vb, '<u4', vf * 3, 8 + vn * 12).reshape(-1, 3).tolist())
def rounded(P, r, n=5): # corners of a flat shape taken off
    P = [np.array(p, float) for p in P]; o = []
    for i, b in enumerate(P):
        a, c = P[i - 1], P[(i + 1) % len(P)]; u, w = (a - b) / np.linalg.norm(a - b) * r, (c - b) / np.linalg.norm(c - b) * r; o += [(1 - t) ** 2 * (b + u) + 2 * t * (1 - t) * b + t * t * (b + w) for t in np.linspace(0, 1, n)]
    return o
PAINT, GLASS = (.7462, .5516), (.3936, .1084) # where the van's own picture is clean paint, and glass
def van(s): # s: -1 its right side, 1 its left. Two lists: what wears the sheet, and what wears the van's skin
    q = []
    def own(o, uv): # the skin is drawn from outside only
        o.U[:] = uv
        if (o.N[:, 0] * s).mean() < -.2: o.F = o.F[:, ::-1]; o.N = -o.N
        q.append(o)
    def plain(o): o.U[:] = .3, .3; return o
    CHROME, BLACKR = 0xd8d6d0, 0x24221f; off = 0 if s < 0 else -.047; o = []
    flat = lambda z, y, d: np.array([s * (.959 + off - .17 * (y - 1.4) + d), y, z])
    on = lambda z, y, d=0: np.array([SKIN.ray_cast(Vector((s * 1.6, y, z)), Vector((-s, 0, 0)))[0].x + s * d, y, z])
    W = rounded([(.752, 1.442), (1.588, 1.442), (1.316, 1.889), (.752, 1.889)], .05); n = len(W); out = []
    for i in range(n): t = W[(i + 1) % n] - W[i - 1]; t /= np.linalg.norm(t); out.append(np.array([t[1], -t[0]]))
    rub = [(.026, -.006), (.024, .008), (.015, .012), (.002, .011), (-.010, .004), (-.019, -.010), (-.029, -.042)]
    def seal(u, v): i = int(round(u * n)) % n; a, d = rub[int(round(v * (len(rub) - 1)))]; q = W[i] + out[i] * a; return flat(q[0], q[1], d)
    o.append(plain(grid(seal, n, len(rub) - 1, 'cast', BLACKR, 3, (2.4, .1)))); P = np.array([flat(*c, -.010) for c in W]); own(face(make(P, np.tile([s * .986, .168, 0], (n, 1)), np.zeros((n, 2)), [(0, i, i + 1) for i in range(1, n - 1)], 'iron', 0xffffff)), GLASS); bead = [flat(*(W[i % n] + out[i % n] * .008), .0125) for i in range(n + 1)]; o.append(tube(bead, .0030, 5, 'iron', CHROME, 1, False))
    o += [tube([flat(1.20, 1.448, -.020), flat(1.20, 1.882, -.020)], .021, 8, 'iron', 0x8a8780, 1, False, .8, (0, 0, 1)), plain(tube([flat(1.20, 1.448, -.002), flat(1.20, 1.882, -.002)], .006, 6, 'cast', BLACKR, 2, False))]
    def strip(P, a, b, d, lay, col): # a ribbon beside a line on the skin
        P = [np.array(p, float) for p in P]
        def f(u, v): i = int(round(u * (len(P) - 1))); t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t); q = P[i] + np.array([t[1], -t[0]]) * (a + (b - a) * v); return on(q[0], q[1], d)
        return grid(f, len(P) - 1, 1, lay, col, 2, (1.5, .01))
    line = lambda a, b, k: [np.array(a) + (np.array(b) - np.array(a)) * i / k for i in range(k + 1)]
    for P in (line((.672, 1.95), (.672, .50), 72), line((.672, .50), (.985, .50), 7), line((1.63, 1.40), (1.655, .87), 26), line((.672, 1.95), (1.20, 1.95), 8)): o += [strip(P, -.0035, .0035, .0026, 'cast', 0x050505), strip(P, .0035, .0060, .0030, 'rust', 0xb08a68)]
    # the belt, cut where the door opens
    belt = [(1.092, .0), (1.096, .026), (1.106, .032), (1.128, .0335), (1.150, .032), (1.160, .026), (1.164, .0)]
    for a, b, k in ((-2.18, .667, 20), (.677, 1.652, 8), (1.663, 2.02, 6)): o.append(grid(lambda u, v: (lambda q, w: np.array([on(q, 1.06)[0] + s * w[1], w[0], q]))(a + (b - a) * u, belt[int(round(v * 6))]), k, 6, 'iron', 0x94928c, .3, (b - a, .09)))
    for i in range(4): # louvres
        y = 1.187 + i * .023; pr = [(y + .010, .0), (y + .007, .008), (y - .003, .0105), (y - .007, .008), (y - .0075, .001)]
        own(grid(lambda u, v: on(-1.72 + u * 1.0, *pr[int(round(v * 4))]), 5, 4, 'iron'), PAINT); o.append(strip(line((-1.71, y - .0105), (-.73, y - .0105), 5), -.003, .003, .0012, 'cast', 0x060606))
    own(tube([on(z, 1.985, .003) for z in np.linspace(-2.05, 1.22, 16)], .0085, 6, 'iron'), PAINT) # the gutter
    # handle, lock, mirror
    H0 = on(.95, 1.30)[0] * s; o += [box(.052, .036, .250, 'iron', CHROME, .013, 2).at(s * (H0 + .030), 1.298, .815), lathe([(.026, -.01), (.026, .050), (.022, .056), (.0, .057)], 16, 'iron', CHROME, 2).at(s * H0, 1.292, .725, rz=-s * H), slab([(-.0025, -.008), (.0025, -.008), (.0025, .008), (-.0025, .008)], .002, 'cast', BLACK, .0003).at(s * (H0 + .0575), 1.292, .725, ry=H)]
    M0 = on(1.37, 1.43)[0] * s; M1 = (on(1.30, 1.365)[0] + on(1.46, 1.365)[0]) / 2 * s; o += [lathe([(.050, -.014), (.050, .004), (.047, .012), (.040, .021), (.028, .029), (.014, .033), (0, .034)], 26, 'iron', CHROME, 1, 60).at(s * M1, 1.365, 1.38, rz=-s * (H - .436)), tube(curve([(s * (M1 + .022), 1.375, 1.38), (s * (M1 + .062), 1.396, 1.402), (s * (M0 + .134), 1.452, 1.428), (s * (M0 + .138), 1.508, 1.424)], 12), .0065, 9, 'iron', CHROME, 1), lathe([(.0, .036), (.034, .031), (.056, .017), (.064, .002), (.064, -.006), (.058, -.008)], 28, 'iron', 0x9a9790, 1.5, 50).at(s * (M0 + .14), 1.525, 1.40, rx=H, ry=-s * .3)]; own(slab(disc(.0585, 28), .003, 'iron', 0xffffff, .0005).at(s * (M0 + .14), 1.525, 1.394, ry=-s * .3 + PI), GLASS)
    if s < 0: # she fills it here
        z, y = -1.1, 1.02; X = -on(z, .97)[0]; well = round_poly(.165, .165, .028); o += [slab(well, .003, 'cast', 0x2a2723, .001).at(-(X + .0015), y, z, H)]; own(tube([(-(X + .003), y + b, z + a) for a, b in well + well[:1]], .0038, 6, 'iron', 0xffffff, 1, False), PAINT)
        o += [lathe([(.024, .001), (.024, .030), (.027, .034), (.033, .033), (.034, .026), (.031, .023), (.034, .020), (.034, .014), (.031, .011), (.036, .006), (.040, .0)], 22, 'iron', 0xa8a296, 2, 40).at(-X, y, z, rz=H), slab(disc(.0245, 18), .002, 'cast', 0x000000, .0002).at(-(X + .006), y, z, H)]
        own(slab(round_poly(.160, .158, .026), .0035, 'iron').at(-(X + .088), y, z + .092), PAINT); o += [slab(round_poly(.13, .128, .02), .003, 'rust', 0x9a8a78, .001).at(-(X + .088), y, z + .0885), tube([(-(X + .006), y - .05, z + .090), (-(X + .006), y + .05, z + .090)], .0055, 8, 'iron', GALV)] # its flap stands open
        cap = add([lathe([(0, .0), (.036, .0), (.040, .004), (.040, .020), (.036, .025), (0, .026)], 18, 'iron', 0x9c968a, 2, 40)] + [box(.004, .018, .006, 'iron', 0x9c968a, .001).at(math.cos(a) * .0405, .012, math.sin(a) * .0405, -a) for a in np.arange(12) / 12 * TAU]); o += [cap.at(-(X + .004), y - .155, z - .045, rz=H + .12), rope(curve([(-(X + .008), y - .066, z - .062), (-(X + .012), y - .10, z - .070), (-(X + .032), y - .135, z - .048)], 8), .0026, 5, 'iron')]
    return add(o), add(q)

# ---- darker where things meet: rays from every point against everything near it
r = np.random.default_rng(1); D = r.normal(size=(20, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
def dark(s, near, reach=.5, floor=True):
    a = add(near); V = a.P.tolist(); F = a.F.tolist()
    if floor: o = len(V); V += [(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60), (-5, 0, -10), (7, 0, -10), (7, 3.4, -10), (-5, 3.4, -10)]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    bv = BVHTree.FromPolygons(V, F); key = np.concatenate([np.round(s.P / .004), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx))
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; q = Vector(p + m * .005); d = D + m * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); hit = 0
        for v in d:
            h = bv.ray_cast(q, Vector(v), reach)[3]
            if h is not None: hit += 1 - h / reach
        out[n] = hit / len(D)
    k = 1 - np.clip(out * 1.3, 0, .92); s = s.copy(); s.C = s.C * k[inv.reshape(-1)][:, None]; return s
UV = 24; meta = {}; blob = bytearray(); total = 0
def write(name, s, pivot=(0, 0, 0), extra={}):
    global total
    if s.U.max() > UV: print('   uv too far', s.U.max())
    s.C = np.clip(s.C, 0, 1); key = np.concatenate([np.round(s.P * 2e4), np.round(s.N * 60), np.round(s.U * 4096), np.round(s.C * 90), s.K[:, None]], 1).astype(np.int64); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), np.clip(np.round(s.U[idx] / UV * 65535), 0, 65535).astype('<u2'), np.concatenate([np.round(s.C[idx] * 255), s.K[idx][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob), 'extra': extra}; total += len(F)
    for x in a: blob.extend(x.tobytes())
    print(f'{name:11}{len(F):7} tris {len(idx):7} points  {np.round(s.P.min(0), 2)} {np.round(s.P.max(0), 2)}', flush=True)
[print(f'   {n:10}{s.tris}') for n, s in still]; S = [s for _, s in still]; write('still', add([dark(s, S) for s in S]))
sg, bulbs = roadsign(); write('sign', dark(sg, [sg], .3), extra={'bulbs': [[round(v, 3) for v in b] for b in bulbs]})
for n, s, fl in (('post', post(), True), ('glow', glow(), False), ('nozzle', nozzle(), False), ('plug', plug(), False), ('box', box_(), False), ('frame', frame(), False), *((n, add(q), False) for n, q in zip(('van', 'vanskin'), zip(van(-1), van(1)))), ('pole', pole(), True), ('stake', stake(), True), ('tyre', tyre(), True)): write(n, dark(s, [s], .3 if fl else .12, fl))
open(OUT + 'station.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'station.json', 'w')); print('total', total, round(time.time() - t0, 1), 's')
