# The steps, the painted cloth behind them, the mast, the photographer's lamp and what lies on the ground: art/b.sh plaza/steps.py. out/steps.bin
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop3 import *
R1 = np.random.default_rng(31); u_, no = R1.uniform, R1.normal; OLD, RAW, IRON, TIN = lin(0x6d5c48), lin(0x8a7050), lin(0x2b2724), lin(0x5d6a66)
def beam(p, q, w, t, up=(0, 1, 0), col=OLD, wear=.7, n=1, bow=.005, b=.007): s = stick(p, q, w, t, up, 'wood', np.asarray(col) * u_(.82, 1.15), b, n); return worn(rough(s, bow, 1.3), wear)
def cord(pts, r=.009, col=0x8a7a58, sides=4): s = tube(pts, r, sides, 'rope', 0xffffff, 1.5, False); s.C[:] = lin(col); return worn(s, .5)
def pole(pts, r, sides=9, col=OLD, n=10, wear=.7, knots=.010): P = curve(pts, n); s = tube(P, [r[0] + (r[1] - r[0]) * i / (n - 1) for i in range(n)], sides, 'wood', 0xffffff, 1, True); s = warp(s, lambda P: P + (wob(P, 4., knots, int(r[0] * 1e4)))[:, None] * [1, 0, 1]); s.C[:] = col; s.U[:, 1] *= .5; return worn(s, wear)

# ---- three rows of planks on trestles, knocked together that same morning
ROWS = [(-8., .35), (-8.7, .70), (-9.4, 1.05)]; TX = (-2.86, -.98, .92, 2.80); st = []
for k, (z, y) in enumerate(ROWS):
    ws = np.array([[.23, .22, .21], [.21, .24, .21], [.24, .21, .22]][k]); at = z + .35 - .006
    for i, w in enumerate(ws):
        zc = at - w / 2; at -= w + .013; cut = [None, .92, None, -.98, None, None, .92, None, -.98][k * 3 + i]; a, b = -3.1 - u_(-.04, .13), 3.1 + u_(-.04, .13); h = y - .024 + no() * .0025
        for p, q in (((a, cut), (cut, b)) if cut else ((a, b),)): st.append(beam((p + .003, h + no() * .002, zc), (q - .003, h + no() * .002, zc + no() * .006), w, .046, col=RAW * u_(.70, 1.1), wear=u_(.45, .9), n=max(2, int((q - p) / 1.1)), bow=.007, b=.006)); [st.append(worn(studs([(0, 0, 0)], .006, .003, IRON * .8).at(x + no() * .006, y + .001, zc + s_ * w * .28, 0, -PI / 2), .9)) for x in TX if p < x < q for s_ in (-1, 1)]
    for x in TX:
        st.append(beam((x + no() * .01, y - .046 - .042, z + .36), (x + no() * .01, y - .046 - .042, z - .36), .062, .084)); 
        for s_ in (1, -1): st.append(beam((x + .05 + no() * .01, 0, z + s_ * .30 + no() * .015), (x + .05, y - .05, z + s_ * .29), .055, .07, (0, 0, 1)))
for x in TX: st.append(beam((x - .045, .05, -7.72), (x - .045, .96, -9.68), .035, .10, (1, 0, 0), wear=.85)); st.append(beam((x - .05, .90, -9.12), (x - .05, .10, -9.70), .03, .08, (1, 0, 0)))
for a, b in ((0, 1), (2, 3)): st.append(beam((TX[a], .12, -9.72), (TX[b], .88, -9.73), .10, .025, (0, 0, 1)))
st.append(beam((-3.0, .05, -9.05), (-1.8, .05, -8.98), .24, .05)); st.append(beam((1.4, .035, -8.4), (2.7, .06, -8.55), .20, .045)) # what was left over lies underneath
steps = add(st)

