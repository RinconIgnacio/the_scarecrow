"""Step 6. The new skeleton, 148 bones where there were 24, and which bone moves which point.   uv run --with numpy --with scipy skin6_weights.py"""
import numpy as np, math, json, os
from scipy import sparse as sp
from scipy.sparse.linalg import splu
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); D = np.load(O + 'him-mesh.npz'); co, tri, part, low, bag, cloth = (D[k] for k in ('co', 'tri', 'part', 'low', 'bag', 'cloth')); n = len(co); x, y, z = co.T; Vector = lambda p: np.array(p, float)
B = {} # name: head, tail, parent
def bone(k, h, t, p=None): B[k] = (Vector(h), Vector(t), p)
bone('Root', (0, 0, 0), (0, 0, .2)); bone('Hips', (0, 0, 1.03), (0, .005, 1.14), 'Root'); bone('Spine1', (0, .005, 1.14), (0, .012, 1.30), 'Hips'); bone('Spine2', (0, .012, 1.30), (0, .02, 1.48), 'Spine1'); bone('Chest', (0, .02, 1.48), (0, .035, 1.79), 'Spine2')
bone('Neck1', (0, .035, 1.79), (0, .018, 1.875), 'Chest'); bone('Neck2', (0, .018, 1.875), (0, -.003, 1.955), 'Neck1'); bone('Head', (0, -.003, 1.955), (0, -.02, 2.12), 'Neck2')
bone('Jaw', (0, -.035, 1.987), (0, -.14, 1.93), 'Head'); bone('Hat', (0, -.02, 2.115), (0, -.02, 2.25), 'Head')
for i, (a, c) in enumerate(((-.055, -.082), (-.082, -.106), (-.106, -.124))): bone(f'Tongue{i+1}', (0, a, 1.963), (0, c, 1.963), 'Jaw' if not i else f'Tongue{i}')
FING = {'Thumb': [(.560, -.085, 1.165), (.548, -.140, 1.115), (.524, -.178, 1.078), (.513, -.197, 1.02)], 'Index': [(.612, -.148, 1.075), (.634, -.168, .995), (.624, -.1775, .955), (.594, -.180, .898)], 'Middle': [(.618, -.118, 1.068), (.638, -.127, .985), (.630, -.1285, .940), (.600, -.131, .885)], 'Ring': [(.616, -.090, 1.068), (.634, -.089, .992), (.618, -.087, .945), (.585, -.088, .890)], 'Pinky': [(.610, -.066, 1.075), (.618, -.055, 1.0), (.600, -.052, .960), (.575, -.051, .925)]}
TOE = [((.281, -.115, .045), (.291, -.225, .022)), ((.335, -.105, .045), (.369, -.205, .02)), ((.375, -.085, .04), (.418, -.150, .022))]
for S, s in (('L', -1), ('R', 1)):
    m = lambda p: (p[0] * s, p[1], p[2])
    bone('Brow_' + S, m((.040, -.125, 2.085)), m((.06, -.135, 2.10)), 'Head'); bone('Lip_' + S, m((.024, -.150, 1.990)), m((.03, -.155, 2.0)), 'Head')
    bone('FlapA_' + S, m((.062, -.125, 1.995)), m((.068, -.130, 1.955)), 'Head'); bone('FlapB_' + S, m((.068, -.130, 1.955)), m((.078, -.128, 1.91)), 'FlapA_' + S)
    bone('Clav_' + S, m((.045, .0, 1.80)), m((.235, .02, 1.72)), 'Chest'); bone('Arm_' + S, m((.235, .02, 1.72)), m((.385, .03, 1.455)), 'Clav_' + S); bone('Fore_' + S, m((.385, .03, 1.455)), m((.4665, -.0075, 1.325)), 'Arm_' + S); bone('Twist_' + S, m((.4665, -.0075, 1.325)), m((.548, -.045, 1.195)), 'Fore_' + S); bone('Hand_' + S, m((.548, -.045, 1.195)), m((.615, -.10, 1.08)), 'Fore_' + S)
    for f, q in FING.items():
        for i in range(3): bone(f'{f}{i+1}_{S}', m(q[i]), m(q[i + 1]), f'Hand_{S}' if not i else f'{f}{i}_{S}')
    bone('Thigh_' + S, m((.125, -.01, 1.0)), m((.197, 0, .56)), 'Hips'); bone('Shin_' + S, m((.197, 0, .56)), m((.246, .05, .115)), 'Thigh_' + S); bone('Foot_' + S, m((.246, .05, .115)), m((.31, -.08, .045)), 'Shin_' + S)
    for i, (a, c) in enumerate(TOE): bone(f'Toe{i+1}_{S}', m(a), m(c), 'Foot_' + S)
    bone('WingA_' + S, m((.10, .195, 1.845)), m((.41, .225, 1.845)), 'Chest'); bone('WingB_' + S, m((.41, .225, 1.845)), m((.59, .232, 2.195)), 'WingA_' + S); bone('WingC_' + S, m((.59, .232, 2.195)), m((.70, .225, 2.235)), 'WingB_' + S); bone('Web_' + S, m((.25, .20, 1.80)), m((.29, .20, 1.50)), 'WingA_' + S)
    for i, q in enumerate(([(.605, .23, 2.165), (.80, .228, 1.845), (.90, .222, 1.52)], [(.598, .23, 2.16), (.682, .23, 1.665), (.74, .225, 1.26)], [(.59, .23, 2.15), (.572, .23, 1.75), (.555, .225, 1.55)])):
        bone(f'W{i+1}a_{S}', m(q[0]), m(q[1]), 'WingC_' + S); bone(f'W{i+1}b_{S}', m(q[1]), m(q[2]), f'W{i+1}a_{S}')
