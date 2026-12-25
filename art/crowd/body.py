"""The people of the fair without their clothes: MakeHuman's CC0 base (../folk/people.py), and how to put one where one wants him. Everything here in the axes of the game: his left +x, up +y, ahead +z, metres.
someone(id) -> h: v, F (body quads), uv, FU, group, joint {bone: place}, M (points x bones, weights), names. stand(h, pose) -> what each bone does. skin(h, T) -> points."""
import os, sys
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME, ME + '/../folk', ME + '/../her']
import numpy as np
import people as P0
from people import U, crooked, finer, noise
from people import normals as qn
rad = np.radians; unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); game = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); V = lambda *a: np.array(a, float)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def about(k, a): k = unit(np.asarray(k, float)); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(a, b): a, b = unit(a), unit(b); k = np.cross(a, b); s = np.linalg.norm(k); return np.eye(3) if s < 1e-9 else about(k, np.arctan2(s, a @ b))
def part(R, k):
    """k of the turn R"""
    w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); a = np.arctan2(np.linalg.norm(w) / 2, (np.trace(R) - 1) / 2)
    if a < 1e-7: return np.eye(3)
    if a > np.pi - 1e-3: w = unit(np.linalg.svd(R - np.eye(3))[2][-1])
    return about(w, a * k)
X, Y, Z = np.eye(3); FING = ('thumb', 'index', 'middle', 'ring', 'pinky'); SIDES = (('l', 1), ('r', -1))
eul = lambda nod=0, turn=0, tilt=0: about(Y, rad(turn)) @ about(X, rad(nod)) @ about(Z, rad(-tilt)) # nod: down. turn: to his left. tilt: to his left shoulder

# ---- Who there is: tall, sex, age (0 is 25, 1 is 90), race, muscle, weight, and what is his alone ------------------------------------------------
MIXED = (.30, .62, .08); SHUT = {U + 'eye-+-closure': 1., U + 'eye-+-slit': -.1, U + 'eyebrows-+-down': .35} # eyes shut: nobody looks back at him
WHO = {
  'mother': (1.56, 'female', .16, .50, .50, {'nose/nose-width3-incr': .2}), 'lantern': (1.67, 'male', .30, .42, .28, {'torso/torso-scale-depth-decr': .2, 'nose/nose-hump-incr': .5}),
  'he': (1.72, 'male', .02, .66, .34, {'torso/torso-vshape-incr': .4}), 'she': (1.57, 'female', .0, .5, .38, {'breast/breast-dist-decr': .0}),
  'guitar': (1.62, 'male', .36, .55, .80, {'stomach/stomach-tone-decr': .5}), 'basket': (1.49, 'female', .48, .42, .92, {'hip/hip-scale-horiz-incr': .35, 'stomach/stomach-tone-decr': .4}),
  'jaguar': (1.68, 'male', .10, .55, .45, {}), 'cane': (1.62, 'male', .94, .15, .22, {'torso/torso-scale-depth-decr': .2}), 'crouch': (1.60, 'male', .0, .30, .16, {'torso/torso-scale-horiz-decr': .3}),
  'cup': (1.71, 'male', .45, .40, 1.0, {'stomach/stomach-tone-decr': 1., 'stomach/stomach-pregnant-incr': .55, 'torso/torso-scale-depth-incr': .3, 'neck/neck-double-incr': .8}),
  'seller': (1.65, 'male', .62, .32, .26, {}), 'candle': (1.63, 'female', .70, .3, .40, {}), 'hat': (1.72, 'male', .22, .72, .55, {})}