# ---- the cloth: let fall in Blender from the rope it hangs on, once, and kept in out/canvas.npz
def canvas():
    f = OUT + 'canvas.npz'
    if not os.path.exists(f):
        from cloth import simulate, obj, reset
        reset(); nx, nz, w, h = 128, 66, 7.62, 4.06; r = np.random.default_rng(6); V = []; F = []; idx = {}; rip = int(nx * .795)
        for j in range(nz + 1):
            for i in range(nx + 1): x = (i / nx - .5) * w; idx[i, j] = len(V); V.append((x, .012 * math.sin(i * .55) + .004 * r.normal(), 4.16 - j / nz * h))
        for j in range(nz - 9, nz + 1): idx[rip, j, 1] = len(V); V.append((V[idx[rip, j]][0] + .004, V[idx[rip, j]][1], V[idx[rip, j]][2])) # somebody once stepped on it
        for j in range(nz):
            for i in range(nx): g = lambda a, b: idx.get((a, b, 1), idx[a, b]) if i == rip else idx[a, b]; F.append((g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)))
        o = obj('c', V, F, [(0, 0)] * len(V)); eyes = [round(k * nx / 16) for k in range(17)]; pins = [idx[i, 0] for i in eyes] + [idx[0, round(k * nz / 6)] for k in range(1, 7)] + [idx[nx, round(k * nz / 6)] for k in range(1, 7)]
        for i in range(nx + 1): v = o.data.vertices[idx[i, 0]]; v.co.x *= .985; 
        for v in o.data.vertices: v.co.x *= .982 # it is a little too wide for the poles, so it hangs in folds
        o = simulate(o, 60, (), .35, 14, .55, 1.2, 0, pins, False); P = np.array([v.co for v in o.data.vertices]); G = np.zeros((nz + 1, nx + 1, 3)); G2 = np.zeros((nz + 1, 3))
        for (k, i) in idx.items():
            if len(k) == 2: G[k[1], k[0]] = P[i]
            else: G2[k[1]] = P[i]
        np.savez(f, G=G, G2=G2, rip=rip)
    d = np.load(f); G = np.stack([d['G'][..., 0], d['G'][..., 2], -d['G'][..., 1]], -1); G2 = np.stack([d['G2'][:, 0], d['G2'][:, 2], -d['G2'][:, 1]], -1); rip = int(d['rip']); return G, G2, rip
G, G2, rip = canvas(); nz, nx = G.shape[0] - 1, G.shape[1] - 1; r = np.random.default_rng(12)
for _ in range(2): G[1:-1, 1:-1] = G[1:-1, 1:-1] * .5 + (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) * .125
fray = .02 * np.abs(r.normal(size=nx + 1)) + .10 * np.exp(-((np.arange(nx + 1) - 30) / 3.) ** 2) + .16 * np.exp(-((np.arange(nx + 1) - rip - 2) / 4.) ** 2); G[-1, :, 1] += fray * .7
def sheet(cols, last=None): # every second point is enough
    J = np.r_[np.arange(0, nz - 1, 2.6).astype(int), nz]; H = G[:, cols].copy()
    if last is not None: m = G2[:, 1] != 0; H[m, last] = G2[m]
    s = net(H[J], np.stack(np.broadcast_arrays(cols[None] / nx, J[:, None] / nz), -1), 'canvas', ONE, (0, 0, 1)); f = np.stack(np.broadcast_arrays(np.sin(cols[None] / nx * PI) ** .5 * np.sin(np.clip(J[:, None] / nz * 1.25, 0, PI / 1.6)), J[:, None] * 0.), -1)[..., 0]; return worn(s, np.clip(f, 0, 1).ravel())
A_, B_ = np.r_[np.arange(0, rip - 1, 2.5).astype(int), rip], np.r_[rip, np.arange(rip + 2, nx - 1, 2.5).astype(int), nx]; cloth_ = add([sheet(A_), sheet(B_, 0)]).at(0, 0, -10.2)
hang = []; eyes_ = [G[0, round(k * nx / 16)] + [0, 0, -10.2] for k in range(17)]; line = [np.array([-3.92, 4.30, -10.2])]
for i, p in enumerate(eyes_): line += [p + [0, .045 if i % 2 else .02, .012 if i % 2 else -.012]] + ([(p + eyes_[i + 1]) / 2 + [0, .040, 0]] if i < 16 else [])
line.append(np.array([3.92, 4.30, -10.2])); hang.append(cord(line, .010)); hang += [cord([p + [-.014, -.03, .008], p + [-.010, .035, .012], p + [.012, .035, -.004], p + [.012, -.03, .008]], .0055, 0x9a8a66) for p in eyes_]
for x, s_ in ((0, -1), (nx, 1)):
    for k in range(1, 7): p = G[round(k * nz / 6), x] + [0, 0, -10.2]; hang.append(cord([p, p + [s_ * .05, .012, .03], (s_ * 3.955, p[1] + .02, -10.17), (s_ * 3.96, p[1] + .01, -10.24), p + [s_ * .02, 0, -.01]], .0055))
