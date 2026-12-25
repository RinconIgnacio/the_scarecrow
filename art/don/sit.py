"""Don in his chair, in the one pose he has. Origin on the floor under the middle of the seat. Blender axes: z up, facing -y, his left at +x (in the game: x, z, -y).
The chair of lane sets: armrests to .63, wooden ends y -.25 .. -.41, x .295 .. .395, back at y +.30, seat .44 to y -.30."""
import json
from man import *
HIP = np.array([0, .052, .455]) # the middle between his hip joints
RING = np.array([.340, -.360, .650]); r_ = np.radians
HOLD = json.load(open(ME + '/hold.json')) if os.path.exists(ME + '/hold.json') else {} # how his hands lie on the wood, found by lay.py: height of the wrist, how far each finger is bent, the thumb
WRIST = {'l': (.337, -.283), 'r': (-.335, -.296)}; ELBOW = {'l': .668, 'r': .671} # his elbows lie on the armrests
def turns(h):
    B = h['bone']; T = {}; d = lambda b: (lambda q: q / np.linalg.norm(q))(B[b][1] - B[b][0])
    for b, a in (('pelvis', -40), ('spine_01', 10), ('spine_02', 14), ('spine_03', 34), ('neck_01', 6), ('head', -25)): T[b] = ROT('x', r_(a)) # the pelvis tipped back, the back round, the neck forward, the face up again
    T['neck_01'] = about([0, 0, 1], r_(3)) @ T['neck_01']; T['head'] = about([0, 0, 1], r_(3)) @ about([0, 1, 0], r_(-2.5)) @ T['head'] # a little towards the set, and a little askew
    return T
FOUR = ('index', 'middle', 'ring', 'pinky')
ROT = lambda ax, a: (lambda c, s: np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]))(np.cos(a), np.sin(a))
def frame(d, a):
    """Rows: along, across (made square to along), and what is left."""
    d = d / np.linalg.norm(d); a = a - d * (a @ d); a = a / np.linalg.norm(a); return np.stack([d, a, np.cross(d, a)])
def bend(h, T, t=1., P=None, W=None):
    """turned() out of woman.py, but the forearm turns more and more on its way to the wrist, as a forearm does. P, W: other points and their weights {bone: array}"""
    _, b, G = turned(h, T); P = h['v'] if P is None else P; n = len(P); W = {k: np.bincount(np.fromiter(l.keys(), int), np.fromiter(l.values(), float), n) for k, l in h['w'].items()} if W is None else W; o = np.zeros((n, 3)); tot = np.zeros(n)
    for k, w in W.items():
        if k not in G: continue
        R, s = G[k]; q = P @ R.T + s
        if k[:-1] == 'lowerarm_': E, Z = b[k][0], b['hand_' + k[-1]][0]; ax = (Z - E) / np.linalg.norm(Z - E); u = np.clip((q - E) @ ax / np.linalg.norm(Z - E), 0, 1); an = (h['twist'][k[-1]] * t * u)[:, None]; r = q - E; q = E + r * np.cos(an) + np.cross(ax, r) * np.sin(an) + ax * (r @ ax)[:, None] * (1 - np.cos(an))
        o += q * w[:, None]; tot += w
    return np.where(tot[:, None] > 1e-6, o / np.maximum(tot, 1e-6)[:, None], P), b, G
