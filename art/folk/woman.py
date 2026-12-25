"""The old woman at the window. Her body out of people.py, standing the way she stands in the frozen moment: right hand up, a little bent. Everything is built in that pose, so the moment everybody stares at is the one without skinning.
body() -> dict like human(), with v and bone moved into the pose. Blender axes: z up, facing -y, her right hand at -x."""
from people import *
ROT = lambda ax, a: (lambda c, s: np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]))(np.cos(a), np.sin(a))
def about(k, a): k = np.asarray(k, float); k = k / np.linalg.norm(k); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(a, b): a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); k = np.cross(a, b); s = np.linalg.norm(k); return np.eye(3) if s < 1e-9 else about(k, np.arctan2(s, a @ b))
WHO = dict(tall=1.52, age=.86, race=(.32, .58, .10), muscle=.22, weight=.55)
FACE = {'head/head-age-incr': .9, 'head/head-scale-horiz-decr': .12, 'cheek/*-cheek-bones-incr': .6, 'cheek/*-cheek-trans-down': .2, 'cheek/*-cheek-volume-decr': .18, 'forehead/forehead-scale-vert-decr': .45, 'eyebrows/eyebrows-angle-down': .4, U + 'eyebrows-left-inner-up': .35, U + 'eyebrows-right-inner-up': .35,
        'eyes/*-eye-bag-incr': .5, 'eyes/*-eye-height2-incr': .35, 'eyes/*-eye-eyefold-down': .4, 'eyes/*-eye-corner2-down': .35, 'nose/nose-width3-incr': .5, 'nose/nose-flaring-incr': .25, 'nose/nose-scale-depth-decr': .42, 'nose/nose-scale-vert-decr': .15, 'nose/nose-hump-incr': .2, 'nose/nose-point-down': .35,
        'chin/chin-height-decr': .3, 'chin/chin-prominent-incr': .25, 'ears/*-ear-scale-decr': .35, 'ears/*-ear-wing-decr': .6, 'ears/*-ear-lobe-incr': .5, 'neck/neck-double-incr': .4, 'neck/neck-scale-horiz-decr': .4, 'mouth/mouth-upperlip-height-decr': .4, 'mouth/mouth-lowerlip-height-decr': .3,
        'asym/asym-jaw-1-l': .25, 'asym/asym-mouth-1-r': .25, 'asym/asym-eye-1-l': .2, 'asym/asym-brown-1-r': .35, 'asym/asym-nose-1-l': .2, # no face is the same on both sides
        U + 'mouth-corner-puller': .9, U + 'mouth-upward-retraction': .5, U + 'mouth-parling': .3, U + 'mouth-open': .04}
BODY = {'stomach/stomach-tone-decr': .5, 'torso/torso-scale-depth-incr': .3, 'torso/torso-scale-horiz-decr': .15, 'torso/torso-vshape-decr': .4, 'torso/measure-shoulder-dist-decr': .45, 'arms/*-upperarm-shoulder-muscle-decr': .5, 'arms/*-lowerarm-fat-decr': .45, 'arms/*-lowerarm-scale-horiz-decr': .25, 'arms/*-lowerarm-scale-depth-decr': .25, 'hands/measure-wrist-circ-decr': .5, 'hands/*-hand-fingers-diameter-decr': .3}
SOFT = {U + 'mouth-corner-puller': -.45, U + 'mouth-upward-retraction': -.30, U + 'mouth-parling': -.15} # what the smile lets go of while she is alive
BLINK = {U + 'eye-+-closure': 1, U + 'eye-+-slit': -.12}
def turned(h, turns):
    """turns {bone: matrix, in the world, on top of its parent}. Moves the points by their weights. -> v, bone, {bone: (matrix, shift)}"""
    G = {}; B = h['bone']; todo = list(B)
    while todo:
        b = todo.pop(0); hd, tl, p = B[b]
        if p and p in B and p not in G: todo.append(b); continue
        R0, t0 = G.get(p, (np.eye(3), np.zeros(3))); R = turns.get(b, np.eye(3)) @ R0; c = R0 @ hd + t0; G[b] = (R, c - R @ hd)
    v = np.zeros_like(h['v']); tot = np.zeros(len(v))
    for b, l in h['w'].items():
        if b not in G: continue
        i = np.fromiter(l.keys(), int); x = np.fromiter(l.values(), float); R, t = G[b]; v[i] += (h['v'][i] @ R.T + t) * x[:, None]; tot[i] += x
    m = tot > 1e-6; v[m] /= tot[m][:, None]; v[~m] = h['v'][~m]; return v, {b: (G[b][0] @ B[b][0] + G[b][1], G[b][0] @ B[b][1] + G[b][1], B[b][2]) for b in B}, G