hang += [pole([(s_ * 3.9 + s_ * .02, 0, -10.22), (s_ * 3.92, 2.2, -10.20 + .02 * s_), (s_ * 3.9, 4.72, -10.2)], (.060, .042), 9, OLD * 1.1) for s_ in (-1, 1)]
for s_ in (-1, 1): hang.append(cord([(s_ * 3.9, 4.32, -10.2), (s_ * 4.6, 2.1, -10.45), (s_ * 5.25, .04, -10.66)], .008)); hang.append(beam((s_ * 5.27, -.05, -10.68), (s_ * 5.20, .22, -10.62), .045, .045, (0, 0, 1))); hang += [cord(ring_, .010) for ring_ in ([(s_ * 3.9 + math.cos(a) * .056, 4.30 + .008 * a, -10.2 + math.sin(a) * .056) for a in np.linspace(0, 9, 16)],)]
back = add(hang)

# ---- the mast: a trunk with cleats to climb it, and the lamp at the top
X, Y, Z = -1.8, 6.4, 1.; ma = [pole([(X - .02, -.05, Z), (X - .10, 1.6, Z + .02), (X - .16, 3.4, Z - .03), (X - .22, 5.0, Z + .01), (X - .20, 6.78, Z)], (.135, .072), 11, OLD * 1.05, 16, .6, .028)]; bend = lambda y: np.interp(y, [-.05, 1.6, 3.4, 5.0, 6.78], [X - .02, X - .10, X - .16, X - .22, X - .20]); thick = lambda y: .135 - .063 * y / 6.8
for i in range(12): y = .82 + i * .42; s_ = 1 if i % 2 else -1; a = .35 * no(); x = bend(y); d = np.array([math.cos(a) * s_, 0, math.sin(a)]); p = np.array([x, y, Z]) + d * (thick(y) - .01); ma.append(beam(p, p + d * .13 + [0, .03, 0], .075, .055, col=RAW * .8, b=.010)); ma.append(worn(studs([(0, 0, 0)], .008, .004, IRON).m(np.block([[np.eye(3), (p + d * .06 + [0, .034, 0])[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]])), .8))
for y0, n in ((2.05, 5), (5.9, 7)): ma.append(cord([(bend(y0) + math.cos(a) * (thick(y0) + .012), y0 + a * .0032, Z + math.sin(a) * (thick(y0) + .012)) for a in np.linspace(0, n * TAU, n * 8)], .010, 0x857450, 3))
wire = lambda pts, r=.006: (lambda s: (s.C.__setitem__(slice(None), lin(0x17130f)), worn(s, .1))[1])(tube(pts, r, 4, 'cloth', 0xffffff, 1, False)); ma.append(wire([(bend(y) + thick(y) * .72 + .008 * math.sin(y * 9), y, Z + thick(y) * .72 + .006 * math.sin(y * 7)) for y in np.linspace(1.5, 6.2, 16)])); ma.append(wire([(X + .02, 1.26, Z + .13), (X + .04, .8, Z + .155), (X + .05, .3, Z + .17), (X + .07, .06, Z + .19), *curve([(X + .07, .06, Z + .19), (X + .20, .009, Z + .16), (X + .3, .008, Z - .4), (X + .1, .008, Z - 1.6), (X - .5, .008, Z - 2.9), (X - .6, .008, Z - 4.6), (-2.62, .01, -4.0)], 30)[1:]], .007))
q = (bend(1.38), 1.38, Z); ma += [worn(rough(box(.20, .27, .05, 'wood', 0xffffff, .008).at(q[0] + .03, q[1], Z + .135), .002, 6).tint(OLD * 1.1), .5)]; [ma.append(worn(box(.012, .13, .012, 'metal', 0xffffff, .002).at(q[0] + .03 + s_ * .04, q[1] + .01, Z + .178, 0, -.35).tint(lin(0x8a5a34)), .5)) for s_ in (-1, 1)]; ma.append(beam((q[0] - .03, q[1] + .075, Z + .20), (q[0] + .09, q[1] + .075, Z + .20), .022, .02, (0, 0, 1), IRON)) # a switch with a wooden handle
hook_ = [(X - .20, 6.62, Z), (X - .11, 6.74, Z), (X - .02, 6.70, Z), (X, 6.60, Z)]; it = tube(curve(hook_, 9), .010, 6, 'metal', 0xffffff, 1, False); it.C[:] = IRON * 1.4; ma.append(worn(it, .6)); sh = lathe([(.045, .16), (.05, .13), (.075, .115), (.16, .075), (.255, .0), (.262, -.012)], 20, 'metal', 0xffffff, 1.); sh.C[:] = TIN * .8; ins = lathe([(.255, -.012), (.25, .0), (.155, .066), (.05, .11), (.0, .112)], 20, 'metal', 0xffffff, 1.); ins.C[:] = lin(0xa39d8c); ma += [worn(sh.at(X, 6.46, Z), .30), worn(face(Soup(ins.P, -ins.N, ins.U, ins.C, ins.K, ins.F)).at(X, 6.46, Z), .05)]; rg = ring(.050, .006, 12, 4, 'metal'); rg.C[:] = IRON; ma.append(worn(rg.at(X, 6.40, Z), .5))
for i in range(5): a = i / 5 * TAU + .4; ma.append(worn(rock(.20 * u_(.8, 1.2), .15, .16, i, 10, 4).at(X - .02 + math.cos(a) * .19, .02, Z + math.sin(a) * .19, a).tint(lin(0x857a68) * u_(.8, 1.15)), .5))
y = np.linspace(1.75, 5.75, 80); a = (y - 1.75) * 9.2; rr = thick(y) + .014 # two strips of crepe paper wound round it
for k, c in ((0, 0x9c1f52), (PI, 0x9c8416)): p = np.stack([bend(y) + np.cos(a + k) * rr, y, Z + np.sin(a + k) * rr], 1); s = net(np.stack([p - [0, .034, 0], p + [0, .034, 0]], 1), np.stack(np.meshgrid([0, .07], a * .15), -1), 'ribbon', lin(c) * .8, (0, 0, 0)); s = s if ((s.P - np.stack([bend(s.P[:, 1]), s.P[:, 1], np.full(len(s.P), Z)], 1)) * s.N).sum() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); ma.append(worn(s, 0.))
mast = add(ma)

