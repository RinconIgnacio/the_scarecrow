# The photographer as far as he is seen: what his trousers, his jacket and his shoes are doing below the black cloth, and his left hand with the rubber ball. He looks to -z.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sculpt import *
sys.path.insert(0, HERE_ + '/../her'); import human as MH
TW = 1 / .32 # what the weave counts in
def leg(x, knee, foot, turn, seed): # hip, knee, ankle: the cloth falls from the seat to the knee and breaks over the shoe
    hip = a_([x * .75, .90, -3.49]); kn = a_([x * 1.05, .49, knee]); an = a_([x * 1.08, .085, foot]); ax = unit(an - kn)
    def f(p, fine=True):
        a = cone(p, hip, kn, .100, .073, ((1, 0, 0), .94)); b = cone(p, kn, an + (0, .05, 0), .073, .064); d = join(a, b, .05); t = np.clip((p[:, 1] - .05) / .85, 0, 1); q = p - np.where(t[:, None] > .5, hip + (kn - hip) * ((t[:, None] - 1) * -2), kn + (an - kn) * ((.5 - t[:, None]) * 2)); w = np.arctan2(q[:, 0], q[:, 2])
        low = np.exp(-((p[:, 1] - .13) / .085) ** 2); mid = np.exp(-((p[:, 1] - .47) / .10) ** 2); top = np.exp(-((p[:, 1] - .80) / .13) ** 2)
        folds = low * .0085 * np.sin(p[:, 1] * 118 + 2.1 * np.sin(w + seed) + 2 * murmur(p, 9, seed)) + mid * .0055 * np.sin(p[:, 1] * 80 + 2.4 * np.cos(w * 1 + seed) + 2 * murmur(p, 8, seed + 1)) + top * .0045 * np.sin(p[:, 1] * 46 - 3 * np.cos(w) + 2 * murmur(p, 6, seed + 2)) + .006 * murmur(p, 7, seed + 3) + .0035 * np.exp(-((np.abs(w) - PI) / .10) ** 2) * (p[:, 1] < .8)
        d = d - folds; hem = p[:, 1] - (.052 + .010 * np.cos(w)); d = np.maximum(d, -hem); return np.maximum(d, -np.maximum(cone(p, an - (0, .1, 0), an + (0, .055, 0), .052, .050), p[:, 1] - .10))
    return f
def trousers():
    A, B = leg(-.115, -3.575, -3.535, 0, .3), leg(.122, -3.61, -3.555, 0, 1.7); seat = lambda p: join(ell(p, (0, .93, -3.475), (.170, .15, .135)), ell(p, (0, .90, -3.42), (.150, .11, .10)), .05); f = lambda p: join(join(A(p), B(p), .035), seat(p) - .004 * murmur(p, 9, 5), .05)
    s = carve(f, (-.24, .02, -3.76), (.25, 1.06, -3.26), .0085, 1900, 'cloth', 0x4a4136); s.U = np.stack([s.P[:, 0] + s.P[:, 2] * .9, s.P[:, 1]], 1) * TW; low = soft(.30, .06, s.P[:, 1]); s.C[:, :3] *= (1 - low * .25)[:, None]; s.C[:, 4] = low * .8 + .5 * np.exp(-((s.P[:, 1] - .50) / .07) ** 2) * (s.P[:, 2] < -3.6); return s