# The coat: eleven chains round the waist, five links each, for the wind and his own walking to play with.
K, LEV, SPAN = 11, [1.13, .92, .71, .50, .31, .15], math.radians(152); coat = part == 2; ang = np.arctan2(x, y - .0)
def rim(a, h):
    for w in (.05, .1, .2, .4):
        q = coat & (abs(z - h) < w) & (abs(ang - a) < w * 2.2); q &= abs(x) < .46
        if q.sum() > 12: r = np.hypot(x, y)[q]; return float(np.median(r))
    return .3
for k in range(K):
    a = -SPAN + 2 * SPAN * k / (K - 1); rr = [rim(a, h) for h in LEV]; rr[-1] = max(rr[-1], rr[-2])
    for i in range(5): bone(f'Coat{k}_{i}', (math.sin(a) * rr[i], math.cos(a) * rr[i], LEV[i]), (math.sin(a) * rr[i + 1], math.cos(a) * rr[i + 1], LEV[i + 1]), 'Hips' if not i else f'Coat{k}_{i-1}')
names = list(B); ix = {k: i for i, k in enumerate(names)}; st = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
wing = (bag == 0) & cloth & (y > .166 - .02 * (abs(x) > .3)) & (z > 1.2) & (abs(x) > .06) & ~((z > 2.03) & (abs(x) < .3)); body = (bag == 0) & ~wing
def seg(k, end=None): h, t = B[k][0], B[k][1] if end is None else B[end][1]; d = t - h; u = np.clip((co - h) @ d / (d @ d), 0, 1); return np.linalg.norm(co - h - u[:, None] * d, axis=1)
def warmth(mask, allow, spread=1.):
    """Each bone warms the skin nearest to it and the warmth spreads along the surface, never through the air. allow: {bone: which points it may touch}"""
    ks = list(allow); d = np.stack([np.where(allow[k], seg(k, 'Twist' + k[4:] if k.startswith('Fore_') else None), 9.) for k in ks], 1); near = d.min(1); near = np.maximum(near, .004); P = (d < near[:, None] * 1.02 + 1e-4).astype(float); P /= P.sum(1, keepdims=True)
    t = tri[mask[tri].all(1)]; v = co[t]; w = []
    for a in range(3): e1, e2 = v[:, (a + 1) % 3] - v[:, a], v[:, (a + 2) % 3] - v[:, a]; w.append(np.clip((e1 * e2).sum(1) / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-10), .05, 6) / 2)
    i = np.concatenate([t[:, 1], t[:, 2], t[:, 0]]); j = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); w = np.concatenate(w); A = sp.coo_matrix((w, (i, j)), (n, n)); A = (A + A.T).tocsr(); ar = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1) / 2; M = np.bincount(t.ravel(), np.repeat(ar / 3, 3), n) + 1e-9; H = M * spread / near ** 2
    L = sp.diags(np.asarray(A.sum(1)).ravel() + H) - A; X = splu(L.tocsc()).solve(H[:, None] * P); W = np.zeros((n, len(B))); W[:, [ix[k] for k in ks]] = np.where(mask[:, None], np.clip(X, 0, 1), 0); return W
