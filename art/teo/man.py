"""Teo out of MakeHuman's CC0 base (../folk/people.py), standing with his arms down the way he is built: half way between hanging and holding something, so that no joint has far to bend.
man() -> dict like human(): v and bone in that stand, rest and rests before it, plus moves {name: (n,3)}, what the face can do. Blender axes: z up, facing -y, his left at +x."""
import os, sys
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME, ME + '/../folk']
from people import *
from woman import about, between, turned
OUT = ME + '/out/'
FACE = {'head/head-oval': .35, 'head/head-scale-horiz-decr': .10, 'head/head-fat-decr': .35, 'cheek/*-cheek-volume-decr': .45, 'cheek/*-cheek-bones-incr': .30, 'cheek/*-cheek-inner-decr': .2, 'chin/chin-width-decr': .10, 'chin/chin-prominent-incr': .15, 'chin/chin-height-incr': .10,
        'nose/nose-width3-incr': .22, 'nose/nose-point-width-incr': .25, 'nose/nose-hump-incr': .30, 'nose/nose-scale-vert-incr': .12, 'nose/nose-point-down': .10, 'ears/*-ear-wing-incr': .55, 'ears/*-ear-scale-incr': .10, 'eyes/*-eye-bag-incr': .55, 'eyes/*-eye-height2-decr': .06, 'eyes/*-eye-eyefold-down': .30, 'eyes/*-eye-corner2-down': .25,
        'eyes/*-eye-scale-incr': .32, 'mouth/mouth-lowerlip-volume-decr': .15, 'mouth/mouth-lowerlip-height-decr': .30, 'mouth/mouth-upperlip-height-decr': .12, 'mouth/mouth-angles-up': .12, 'mouth/mouth-scale-horiz-incr': .12, U + 'mouth-open': .02, U + 'eyebrows-+-inner-up': .30, 'neck/neck-scale-horiz-decr': .25, 'neck/neck-scale-depth-decr': .10, 'forehead/forehead-scale-vert-decr': .10}
BODY = {'torso/measure-shoulder-dist-decr': .10, 'torso/torso-scale-depth-decr': .25, 'torso/torso-muscle-pectoral-decr': .5, 'arms/*-upperarm-shoulder-muscle-decr': .55, 'arms/*-upperarm-fat-decr': .3, 'hands/*-hand-scale-incr': .05}
MOVES = {'blink': {U + 'eye-+-closure': 1, U + 'eye-+-slit': -.10}, # and what fear does: the lids up, the brows up and together, the lips drawn thin and a little open, cords in the neck
         'fear': {U + 'eye-+-opened-up': .62, U + 'eyebrows-+-inner-up': .62, U + 'eyebrows-+-down': .22, U + 'mouth-open': .055, U + 'mouth-retraction': .42, U + 'mouth-depression-retraction': .22, U + 'nose-+-dilatation': .5, U + 'neck-platysma': .25}}
ARM = {'l': ((.31, -.10, -.945), (.13, -.50, -.856), (.03, -.40, -.915))} # which way upper arm, forearm and hand point
def man(more={}):
    h = person(1.76, 'male', .03, (.46, .34, .20), .34, .24, {**FACE, **BODY, **{k: v + FACE.get(k, 0) for k, v in crooked(23, .55).items()}, **more}); B = h['bone']; T = {}; r = np.radians; d = lambda b: (lambda q: q / np.linalg.norm(q))(B[b][1] - B[b][0])
    for s, k in (('l', 1), ('r', -1)):
        T[f'clavicle_{s}'] = about([0, 0, 1], r(-5 * k)) @ about([0, 1, 0], r(8 * k)); P = T[f'clavicle_{s}']; palm = None
        for b, w in zip(('upperarm', 'lowerarm', 'hand'), ARM['l']): w = np.array(w) * [k, 1, 1]; T[f'{b}_{s}'] = between(P @ d(f'{b}_{s}'), w); P = T[f'{b}_{s}'] @ P
        # the palm looks at his thigh and a little back
        w = np.array(ARM['l'][2]) * [k, 1, 1]; w /= np.linalg.norm(w); side = P @ (B[f'index_01_{s}'][0] - B[f'pinky_01_{s}'][0]); side -= w * (side @ w); want = np.array([.10 * k, -.95, .35]); want -= w * (want @ w); a = np.arctan2(np.cross(side, want) @ w, side @ want); low = np.array(ARM['l'][1]) * [k, 1, 1]; T[f'lowerarm_{s}'] = about(low, a * .55) @ T[f'lowerarm_{s}']; T[f'hand_{s}'] = about(w, a * .45) @ T[f'hand_{s}']; h['roll' + s] = np.degrees(a)
        T[f'thigh_{s}'] = about([0, 1, 0], r(2.6 * k)); T[f'foot_{s}'] = about([0, 1, 0], r(-2.6 * k)) # his feet stand under him
    h['rest'], h['rests'] = h['v'], h['bone']; h['v'], h['bone'], h['G'] = turned(h, T); n = len(h['v']); tall = np.ptp(h['rest'][h['group']['body'], 2]); keep = H.SHAPE; base = H.human(1.76)['v']; h['moves'] = {}
    for k, m in MOVES.items(): H.SHAPE = {**keep, **{a: b + keep.get(a, 0) for a, b in shape('male', 0, (0, 0, 0), more=m).items() if not a.startswith('macro')}}; h['moves'][k] = H.human(1.76)['v'] - base
    H.SHAPE = keep; return h
if __name__ == '__main__':
    h = man(); print(h['rolll'], h['rollr'], h['v'][h['group']['body']].min(0), h['v'][h['group']['body']].max(0)); print({k: b[0].round(3).tolist() for k, b in h['bone'].items() if k.endswith('_l') or '_' not in k}); print({k: float(abs(m).max()) for k, m in h['moves'].items()})
    np.savez(OUT + 'man.npz', v=h['v'], F=quads(h, 'body')[0], eye=np.array([mid(h, 'helper-l-eye'), mid(h, 'helper-r-eye')]), R=np.ptp(h['v'][h['group']['helper-l-eye']], 0).max() / 2, **h['moves'])
