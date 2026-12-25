# What stands still round and under the merry-go-round: the boards with the gaps between them (src/ride.js counts them the same way), the piece that hangs from one nail, the ground, the iron foot. And what turns there: the big wheel with its teeth.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sculpt import *
RX, RZ, R_, FLOOR, GAP = 0, 12.5, 4.1, .98, .82; LOOSE = (-.95, 8.45); WIDE = (-.75 * PI, .5 * PI); HALF = .42; r = np.random.default_rng(12); P_ = 1 / .95 # a picture of planks is .95 m wide, five planks
AT = 4.165 # where the middle of the boards is: the light of the strings ends at 4.16
def boards_():
    loose = math.atan2(LOOSE[0] - RX, LOOSE[1] - RZ); half = HALF / R_; out = []; a = loose + half; i = 0; end = loose - half + TAU; away = lambda x, y: abs(math.atan2(math.sin(x - y), math.cos(x - y)))
    while a < end - .01:
        wide = any(away(a + .024, w) < .026 for w in WIDE); gap = .07 if wide else .02 + .02 * ((i * 7 % 5) / 4); w = min(.19, (end - a) * R_ - gap); a += gap / R_
        if w > .02: out.append((a + w / 2 / R_, w, i))
        a += max(w, .02) / R_; i += 1
    return out
def plank(w, y0, y1, t=.021, seed=0, wear=0., outside='skirt', nails=(.10, .84), bite=0, ends=False): # upright, its middle at 0, the painted side to +z. uv: along the grain is v
    ys = a_([0, .14, 1.]); n = 2; k = r.integers(5); edge = r.normal(0, .0016, (n + 1, 2)); top, foot = r.uniform(-.004, .004, 2), r.uniform(-.004, .010, 2); L_ = []; b = .0022
    for j, q in enumerate(ys):
        x0, x1 = -w / 2 + edge[j, 0], w / 2 + edge[j, 1]; ya, yb = (mix(y0 + foot[s], y1 + top[s], q) for s in (0, 1)); ya += bite * (j == 0) * .055; z = t / 2; L_.append([(x0 + b, ya, z), (x1 - b, yb, z), (x1, yb, z - b), (x1, yb, -z + b), (x1 - b, yb, -z), (x0 + b, ya, -z), (x0, ya, -z + b), (x0, ya, z - b)])
    A = a_(L_); o = []; off = r.uniform(0, 3)
    for c, nrm, kind in ((0, (0, 0, 1), outside), (1, (.7, 0, .7), outside), (2, (1, 0, 0), 'plank'), (3, (.7, 0, -.7), 'plank'), (4, (0, 0, -1), 'plank'), (5, (-.7, 0, -.7), 'plank'), (6, (-1, 0, 0), 'plank'), (7, (-.7, 0, .7), outside)):
        p, q = A[:, c], A[:, (c + 1) % 8]; P = np.concatenate([p, q]); m = n + 1; F = [f for j in range(n) for f in ((j, m + j, m + j + 1), (j, m + j + 1, j + 1))]; s = make(P, np.tile(np.asarray(nrm, float), (2 * m, 1)), P[:, :2], F, kind, 0xffffff); s.N = np.tile(np.asarray(nrm, float) / np.linalg.norm(nrm), (2 * m, 1)); s = face(s); s.U = np.stack([(k + .5 + np.clip(P[:, 0] / .19, -.46, .46)) * .2 if c in (0, 1, 7, 4, 3, 5) else (k + .5 + P[:, 2] / .19) * .2, P[:, 1] * P_ + off], 1); o.append(of(s, kind, None, wear))
    for e, y in ((0, 1.), (n, -1.)) if ends else (): # nobody sees them where the boards stand
        p = A[e]; F = [(0, i, i + 1) for i in range(1, 7)]; s = make(p, np.tile((0., -y, 0), (8, 1)), p[:, [0, 2]], F, 'plank', 0xffffff); s = face(s); s.U = p[:, [0, 2]] * P_ + .3; o.append(of(s, 'plank', 0x9a8878, .4))
    for y in nails:
        for x in ((-.32, .30) if y > .5 else (r.uniform(-.2, .2),)): o.append(of(lathe([(.0056, 0), (0, .0022)], 5, 'iron', 0xffffff, 1, 80), 'iron', 0x5a4c40, .3).at(rx=H).at(x * w + r.uniform(-.006, .006), mix(y0, y1, y) + r.uniform(-.01, .01), t / 2 - .0002))
    s = add(o); tone = mix(.72, 1.06, r.random()); s.C[:, :3] *= tone; return s