xb = np.interp(z, [1.0, 1.30, 1.36, 1.42, 1.48, 1.56, 1.64], [.335, .35, .345, .30, .255, .235, .215]); allow = {}; every = np.ones(n, bool)
for S, sg in (('L', -1), ('R', 1)):
    side = x * sg > 0; sleeve = side & (abs(x) > xb) & (z < 1.64) & (z > .8); leg = side & (part == 1) & (z < 1.02)
    for k in ('Fore_', 'Hand_'): allow[k + S] = sleeve
    for f_ in FING:
        for i in (1, 2, 3): allow[f'{f_}{i}_{S}'] = sleeve & (z < 1.19)
    allow['Arm_' + S] = side & (sleeve | (z >= 1.60)); allow['Clav_' + S] = side & (z > 1.62)
    for k in ('Thigh_', 'Shin_', 'Foot_'): allow[k + S] = leg
    for i in (1, 2, 3): allow[f'Toe{i}_{S}'] = leg & (z < .1)
trunk = (abs(x) <= xb) | (z > 1.60); trunk &= ~((part == 1) & (z < .97)) | (z > .9)
for k in ('Hips', 'Spine1', 'Spine2', 'Chest'): allow[k] = trunk
for k in ('Neck1', 'Neck2', 'Head'): allow[k] = (z > 1.78) & (abs(x) < .16)
orphan = body & ~np.any([allow[k] for k in allow], 0); print('orphans', int(orphan.sum())); allow['Hips'] = allow['Hips'] | orphan
wings = {k: (x > 0) == k.endswith('R') for k in names if k.startswith(('Wing', 'Web', 'W1', 'W2', 'W3'))}
W = warmth(body, allow) + warmth(wing, wings, .5); W /= W.sum(1, keepdims=True) + 1e-9
def put(mask, k, w): # give bone k the share w of these points, the rest keep what they had
    w = np.where(mask, w, 0); W[:] *= (1 - w)[:, None]; W[:, ix[k]] += w
root = wing & (abs(x) < .24); t = st(abs(x), .24, .10); W[root] *= (1 - t[root])[:, None]; W[root, ix['Chest']] += t[root]
for S, sg in (('L', -1), ('R', 1)): # the wrist turns, the elbow does not
    h, t_ = np.array(B['Fore_' + S][0]), np.array(B['Twist_' + S][1]); d = t_ - h; u = ((co - h) @ d) / (d @ d); f = st(u, .3, .85); a = W[:, ix['Fore_' + S]].copy(); W[:, ix['Twist_' + S]] += a * f; W[:, ix['Fore_' + S]] -= a * f
# legs never carry coat, coat never carries legs
u = (np.clip(ang / SPAN, -1, 1) * .5 + .5) * (K - 1); k0 = np.clip(np.floor(u).astype(int), 0, K - 2); fk = st(u - k0, 0, 1); lev = np.array(LEV); seg = np.interp(-z, -lev, np.arange(6.)); j0 = np.clip(np.floor(seg - .5).astype(int), 0, 4); j1 = np.clip(j0 + 1, 0, 4); fj = np.clip(seg - .5 - j0, 0, 1); C = np.zeros_like(W); I = np.arange(n)
for k, wk in ((k0, 1 - fk), (k0 + 1, fk)):
    for j, wj in ((j0, 1 - fj), (j1, fj)): np.add.at(C, (I, np.array([[ix[f'Coat{a}_{b}'] for b in range(5)] for a in range(K)])[k, j]), wk * wj)