UP = {'pelvis': None, 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01'}
for s, _ in SIDES: UP |= {f'clavicle_{s}': 'spine_03', f'upperarm_{s}': f'clavicle_{s}', f'lowerarm_{s}': f'upperarm_{s}', f'hand_{s}': f'lowerarm_{s}', f'thigh_{s}': 'pelvis', f'calf_{s}': f'thigh_{s}', f'foot_{s}': f'calf_{s}', f'ball_{s}': f'foot_{s}', **{f'{f}_0{i}_{s}': f'{f}_0{i - 1}_{s}' if i > 1 else f'hand_{s}' for f in FING for i in (1, 2, 3)}}
HALF = [f'{j}_{s}' for j in ('upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', *(f'{f}_0{i}' for f in FING for i in (1, 2, 3))) for s in 'lr'] + ['neck_01', 'head'] # half way between two bones sits a third that turns half as much: a bent joint keeps its width
ROLL = [f'lowerarm_{s}' for s in 'lr'] # what the hand turns about itself is shared out along the forearm
def someone(id, more={}):
    tall, sex, age, muscle, weight, own = WHO[id]; r = sum(map(ord, id)); own = {**{k: v for k, v in crooked(r, .5).items()}, **SHUT, 'hands/*-hand-scale-incr': .06 if sex == 'male' else 0, **own, **more}
    h = P0.person(tall, sex, age, MIXED, muscle, weight, own); v = game(h['v']); n = len(v); names = list(UP) + ['half_' + k for k in HALF] + ['roll_' + k for k in ROLL]; ix = {k: i for i, k in enumerate(names)}; J = {k: game(np.array(h['bone'][k][0])) for k in UP}; tip = {k: game(np.array(h['bone'][k][1])) for k in UP}
    M = np.zeros((n, len(names)), 'f4')
    for k, l in h['w'].items():
        i, a = np.fromiter(l.keys(), int), np.fromiter(l.values(), float); M[i, ix.get(k, 0)] += a
    M /= np.maximum(M.sum(1, keepdims=True), 1e-9); M[M.sum(1) < .5, ix['pelvis']] = 1
    for j in HALF: a, b, p = ix[j], ix['half_' + j], ix[UP[j]]; w = 2 * np.minimum(M[:, a], M[:, p]); M[:, b] = w; M[:, a] -= w / 2; M[:, p] -= w / 2
    for k in ROLL: a, b = J[k], J[k.replace('lowerarm', 'hand')]; t = np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); w = M[:, ix[k]].copy(); M[:, ix['roll_' + k]] = w * t; M[:, ix[k]] = w * (1 - t)
    q = lambda g: P0.quads(h, g); F, FU = q('body'); return dict(id=id, sex=sex, age=age, tall=tall, v=v, F=F, FU=FU, uv=np.array(h['uv']), group=h['group'], J=J, tip=tip, M=M, names=names, ix=ix, tights=q('helper-tights')[0], skirt=q('helper-skirt')[0])

# ---- How somebody stands -------------------------------------------------------------------------------------------------------------------------------
def two(a, b, S, W, pole):
    """Where the elbow is between S and W, on the side of pole"""
    d = W - S; l = np.linalg.norm(d); l = np.clip(l, abs(a - b) + 1e-3, (a + b) * .9985); u = unit(d); c = (a * a + l * l - b * b) / (2 * l); p = pole - u * (pole @ u); return S + u * c + unit(p) * np.sqrt(max(0, a * a - c * c)), S + u * l
def frame(d, n): d = unit(d); n = unit(n - d * (n @ d)); return np.stack([d, n, np.cross(d, n)], 1)
def twist(R, ax):
    """How far R turns about ax"""
    q = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) @ ax; return 2 * np.arctan2(q / 2, 1 + np.trace(R) - (0)) if abs(1 + np.trace(R)) > 1e-6 else np.pi