def shoe(x, z, yaw, seed, k=.85): # heel at its own origin, the toe to -z
    def up(p):
        c = join(ell(p, (.004, .040, -.214), (.050, .034, .066)), ell(p, (0, .046, -.045), (.037, .052, .052)), .03); c = join(c, cone(p, (0, .058, -.06), (.002, .040, -.20), .043, .041, ((0, 1, 0), .82)), .035); c = join(c, cone(p, (0, .085, -.052), (0, .058, -.13), .036, .030), .03); c = np.maximum(c, .012 - p[:, 1]); c = cut(c, cone(p, (0, .13, -.045), (0, .085, -.047), .034, .029), .008)
        cr = np.exp(-((p[:, 2] + .165) / .024) ** 2) * (p[:, 1] > .035); c = c + cr * .0028 * np.sin(p[:, 2] * 460 + 5 * np.abs(p[:, 0]) * 20 + 2 * murmur(p, 30, seed)) - .0018 * murmur(p, 26, seed); lace = np.minimum.reduce([cone(p, (-.017, .088 - i * .0095, -.092 - i * .0145), (.017, .088 - i * .0095, -.094 - i * .0145), .0030, .0030) for i in range(4)]); return join(join(c, lace, .003), np.maximum(cone(p, (0, .040, -.09), (.002, .030, -.21), .052, .053), np.abs(p[:, 1] - .017) - .0045), .003)
    def sole(p): # worn down behind, at the outside
        q = p[:, [0, 2]]; w = np.interp(-p[:, 2], [-.01, .02, .07, .12, .19, .26, .285], [.020, .036, .034, .034, .050, .040, .012]); d = np.abs(p[:, 0] - .002) - w; return np.maximum(np.maximum(d, np.abs(p[:, 2] + .137) - .146), np.abs(p[:, 1] - .0065 + (p[:, 2] + .137) * -0.0) - .0085 + .004 * ((p[:, 2] < -.085) & (p[:, 2] > -.135)) )
    a = carve(up, (-.08, -.01, -.30), (.08, .15, .03), .0046, int(900 * k), 'leather', 0x6a5c50); a.U = np.stack([a.P[:, 0] + a.P[:, 1], a.P[:, 2]], 1) * 5 + 3; a.C[:, 4] = .35 + .6 * np.exp(-norm((a.P - (0, .03, -.27)) / (.05, .05, .035)) ** 2) + .4 * soft(.03, .015, a.P[:, 1]); b = of(carve(sole, (-.08, -.01, -.31), (.08, .03, .03), .005, int(260 * k), 'leather', 0x2a221c), 'leather', 0x3a3028, .5); b.U = b.P[:, [0, 2]] * 5; s = add([a, b]).at(ry=yaw).at(x, .003, z); return s
