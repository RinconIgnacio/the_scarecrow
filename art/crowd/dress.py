"""Dresses everybody and lets the cloth fall, in both poses: python dress.py id [id ...]  -> out/<id>.npz. A minute for all of them, four at a time."""
import pickle, sys, time
from cast import *
from wear import *
WANTS = {}
def wants(id):
    def f(g): WANTS[id] = g; return g
    return f
def cape(h, a, b, low=.0, head=False, gap=.105, shift=0.):
    """Where a long shawl starts: its upper edge round the neck (or over the hair) and down in front, the rest hanging outwards"""
    J = h['J']; nk = J['neck_01']; zf, zb = quarter(h, h['J']['upperarm_l'][1] - .12)[3] + .035, quarter(h, h['J']['upperarm_l'][1] - .06)[4] - .03; H = h['v'][h['group']['body']]; top_ = H[:, 1].max(); face = H[(H[:, 1] > top_ - .16) & (H[:, 1] < top_ - .06)][:, 2].max(); back = H[H[:, 1] > top_ - .16][:, 2].min(); y = nk[1] + .015 + low
    if head: P, D = V((0, top_ - .035, face - .012), (.066, top_ - .055, face - .03), (.094, top_ - .14, face - .055), (.092, nk[1] + .03, .045), (gap, nk[1] - .10, zf), (gap, nk[1] - 2., zf)), V((0, .42, -1), (.25, .35, -1), (.45, 0, -1), (.75, -.2, -.6), (1, -.15, .1), (1, -.1, .15))
    else: P, D = V((0, y, zb), (.06, y + .01, zb * .6), (.10, y + .005, 0), (gap, y - .07, zf), (gap, y - 2., zf)), V((0, -1, -.35), (.45, -.85, -.35), (.95, -.35, 0), (1, -.15, .25), (1, -.1, .2))
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    def to(uv):
        u = uv[:, 0] + shift; k = np.sign(u) + (u == 0); t = np.abs(u); w = b / 2 - uv[:, 1]; p, d = (np.stack([np.interp(t, l, q[:, i]) for i in range(3)], 1) for q in (P, D)); d = unit(d)
        if head: d = unit(d + np.clip((w - .16) / .2, 0, 1)[:, None] * V(0, -1.6, .35) * st(.32, .0, t)[:, None]) if False else d
        o = p + d * w[:, None]; o[:, 0] *= k; return o
    return to
def tied(g, pin):
    """The points of g that are tied down, before it is sewn"""
    if not pin: return []
    if pin[0] == 'hole': return np.nonzero((abs(g.uv[:, 0]) < .012) & (abs(g.uv[:, 1]) < .145))[0]
    if pin[0] in ('hood', 'neck'): hood = pin[0] == 'hood'; return np.nonzero((abs(g.uv[:, 0]) < (.13 if hood else .24)) & (g.uv[:, 1] > g.uv[:, 1].max() - (.004 if hood else .05)))[0]
    return np.unique(np.concatenate([g.at(p, pin[0]) for p in g.pieces if pin[0] in g.pieces[p].side]))
# (garment, what is tied to him: (points, how far off or None: as it lies, how strong), how it is worn)
@wants('mother')
def _(h, m):
    w = m['waist'] + .025; return [('blouse', top(h, 'b', w - .075, ease=.18, tip=.02, neck=(.095, .03, .075), sleeve=(.80, .10, .075)), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .035, 2.5), ('waist', None, 1), dict(self=.010, bend=.6)), ('apron', skirt(h, 'a', w + .005, .30, .86, span=(-.20, .20), off=.055, tucks=9, flare=.50), ('waist', None, 1), dict(self=.0)), ('shawl', sheet('w', 1.80, .50, cape(h, 1.80, .50, gap=.16)), ('neck', None, .5), dict(self=.011, rub=.8, air=2., bend=2.5))]