def standing(h, way='up'):
    """The turns that put her there, each bone's own. way: what the right arm does, up, mid (on its way) or hang"""
    B = h.get('rests', h['bone']); d = lambda b: (lambda q: q / np.linalg.norm(q))(B[b][1] - B[b][0]); T = {}; r = np.radians
    T['spine_01'] = ROT('x', r(2)); T['spine_02'] = ROT('x', r(6)); T['spine_03'] = ROT('x', r(10)); T['neck_01'] = ROT('x', r(4)); T['head'] = ROT('x', r(-18)); lean = T['spine_03'] @ T['spine_02'] @ T['spine_01']
    T['clavicle_r'] = about([0, 1, 0], r(5)); T['clavicle_l'] = about([0, 1, 0], r(5)) # her shoulders hang; the right one is up a little
    def arm(s, up, fore, hand, twist, roll):
        P = T[f'clavicle_{s}'] @ lean; a = between(P @ d(f'upperarm_{s}'), np.array(up)); a = about(up, r(roll)) @ a; T[f'upperarm_{s}'] = a; P = a @ P; b = between(P @ d(f'lowerarm_{s}'), np.array(fore)); b = about(fore, r(twist * .45)) @ b; T[f'lowerarm_{s}'] = b; P = b @ P; c = between(P @ d(f'hand_{s}'), np.array(hand)); T[f'hand_{s}'] = about(hand, r(twist * .55)) @ c
    arm('r', *{'up': ((-.80, -.22, -.56), (-.10, -.12, .98), (.10, -.10, .98), 0, 0), 'mid': ((-.55, -.30, -.78), (-.12, -.93, .20), (.05, -.95, .15), 25, 0), 'hang': ((-.36, -.08, -.93), (.50, -.80, -.16), (.80, -.52, -.20), 0, 0)}[way]); arm('l', (.30, .02, -.95), (.10, -.30, -.95), (.0, -.22, -.97), 0, 0)
    for s, k in (('l', 1), ('r', -1)): T[f'thigh_{s}'] = about([0, 1, 0], r(6.5 * k)); T[f'foot_{s}'] = about([0, 1, 0], r(-6.5 * k)) @ about([0, 0, 1], r(-6 * k))
    P = {'l': T['hand_l'] @ T['lowerarm_l'] @ T['upperarm_l'] @ T['clavicle_l'] @ lean, 'r': T['hand_r'] @ T['lowerarm_r'] @ T['upperarm_r'] @ T['clavicle_r'] @ lean}
    for s in 'lr': # fingers: hanging ones curl, the waving ones are nearly straight and never quite the same
        A = P[s] @ (B[f'index_01_{s}'][0] - B[f'pinky_01_{s}'][0]); A = A / np.linalg.norm(A)
        loose = s == 'l' or way != 'up'; D = {f: P[s] @ d(f'{f}_01_{s}') for f in ('index', 'middle', 'ring', 'pinky')}
        for i, f in enumerate(('index', 'middle', 'ring', 'pinky')):
            for j in (1, 2, 3): T[f'{f}_0{j}_{s}'] = about(A, r((24 + 5 * i, 32, 20)[j - 1] if loose else ((3, 9, 12, 5)[i], (12, 14, 18, 20)[i], 8)[j - 1]) * (1 if s == 'l' else -1))
            if loose: T[f'{f}_01_{s}'] = T[f'{f}_01_{s}'] @ between(D[f], .2 * D[f] + .8 * D['middle']) # and lie side by side
    return T
def body(more={}):
    h = person(WHO['tall'], 'female', WHO['age'], WHO['race'], WHO['muscle'], WHO['weight'], {k: FACE.get(k, 0) + BODY.get(k, 0) + more.get(k, 0) for k in {*FACE, *BODY, *more}}); T = standing(h); h['rest'], h['rests'] = h['v'], h['bone']; h['v'], h['bone'], h['G'] = turned(h, T); return h