# ---- the photographer's lamp. stand: its foot at 0, the joint at y = 2.6. head: the joint at 0, it shines towards -z
leg = [beam((math.cos(a) * .05, 1.16, math.sin(a) * .05), (math.cos(a) * .52, .0, math.sin(a) * .52), .040, .028, (0, 1, 0), RAW * .7, .5) for a in (.5, .5 + TAU / 3, .5 + TAU * 2 / 3)]; tb = [rod(.017, 1.5, 8, 'metal').at(0, 1.02, 0), rod(.024, .34, 8, 'metal').at(0, 1.0, 0), lathe([(.034, 0), (.040, .012), (.040, .04), (.034, .052), (.0, .052)], 10, 'metal').at(0, 1.31, 0), rod(.007, .09, 6, 'metal').at(.02, 1.335, 0, 0, 0, -PI / 2), ring(.10, .008, 14, 5, 'metal').at(0, 2.50, 0, 0, 0, 0)]
for s in tb: s.C[:] = IRON * 1.5
tb[-1] = worn(add([worn(tube([(s_ * .02, 2.42, 0), (s_ * .15, 2.46, 0), (s_ * .205, 2.6, 0)], .009, 5, 'metal', 0xffffff, 1), .4) for s_ in (-1, 1)]), .4); tb[-1].C[:] = [2 * 20 + IRON[0] * 1.5, *IRON[1:] * 1.5]; stand = add(leg + [worn(s, .35) if s is not tb[-1] else s for s in tb])
prof = [(.0, .150), (.05, .148), (.10, .130), (.145, .085), (.172, .020), (.185, -.045), (.190, -.050)]; ou = lathe(prof[::-1], 24, 'metal', 0xffffff, 1.); ou.C[:] = lin(0x4a5450); inn = lathe([(a * .965, b - .008) for a, b in prof[::-1]], 24, 'metal', 0xffffff, 1.); inn = face(Soup(inn.P, -inn.N, inn.U, inn.C, inn.K, inn.F)); inn.C[:] = lin(0xa39d8c); lip = ring(.188, .005, 24, 5, 'metal').at(0, -.048, 0); lip.C[:] = IRON * 2; tail = lathe([(.03, .0), (.034, .05), (.03, .09), (.0, .095)], 10, 'metal').at(0, .145, 0); tail.C[:] = IRON * 1.5
hd = add([worn(ou, .32), worn(inn, .06), worn(lip, .3), worn(tail, .3)]).at(rx=PI / 2); piv = add([rod(.012, .05, 8, 'metal').at(s_ * .165, 0, 0, 0, 0, -s_ * PI / 2) for s_ in (-1, 1)]); piv.C[:] = IRON * 1.5; head = add([hd, worn(piv, .4), wire([(0, 0, .24), (.02, -.12, .30), (.0, -.4, .20)], .007)])

