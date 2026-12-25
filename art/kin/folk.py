"""The people he sat down at his table: who they are, how they sit, what they wear. Cut, sewn and let fall by the tailor of the fair (../crowd), whose files stay as they are: only his order book is another one.
python folk.py id ...  -> out/id.photo.pkl and a picture. About half a minute each."""
import os, sys
ME_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME_, ME_ + '/../crowd']
import numpy as np
import fast; fast.OUT = ME_ + '/out/'
import outfit, wear, dress, body # first of all, while that folder is the first on the path
from body import V, unit, someone, stand, rad
from wear import top, trousers, skirt, sheet, quarter
from dress import cape
SEAT, EDGE, TOP_ = .465, .45, .78 # where he sits, where the table begins, how high it is, from the middle of the chair

# ---- Who: tall, sex, age, muscle, weight ----
body.WHO.update({
  'suit': (1.73, 'male', .38, .45, .42, {'torso/torso-scale-depth-decr': .1}), 'vest': (1.69, 'male', .45, .45, .78, {'stomach/stomach-tone-decr': .6}), 'cardi': (1.60, 'female', .45, .40, .55, {}),
  'blouse': (1.62, 'female', .12, .45, .36, {}), 'father': (1.70, 'male', .55, .60, .55, {}), 'mother': (1.48, 'female', .60, .35, .40, {}), 'beto': (1.72, 'male', .02, .50, .36, {}),
  'sing1': (1.74, 'male', .35, .45, .50, {}), 'sing2': (1.61, 'female', .30, .42, .48, {}), 'sing3': (1.70, 'male', .60, .42, .30, {})})
SITS = ('suit', 'vest', 'cardi', 'blouse', 'father', 'mother', 'beto'); STANDS = ('sing1', 'sing2', 'sing3'); IDS = SITS + STANDS