def stand(h, p):
    """p: hip (across, up, ahead from where it is), tip turn roll of the pelvis · back (bend, turn, tilt) · neck, head (nod, turn, tilt) · shl shr (up, ahead) in degrees
    footl footr: (x, z, yaw, lift of the heel, height, knee outwards) · arml armr: dict(to wrist, elbow which way, hand which way, palm which way it looks) or None: hanging
    fingl fingr: how far each finger is shut, five numbers 0..1 or five of three. Degrees and metres, in the world, he stands at 0 and looks ahead (+z)."""
    J, T, Rg = h['J'], {}, {}; g = lambda k, d: p.get(k, d); at = {}; hip = J['pelvis'] + V(*g('hip', (0, -.012, 0))); Rg['pelvis'] = eul(g('tip', 0), g('turn', 0), g('roll', 0)); at['pelvis'] = hip
    def put(b, own): q = UP[b]; at[b] = at[q] + Rg[q] @ (J[b] - J[q]); Rg[b] = own @ Rg[q]
    b, t, l = g('back', (2, 0, 0))
    for k, a in (('spine_01', .25), ('spine_02', .35), ('spine_03', .40)): put(k, eul(b * a, t * a, l * a))
    put('neck_01', eul(*g('neck', (4, 0, 0)))); put('head', eul(*g('head', (-2, 0, 0))))
    for s, k in SIDES:
        up, ahead = g('sh' + s, (-3, 0)); put(f'clavicle_{s}', about(Y, rad(-ahead * k)) @ about(Z, rad(up * k))); A = f'upperarm_{s}'; q = f'clavicle_{s}'; S = at[A] = at[q] + Rg[q] @ (J[A] - J[q]); L, W = J[f'lowerarm_{s}'], J[f'hand_{s}']; a, b = np.linalg.norm(L - J[A]), np.linalg.norm(W - L); o = g('arm' + s, None) or {}
        to = V(*o['to']) if 'to' in o else S + V(.10 * k + .02 * k, -(a + b) * .975, .055); pole = V(*o.get('elbow', (.35 * k, -.25, -1))); E, to = two(a, b, S, to, pole); n0 = np.cross(L - J[A], W - L); n1 = np.cross(E - S, to - E); n1 = n1 if np.linalg.norm(n1) > 1e-5 else np.cross(E - S, -pole)
        Rg[A] = frame(E - S, n1) @ frame(L - J[A], n0).T; at[f'lowerarm_{s}'] = E; R = frame(to - E, n1) @ frame(W - L, n0).T; at[f'hand_{s}'] = to; m0 = J[f'middle_01_{s}'] - W; palm0 = unit(np.cross(J[f'index_01_{s}'] - W, J[f'pinky_01_{s}'] - W)) * -k; hd = V(*o.get('hand', unit(to - E) + V(-.05 * k, -.15, .12))); pl = V(*o.get('palm', (-.9 * k, 0, -.45))); H_ = frame(hd, pl) @ frame(m0, palm0).T
        ax = unit(to - E); rel = H_ @ R.T; tw = twist(rel, ax); R1 = about(ax, tw * .30) @ R; Rg[f'lowerarm_{s}'] = R1; Rg[f'roll_lowerarm_{s}'] = about(ax, tw * .95) @ R; Rg[f'hand_{s}'] = H_; h.setdefault('tw', {})[s] = np.degrees(tw)
        F = g('fing' + s, (.25, .30, .34, .38, .42)); side = H_ @ unit(J[f'index_01_{s}'] - J[f'pinky_01_{s}']); spread = g('spread' + s, 0)
        for i, f in enumerate(FING):
            c = F[i] if np.ndim(F[i]) else (F[i],) * 3
            for j in (1, 2, 3):
                b_ = f'{f}_0{j}_{s}'; q = UP[b_]; at[b_] = at[q] + Rg[q] @ (J[b_] - J[q])
                pw = H_ @ palm0; bend = unit(np.cross(H_ @ unit(m0), pw))
                if f == 'thumb': d_ = H_ @ unit(J[f'thumb_03_{s}'] - J[f'thumb_01_{s}']); own = about(np.cross(d_, pw * .55 - side * .85), rad((30, 40, 55)[j - 1] * c[j - 1])) @ (about(np.cross(side, pw), rad(60 * g('oppose' + s, .3))) if j == 1 else np.eye(3))
                else: own = about(bend, rad((80, 100, 66)[j - 1] * c[j - 1])) @ (about(pw, rad(-spread * (i - 2.4) * k)) if j == 1 else np.eye(3))
                Rg[b_] = own @ Rg[q]
        A = f'thigh_{s}'; S = at[A] = at['pelvis'] + Rg['pelvis'] @ (J[A] - J['pelvis']); L, W = J[f'calf_{s}'], J[f'foot_{s}']; a, b = np.linalg.norm(L - J[A]), np.linalg.norm(W - L); x, z, yaw, lift, high, out = (*g('foot' + s, (.095 * k, 0, 8 * k)), 0, 0, 0)[:6] if len(g('foot' + s, (0, 0, 0))) < 6 else g('foot' + s, 0)
        Rf = about(Y, rad(yaw)) @ about(X, rad(lift)); ball = J[f'ball_{s}'] * [1, 0, 1]; rest = ball - W; flat = J[f'foot_{s}'] * [1, 0, 1] - W; f0 = unit((ball - W) * [1, 0, 1]); f0 = frame(f0, Y); Rf = frame(Rf @ Z, Rf @ Y) @ f0.T
        an = V(x, high, z) - Rf @ (ball - W) if lift > 0 else V(x, high, z) - Rf @ flat - (0 if lift == 0 else 0); an = an + (V(0, 0, 0) if lift <= 0 else about(Y, rad(yaw)) @ V(0, 0, np.linalg.norm((ball - W)[[0, 2]]) - 0)) # x, z: under his ankle when the foot is flat; the ball stays there when the heel goes up
        kn = about(Y, rad(yaw * .7)) @ V(np.sin(rad(out)) * k, .05, np.cos(rad(out))); E, an = two(a, b, S, an, kn); n0 = X; n1 = np.cross(kn, an - S); n0 = np.cross(Z, W - J[A]); Rg[A] = frame(E - S, n1) @ frame(L - J[A], n0).T; at[f'calf_{s}'] = E; Rg[f'calf_{s}'] = frame(an - E, n1) @ frame(W - L, n0).T; at[f'foot_{s}'] = an; Rg[f'foot_{s}'] = Rf; q = f'ball_{s}'; at[q] = an + Rf @ (J[q] - W); Rg[q] = (about(Rf @ unit(np.cross(Y, unit((ball - W) * [1, 0, 1]))), rad(-lift)) @ Rf) if lift > 0 else Rf
    return done(h, Rg, at)