def boards():
    o = []
    for a, w, i in boards_():
        s = plank(w, r.uniform(-.004, .012), .955 + r.uniform(-.006, .004), wear=r.random() * .8); u0 = (a / TAU * 26) % 1.; s.C[:, 5] = np.clip(u0 + s.P[:, 0] / AT / TAU * 26, 0, 9); s.C[:, 6] = np.clip(1 - s.P[:, 1] / .98, 0, 1); s.C[:, 5] = (s.C[:, 5] + 1) / 3 # u is stored as (u + 1) / 3
        s = s.at(rx=r.normal(0, .003), rz=r.normal(0, .0025)); o.append(s.at(0, 0, AT + r.uniform(-.0008, .0008)).at(ry=a).at(RX, 0, RZ))
    return add(o)
def ringbeam(): # what the boards are nailed to, inside: two hoops of short pieces, posts
    o = []; loose = math.atan2(LOOSE[0], LOOSE[1] - RZ); n = 24
    for y, h in ((.80, .070),):
        for i in range(n):
            a, b = (loose + (HALF + .02) / AT + .03 + (TAU - 2 * (HALF + .02) / AT - .03) * k / n for k in (i, i + 1)); # the loose piece needs room behind its nail
            q = lambda t, d=0.: a_([math.sin(t) * (AT - .037), y + d, math.cos(t) * (AT - .037)]); s = beam(q(a), q(b, r.uniform(-.003, .003)), .036, h, 'plank', 0xb8a898, 0, uv=P_); o.append(s)
            if i % 3 == 0: s = beam(q(a, -y + .01), q(a, .11), .055, .045, 'plank', 0xa89a8a, .004, roll=a, uv=P_, wear=.4); o.append(s)
    return add(o).at(RX, 0, RZ)
TOP = .790 # under the spokes, or they would catch it when it swings in
def stubs(): # what is left of the boards over the hole: the loose piece was sawn out under them
    o = []; loose = math.atan2(LOOSE[0], LOOSE[1] - RZ)
    for i in range(4):
        a = loose + (i - 1.5) * .21 / AT; s = plank(.19, TOP + .010 + r.uniform(0, .003), .955, wear=.5 + .1 * i, nails=(.45,), ends=True); s.C[:, 5] = ((a / TAU * 26) % 1. + s.P[:, 0] / AT / TAU * 26 + 1) / 3; s.C[:, 6] = np.clip(1 - s.P[:, 1] / .98, 0, 1); o.append(s.at(0, 0, AT).at(ry=a))
    o.append(wood(.96, .060, .024, 'plank', 0xa89888, 0, P_, .4).at(0, .872, AT - .0235).at(ry=loose)); return add(o).at(RX, 0, RZ)
def flap(): # round its nail: src/ride.js hangs it there and swings it in like a door. It lies to +x of the nail, that is to the east; +z is the inside of the ring there
    o = []; tint = (0xd8c0a0, 0xffffff, 0xe0d0b8, 0xc8b8a0)
    for i in range(4): s = plank(.19, 0, TOP, seed=i, wear=.9, bite=(i == 3), ends=True); s.C[:, 5] = (np.clip(.5 + (s.P[:, 0] + .21 * (1.5 - i)) * .95, 0, 1) + 1) / 3; s.C[:, 6] = np.clip(1 - s.P[:, 1] / .98, 0, 1); s.C[:, :3] *= .92; o.append(s.at(ry=PI).at(.105 + i * .21 + r.uniform(-.002, .002), r.uniform(-.005, .003), 0))
    for y, t in ((.16, -.03), (.65, .02)): o.append(wood(.80, .062, .022, 'plank', 0xa89888, 0, P_, .3).at(rz=t).at(.42, y, .0220))
    for i in range(4): o += [of(lathe([(.0056, 0), (.0044, .0016), (0, .0021)], 6, 'iron'), 'iron', 0x5a4c40, .3).at(rx=H).at(.105 + i * .21 + d, y, .0332) for y in (.16, .65) for d in (-.03, .035)]
    o.append(wood(.074, .040, .0255, 'leather', 0x8a6a58, .002, 1 / .46, wear=.5).at(.028, TOP - .055, 0)) # an old strap, and one nail in it
    s = add(o).at(0, -HANG, 0); nail = of(lathe([(0, .008), (.0085, .0075), (.0095, .006), (.0085, .0035), (.0035, .003), (.0035, -.05), (0, -.05)], 10, 'iron'), 'iron', 0x7a6a5c, .7).at(rx=-H).at(.024, TOP - .055 - HANG, -.016); return add([s, nail])