# ---- what a feast leaves on the ground: husks, straw, a few cobs, flowers of paper
li = []; r = np.random.default_rng(77); HUSK = [lin(v) for v in (0xa39468, 0x9a8a5a, 0xa39c7c, 0x8a7848)]; CREPE = [lin(v) for v in (0x9c1f52, 0xa24a10, 0xa29c8c, 0x9c8416)]
def spot_():
    while True:
        x, z = r.uniform(-9.8, 9.8), r.uniform(-7.2, 8.6) if r.uniform() < .85 else r.uniform(8.6, 17.9)
        if math.hypot(x, z - 12.5) > 4.5 and (r.uniform() < .35 + .65 * (math.sin(x * .9 + 1) * math.sin(z * .8) > 0)): return x, z
for i in range(330):
    x, z = spot_(); t = r.uniform(0, TAU); k = i % 11
    if k < 6: l = r.uniform(.05, .16); a = np.array([x, .006, z]); d = np.array([math.cos(t), 0, math.sin(t)]); o_ = np.array([-d[2], 0, d[0]]) * .0032; b_ = r.normal() * .02; q = np.array([[a - d * l / 2 - o_, a - d * l / 2 + o_], [a + d * l / 2 - o_ + [0, .012 * r.uniform(), 0], a + d * l / 2 + o_ + [0, .012 * b_, 0]]]); s = net(q, np.array([[(0, .1), (0, .14)], [(.6, .1), (.6, .14)]]), 'straw', lin(0xa38c50) * r.uniform(.7, 1.1), (0, 1, 0)); li.append(worn(s, .4)) # a straw
    elif k < 10: # a husk that has curled
        l, w = r.uniform(.09, .17), r.uniform(.022, .042); c = HUSK[int(r.integers(4))] * r.uniform(.75, 1.1); u = np.linspace(0, 1, 4); P = np.array([[(-l / 2 + l * a, .010 + .030 * abs(a - .4) ** 1.5 * r.uniform(.3, 1.5) + .012 * (1 - v * v) * (1 if k % 2 else -.3) + (.012 if k % 2 == 0 else 0), v * w * math.sin(PI * (a * .86 + .10)) ** .7) for v in (-1, 0, 1)] for a in u]); li.append(worn(net(P, np.stack(np.broadcast_arrays(u[:, None] * .8, np.array([[.1, .3, .5]])), -1), 'straw', c, (0, 1, 0)).at(x, 0, z, t), .3))
    else: # a flower somebody lost
        c = CREPE[int(r.integers(4))]; n = 6; P = np.array([[(math.cos(j / n * TAU) * q, .006 + h * (1 + .3 * (j % 2)), math.sin(j / n * TAU) * q) for j in range(n + 1)] for q, h in ((.004, .004), (.016, .014), (.030, .010))]); s = net(P, np.zeros((3, n + 1, 2)) + .3, 'paper', c, (0, 1, 0)); li.append(worn(s, .0).at(x, 0, z, t))
litter = add(li)
if __name__ == '__main__':
    earth = grid(lambda a, b: np.array([-20 + 40 * a, -.001, -18 + 44 * b]), 1, 1, 'dark'); wall_ = grid(lambda a, b: np.array([-6 + 12 * a, 6 * b, -10.9]), 1, 1, 'dark')
    dim_ = lambda *l: np.concatenate([shade_(q, n, r) for q, n, r in l]); write('steps', add([steps, cloth_, back]), ao=dim_((steps, [steps, earth, cloth_], .5), (cloth_, [steps, earth, cloth_, wall_], .6), (back, [back, cloth_, earth], .3))); write('mast', add([mast, litter]), ao=np.r_[dim_((mast, [mast, earth], .3)), np.ones(len(litter.P))]); write('stand', stand, .2, [stand]); write('head', head, .2, [head]); put('steps')
