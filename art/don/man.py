"""Don out of MakeHuman's CC0 base (../folk/people.py): nearly eighty, tall once, thin. Upright here; sit.py puts him into the chair.
How flesh lies on an old gaunt head is measured on a life cast (Smithsonian, CC0, see assets/don-CC0.txt), laid over his own proportions: nose, chin, mouth, ears and brow stay his."""
import os, sys
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME, ME + '/../folk']
from people import *
from woman import about, between, turned
from scipy.spatial import cKDTree
OUT = ME + '/out/'; TALL = 1.72
FACE = {'head/head-age-incr': .5, 'head/head-scale-horiz-decr': .30, 'head/head-oval': .25, 'head/head-fat-decr': .5, 'head/head-scale-vert-incr': .10, 'head/head-back-scale-depth-decr': .35, 'cheek/*-cheek-volume-decr': .7, 'cheek/*-cheek-bones-incr': .35, 'cheek/*-cheek-inner-decr': .3, 'forehead/forehead-temple-decr': .6,
        'nose/nose-scale-vert-incr': .22, 'nose/nose-point-down': .32, 'nose/nose-hump-incr': .40, 'nose/nose-width3-incr': .55, 'nose/nose-point-width-incr': .75, 'nose/nose-scale-depth-decr': .12, 'nose/nose-volume-incr': .30, 'nose/nose-septumangle-decr': .2, 'nose/nose-flaring-incr': .35, 'nose/nose-width2-incr': .2,
        'mouth/mouth-upperlip-height-decr': .75, 'mouth/mouth-lowerlip-height-decr': .55, 'mouth/mouth-upperlip-volume-decr': .7, 'mouth/mouth-lowerlip-volume-decr': .6, 'mouth/mouth-trans-backward': .35, 'mouth/mouth-angles-down': .08, 'mouth/mouth-scale-horiz-incr': .10, 'mouth/mouth-cupidsbow-decr': .5,
        'chin/chin-prominent-incr': .30, 'chin/chin-width-decr': .25, 'chin/chin-height-decr': .20, 'chin/chin-bones-decr': .25, 'eyes/*-eye-bag-incr': .75, 'eyes/*-eye-bag-height-incr': .2, 'eyes/*-eye-eyefold-down': .15, 'eyes/*-eye-corner2-down': .35, 'eyes/*-eye-push1-in': .3, 'eyes/*-eye-push2-in': .3, 'eyes/*-eye-height1-incr': .2, 'eyes/*-eye-height2-incr': .35, 'eyes/*-eye-height3-incr': .2,
        'ears/*-ear-scale-incr': .75, 'ears/*-ear-scale-vert-incr': .55, 'ears/*-ear-lobe-incr': 1.0, 'ears/*-ear-wing-incr': .55, 'ears/*-ear-rot-backward': .15, 'neck/neck-scale-horiz-decr': .45, 'neck/neck-double-decr': .3, 'neck/measure-neck-circ-decr': .35, 'eyebrows/eyebrows-trans-down': .15, U + 'eyebrows-+-inner-up': .70, U + 'mouth-open': .055, U + 'mouth-parling': .12, U + 'eye-+-opened-up': .22}
BODY = {'torso/torso-scale-depth-decr': .35, 'torso/torso-scale-horiz-decr': .25, 'torso/torso-muscle-pectoral-decr': .8, 'torso/torso-vshape-decr': .3, 'torso/measure-shoulder-dist-incr': .55, 'arms/measure-upperarm-length-incr': .30, 'arms/measure-lowerarm-length-incr': .35, 'stomach/stomach-tone-decr': .25, 'arms/*-upperarm-shoulder-muscle-decr': .8, 'arms/*-upperarm-fat-decr': .6, 'arms/*-upperarm-muscle-decr': .6, 'arms/*-lowerarm-fat-decr': .6, 'arms/*-lowerarm-muscle-decr': .5, 'hands/measure-wrist-circ-decr': .35, 'hands/*-hand-scale-incr': .12, 'hands/*-hand-fingers-length-incr': .22}
def old(more={}): return shape('male', 1.0, (.92, .05, .03), .06, .06, {**FACE, **BODY, **{k: v + FACE.get(k, 0) for k, v in crooked(41, .6).items()}, **more})
def man(more={}): H.SHAPE = old(more); return H.human(TALL)
st = lambda p, q, t: (lambda k: k * k * (3 - 2 * k))(np.clip((t - p) / (q - p), 0, 1))
def ray(v, F, p, side=0):
    """Straight at the face (side 0: p is across, up) or at his left (1) or right (-1) side (p is back, up), in metres -> the first point of the skin."""
    t = F if F.shape[1] == 3 else np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]; k, d, sg = (0, 1, 1) if not side else (1, 0, -side); A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; a, b, c = (q[:, [k, 2]] for q in (A, B, C)); den = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); den = np.where(abs(den) < 1e-12, 1e-12, den)
    l1 = ((p[0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (p[1] - a[:, 1])) / den; l2 = ((b[:, 0] - a[:, 0]) * (p[1] - a[:, 1]) - (p[0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / den; l0 = 1 - l1 - l2; ok = (l0 > -1e-6) & (l1 > -1e-6) & (l2 > -1e-6); q = np.where(ok, (l0 * A[:, d] + l1 * B[:, d] + l2 * C[:, d]) * sg, 1e9); i = q.argmin(); return l0[i] * A[i] + l1[i] * B[i] + l2[i] * C[i]
if __name__ == '__main__':
    h = man(); F = quads(h, 'body')[0]; np.savez(OUT + 'man.npz', v=h['v'], F=F); print({k: b[0].round(3).tolist() for k, b in h['bone'].items() if k in ('head', 'neck_01', 'spine_03', 'hand_l', 'middle_01_l', 'middle_03_l')}); print('eye', mid(h, 'helper-l-eye').round(4), np.ptp(h['v'][h['group']['helper-l-eye']], 0).round(4))