LONG = dict(suit=.045, vest=.035, cardi=.085, blouse=.065, father=.065, mother=.085) # he made their arms as long as the table asks, metres
_born = body.someone
def someone(id, more={}):
    h = _born(id, more); k = LONG.get(id)
    if not k: return h
    v, J, ix, names = h['v'], h['J'], h['ix'], h['names']; arm = [i for i, n in enumerate(names) if n.replace('half_', '').replace('roll_', '').startswith(('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]; w = h['M'][:, arm].sum(1)
    for s, x in (('l', 1), ('r', -1)):
        S, H_ = J['upperarm_' + s].copy(), J['hand_' + s].copy(); L = np.linalg.norm(H_ - S); d = (H_ - S) / L; far = lambda p: np.clip((p - S) @ d / L, 0, 1) * k; m = v[:, 0] * x > 0; v[m] += (d * (far(v[m]) * w[m])[:, None])
        for q in (J, h['tip']):
            for n in q:
                if n.endswith('_' + s) and n.startswith(('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')): q[n] = q[n] + d * far(q[n])
    return h
for _m in (body, wear, dress, outfit): _m.someone = someone

# ---- How. Everybody's right hand lies open under the left hand of the next one ----
LAID = dict(fingl=((.25, .2, .1), (.12, .16, .12), (.12, .18, .13), (.13, .20, .14), (.15, .22, .16)), spreadl=-4, opposel=-.35, fingr=((.10, .1, .1), (.10, .16, .12), (.11, .18, .13), (.13, .20, .15), (.16, .22, .17)), spreadr=-4, opposer=-.45)
OPEN = dict(fingr=((.05, .1, .1), (.04, .10, .10), (.05, .12, .12), (.07, .15, .14), (.10, .18, .16)), spreadr=4, opposer=-.5, fingl=((.05, .1, .1), (.0, .06, .05), (.0, .07, .06), (.02, .08, .07), (.04, .1, .08)), spreadl=4, opposel=-.6)
def sits(h):
    id, J = h['id'], h['J']; k = h['tall'] / 1.7; hip = V(0, SEAT + .088 * k, -.075) - J['pelvis']; f = J['foot_l']; legs = dict(footl=(.105, .335 * k ** .5, 5), footr=(-.105, .335 * k ** .5, -5)); short = id == 'mother'
    if id == 'beto': return dict(hip=hip, tip=-4, back=(8, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), arml=dict(to=(.135, .592, .275), elbow=(1, -.2, -.7), hand=(-.10, -.22, 1), palm=(0, -1, -.2)), fingl=(.15, .22, .24, .26, .30), armr=dict(to=(-.135, .592, .275), elbow=(-1, -.2, -.7), hand=(.10, -.22, 1), palm=(0, -1, -.2)), fingr=(.15, .22, .24, .26, .30), **legs)
    far = dict(suit=(0, .075), cardi=(.075, 0), father=(.0, .0)).get(id, (0, 0)); ahead = .14 if id == 'father' else 0.
    L = dict(to=(.400 + far[0], .842, .450 + ahead), elbow=(1, -.8, -.5), hand=(.80, -.03, .60), palm=(.0, -1, -.05)); R = dict(to=(-.400 - far[1], .802, .450 + ahead), elbow=(-1, -.8, -.5), hand=(-.80, -.15, .60), palm=(.0, 1, .05))
    return dict(hip=hip, tip=2 if not ahead else 8, back=((20 if short else 14) if not ahead else 20, 0, 0), neck=(6, 0, 0), head=(6, 0, 0), shl=(0, 14), shr=(0, 14), arml=L, armr=R, **LAID, **legs)
def stands(h):
    return dict(hip=(0, -.010, 0), back=(2, 0, 0), neck=(3, 0, 0), head=(3, 0, 0), arml=dict(to=(.135, 1.10 * h['tall'] / 1.7, .285), elbow=(1, -.9, -.4), hand=(-.12, .30, .95), palm=(-.95, .1, -.1)), armr=dict(to=(-.135, 1.10 * h['tall'] / 1.7, .285), elbow=(-1, -.9, -.4), hand=(.12, .30, .95), palm=(.95, .1, -.1)), fingl=(.35, .62, .66, .70, .74), fingr=(.35, .62, .66, .70, .74), footl=(.07, 0, 6), footr=(-.07, 0, -6))
class Poses(dict):
    """dress.make asks for A[id][pose] after it has made the person: there the measures are taken"""
    def __missing__(o, id): o[id] = {'photo': (sits if id in SITS else stands)(someone(id))}; return o[id]
dress.A = A = Poses()

# ---- The chair comes from behind while they sit down, and the coat hangs over it ----
BOX = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); BOXF = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
class Seated(wear.Body):
    def __init__(o, h, pose, **k):
        super().__init__(h, pose, **k)
        if h['id'] not in SITS: return
        for c, s in (((0, SEAT - .034, 0), (.215, .022, .215)), ((0, .70, -.222), (.215, .25, .014))):
            x = BOX * s + c; go = np.clip(np.arange(o.F + 1) / o.F / .5, 0, 1); o.add(np.array([x + V(0, -.25, -.55) * (1 - g) for g in go], 'f4'), BOXF, .006)
dress.Body = Seated

# ---- What they wear ----
def wants(id): return lambda f: dress.WANTS.__setitem__(id, f)
W_ = lambda m, up=.02: m['waist'] + up
def cuffs(h, m, hem, sink):
    """The base has few points along the shin: the length next to the wanted one where the tape finds a leg at every height"""
    v = h['v'][np.array(h['group']['body'])]; wear.hull(h, 1.); a = h['armw'][np.array(h['group']['body'])]; ok = lambda y: all(((abs(v[:, 1] - q) < .02) & (v[:, 0] > 0) & (a < .3)).any() for q in np.linspace(y, m['crotch'] - sink - .015, 14)); return min((y for y in np.arange(.03, .13, .0025) if ok(y)), key=lambda y: abs(y - hem))
@wants('suit')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .06, .03), ease=.14, knee=.235, foot=.21, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.12, tip=.0, collar=.036, fall=.046, s=.014, sleeve=None), ('hem', .008, 1), {}), ('jacket', top(h, 'j', m['hip'] - .045, ease=.22, tip=.018, neck=(.080, .012, .05), fit=.35, vee=.27, collar=.024, fall=.060, sleeve=(1.03, .128, .095), over=.022), None, dict(bend=9., off=.005, rub=.6))]
@wants('vest')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .06, .03), ease=.13, knee=.245, foot=.215, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.20, tip=.012, collar=.034, fall=.046, sleeve=(1.03, .118, .08)), ('hem', .010, 1), {}), ('vest', top(h, 'v', w - .085, ease=.10, tip=-.035, neck=(.078, .012, .05), under=.035, fit=.4, sleeve=None, vee=.24, over=.02), None, dict(bend=7., off=.005))]
@wants('cardi')
def _(h, m): w = W_(m, .025); return [('skirt', skirt(h, 'k', w, .20, 2.1), ('waist', None, 1), dict(self=.010, bend=1.2)), ('blouse', top(h, 'b', w - .075, ease=.14, tip=.0, collar=.030, fall=.042, s=.014, sleeve=None), ('hem', .005, 1), {}), ('jacket', top(h, 'j', m['hip'] - .02, ease=.20, tip=.012, neck=(.082, .012, .05), fit=.3, vee=.17, sleeve=(1.02, .112, .085), over=.018), None, dict(bend=6., off=.005, rub=.6))]
@wants('blouse')
def _(h, m): w = W_(m, .025); return [('blouse', top(h, 'b', w - .075, ease=.18, tip=.012, collar=.030, fall=.044, sleeve=(1.02, .108, .085)), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .22, 2.2), ('waist', None, 1), dict(self=.010, bend=1.))]
@wants('father')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .06, .03), ease=.14, knee=.25, foot=.22, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.22, tip=.016, collar=.034, fall=.050, sleeve=(1.03, .118, .08)), ('hem', .010, 1), dict(bend=2.))]
@wants('mother')
def _(h, m): w = W_(m, .025); return [('blouse', top(h, 'b', w - .075, ease=.18, tip=.02, collar=.028, sleeve=(1.02, .106, .08)), ('hem', .005, 1), {}), ('skirt', skirt(h, 'k', w, .16, 2.3), ('waist', None, 1), dict(self=.010, bend=1.)), ('shawl', sheet('w', 1.06, .40, cape(h, 1.06, .40, gap=.085)), ('neck', None, .6), dict(self=.011, rub=.9, air=2., bend=2.5))]
@wants('beto')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .06, .02), ease=.10, knee=.225, foot=.20, sink=.02), ('waist', .006, 1), {}), ('jacket', top(h, 'j', w - .11, ease=.26, tip=.025, neck=(.078, .015, .06), fit=.35, collar=.048, sleeve=(1.05, .120, .09)), None, dict(bend=7., off=.005, rub=.6))]
@wants('sing1')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .045, .03), ease=.13, knee=.235, foot=.21, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.12, tip=.0, collar=.036, fall=.046, s=.014, sleeve=None), ('hem', .008, 1), {}), ('jacket', top(h, 'j', m['hip'] - .10, ease=.22, tip=.018, neck=(.080, .012, .05), fit=.35, vee=.27, collar=.024, fall=.060, sleeve=(1.03, .128, .095), over=.022), None, dict(bend=9., off=.005, rub=.6))]
@wants('sing2')
def _(h, m): w = W_(m, .025); return [('skirt', skirt(h, 'k', w, .16, 2.3), ('waist', None, 1), dict(self=.010, bend=1.)), ('blouse', top(h, 'b', w - .075, ease=.14, tip=.0, collar=.030, fall=.042, s=.014, sleeve=None), ('hem', .005, 1), {}), ('jacket', top(h, 'j', m['hip'] - .03, ease=.20, tip=.012, neck=(.082, .012, .05), fit=.3, vee=.17, sleeve=(1.02, .112, .085), over=.018), None, dict(bend=6., off=.005, rub=.6))]
@wants('sing3')
def _(h, m): w = W_(m); return [('trousers', trousers(h, 't', w, cuffs(h, m, .045, .03), ease=.13, knee=.235, foot=.21, sink=.03), ('waist', .006, 1), {}), ('shirt', top(h, 's', w - .06, ease=.20, tip=.012, collar=.034, fall=.046, sleeve=(1.03, .118, .08)), ('hem', .010, 1), {}), ('vest', top(h, 'v', w - .085, ease=.10, tip=-.035, neck=(.078, .012, .05), under=.035, fit=.4, sleeve=None, vee=.24, over=.02), None, dict(bend=7., off=.005))]
C_ = dict(dress.C_, jacket=(.13, .12, .11), trousers=(.10, .10, .11), skirt=(.12, .11, .12))
def chair(): return [(BOX * s + c, BOXF, (.20, .12, .06)) for c, s in (((0, SEAT - .02, 0), (.22, .02, .22)), ((0, .70, -.215), (.22, .25, .015)), ((0, TOP_ - .01, EDGE + .3), (.8, .008, .3)))]
def look(P, id): # from ahead and above, from the side, from behind
    s = id in SITS; P = P + (chair() if s else []); y = .8 if s else .95; return np.concatenate([wear.show(P, e, (0, y, .12), 32 if s else 34, (430, 520), lamp=l) for e, l in (((.5, 1.75, 2.7), (.5, 3, 2)), ((2.7, 1.2, .5), (2, 3, 1.5)), ((-1.2, 1.7, -2.5), (-1, 3, -2)))], 1)
if __name__ == '__main__':
    import pickle; from PIL import Image
    for id in sys.argv[1:]: h, out = dress.make(id); pickle.dump(out, open(f'{fast.OUT}{id}.photo.pkl', 'wb')); dress.C_ = C_; Image.fromarray(look(dress.parts(h, out, 'photo'), id)).save(f'{fast.OUT}{id}.jpg', quality=88)
