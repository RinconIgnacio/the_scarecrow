"""Everything into one file: python glb.py -> out/t-teo.glb. Bones have no turn at rest. Half way between two bones sits a third that turns half as much, so that a bent joint keeps its width; roll_ shares out what an arm turns about itself; what he carries hangs on bones of its own and is folded away by making them nothing."""
import os, sys, pickle
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME, ME + '/../folk', ME + '/../her']
import numpy as np
from PIL import Image
from kitpaint import png, top4, yup
from gltf import write
from people import normals
OUT = ME + '/out/'; g0 = pickle.load(open(OUT + 'parts.pkl', 'rb')); PARTS, B0 = g0['parts'], g0['bones']; FING = ('thumb', 'index', 'middle', 'ring', 'pinky')
UP = {'pelvis': None, 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01', 'eye_l': 'head', 'eye_r': 'head'}
for s in ('_l', '_r'): UP |= {'clavicle' + s: 'spine_03', 'upperarm' + s: 'clavicle' + s, 'lowerarm' + s: 'upperarm' + s, 'hand' + s: 'lowerarm' + s, 'thigh' + s: 'pelvis', 'calf' + s: 'thigh' + s, 'foot' + s: 'calf' + s, 'ball' + s: 'foot' + s, **{f'{f}_0{i}{s}': f'{f}_0{i - 1}{s}' if i > 1 else 'hand' + s for f in FING for i in (1, 2, 3)}}
HALF = {j + s: (UP[j + s], *more) for s in ('_l', '_r') for j, more in (('upperarm', ('spine_03', 'spine_02')), ('lowerarm', ()), ('hand', ()), ('thigh', ('spine_01',)), ('calf', ()), ('foot', ()))}
at = {**{k: yup(np.array(v)) for k, v in B0.items()}, 'eye_l': yup(g0['eye'][0]), 'eye_r': yup(g0['eye'][1])}; ROLL = [k + s for k in ('upperarm', 'lowerarm') for s in ('_l', '_r')]; names = list(UP) + ['half_' + k for k in HALF] + ['roll_' + k for k in ROLL] + ['torch', 'knife', 'box']; up = {**UP, **{'half_' + k: UP[k] for k in HALF}, **{'roll_' + k: k if k[0] == 'l' else UP[k] for k in ROLL}, 'torch': 'hand_r', 'knife': 'hand_r', 'box': None}; at |= {'half_' + k: at[k] for k in HALF} | {'roll_' + k: at[k] for k in ROLL}
hand = {k: at[k + '_r'] for k in ('hand', 'middle_01', 'index_01', 'pinky_01')}; at |= {'torch': at['hand_r'], 'knife': at['hand_r'], 'box': np.zeros(3)}; ix = {k: i for i, k in enumerate(names)}
def weigh(W, p):
    M = np.zeros((len(p), len(names))); p = yup(p)
    for k, a in W.items():
        if k in ix: M[:, ix[k]] += a
        elif np.max(a) > 1e-6: M[:, ix['pelvis' if k == 'root' else 'head']] += a
    M /= np.maximum(M.sum(1, keepdims=True), 1e-9)
    for j, ps in HALF.items(): a, b = M[:, [ix[q] for q in ps]].sum(1), M[:, ix[j]]; h = 2 * np.minimum(a, b); M[:, ix['half_' + j]] = h; M[:, ix[j]] -= h / 2; M[:, [ix[q] for q in ps]] *= ((a - h / 2) / np.maximum(a, 1e-9))[:, None]
    for k in ROLL: a, b = at[k], at[k.replace('upper', 'lower') if k[0] == 'u' else k.replace('lowerarm', 'hand')]; t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); t = 1 - t if k[0] == 'u' else t; w = M[:, ix[k]]; M[:, ix['roll_' + k]] = w * t; M[:, ix[k]] = w * (1 - t)
    return M