def body(): return dark(add([trousers(), shoe(-.128, -3.482, .20, 1), shoe(.134, -3.500, -.26, 2)]), reach=.12, floor=0)
# ---- the hand
def hand():
    MH.SHAPE = {'macrodetails/caucasian-male-young': .5, 'macrodetails/caucasian-male-old': .5, 'macrodetails/universal-male-old-averagemuscle-averageweight': .7, 'macrodetails/universal-male-young-averagemuscle-averageweight': .3}; h = MH.human(1.74); v = h['v']; B = h['bone']; v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); B = {k: (a_([a[0], a[2], -a[1]]), a_([b[0], b[2], -b[1]]), c) for k, (a, b, c) in B.items()} # y up, he looks to +z
    F = [f[1] for f in h['faces'] if f[0] == 'body']; nm = {f: [f'{f}_0{i}_l' for i in (1, 2, 3)] for f in ('thumb', 'index', 'middle', 'ring', 'pinky')}; W = np.zeros((len(v), len(B))); names = list(B)
    for k, w in h['w'].items():
        if k in B: j = names.index(k); W[list(w), j] = list(w.values())
    along_ = unit(B['middle_01_l'][0] - B['hand_l'][0]); across = B['index_01_l'][0] - B['pinky_01_l'][0]; across = unit(across - along_ * (across @ along_)); palm = np.cross(along_, across); tip = B['thumb_03_l'][1] - B['hand_l'][0]; palm = palm if palm @ tip > 0 else -palm # out of the palm
    rot = lambda ax, a: (lambda K: np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K)(a_([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])); M = {}
    turn_ = {}
    for f, (a, b, c), sp in (('index', (34, 52, 26), -4), ('middle', (42, 56, 28), 0), ('ring', (47, 56, 30), 4), ('pinky', (50, 54, 32), 9)):
        for n, g in zip(nm[f], (a, b, c)): d = unit(B[n][1] - B[n][0]); ax = unit(np.cross(d, palm)); turn_[n] = rot(ax, math.radians(g))
        turn_[nm[f][0]] = turn_[nm[f][0]] @ rot(palm, math.radians(sp))
    d = unit(B['thumb_01_l'][1] - B['thumb_01_l'][0]); turn_['thumb_01_l'] = rot(unit(np.cross(d, palm)), math.radians(26)) @ rot(along_, math.radians(-20 if np.cross(along_, across) @ palm > 0 else 20)); d = unit(B['thumb_02_l'][1] - B['thumb_02_l'][0]); turn_['thumb_02_l'] = rot(unit(np.cross(d, unit(palm - across * .6))), math.radians(16)); turn_['thumb_03_l'] = rot(unit(np.cross(d, unit(palm - across * .6))), math.radians(26))
    def frame(n):
        if n in M: return M[n]
        a, _, p = B[n]; base = frame(p) if p in B else (np.eye(3), np.zeros(3)); R = turn_.get(n, np.eye(3)); M[n] = (base[0] @ R, base[0] @ (a - R @ a) + base[1]); return M[n]
    s = W.sum(1, keepdims=True); W = W / np.maximum(s, 1e-9); q = np.zeros_like(v)
    for j, n in enumerate(names):
        w = W[:, j]
        if w.max() <= 0: continue
        R, t = frame(n); q += w[:, None] * (v @ R.T + t)
    wrist = B['hand_l'][0]; arm = unit(B['hand_l'][0] - B['lowerarm_l'][0]); ball_ = wrist + along_ * .092 + palm * .043 + across * .004; keep = (W[:, [names.index(n) for n in names if n.endswith('_l') and any(n.startswith(f) for f in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'lowerarm'))]].sum(1) > .5) & ((v - wrist) @ arm > -.10)
    # to where it is held: the arm to the west and down, the back of the hand behind the ball, the thumb up
    E0 = np.stack([along_, across, np.cross(along_, across)]); x = unit(a_([-.90, -.42, -.04])); y = a_([.0, .92, -.25]); y = unit(y - x * (y @ x)); z = np.cross(x, y); E1 = np.stack([x, y, z]); T_ = E1.T @ E0; place = lambda P: (P - ball_) @ T_.T; q = place(q)
    F = [f for f in F if keep[f].all()]; t = a_([u for f in F for u in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]); ids = np.unique(t); m = -np.ones(len(q), int); m[ids] = np.arange(len(ids)); P = q[ids]; t = m[t]; print('hand', len(t), 'mirror', np.linalg.det(T_).round(2), 'wrist', place(wrist[None])[0].round(3)); n = np.zeros_like(P); fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); [np.add.at(n, t[:, k], fn) for k in range(3)]; p2, t2 = fewer(P, t, 1800); from mathutils.kdtree import KDTree; kd = KDTree(len(P)); [kd.insert(x, i) for i, x in enumerate(P)]; kd.balance(); n = unit(n)[[kd.find(x)[1] for x in p2]]; P, t = p2, t2; s = make(P, unit(n), P[:, :2], t, 'skin', 0xffffff); s = of(s, 'skin', 0x8a5a40, 0); s.U = np.stack([(P @ x), (P @ y) + (P @ z)], 1) * 4 + 1
    nails = np.zeros(len(P))
    for f in nm: a, b, _ = B[nm[f][2]]; R, tt = frame(nm[f][2]); e = place((b @ R.T + tt)[None])[0]; nails = np.maximum(nails, np.exp(-(norm(P - e) / .011) ** 2))
    s.C[:, 4] = nails; w0 = place(wrist[None])[0]; back = -unit(place((wrist + arm * .1)[None])[0] - w0)
    # cuff and sleeve, up to where the cloth hides them
    path = [w0 + back * d + Y * y for d, y in ((-.004, 0), (.03, .001), (.09, .004), (.17, .012), (.26, .03), (.36, .07))]; r = [.034, .036, .042, .048, .054, .060]
    def sleeve(p): d = bone(p, path[1:], r[1:]); u = (p - path[1]) @ back; w = np.arctan2((p - path[1]) @ Y, (p - path[1]) @ Z); d = d - .0042 * np.sin(u * 95 + 2 * np.sin(w + 1) + 2.5 * murmur(p, 11, 1)) * soft(.0, .05, u) - .004 * murmur(p, 12, 4); return np.maximum(np.maximum(d, -u), -np.maximum(bone(p, [path[0] - back * .05, path[2]], [r[1] - .009, r[2] - .012]), u - .05))
    def cuff(p): u = (p - path[0]) @ back; d = bone(p, [path[0] - back * .02, path[1] + back * .02], [.0325, .0335]); return np.maximum(np.maximum(np.abs(d) - .0030, -u - .006), u - .04)
    lo, hi = a_(path).min(0) - .09, a_(path).max(0) + .09; a = carve(sleeve, lo, hi, .0055, 520, 'cloth', 0x2b2722); a.U = np.stack([(a.P @ back), a.P[:, 1] + a.P[:, 2]], 1) * TW + 4; c = carve(cuff, w0 - .06, w0 + .08, .0030, 280, 'canvas', 0x8c8474, .5); c.U = c.P[:, :2] * TW + 4; return dark(add([s, a, c]), reach=.035, k=1.1)
def ball_(): # round its middle, the neck upwards
    s = lathe([(0, -.0375), (.012, -.0355), (.024, -.0290), (.033, -.0175), (.0368, -.003), (.0360, .009), (.0310, .021), (.0215, .031), (.0125, .0375), (.0090, .043), (.0085, .050), (.0068, .052), (.0066, .060), (0, .060)], 20, 'rubber', 0xffffff, 1, 60); s = of(s, 'rubber', 0xffffff, .3); s.C[:, 3] = 1 - .35 * soft(.030, .040, s.P[:, 1]) * soft(.052, .046, s.P[:, 1]); return s
if __name__ == '__main__': write('man', body()); write('hand', hand()); write('ball', ball_()); close('man')