@wants('lantern')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .115, ease=.26, knee=.285, foot=.235, sink=.07), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.22, tip=-.020, collar=.035, sleeve=(1.06, .125, .04)), ('hem', .012, 1), dict(self=.007, bend=4.))]
@wants('he')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .055, ease=.10, knee=.235, foot=.205, sink=.02), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.18, tip=.018, collar=.034, fall=.055, sleeve=(.60, .135, .085)), ('hem', .010, 1), {}), ('vest', top(h, 'v', w - .075, ease=.09, tip=-.035, neck=(.078, .012, .05), under=.035, fit=.6, sleeve=None, vee=.30, over=.02), None, dict(bend=6., off=.005))]
@wants('she')
def _(h, m): w = m['waist'] + .025; return [('blouse', top(h, 'b', w - .075, ease=.14, tip=.012, neck=(.105, .045, .085), sleeve=(.42, .12, .09)), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .085, 3.5, tucks=30), ('waist', None, 1), dict(self=.010, bend=.8, air=.9))]
@wants('guitar')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .05, ease=.10, knee=.235, foot=.205, sink=.02), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.12, tip=.0, collar=.034, fall=.05, s=.014, sleeve=None), ('hem', .008, 1), {}), ('jacket', top(h, 'j', w - .095, ease=.20, tip=.012, neck=(.080, .012, .14), fit=.4, open=.10, collar=.026, fall=.055, sleeve=(1.07, .125, .095), over=.025), None, dict(bend=8., off=.005, rub=.7))]
@wants('basket')
def _(h, m): w = m['waist'] + .03; return [('blouse', top(h, 'b', w - .075, ease=.18, tip=.015, neck=(.085, .02, .05), s=.014, sleeve=(.86, .105, .08), collar=.022), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .05, 2.6), ('waist', None, 1), dict(self=.010, bend=.8)), ('apron', skirt(h, 'a', w + .005, .20, 1.05, span=(-.24, .24), off=.026, tucks=11, flare=.35), ('waist', None, 1), {}), ('shawl', sheet('w', 1.75, .62, cape(h, 1.75, .62, gap=.10)), ('neck', None, .5), dict(self=.011, rub=.8, air=2.))]
@wants('jaguar')
def _(h, m):
    w = m['waist'] + .02; y = m['top'] + .075; to = lambda uv: np.stack([np.sign(uv[:, 0] + 1e-9) * np.sqrt(uv[:, 0] ** 2 + .0062 * np.clip(1 - (uv[:, 1] / .13) ** 2, 0, 1)), np.full(len(uv), y) + .02 - .10 * np.clip(abs(uv[:, 0]) - .1, 0, 1), -uv[:, 1] + .01], 1)
    return [('trousers', trousers(h, 't', w, .13, ease=.24, knee=.28, foot=.24, sink=.07), ('waist', .006, 1), {}), ('shirt', top(h, 's', m['hip'] - .02, ease=.24, tip=.04, collar=.030, s=.014, sleeve=(1.0, .115, .04)), None, {}), ('poncho', sheet('p', .92, 1.62, to, hole=.26), ('hole', None, .6), dict(self=.010, rub=.15, bend=4., air=1.6))]
@wants('cane')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .045, ease=.12, knee=.235, foot=.21, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.12, tip=.0, collar=.036, sleeve=None), ('hem', .006, 1), {}), ('jacket', top(h, 'j', m['hip'] - .065, ease=.24, tip=.018, neck=(.080, .012, .20), fit=.2, open=.03, collar=.026, fall=.056, sleeve=(1.10, .13, .095), over=.025), None, dict(bend=8., off=.005, rub=.7))]
@wants('crouch')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .06, ease=.16, knee=.24, foot=.205, sink=.04), ('waist', .006, 1), {}), ('jacket', top(h, 'j', m['hip'] - .03, ease=.30, tip=.035, neck=(.078, .015, .07), fit=.35, collar=.045, sleeve=(1.22, .13, .085)), None, dict(bend=6., off=.005, rub=.7))]
@wants('cup')
def _(h, m): w = m['waist'] + .0; return [('trousers', trousers(h, 't', w, .045, ease=.10, knee=.255, foot=.22, sink=.02), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.12, tip=.0, collar=.036, fall=.05, s=.014, sleeve=None), ('hem', .006, 1), {}), ('vest', top(h, 'v', m['hip'] + .0, ease=.09, tip=-.035, neck=(.078, .012, .05), under=.035, sleeve=None, vee=.24, over=.02), None, dict(bend=8., off=.005)), ('jacket', top(h, 'j', m['hip'] - .10, ease=.24, tip=.02, neck=(.082, .012, .16), open=.10, collar=.028, fall=.062, sleeve=(1.13, .150, .07), over=.045), None, dict(bend=10., off=.006, rub=.8))]
@wants('seller')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .10, ease=.22, knee=.27, foot=.225, sink=.06), ('waist', .006, 1), {}), ('shirt', top(h, 's', m['hip'] - .07, ease=.28, tip=.04, collar=.033, sleeve=(1.02, .115, .045)), None, {}), ('vest', top(h, 'v', w - .06, ease=.22, tip=-.03, neck=(.080, .012, .07), under=.05, fit=.2, sleeve=None, open=.10, over=.03), None, dict(bend=6., off=.005, rub=.7))]
@wants('candle')
def _(h, m): w = m['waist'] + .025; return [('blouse', top(h, 'b', w - .075, ease=.16, tip=.01, neck=(.08, .015, .05), collar=.03, sleeve=(1.0, .10, .085)), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .03, 2.5), ('waist', None, 1), dict(self=.010, bend=.7)), ('shawl', sheet('w', 1.95, .86, cape(h, 1.95, .86, head=True, gap=.115)), ('hood', None, 1), dict(self=.011, rub=.9, air=2.))]
@wants('hat')
def _(h, m): w = m['waist'] + .02; return [('trousers', trousers(h, 't', w, .05, ease=.10, knee=.235, foot=.205, sink=.02), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.20, tip=.02, collar=.034, fall=.05, sleeve=(1.0, .115, .08)), ('hem', .010, 1), {}), ('vest', top(h, 'v', w - .075, ease=.12, tip=-.035, neck=(.078, .012, .06), under=.035, fit=.5, sleeve=None, open=.055, over=.02), None, dict(bend=6., off=.005))]