HANG = .735 # how high the nail is
# ---- the ground, and what has been lost there
def ground():
    n, m = 17, 48; k = np.linspace(0, 1, n + 1) ** .8; P = []; U = []
    for i in range(n + 1):
        a = np.arange(m + 1) / m * TAU; q = k[i] * 4.14; P.append(np.stack([np.sin(a) * q, a * 0, np.cos(a) * q], 1))
    P = np.concatenate(P); h = lambda p: .010 + .010 * murmur(p * [1, 0, 1], 1.6, 1) + .0055 * murmur(p * [1, 0, 1], 5.1, 2) + .0028 * murmur(p * [1, 0, 1], 13, 3)
    d = norm(P[:, [0, 2]]); P[:, 1] = h(P) + .018 * soft(3.7, 4.12, d) + .02 * np.exp(-((d - .50) / .12) ** 2); F = [t for i in range(n) for j in range(m) for a in [i * (m + 1) + j] for t in ((a, a + m + 1, a + m + 2), (a, a + m + 2, a + 1))]; F = [f for f in F if len({tuple(np.round(P[i], 5)) for i in f}) == 3]
    s = make(P, np.tile((0., 1, 0), (len(P), 1)), P[:, [0, 2]], F, 'dust', 0xffffff).smooth(); s.U = (P[:, [0, 2]] + 4.2) / 1.6; return of(s, 'dust').at(RX, 0, RZ)
def rubbish(): # straw, stones, peel of paint: what gathers there
    o = []; spot = lambda lo=.7, hi=4.0: (lambda a, q: (math.sin(a) * q, math.cos(a) * q))(r.uniform(0, TAU), math.sqrt(r.uniform(lo * lo, hi * hi)))
    for i in range(84): x, z = spot(1.4 if i % 2 else 3.2); a = r.uniform(0, TAU); l = r.uniform(.03, .13); b = r.normal(0, .010, 3); p = [(x + math.cos(a) * l * (t - .5) + b[0] * math.sin(t * PI), .018 + abs(b[1]) * math.sin(t * PI) * .8, z + math.sin(a) * l * (t - .5) + b[2] * math.sin(t * PI)) for t in (0, .5, 1)]; o.append(line(p, r.uniform(.0010, .0018), 'dust', [0xc8a868, 0xa88850, 0x8a7048][i % 3], 3, caps=False))
    for i in range(26): x, z = spot(); q = r.uniform(.004, .016); o.append(ball((x, .014 + q * .3, z), q, 'dust', [0x8a7a6a, 0x6a5e54, 0xa09080][i % 3], 5, k=(1, r.uniform(.5, .8), r.uniform(.7, 1.2))))
    for i in range(40): # flakes of paint and leaves, curled
        x, z = spot(2.6); q = r.uniform(.010, .026); p = a_([(-q, 0, -q * .6), (q, .004, -q * .5), (q * .8, .001, q * .6), (-q * .9, .007, q * .5)]); s = face(make(p, np.tile((0., 1, 0), (4, 1)), p[:, [0, 2]], [(0, 2, 1), (0, 3, 2)], 'dust', 0xffffff)); s = s if s.N[0, 1] > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); o.append(of(s, 'dust', [0xa04838, 0xc8b890, 0x7a5a38, 0x486878][i % 4]).at(ry=r.uniform(0, TAU)).at(x, .019, z))
    s = add(o); s.U = s.U * 3 + 1; return s.at(RX, 0, RZ)