def points(g, nor=None):
    """Corners with a place in the picture of their own become points; quads are cut along the shorter way"""
    F, uv, p = g['F'], g['uv'], g['p']; k = F.shape[1]; key, inv = np.unique(np.c_[F.ravel(), np.round(uv.reshape(-1, 2) * 16384)], axis=0, return_inverse=True); inv = inv.reshape(-1, k); i = key[:, 0].astype(int); u = np.zeros((len(key), 2)); u[inv.ravel()] = uv.reshape(-1, 2)
    if k == 4: a, b, c, d = F.T; s = np.linalg.norm(p[a] - p[c], axis=1) <= np.linalg.norm(p[b] - p[d], axis=1); q = inv; t = np.concatenate([np.where(s[:, None], q[:, [0, 1, 2]], q[:, [0, 1, 3]]), np.where(s[:, None], q[:, [0, 2, 3]], q[:, [1, 2, 3]])]); N = normals(p, F) if nor is None else nor
    else: t = inv; N = nor if nor is not None else (lambda n: [np.add.at(n, F[:, j], np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]])) for j in range(3)] and n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12))(np.zeros_like(p, float))
    keep = (p[i][t][:, 0] != p[i][t][:, 1]).any(1) & (p[i][t][:, 2] != p[i][t][:, 1]).any(1); return i, u, t[keep], N
def prim(name, parts, targets=None):
    P, N, U, T, J, C, D = [], [], [], [], [], [], {}; o = 0
    for k in parts:
        g = PARTS[k]; held = {'torch': 'torch', 'knife': 'knife', 'parcel': 'box', 'straw': 'box'}.get(k); i, u, t, n = points(g, g.get('n')); W = np.zeros((len(g['p']), len(names)))
        if held: W[:, ix[held]] = 1; p, n = g['p'] + at[held], n
        else: W = weigh(g['W'], g['p']); p, n = yup(g['p']), yup(n)
        P.append(p[i]); N.append(n[i]); U.append(u); T.append(t + o); J.append(W[i]); C.append(np.repeat(g['shade'][i][:, None], 3, 1)); o += len(i)
        if targets: D = {q: np.concatenate([*([D[q]] if q in D else []), yup(g['moves'][q])[i] if 'moves' in g else np.zeros((len(i), 3))]) for q in ('blink', 'fear')}
    j, w = top4(np.concatenate(J)); return dict(name=name, pos=np.concatenate(P), nor=np.concatenate(N), uv=np.concatenate(U), col=np.concatenate(C), tri=np.concatenate(T), joints=j, weights=w, targets=D)
prims = [prim('cloth', [k for k, g in PARTS.items() if g['sheet'] == 'cloth']), prim('skin', ['skin', 'teeth'], True), prim('eyes', ['eyes']), prim('hair', ['hair'])]
def pic(n, w, h=None): im = Image.open(OUT + n + '.png'); im = im if im.size == (w, h or w) else im.resize((w, h or w), Image.LANCZOS); return png(np.asarray(im))
images = {'cloth': pic('t-cloth_c', 2048), 'cloth_n': pic('t-cloth_n', 2048), 'cloth_r': pic('t-cloth_r', 1024), 'skin': pic('t-skin_c', 2048, 1024), 'skin_n': pic('t-skin_n', 2048, 1024), 'skin_r': pic('t-skin_r', 1024, 512), 'eye': pic('t-eye', 256), 'hair': pic('t-hair', 576, 224)}
def mat(name, c, n=None, r=None, **k): return dict(name=name, pbrMetallicRoughness=dict(baseColorTexture=c, **(dict(metallicRoughnessTexture=r) if r else dict(metallicFactor=0, roughnessFactor=.5))), **(dict(normalTexture=n) if n else {}), **(dict(occlusionTexture=r) if r else {}), **k)
mats = [mat('cloth', 'cloth', 'cloth_n', 'cloth_r', doubleSided=True), mat('skin', 'skin', 'skin_n', 'skin_r'), mat('eyes', 'eye'), mat('hair', 'hair', alphaMode='MASK', doubleSided=True)]; mats[1]['pbrMetallicRoughness']['metallicFactor'] = 0 # blue is no metal here: teo.js reads it
for i, p in enumerate(prims): p['mat'] = i
bones = [(k, ix[up[k]] if up[k] else -1, at[k]) for k in names]; order = []
write(OUT + 't-teo.glb', bones, prims, images, mats, dict(R=float(PARTS['eyes']['R']))); print({p['name']: (len(p['tri']), len(p['pos'])) for p in prims}, 'triangles', sum(len(p['tri']) for p in prims), 'bones', len(bones))