def taken(g, B, h, T, a):
    """She takes hold of it: the cloth round (u, v) goes to the hollow of that hand and is gathered there"""
    _, s, u, v, r = a; i = np.unique(g.back[np.hypot(g.uv[:, 0] - u, g.uv[:, 1] - v) < r]); R, t = T['hand_' + s]; J = h['J']; m = J['middle_01_' + s] - J['hand_' + s]; p = unit(np.cross(J['index_01_' + s] - J['hand_' + s], J['pinky_01_' + s] - J['hand_' + s])) * (-1 if s == 'l' else 1); c = R @ (J['hand_' + s] + m * .98 + p * .026) + t; x = g.sx[i]; q = st(.12, .56, np.linspace(0, 1, B.F + 1))[:, None, None]; return i, x + (c + (x - x.mean(0)) * .30 - x) * q
def make(id, say=print, poses=None):
    t0 = time.time(); h = someone(id); hull(h, 1.); m = tape(h); L_ = WANTS[id](h, m); on = []; out = dict(id=id, layers=[], pose={})
    for k, g, pin, o in L_: sew(g, h, on=on, g_=2., fix=tied(g, pin)); on.append((g.sx, g.f)); out['layers'].append(dict(name=k, uv=g.uv, F=g.F, f=g.f, back=g.back, isle=g.isle, pieces=list(g.pieces), start=g.start, side={p: q.side for p, q in g.pieces.items()}, base=g.sx))
    for pose in poses or A[id]:
        a = A[id][pose]; T = stand(h, a); B = Body(h, dict(T=T, **{k: a[k] for k in ('spin', 'move') if k in a})); X_ = []
        for k, g, pin, o in L_:
            w = np.unique(g.back[tied(g, pin)]) if pin else np.zeros(0, int); q = [np.setdiff1d(np.unique(g.back[g.lead[0]]), w) if hasattr(g, 'lead') else np.zeros(0, int), np.unique(np.concatenate([np.zeros(0, int)] + [g.back[g.at(p, 'cuff')] for p in g.pieces if 'cuff' in g.pieces[p].side and np.ptp(g.pieces[p].uv[:, 1]) > .42]))] # shoulders stay on shoulders, long sleeves near the hand
            i, way_ = taken(g, B, h, T, a['takes']) if a.get('takes', ('',))[0] == k else (np.zeros(0, int), np.zeros((B.F + 1, 0, 3)))
            X_.append(wear(g, h, B, (np.r_[w, q[0], q[1], i].astype(int), np.concatenate([hold(h, B, g.sx, w, pin[1]) if pin else np.zeros((B.F + 1, 0, 3)), hold(h, B, g.sx, q[0]), hold(h, B, g.sx, q[1]), way_], 1), np.r_[np.full(len(w), float(pin[2] if pin else 0)), np.full(len(q[0]), .12), np.full(len(q[1]), .03), np.full(len(i), 1.)]), **o))
        out['pose'][pose] = dict(T=T, X=X_)
    say(id, round(time.time() - t0, 1), 's', [len(l['f']) for l in out['layers']]); return h, out
C_ = dict(blouse=(.42, .40, .36), skirt=(.20, .05, .04), apron=(.3, .3, .26), shawl=(.05, .07, .13), trousers=(.36, .35, .31), shirt=(.42, .41, .37), vest=(.06, .05, .05), jacket=(.12, .08, .05), poncho=(.18, .06, .04))
def parts(h, out, pose): return [(skin(h, out['pose'][pose]['T']), fast.tris(h['F']), (.20, .12, .08))] + [(x, l['f'], C_[l['name']]) for l, x in zip(out['layers'], out['pose'][pose]['X'])]
if __name__ == '__main__':
    from PIL import Image
    for id in sys.argv[1:]:
        id, _, one = id.partition('.'); h, out = make(id, poses=[one] if one else None); im = []
        for pose in out['pose']: pickle.dump(out, open(f'{fast.OUT}{id}.{pose}.pkl', 'wb')); P = parts(h, out, pose); im += [show(P, (1.3, 1.45, 3.7), (0, .88, .05), 30, (300, 520)), show(P, (-2.0, 1.4, -3.3), (0, .88, .05), 30, (300, 520), lamp=(-2, 3, -3))]; Image.fromarray(np.concatenate(im[-2:], 1)).save(f'{fast.OUT}{id}.{pose}.jpg', quality=88)