def done(h, Rg, at):
    """turns and places of the bones -> with the halves and the rolls; {name: (R, t)}: p goes to R p + t"""
    J = h['J']; T = {}
    for b in UP: T[b] = (Rg[b], at[b] - Rg[b] @ J[b])
    for b in HALF: q = UP[b]; q_ = 'roll_' + q if 'roll_' + q in Rg else q; R = part(Rg[b] @ Rg[q_].T, .5) @ Rg[q_]; T['half_' + b] = (R, at[b] - R @ J[b])
    for b in ROLL: R = Rg.get('roll_' + b, Rg[b]); T['roll_' + b] = (R, at[b] - R @ J[b])
    return T
def way(h, T, K=24):
    """From the way the base stands (arms half out) to T in K steps: every bone turns against its parent"""
    J = h['J']; par = {**UP}; own = {b: (T[UP[b]][0].T @ T[b][0] if UP[b] else T[b][0]) for b in UP}; roll = {b: T[b][0].T @ T['roll_' + b][0] for b in ROLL}; p1 = T['pelvis'][0] @ J['pelvis'] + T['pelvis'][1]; out = []
    for u in np.linspace(0, 1, K):
        k = st(0, 1, u); Rg, at = {}, {}
        for b in UP: q = UP[b]; Rg[b] = part(own[b], k) if not q else Rg[q] @ part(own[b], k); at[b] = J['pelvis'] * (1 - k) + p1 * k if not q else at[q] + Rg[q] @ (J[b] - J[q])
        for b in ROLL: Rg['roll_' + b] = Rg[b] @ part(roll[b], k)
        out.append(done(h, Rg, at))
    return out
def skin(h, T, v=None, M=None):
    v = h['v'] if v is None else v; M = h['M'] if M is None else M; A = np.stack([np.c_[T[k][0], T[k][1]] for k in h['names']]); G = np.einsum('nb,bij->nij', M, A, optimize=True); return np.einsum('nij,nj->ni', G[:, :, :3], v) + G[:, :, 3]
def joints(h, T): return {b: T[b][0] @ h['J'][b] + T[b][1] for b in UP}