t = np.where(coat, st(z, 1.24, 1.06), 0); W = W * (1 - t)[:, None] + C * t[:, None]
# head and face
skin = (bag == 0) & ~cloth; neck = (abs(x) < .125) & (z > 1.80) & (y < .13) & skin; hd = st(z + .25 * y, 1.915, 1.965) * neck; put(neck, 'Head', hd); put((bag == 0) & (z > 1.985) & (abs(x) < .13) & (y < .14) & ~cloth, 'Head', np.ones(n))
hinge = np.array([-.035, 1.987]); dy, dz = -(y - hinge[0]), z - hinge[1]; line = -.0155 / .11; below = np.degrees(line - np.arctan2(dz, np.maximum(dy, .004))); side = st(abs(x + .002), .034, .062); wide = 1.5 + 30 * side + 14 * st(y, -.115, -.06)
jaw = st(below, -wide * .35, wide) * st(dy, .012, .06) * st(z, 1.872, 1.905); cut = 1.9717 - .0055 * (x / .041) ** 2; inmouth = (abs(x + .002) < .0405) & (y < -.112) & (abs(z - 1.968) < .012); jaw = np.where(inmouth, np.where((z < cut - 4e-5) | (low == 1), 1, 0), jaw); face = skin & (y < -.035) & (z > 1.87) & (z < 2.03) & (abs(x) < .125)
flap = face & (abs(x) > np.interp(z, [1.90, 1.95, 1.985, 2.0], [.046, .047, .050, .054])) & (y < -.062); put(face & ~flap, 'Jaw', jaw)
for S, sg in (('L', -1), ('R', 1)):
    q = flap & (x * sg > 0); put(q, 'FlapA_' + S, st(z, 1.998, 1.965)); put(q, 'FlapB_' + S, st(z, 1.965, 1.930))
    q = face & (x * sg > 0) & ~flap; put(q & (z > 1.9705) & (low == 0), 'Lip_' + S, .85 * np.exp(-(((abs(x) - .024) / .016) ** 2 + ((z - 1.987) / .012) ** 2)) * (y < -.12)); q = skin & (x * sg > 0) & (y < -.09) & (z > 2.05); put(q, 'Brow_' + S, .9 * np.exp(-(((abs(x) - .042) / .030) ** 2 + ((z - 2.090) / .014) ** 2)))
hat = (bag == 0) & cloth & (z > 2.035) & (abs(x) < .30) & ~wing; W[hat] = 0; W[hat, ix['Hat']] = 1
W[bag > 0] = 0; m = (bag > 0) & (bag < 3); W[m, ix['Jaw']] = (bag - 1)[m]; W[m, ix['Head']] = (2 - bag)[m]; W[bag == 4, ix['Head']] = 1; W[bag == 5, ix['Jaw']] = 1; m = bag >= 6; tt = np.clip((bag - 6) * 3 - .3, 0, 2); i0 = np.minimum(np.floor(tt).astype(int), 1); T = np.array([ix[f'Tongue{i}'] for i in (1, 2, 3)]); W[np.where(m)[0], T[i0[m]]] = (1 - (tt - i0))[m]; W[np.where(m)[0], T[i0[m] + 1]] += (tt - i0)[m]
# upper teeth ride the lifted lip a little
od = np.argsort(-W, 1); drop = np.ones_like(W, bool); np.put_along_axis(drop, od[:, :4], False, 1); W[drop] = 0; W /= W.sum(1, keepdims=True); W[W < .004] = 0; W /= W.sum(1, keepdims=True); print('points without a bone', int(np.isnan(W).any(1).sum()))
print(len(names), 'bones, most used per point', int((W > 0).sum(1).max())); np.savez(O + 'him-weights.npz', W=W.astype('f4'), names=np.array(names)); json.dump({k: [h.tolist(), t.tolist(), p] for k, (h, t, p) in B.items()}, open(O + 'him-bones.json', 'w'))
if os.environ.get('WHY'): q = co[orphan]; print('where', [(np.histogram(q[:, i], 8)[0].tolist(), np.histogram(q[:, i], 8)[1].round(2).tolist()) for i in range(3)], np.bincount(part[orphan]))