def foot(): # cast iron, bolted down, eight ribs
    o = [of(lathe([(.40, 0), (.40, .030), (.385, .042), (.30, .050), (.20, .085), (.155, .16), (.135, .30), (.130, .50), (.150, .515), (.155, .53), (.155, .60), (.150, .612), (.10, .615)], 18, 'iron', 0xffffff, 1, 40), 'iron', 0x4a4440, .3)]
    for i in range(8): o.append(of(slab([(.13, .05), (.355, .045), (.355, .062), (.24, .14), (.175, .30), (.14, .46), (.125, .46)], .018, 'iron', 0xffffff, 0, 1), 'iron', 0x4a4440, .5).at(ry=i * TAU / 8)); a = (i + .5) * TAU / 8; o.append(of(lathe([(.020, 0), (.020, .010), (.013, .011), (.013, .026), (.0, .027)], 6, 'iron', 0xffffff, 1, 20), 'iron', 0x5a5048, .5).at(math.sin(a) * .345, .046, math.cos(a) * .345))
    o.append(of(lathe([(.105, .60), (.105, .97)], 12, 'plank', 0xffffff, 1, 40), 'plank', 0x8a7868, .3, P_)); return add(o).at(RX, .004, RZ)
def wheel(): # felloes, six arms, forty wooden teeth, iron straps. Round its own middle
    o = []; R1, R0 = 1.06, .90; n = 12
    for i in range(n): # pieces of plank sawn to the round
        a0, a1 = i / n * TAU + .004, (i + 1) / n * TAU - .004; t = np.linspace(a0, a1, 6); poly = [(math.sin(a) * R1, math.cos(a) * R1) for a in t] + [(math.sin(a) * R0, math.cos(a) * R0) for a in t[::-1]]; s = of(slab(poly, .052, 'plank', 0xffffff, 0, 1), 'plank', [0xc8b8a4, 0xa89884, 0xb8a890][i % 3], .3); s = s.at(rx=H); m = (a0 + a1) / 2; s.U = np.stack([(s.P[:, 0] * math.sin(m) + s.P[:, 2] * math.cos(m)) * P_ * .95 + .5 + .2 * (i % 5), (s.P[:, 0] * math.cos(m) - s.P[:, 2] * math.sin(m)) * P_ + i * .7 + s.P[:, 1] * 2], 1); o.append(s)
    for i in range(44): # teeth of harder wood, set into it, worn round by the others
        k = r.uniform(.9, 1.04); p = [(-.034, -.020), (.034, -.020), (.032, .026), (.017, .078 * k), (-.018, .075 * k), (-.032, .026)]; s = of(slab(p, .082, 'plank', 0xffffff, 0, 1), 'plank', [0xd8c4a8, 0xb09a80, 0xc8ac88][i % 3], lambda P: .3 + .6 * soft(.03, .075, P[:, 1])).at(rx=H); s.U = np.stack([s.P[:, 0] + s.P[:, 1] * .8, s.P[:, 2]], 1) * P_ + r.uniform(1, 3, 2); o.append(s.at(0, r.uniform(-.003, .003), R1).at(ry=(i + .5) / 44 * TAU + r.normal(0, .004)))
    for i in range(3): a = i / 3 * PI + .2; o.append(wood(.115, .060, 1.88, 'plank', [0xb8a894, 0xa09080, 0xc0b09c][i], .005, P_, .5).at(0, -.030 + i * .0005, 0).at(ry=a))
    for i in range(12): a = i / 12 * TAU; o.append(wood(.040, .005, .20, 'iron', 0x5a5048, 0, 1, .3, .5).at(0, .0285, .98).at(ry=a)); o += [of(lathe([(.011, 0), (.008, .006), (0, .007)], 7, 'iron', 0xffffff, 1, 60), 'iron', 0x6a5e54, .6).at(0, .031, .98 + d).at(ry=a) for d in (-.06, .06)]
    o.append(of(lathe([(.165, -.075), (.215, -.070), (.220, -.060), (.220, .045), (.215, .055), (.165, .060)], 24, 'iron', 0xffffff, 1, 40), 'iron', 0x4a4440, .5)); return add(o)
