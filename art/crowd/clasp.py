"""The hands of the couple, so that they touch and nothing goes through. python clasp.py [points.npz]: his left and her right hand, how they are shut and how hers lies in his. python clasp.py back [points.npz]: his right hand on her back (she has to be dressed)
Prints what goes into cast.py ('he' and 'she', frozen) and HIS, HERS, TURN of src/crowd.js."""
import pickle
from cast import *
import fast
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as R_
class One:
    """One hand: its skin, its wrist at 0, in the axes its owner has when he stands frozen"""
    def __init__(s, id, side):
        h = s.h = someone(id); s.a, s.s = A[id]['frozen'], side; J, ix, M, k = h['J'], h['ix'], h['M'], 1 if side == 'l' else -1; own = [i for n, i in ix.items() if n.endswith('_' + side) and any(q in n for q in ('hand', *FING))]; q = (M[:, own].sum(1)[h['F']] > .5).all(1); F = h['F'][q]; s.at, f = np.unique(F, return_inverse=True); s.F = f.reshape(F.shape); s.v, s.M = h['v'][s.at], M[s.at]; W = J['hand_' + side]
        palm = unit(np.cross(J['index_01_' + side] - W, J['pinky_01_' + side] - W)) * -k; ax = unit(J['middle_01_' + side] - W); across = unit(J['index_01_' + side] - J['pinky_01_' + side]); N = qn(h['v'], h['F'])[s.at]; s.pads = {}
        for g in FING: t = (s.v - J[f'{g}_03_{side}']) @ unit(h['tip'][f'{g}_03_{side}'] - J[f'{g}_03_{side}']); s.pads[g] = np.nonzero((s.M[:, ix[f'{g}_03_{side}']] > .55) & (N @ (palm if g != 'thumb' else unit(palm * .75 - across * .6)) > .7) & (t > .004))[0]
        s.pads['palm'] = np.nonzero((s.M[:, ix['hand_' + side]] > .7) & (N @ palm > .8) & ((s.v - W) @ ax > .035))[0]
    def pose(s, x):
        T = stand(s.h, {**s.a, 'fing' + s.s: (tuple(x[12:15]), *map(tuple, np.reshape(x[:12], (4, 3)))), 'spread' + s.s: x[15], 'oppose' + s.s: x[16]}); return skin(s.h, T, s.v, s.M) - joints(s.h, T)['hand_' + s.s]
def deep(p, v, n, tree):
    """How far p lies outside of a skin v with normals n; below 0: inside"""
    d, i = tree.query(p, k=3); w = np.einsum('ijk,ijk->ij', p[:, None] - v[i], n[i]); inside = (w < 0).sum(1) >= 2; return np.where(inside, -d[:, 0], d[:, 0])
def full(v, F): n = qn(v, F); return np.r_[v, v[F].mean(1), (v[F] + v[np.roll(F, 1, 1)]).reshape(-1, 3) / 2], np.r_[n, unit(n[F].mean(1)), unit((n[F] + n[np.roll(F, 1, 1)]).reshape(-1, 3))]
HIS = (.22, .34, .16, .26, .36, .18, .30, .38, .20, .34, .40, .22, .15, .2, .2, -2., -.45); HERS = (.06, .22, .12, .08, .26, .14, .12, .30, .16, .16, .34, .18, .2, .2, .15, -3., -.35) # how a hand would like to be: index, middle, ring and little finger x three, the thumb, spread, against
HOLD, TURN = V(.0698, .0516, .0428) + V(-.0085, .012, .002), R_.from_quat((-.3332, .9354, .0188, .1166)) # the hollow of his hand, and hers turned to it: palm on palm, her fingers over his thumb
PALM = V(-.0465, -.0203, .0776)
def fit(say=print):
    a, b = One('he', 'l'), One('she', 'r'); x0 = np.r_[HIS, HERS, np.zeros(6)]; k = np.r_[1 / np.r_[np.full(12, .15), np.full(3, .22), 3, .35], 1 / np.r_[np.full(12, .15), np.full(3, .22), 3, .35], np.full(3, 1 / .014), np.full(3, 1 / .22)]
    def both(x): t = R_.from_rotvec(x[37:]) * TURN; return a.pose(x[:17]), t.apply(b.pose(x[17:34]) - PALM) + HOLD + x[34:37], t
    def r(x):
        p, q, _ = both(x); (v, n), (w, m) = full(p, a.F), full(q, b.F); dq, dp = deep(w, v, n, cKDTree(v)), deep(v, w, m, cKDTree(w)); o = [(x - x0) * k, np.minimum(dq + .0015, 0) / .0022 / np.sqrt(4), np.minimum(dp + .0015, 0) / .0022 / np.sqrt(4)]
        for d, z in ((dp, a), (dq, b)): o.append([(np.sort(d[z.pads[g]])[:6].mean() + .0005) / (.0030 if g != 'thumb' else .006) for g in FING] + [(np.sort(d[z.pads['palm']])[:12].mean()) / .004])
        return np.concatenate(o)
    q = least_squares(r, x0, diff_step=2e-3, max_nfev=30, x_scale=1 / k); x = q.x; p, w, t = both(x); (v, n), (u, m) = full(p, a.F), full(w, b.F); say('left', round(float(q.cost), 2), 'deepest, mm:', round(-deep(u, v, n, cKDTree(v)).min() * 1000, 1), round(-deep(v, u, m, cKDTree(u)).min() * 1000, 1)); return a, b, x, p, w, t
