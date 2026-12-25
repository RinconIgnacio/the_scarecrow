# What turns: the floor on its spokes, the drum with mirrors and pictures, poles, beams, the painted crown and the canvas. Round its own axis, y as it stands.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sculpt import *
R_, FLOOR, GAP, HIGH = 4.1, .98, .82, 4.6; r = np.random.default_rng(8); P_ = 1 / .95; ANIMALS = 12; at = lambda a, q, y: a_([math.sin(a) * q, y, math.cos(a) * q])
CREAM, RED, BLUE, GOLD, GREEN, WINE = [((590 + k * 72 + 35) / 1024, 448 / 1024) for k in range(6)] # plain colours in the picture
def plain(s, c, wear=.3, own=False): s = of(s, 'paint', None, wear); g = s.U; s.C[:, 5] = c[0] + ((s.P[:, 0] * 3.1 + s.P[:, 2] * 2.3) % 1 - .5) * .05; s.C[:, 6] = c[1] + ((s.P[:, 1] * 2.7 + s.P[:, 2] * .9) % 1 - .5) * .09; s.U = np.stack([s.P[:, 0] + s.P[:, 2] * .7, s.P[:, 1]], 1) * P_ + 6; s.U = g if own else s.U; return s
def hoop(prof, n, kind='paint', sharp=35): return of(lathe(prof, n, kind, 0xffffff, 1, sharp), kind) # y is up
def band(prof, n, c, wear, parts=1, sharp=35): return add([plain(along(lathe(prof, n // parts, 'paint', 0xffffff, P_, sharp, TAU / parts), 'paint'), c, wear, True).at(ry=i * TAU / parts) for i in range(parts)]) # a ring with its grain along it, in parts because no picture's number may go over 16
def disc(y, up, n=7, m=40, q=R_, hole=.12): # a floor in rings, so that it can grow dark in the middle
    k = np.linspace(0, 1, n); P = np.concatenate([np.stack([np.sin(a) * (hole + (q - hole) * e), a * 0 + y, np.cos(a) * (hole + (q - hole) * e)], 1) for e in k for a in [np.arange(m + 1) / m * TAU]]); F = [t for i in range(n - 1) for j in range(m) for a in [i * (m + 1) + j] for t in (((a, a + m + 1, a + m + 2), (a, a + m + 2, a + 1)) if up else ((a, a + m + 2, a + m + 1), (a, a + 1, a + m + 2)))]
    s = make(P, np.tile((0., 1. if up else -1., 0), (len(P), 1)), P[:, [0, 2]], F, 'plank', 0xffffff); s = face(s); s.U = (P[:, [0, 2]] + 4.3) * P_; return of(s, 'plank', 0xffffff, .75 if up else .25)
def below(): # the floor as she sees it who crawls: twelve slices of boards laid across, from spoke to spoke. Picture x is 1 here: there the shader lets the light of the bulbs through where two boards do not meet
    o = []; h = TAU / 24
    for i in range(12):
        P = []; k, v = r.integers(5), r.uniform(1.4, 6); t = mix(.62, 1., r.random())
        for q in (.16, 1.25, 2.35, 3.35, 4.2):
            w = q * math.sin(h); e = min(.10, w * .4); P += [(x, FLOOR - .034, math.sqrt(q * q - x * x) if q > 4 else q * math.cos(h)) for x in (-w, -w + e, 0, w - e, w)]
        P = a_(P); F = [f for j in range(4) for c in range(4) for a in [j * 5 + c] for f in ((a, a + 6, a + 5), (a, a + 1, a + 6))]; s = make(P, np.tile((0., -1., 0), (len(P), 1)), P[:, [0, 2]], F, 'plank', 0xffffff); s = face(s); s.U = np.stack([P[:, 2] + .19 * k + .05, P[:, 0] + v], 1) * P_; s = of(s, 'plank', None, .25); s.C[:, :3] = a_((1.05, .98, .90)) * t; s.C[:, 5] = 1; o.append(s.at(ry=(i + .5) / 12 * TAU))
    return add(o)
MARKS = ('I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'VIIII', 'X', 'XI', 'XII') # cut with a chisel, so that it goes together again at the next fair
def mark(word, a, q): # on the side of a spoke, half of every cut in the light
    o = []; z = 0.; bar = lambda x0, x1: [[(x0 - .0045 + d, -.026), (x1 - .0045 + d, .026), (x1 + d, .026), (x0 + d, -.026)] for d in (0, .0045)]
    for c in word:
        w = .022 if c == 'I' else .046; cuts = [(z, z)] if c == 'I' else [(z + .012, z), (z + .012, z + .026)] if c == 'V' else [(z, z + .028), (z + .028, z)]; z += w
        for x0, x1 in cuts:
            for k, p in enumerate(bar(x0, x1)): p = a_([(.0356, y, x) for x, y in p]); s = face(make(p, np.tile((1., 0, 0), (4, 1)), p[:, [2, 1]], [(0, 1, 2), (0, 2, 3)], 'plank', 0xffffff)); s.U = p[:, [1, 2]] * P_ + .4; o.append(of(s, 'plank', 0x1c1612 if k else 0xffffff, .9 * (k == 0)))
    return add(o).at(0, GAP + .064, q).at(ry=a)
def floor():
    o = [disc(FLOOR, True), below()]
    for i in range(12):
        a = i / 12 * TAU; o += [beam(at(a, .13, GAP + .062), at(a, 4.06, GAP + .062), .124, .070, 'plank', [0xa89888, 0x988470, 0xb8a894][i % 3], 0, uv=P_, wear=.45), mark(MARKS[i], a, 2.95)] # they stand on edge
        for q in (1.45, 2.75, 3.92): b = a + TAU / 12; o.append(beam(at(a + .035 / q, q, GAP + .088), at(b - .035 / q, q, GAP + .088), .072, .045, 'plank', 0x988878, 0, uv=P_, wear=.4))
    for i in range(6): a = (i + .25) / 6 * TAU; o.append(line([at(a, .11, .66), at(a, 2.70, GAP + .02)], .0075, 'iron', 0x6a5e54, 5, wear=.5)) # rods that carry the spokes
    o.append(rim_(72)); o.append(band([(4.225, 1.012), (4.240, 1.016), (4.246, 1.026), (4.240, 1.036), (4.212, 1.0398)], 72, GOLD, .7, 3, 60))
    for i in range(3): s = of(lathe([(4.212, 1.0398), (4.15, 1.040), (4.085, 1.034), (4.08, .978)], 24, 'plank', 0xffffff, P_, 60, TAU / 3), 'plank', 0xd8c4a8, .75); s.U = np.stack([.42 + (4.245 - norm(s.P[:, [0, 2]])) * 1.0, s.U[:, 0]], 1); o.append(s.at(ry=i * TAU / 3)) # where everybody steps the paint has gone long ago
    for i in range(12): a = (i + .47) / 12 * TAU; p = a_([at(a - .0005, 4.083, 1.0347), at(a + .0005, 4.083, 1.0347), at(a + .0005, 4.212, 1.0404), at(a - .0005, 4.212, 1.0404)]); o.append(of(face(make(p, np.tile((0., 1, 0), (4, 1)), p[:, [0, 2]], [(0, 1, 2), (0, 2, 3)], 'plank', 0xffffff)), 'plank', 0x120c08)) # it is made of twelve pieces
    return add(o)
def rim_(n): # the painted band, one piece for every pattern so that it can begin again
    o = []; m = 26
    for i in range(m):
        t = np.linspace(i / m * TAU, (i + 1) / m * TAU, 4); P = []; U = []
        for y, v in ((.905, 1.), (1.013, 0.)): P += [at(a, 4.226, y) for a in t]; U += [(.502 + k / 3 * .496, (259 + v * 58) / 1024) for k in range(4)]
        s = make(a_(P), np.stack([a_(P)[:, 0], np.zeros(8), a_(P)[:, 2]], 1) / 4.226, a_(P)[:, :2], [f for j in range(3) for f in ((j, j + 1, j + 5), (j, j + 5, j + 4))], 'paint', 0xffffff); s = of(face(s), 'paint', None, .75); s.C[:, 5:7] = U; s.U = np.stack([s.P[:, 1], (t - t[0])[[0, 1, 2, 3, 0, 1, 2, 3]] * 4.2 + i * .37], 1) * P_; o.append(s)
    under = hoop([(4.09, .905), (4.226, .905)], 48); o.append(plain(under, WINE)); return add(o)
def framed(w, h, uv, kind, frame, t=.022, wide=.035): # a picture or a mirror in its moulding, looking to +z, its middle at 0
    n = 4 if kind == 'mirror' else 3; g = np.linspace(-.5, .5, n + 1); P = a_([(x * w, y * h, 0) for y in g for x in g]); m = n + 1; F = [f for i in range(n) for j in range(n) for a in [i * m + j] for f in ((a, a + 1, a + m + 1), (a, a + m + 1, a + m))]; s = make(P, np.tile((0., 0, 1), (len(P), 1)), P[:, :2], F, kind, 0xffffff); s = of(face(s), kind, None, .35); u0, v0, u1, v1 = uv; s.C[:, 5] = u0 + (P[:, 0] / w + .5) * (u1 - u0); s.C[:, 6] = v1 + (P[:, 1] / h + .5) * (v0 - v1); s.U = P[:, :2] * P_ + 2
    fr = stile([(0, 0), (0, -t * .7), (wide * .25, -t), (wide * .6, -t * .75), (wide, -t * .15), (wide, 0)], (w / 2 + wide * .6, h / 2 + wide * .6), n=1, uv=P_).at(ry=PI); return add([s, plain(fr, frame, .55, True)])
def drum():
    o = []; n = 8; q = .74; w = 2 * q * math.tan(PI / n); wd = w - .10; tiles_ = [(.503, .504, .747, .935), (.753, .504, .997, .935), (.503, .378, .569, .499)]
    for i in range(n):
        a = (i + .5) / n * TAU; tr = lambda s: s.at(0, 0, q).at(ry=a); c = (RED, BLUE, GREEN, WINE)[i % 4]
        b = of(box(w, 2.18, .02, 'paint', 0xffffff, 0), 'paint').at(0, FLOOR + 1.12, -.010); o.append(tr(plain(b, c)))
        o.append(tr(framed(wd - .05, .86, tiles_[i % 2], 'paint', GOLD).at(0, 1.50, .001))); o.append(tr(framed(wd - .07, .56, (0, 0, 1, 1), 'mirror', GOLD, .030, .045).at(rx=.11).at(0, 2.42, .040))) # they lean forward and show the fair
        o.append(tr(plain(flat(round_poly(.24, .10, .049, 3), .012, 'paint', b=.004), GOLD).at(0, 2.85, .006))) # a small oval above it
        o.append(plain(of(tube([at(a + PI / n, q / math.cos(PI / n), FLOOR), at(a + PI / n, q / math.cos(PI / n), 3.18)], .026, 6, 'paint', 0xffffff, 1, False), 'paint'), CREAM, .6))
    qc = q / math.cos(PI / n); o.append(band([(qc + .03, .98), (qc + .06, .99), (qc + .06, 1.07), (qc + .03, 1.09), (qc - .06, 1.10)], 24, WINE, .8)); o.append(band([(qc - .10, 3.05), (qc + .02, 3.06), (qc + .05, 3.10), (qc + .05, 3.14)], 24, GOLD, .5)); o.append(band([(qc + .13, 3.26), (qc + .12, 3.29), (qc - .02, 3.30), (.10, 3.34)], 24, GOLD, .5))
    for i in range(4): # the roses of the rim again, in the hollow of the cornice
        t = np.linspace(i / 4 * TAU, (i + 1) / 4 * TAU, 7); P = a_([at(a, r, y) for r, y in ((qc + .05, 3.14), (qc + .11, 3.20), (qc + .13, 3.26)) for a in t]); N = a_([at(a, x, y) for x, y in ((.71, -.71), (.85, -.53), (.95, -.32)) for a in t])
        s = make(P, N, P[:, :2], [f for r in (0, 7) for j in range(6) for f in ((r + j, r + j + 1, r + j + 8), (r + j, r + j + 8, r + j + 7))], 'paint', 0xffffff); s = of(face(s), 'paint', None, .6); s.C[:, 5:7] = [(.502 + k / 6 * .496, (259 + v * 58) / 1024) for v in (1, .43, 0) for k in range(7)]; s.U = np.stack([P[:, 1] * 1.4, np.tile(t - t[0], 3) * .9 + i * .37], 1) * P_; o.append(s)
    return add(o)
def mast():
    o = [of(hoop([(.105, .60), (.105, 5.70)], 12, 'plank'), 'plank', 0xb8a894, .3, P_)]
    o.append(plain(hoop([(.10, 4.02), (.30, 4.04), (.33, 4.08), (.33, 4.30), (.30, 4.34), (.10, 4.36)], 20), RED)) # where the beams meet
    o.append(of(hoop([(.14, 5.62), (.17, 5.66), (.15, 5.74), (.07, 5.78), (.055, 5.86), (.10, 5.91), (.118, 5.98), (.10, 6.05), (.045, 6.10), (.022, 6.14), (.020, 6.52), (0, 6.54)], 14, 'turned'), 'turned', None, .5))
    for i in range(ANIMALS):
        a = i / ANIMALS * TAU; q = 3.4 if i % 2 else 2.3; b = beam(at(a, .28, 4.24), at(a, 4.13, 4.27), .058, .085, 'paint', b=0, uv=P_); o.append(plain(b, CREAM, .5, True)); s = of(tube([at(a, q, FLOOR), at(a, q, 4.22)], .0195, 8, 'turned', 0xffffff, 1, False), 'turned', None, .55); s.C[:, 5] = .5; o.append(s) # a pole: twisted, that is the mark .5
        o += [of(hoop([(.050, 0), (.052, .012), (.030, .022), (.024, .05)], 8, 'turned'), 'turned', None, .5).at(*at(a, q, FLOOR + .001)), of(hoop([(.024, -.06), (.040, -.03), (.042, 0)], 8, 'turned'), 'turned', None, .3).at(*at(a, q, 4.205))]
    return add(o)
def crown():
    o = []; n = 24; q = 4.17; y0, y1 = 4.17, 4.60; w = 2 * q * math.tan(PI / n)
    for i in range(n):
        a = (i + .5) / n * TAU; P = a_([(x * w * (1 + .0 * v) / 2, 0, 0) for v in (0, 1) for x in (-1, 0, 1)]); 
        P = a_([(x * w / 2 * (1 + v * .012), mix(y0, y1, v), q + v * .05) for v in (0, 1) for x in (-1, 0, 1)]); s = make(P, np.tile((0., -.1, .99), (6, 1)), P[:, :2], [f for j in (0, 1) for f in ((j, j + 1, j + 4), (j, j + 4, j + 3))], 'paint', 0xffffff); s = of(face(s), 'paint', None, .55 + .3 * r.random()); s.C[:, 5] = .5 + .5 * (.5 + a_([-1, 0, 1] * 2) * .498); s.C[:, 6] = a_([.246] * 3 + [.004] * 3); s.U = P[:, [1, 0]] * P_ + 3 + i * .37 % 3; o.append(s.at(ry=a)); back = Soup(P - [0, 0, .016], -s.N, s.U, s.C, s.K, s.F[:, ::-1]); o.append(of(back, 'plank', 0x988878, .2).at(ry=a))
        o.append(plain(flat([(-.030, 0), (.030, 0), (.038, .10), (.030, .20), (.046, .33), (.030, .43), (0, .485), (-.030, .43), (-.046, .33), (-.030, .20), (-.038, .10)], .020, 'paint', b=0), GOLD, .6).at(rx=.115).at(0, y0 - .012, q / math.cos(PI / n) + .010).at(ry=a + PI / n)) # what hides the joint
    o.append(band([(q - .03, 4.135), (q + .045, 4.135), (q + .055, 4.145), (q + .055, 4.165), (q + .035, 4.180), (q + .005, 4.182)], 48, GOLD, .7, 3)); o.append(band([(q + .03, 4.590), (q + .10, 4.600), (q + .125, 4.622), (q + .125, 4.640), (q + .08, 4.655), (q - .02, 4.655)], 48, RED, .7, 3)); return add(o)
def canvas(): # two sheets: the roof in 24 strips that hang through between the beams, and the scallops below the crown
    o = []; n = 24; pale, red = 0xa8987c, 0x8c2a20; k = np.linspace(0, 1, 7)
    for i in range(n):
        a0 = i / n * TAU; P = []; U = []
        for e in k:
            q = mix(4.30, .13, e); y = mix(4.63, 5.70, e ** .92)
            for j in range(4): t = j / 3; P.append(at(a0 + t / n * TAU, q, y - .055 * math.sin(t * PI) * math.sin(min(1, e * 1.1) * PI) ** .7 - .02 * math.sin(e * PI))); U.append((t * q * TAU / n, e * 4.3))
        F = [f for g in range(6) for j in range(3) for b in [g * 4 + j] for f in ((b, b + 1, b + 5), (b, b + 5, b + 4))]; s = make(a_(P), np.tile((0., 1, 0), (len(P), 1)), a_(U), F, 'canvas', 0xffffff).smooth(); s = s if s.N[:, 1].mean() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); s.U = a_(U) * 1.6 + i * .3; s = of(s, 'canvas', red if i % 2 else pale, .25 + .3 * r.random()); s.C[:, 3] = .75 + .25 * soft(0, .25, np.repeat(k, 4)); o.append(s)
    m = 48
    for i in range(m): # their round edge is cut by the shader's own hand: there are enough points in it
        a0, a1 = i / m * TAU, (i + 1) / m * TAU; t = np.linspace(0, 1, 7); lo = [.10 + .125 * math.sin(e * PI) ** .55 for e in t]; P = [at(mix(a0, a1, e), 4.155 + .012 * math.sin(e * PI) * v, 4.15 - lo[j] * v) for v in (0, .5, 1) for j, e in enumerate(t)]; F = [f for g in (0, 1) for j in range(6) for b in [g * 7 + j] for f in ((b, b + 8, b + 1), (b, b + 7, b + 8))]; s = make(a_(P), np.zeros((21, 3)), a_(P)[:, :2], F, 'canvas', 0xffffff).smooth(); s = s if (s.N * s.P).sum() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); s = of(s, 'canvas', red if i % 2 else pale, .3); s.U = np.stack([np.tile(t, 3) * .55, np.repeat([0, .5, 1], 7) * .22], 1) * 1.6 + i * .2; s.C[:, 6] = np.repeat([0, .5, 1], 7); o.append(s)
    P = a_([at(0, 0, 6.50), at(0, 0, 6.24), (.20, 6.46, .02), (.21, 6.29, .03), (.40, 6.36, -.03)]); s = face(make(P, np.tile((0., 0, 1), (5, 1)), P[:, :2], [(0, 1, 3), (0, 3, 2), (2, 3, 4)], 'canvas', 0xffffff)); o.append(of(s, 'canvas', red, .2)); return add(o)
def bulb(): # one of 48: glass on a small brass neck, hanging down
    g = lathe([(0, -.044), (.021, -.036), (.031, -.014), (.024, .004), (.012, .020)], 6, 'brass', 0xffffff, 1, 80); return of(g, 'brass')
if __name__ == '__main__':
    a, b, c, d = floor(), drum(), mast(), crown(); all_ = add([a, b, c, d]); write('top', add([dark(add([a, c, d]), [all_], reach=.22, k=1.15), dark(b, reach=.075, k=1.)])); write('canvas', canvas()); write('bulb', bulb()); close('top')