def sit(h):
    """Moves h into the chair. Keeps rest and rests, G {bone: (turn, shift)}."""
    B = h['bone']; T = turns(h); chain = lambda b: T.get(b, np.eye(3)) if not B[b][2] or B[b][2] not in B else T.get(b, np.eye(3)) @ chain(B[b][2]); hip = (B['thigh_l'][0] + B['thigh_r'][0]) / 2
    def where(b): # the head of a bone with the turns so far
        p = B[b][2]
        return B[b][0] if not p or p not in B else where(p) + chain(p) @ (B[b][0] - B[p][0])
    d = lambda b: B[b][1] - B[b][0]
    for s, k in (('l', 1), ('r', -1)):
        T[f'clavicle_{s}'] = about([0, 0, 1], r_(-13 * k)) @ about([0, 1, 0], r_((-6 if k > 0 else -8) * k)); up, fo, ha = f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}'; root = where(up); shift = HIP - where('thigh_l') * [0, 1, 1]; S = root + shift; H_ = HOLD.get(s, {}); W = np.array([*WRIST[s], H_.get('wrist', .674)]); A, C = np.linalg.norm(B[fo][0] - B[up][0]), np.linalg.norm(B[ha][0] - B[fo][0]); q = W - S; l = min(np.linalg.norm(q), (A + C) * .999); q = q / np.linalg.norm(q); c = (A * A + l * l - C * C) / (2 * A * l)
        e = np.cross(q, [0, 0, 1.]); e /= np.linalg.norm(e); e2 = np.cross(e, q); a = np.linspace(-np.pi, np.pi, 1441)[:, None]; E = S + q * c * A + (e * np.cos(a) + e2 * np.sin(a)) * np.sqrt(max(0, 1 - c * c)) * A; E = E[(abs(E[:, 2] - ELBOW[s]) - .05 * E[:, 0] * k).argmin()]; h['elbow_' + s] = E # as high as the armrest lets it, on the outer side
        P = chain(B[up][2]); T[up] = between(P @ (B[fo][0] - B[up][0]), E - S); P = T[up] @ P; T[fo] = between(P @ (B[ha][0] - B[fo][0]), W - E); P = T[fo] @ P
        # the hand: palm on the wood, fingers forward and side by side, turned out a little; half of the turn sits in the forearm
        al = np.array([.06 if k > 0 else -.02, -1, -.085]); ac = np.array([-k, .06 * k - (.12 if k > 0 else 0), .05 if k > 0 else .07]); now = frame(P @ (B[f'middle_01_{s}'][0] - B[ha][0]), P @ (B[f'index_01_{s}'][0] - B[f'pinky_01_{s}'][0])); want = frame(al, ac); R = want.T @ now; along = (W - E) / np.linalg.norm(W - E); side = now[1] - along * (now[1] @ along); aim = want[1] - along * (want[1] @ along); a = np.arctan2(np.cross(side, aim) @ along, side @ aim); T[ha] = R; h.setdefault('twist', {})[s] = a; P = R @ P; h['palm_' + s] = want
        for f, to in zip(FOUR, (4, .5, -3.5, -8) if k > 0 else (5, 1.5, -2.5, -6)): # to: which way each one points, towards the thumb
            d1 = P @ (B[f'{f}_02_{s}'][0] - B[f'{f}_01_{s}'][0]); fan = r_(to) - np.arctan2(d1 @ want[1], d1 @ want[0]); cu = H_.get(f, (30, 30, 18))
            for j in (1, 2, 3): T[f'{f}_0{j}_{s}'] = about(want[1], r_(-cu[j - 1]) * k)
            T[f'{f}_01_{s}'] = about(want[2], fan) @ T[f'{f}_01_{s}']
        t = H_.get('thumb', (0, 0, 0, 10, 16)); T[f'thumb_01_{s}'] = about(want[0], r_(t[0] * k)) @ about(want[2], r_(t[1])) @ about(want[1], r_(-t[2] * k)); T[f'thumb_02_{s}'] = about(want[1], r_(-t[3] * k)); T[f'thumb_03_{s}'] = about(want[1], r_(-t[4] * k))
        th, ca, fe = f'thigh_{s}', f'calf_{s}', f'foot_{s}'; P = chain(B[th][2]); T[th] = between(P @ (B[ca][0] - B[th][0]), np.array([.10 * k, -.97, .195 if k > 0 else .18])); P = T[th] @ P; T[ca] = between(P @ (B[fe][0] - B[ca][0]), np.array([.01 * k, -.235 if k > 0 else -.20, -.975])); P = T[ca] @ P; T[fe] = between(P @ (B[f'ball_{s}'][0] - B[fe][0]), np.array([.20 * k, -.93, -.35])); T[f'ball_{s}'] = ROT('x', r_(3))
    T['Root'] = np.eye(3); h['rest'], h['rests'] = h['v'], h['bone']; v, b, G = bend(h, T); s = HIP - [0, *b['thigh_l'][0][1:]]; h['v'] = v + s; h['bone'] = {k: (a + s, c + s, p) for k, (a, c, p) in b.items()}; h['G'] = {k: (R, t + s) for k, (R, t) in G.items()}; h['T'], h['s'] = T, s; return h
def log(R): a = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); k = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); n = np.linalg.norm(k); return (k / n, a) if n > 1e-9 else (np.array([1., 0, 0]), 0.)
def way(h, t):
    """All his points while he sits down, t 0 upright, 1 seated."""
    g = dict(h, v=h['rest'], bone=h['rests']); return bend(g, {b: about(log(R)[0], log(R)[1] * t) for b, R in h['T'].items()}, t)[0] + h['s'] * t
if __name__ == '__main__':
    h = sit(man()); b = h['bone']; np.savez(OUT + 'sit.npz', v=h['v'], F=quads(h, 'body')[0]); g = lambda p: [round(float(x) * 1000) for x in (p[0], p[2], -p[1])]
    print({k: g(b[k][0]) for k in ('pelvis', 'spine_01', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'middle_01_l', 'ring_01_l', 'ring_02_l', 'ring_03_l', 'thumb_01_l', 'calf_l', 'foot_l', 'ball_l', 'upperarm_r', 'lowerarm_r', 'hand_r')}); body = h['v'][h['group']['body']]; print('top', g(body[body[:, 2].argmax()]), 'back', body[:, 1].max(), 'eye', g(mid(h, 'helper-l-eye')), 'low', body[:, 2].min())