def lost(): # a child's shoe, and a bird somebody has folded
    from man import shoe
    s = shoe(0, 0, 0, 5, .55); s.P *= .60; s.P[:, 0] *= 1.06; s = s.tint((.55, .60, .72)); s = s.at(rz=1.32).at(0, .034, 0).at(ry=2.3).at(.90, .012, 14.62)
    q = {'t': (0, .010, 0), 'n': (.030, .052, 0), 'h': (.056, .044, 0), 'b': (.071, .032, 0), 'k': (.010, .046, 0), 'tail': (-.062, .050, 0), 'r': (-.012, .042, 0), 'wl': (-.006, .070, .064), 'wr': (-.012, .062, -.066), 'fl': (.014, .012, .012), 'fr': (.014, .012, -.012), 'bl': (-.022, .012, .010), 'br': (-.022, .012, -.010)}; T_ = [('fl', 'n', 'k'), ('fr', 'n', 'k'), ('n', 'h', 'fl'), ('n', 'h', 'fr'), ('h', 'b', 'n'), ('bl', 'tail', 'r'), ('br', 'tail', 'r'), ('fl', 'k', 'bl'), ('k', 'r', 'bl'), ('fr', 'k', 'br'), ('k', 'r', 'br'), ('k', 'wl', 'r'), ('k', 'wr', 'r'), ('fl', 'wl', 'bl'), ('fr', 'wr', 'br'), ('fl', 'fr', 'bl'), ('fr', 'br', 'bl')]
    P = a_([q[k] for t in T_ for k in t]); f = np.arange(len(P)).reshape(-1, 3); s1 = face(make(P, np.zeros((len(P), 3)) + Y, P[:, :2], f, 'canvas', 0xffffff)); back = Soup(s1.P - s1.N * .0004, -s1.N, s1.U, s1.C, s1.K, s1.F[:, ::-1]); s1 = add([s1, back]); s1.P *= 1.25; s1.U = s1.P[:, :2] * 3 + 1; return add([s, of(s1, 'canvas', 0xa89c84, .3).at(rx=.22).at(ry=.7).at(-.62, .006, 10.62)])
def webs(): # in the corners between the posts and the beam. The threads are drawn by the shader: picture 0 is the corner, uv are metres from it, x along the beam, y down
    o = []; loose = math.atan2(LOOSE[0], LOOSE[1] - RZ); post = lambda k: loose + (HALF + .02) / AT + .03 + (TAU - 2 * (HALF + .02) / AT - .03) * k / 24
    for k, side, w, h, tilt in ((0, 1, .52, .40, .30), (3, -1, .40, .46, .22), (3, 1, .30, .34, .5), (6, 1, .58, .50, .25), (9, -1, .44, .38, .4), (12, 1, .50, .52, .2), (15, -1, .36, .44, .35), (18, -1, .60, .46, .28), (21, 1, .42, .40, .45), (21, -1, .34, .30, .3)):
        g = np.linspace(0, 1, 4); Q = a_([(x, y) for y in g for x in g]); P = np.stack([Q[:, 0] * w * side * math.cos(tilt), -Q[:, 1] * h, -Q[:, 0] * w * math.sin(tilt) - .035 * np.sin(Q[:, 0] * PI) * Q[:, 1]], 1); F = [t for j in range(3) for i in range(3) for b in [j * 4 + i] for t in ((b, b + 1, b + 5), (b, b + 5, b + 4))]; s = make(P, np.tile((0., 0, -1), (16, 1)), P[:, :2], F, 'web', 0xffffff); s.U = Q * (w, h); s.C[:, 5:7] = Q; s.C[:, 4] = (k * .137 + side * .31) % 1; o.append(s.at(ry=0).at(.030 * side, .765, AT - .062).at(ry=post(k)).at(RX, 0, RZ))
    return add(o)
if __name__ == '__main__':
    b = add([boards(), ringbeam(), stubs()]); g = ground(); f = foot(); l = lost(); write('boards', dark(b, reach=.10, k=1.2, floor=0)); write('ground', add([dark(g, [g, b, f, l], reach=.35, k=1.2), dark(add([f, l]), [g, f, l, b], reach=.16), rubbish()])); write('flap', dark(flap(), reach=.08)); write('wheel', dark(wheel(), reach=.10)); write('webs', webs()); close('under')