APART = .515 # from him to her
LAID = (-.212, 1.150, .525, 46, 3, 0, .10, .16, .10, .12, .18, .12, .15, .20, .14, .18, .22, .16, .15, .15, .1, 3., -.4) # wrist, which way the hand goes (to his left, up) and how it is turned about itself, then as above
def laid(say=print):
    a = One('he', 'r'); o = pickle.load(open(fast.OUT + 'she.frozen.pkl', 'rb')); c, l = o['pose']['frozen']['X'][0], o['layers'][0]; c = np.c_[-c[:, 0], c[:, 1], APART - c[:, 2]]; t = np.asarray(l['f']); n = np.zeros_like(c); f = np.cross(c[t[:, 1]] - c[t[:, 0]], c[t[:, 2]] - c[t[:, 0]]); [np.add.at(n, t[:, i], f) for i in range(3)]; n = unit(n); v = np.r_[c, c[t].mean(1)]; n = np.r_[n, unit(f)]; k = v[:, 1] < 1.30; v, n = v[k], n[k]; n *= np.sign(np.mean(n[:, 2] * (v[:, 2] - APART))); tree = cKDTree(v); x0 = np.array(LAID, float); k = 1 / np.r_[np.full(3, .02), 14, 10, 14, np.full(12, .12), np.full(3, .22), 3, .35]
    def arm(x): y, p = rad(x[3]), rad(x[4]); d = V(np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)); return dict(to=tuple(x[:3]), elbow=(-1, -.45, .1), hand=tuple(d), palm=tuple(about(d, rad(x[5])) @ unit(np.cross(Y, d))))
    def pose(x): T = stand(a.h, {**a.a, 'armr': arm(x), 'fingr': (tuple(x[18:21]), *map(tuple, np.reshape(x[6:18], (4, 3)))), 'spreadr': x[21], 'opposer': x[22]}); return skin(a.h, T, a.v, a.M)
    def r(x):
        q = pose(x); d = deep(full(q, a.F)[0], v, n, tree); return np.concatenate([(x - x0) * k, np.minimum(d + .001, 0) / .0015 / 2, [np.sort(d[a.pads[g]])[:6].mean() / (.002 if g != 'thumb' else .006) for g in FING], [np.sort(d[a.pads['palm']])[:14].mean() / .003]])
    q = least_squares(r, x0, diff_step=2e-3, max_nfev=40, x_scale=1 / k); x = q.x; p = pose(x); d = deep(p, v, n, tree); say('left', round(float(q.cost), 2), 'deepest, mm:', round(-d.min() * 1000, 1), 'ends of the fingers, mm:', [round(float(np.sort(d[a.pads[g]])[:6].mean()) * 1000, 1) for g in FING], 'palm', round(float(np.sort(d[a.pads['palm']])[:14].mean()) * 1000, 1)); return a, x, p, arm(x), c, t
def words(x, s): f = np.reshape(x[:12], (4, 3)); return f"fing{s}=(({', '.join(f'{v:.2f}' for v in x[12:15])}), " + ', '.join('(' + ', '.join(f'{v:.2f}' for v in g) + ')' for g in f) + f"), spread{s}={x[15]:.1f}, oppose{s}={x[16]:.2f}"
if __name__ == '__main__' and sys.argv[1:2] == ['back']:
    a, x, p, arm, c, t = laid(); print('he  armr=dict(' + ', '.join(f"{k}=({', '.join(f'{q:.3f}' for q in v)})" for k, v in arm.items()) + '), ' + words(x[6:], 'r'))
    if len(sys.argv) > 2: np.savez(sys.argv[2], p=p, F=fast.tris(a.F), w=c, G=t)
elif __name__ == '__main__':
    a, b, x, p, w, t = fit(); print('he ', words(x[:17], 'l')); print('she', words(x[17:34], 'r')); print('HIS = V(%.4f, %.4f, %.4f), HERS = V(%.4f, %.4f, %.4f), TURN = new T.Quaternion(%.4f, %.4f, %.4f, %.4f)' % (*(HOLD + x[34:37]), *PALM, *t.as_quat()))
    if len(sys.argv) > 1: np.savez(sys.argv[1], p=p, F=fast.tris(a.F), w=w, G=fast.tris(b.F))
