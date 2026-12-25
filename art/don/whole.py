"""All of him in one file. python whole.py: gathers skin, wool, hair, eyes and ring -> out/whole.pkl; then b.sh don/ao.py (how much light gets where); then python whole.py glb -> out/don.glb, out/kind.u8. Game axes: x his left, y up, z the way he looks."""
import pickle, sys, os, subprocess
from flesh import *
from sit import sit
sys.path[:0] = [ME + '/../folk']
from gltf import write
G3 = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def simp(p, uv, tri, target, name):
    d = OUT + 'simp/' + name; os.makedirs(d, exist_ok=True); p.astype('f4').tofile(d + '/pos.f32'); (uv * [1.2, 1.2]).astype('f4').tofile(d + '/uv.f32'); tri.astype('u4').tofile(d + '/tri.u32'); subprocess.run(['node', ME + '/../her/simp.mjs', d, str(target)], capture_output=True, text=True, check=True); return np.fromfile(d + '/out.u32', 'u4').reshape(-1, 3).astype(int)
FEWER = {'knit': 5600, 'blanket': 4300, 'shirt': 1150, 'collar': 760, 'hem': 520}
SHIFT = {}
def gather():
    h = sit(man()); D = pickle.load(open(OUT + 'dress.pkl', 'rb'))['parts']; out = {}
    P, N, U, T, W, K, C = [], [], [], [], [], [], []; o = 0
    for k, g in D.items():
        F = g['F']; tri = F if F.shape[1] == 3 else np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]; q4 = F if F.shape[1] == 4 else np.c_[F, F[:, 2]]; nor = normals(g['p'], q4); cu = g['uv'] if F.shape[1] == 3 else np.r_[g['uv'][:, [0, 1, 2]], g['uv'][:, [0, 2, 3]]]; kn = np.r_[g['kind'], g['kind']] if F.shape[1] == 4 else g['kind']
        # knit and its ribbed cuffs are one piece of cloth: the kind belongs to the corner
        key = np.c_[tri.ravel(), np.round(cu.reshape(-1, 2) * 2e4), np.repeat(kn, 3)]; q, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel().reshape(-1, 3); v = tri.ravel()[first]; uv = cu.reshape(-1, 2)[first]; kd = np.repeat(kn, 3)[first]
        if k in FEWER: inv = simp(g['p'][v], uv, inv, FEWER[k], k); keep, inv = np.unique(inv, return_inverse=True); inv = inv.reshape(-1, 3); v, uv, kd = v[keep], uv[keep], kd[keep]
        P.append(g['p'][v]); N.append(nor[v]); U.append(uv); T.append(inv + o); K.append(kd); C.append(g['tint'][v]); W.append({b: w[v] for b, w in g['W'].items()}); o += len(v); out[k] = (o - len(v), o)
    names = sorted({b for w in W for b in w}); WW = np.zeros((o, len(names))); 
    for (a, b), w in zip(out.values(), W):
        for k, x in w.items(): WW[a:b, names.index(k)] = x
    cloth = dict(pos=np.concatenate(P), nor=np.concatenate(N), uv=np.concatenate(U), tri=np.concatenate(T), kind=np.concatenate(K), tint=np.concatenate(C), W=WW, names=names, where=out)
    L = pickle.load(open(OUT + 'low.pkl', 'rb')); H = pickle.load(open(OUT + 'hair.pkl', 'rb')); n = len(h['rest']); bw = sorted(h['w']); WB = np.stack([np.bincount(np.fromiter(h['w'][k].keys(), int), np.fromiter(h['w'][k].values(), float), n) for k in bw], 1); skin = dict(L, W=WB[L['src']], names=bw)
    e = {}
    for S, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')): i = h['group'][g]; c = mid(h, g); q = h['v'][i]; e[S] = (c, float(np.percentile(np.linalg.norm(q - (q.max(0) + q.min(0)) / 2, axis=1), 60)))
    pickle.dump(dict(cloth=cloth, skin=skin, hair=H, eye=e), open(OUT + 'whole.pkl', 'wb')); print('cloth', len(cloth['tri']), 'skin', len(skin['tri']), 'hair', len(H['tri']), 'eyes', {k: (c.round(4), round(q, 4)) for k, (c, q) in e.items()}, {k: (a, b) for k, (a, b) in out.items()})
BONES = dict(hips='pelvis', spine='spine_01', chest='spine_03', neck='neck_01', head='head'); UP = dict(hips=None, spine='hips', chest='spine', neck='chest', head='neck'); FING = dict(thumb='thumb', index='index', middle='middle', ring='ring', little='pinky')
for S, s in (('L', '_l'), ('R', '_r')):
    for a, b, u in (('collar', 'clavicle', 'chest'), ('arm', 'upperarm', 'collar'), ('fore', 'lowerarm', 'arm'), ('hand', 'hand', 'fore')): BONES[a + S] = b + s; UP[a + S] = u if u == 'chest' else u + S
    for a, b in FING.items(): BONES[a + S], BONES[a + S + '2'] = f'{b}_01{s}', f'{b}_02{s}'; UP[a + S], UP[a + S + '2'] = 'hand' + S, a + S
    BONES['eye' + S] = 'eye' + S; UP['eye' + S] = 'head'
ORDER = list(BONES)
def bone_of(b): # whose weights go where
    inv = {v: k for k, v in BONES.items()}
    if b in inv: return inv[b]
    if b == 'spine_02': return 'spine'
    if b[-5:-2] == '_03': return bone_of(b.replace('_03', '_02'))
    return 'hips' # legs, feet, root
def tops(W, names): # four bones a point
    M = np.zeros((len(W), len(ORDER)))
    for j, b in enumerate(names): M[:, ORDER.index(bone_of(b))] += W[:, j]
    i = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, i, 1); w[w.sum(1) < 1e-6] = (1, 0, 0, 0); return i, w / w.sum(1, keepdims=True)
def ball(c, R, eye, sz, n=22, m=9): # the front of an eye, its picture laid on from the front
    x, y, s = eye; g = np.linspace(0, 2 * np.pi, n, endpoint=False); th = np.linspace(0, 1.75, m)[1:]; v = [np.array([0, 0, 1.])] + [np.array([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)]) for t in th for a in g]; v = np.array(v); f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [t for j in range(m - 2) for i in range(n) for t in ((1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n), (1 + j * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n))]; q = v[:, :2] / np.maximum(1, np.hypot(*v[:, :2].T) / .985)[:, None] * .985; far = v[:, 2] < 0; q[far] = unit(q[far]) * .985
    return c + v * R, v, np.stack([(x + s / 2 + q[:, 0] * s / 2) / sz, 1 - (y + s / 2 - q[:, 1] * s / 2) / sz], 1), np.array(f)
def ring(R=.0099, wide=.0050, thick=.0012, n=40): # a plain band, worn round; its hole along z
    prof = [(R + .0002, -wide / 2), (R + thick * .8, -wide / 2 + .0004), (R + thick, 0), (R + thick * .8, wide / 2 - .0004), (R + .0002, wide / 2), (R, 0)]; g = np.arange(n) / n * 2 * np.pi; v = np.array([(np.cos(a) * r_, np.sin(a) * r_, z) for a in g for r_, z in prof]); k = len(prof); f = [t for i in range(n) for j in range(k) for t in ((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k), (i * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k))]; f = np.array(f); nn = normals(v, np.c_[f, f[:, 2]]); out = (nn * np.c_[v[:, :2] - unit(v[:, :2]) * (R + thick / 2), v[:, 2]]).sum(); return v, nn if out > 0 else -nn, f if out > 0 else f[:, ::-1]
def glb():
    w = pickle.load(open(OUT + 'whole.pkl', 'rb')); ao = np.load(OUT + 'ao.npz'); h = sit(man()); B = h['bone']; RH = h['G']['head'][0]; C, S, H = w['cloth'], w['skin'], w['hair']; heads = {}
    for k, b in BONES.items(): heads[k] = G3(w['eye'][k[-1]][0]) if k.startswith('eye') else G3(B[b][0])
    bones = [(k, ORDER.index(UP[k]) if UP[k] else -1, heads[k]) for k in ORDER]; prims = []; flip = lambda t: np.asarray(t)
    up = lambda uv: np.stack([uv[:, 0], 1 - uv[:, 1]], 1) # the writer turns v over, but the pictures are loaded for v up
    m = np.load(OUT + 'skin.npz'); moves = {k: G3(m['m_' + k][S['src']] @ RH.T) * (S['part'] == 0)[:, None] for k in ('blink', 'fear', 'talk', 'wide')}; j, x = tops(S['W'], S['names']); a = ao['skin']; thin = np.ones(len(a)); prims.append(dict(name='skin', pos=G3(S['pos']), nor=G3(S['nor']), uv=up(S['uv']), col=np.repeat(np.where(S['bag'] > 0, .15, a)[:, None], 3, 1), tri=flip(S['tri']), joints=j, weights=x, mat=0, targets=moves))
    e = [ball(G3(c), q, S['eye'], S['sz']) for c, q in (w['eye'][k] for k in 'LR')]; n = len(e[0][0]); jj = np.zeros((2 * n, 4), int); jj[:n, 0], jj[n:, 0] = ORDER.index('eyeL'), ORDER.index('eyeR'); one = np.tile([1., 0, 0, 0], (2 * n, 1)); prims.append(dict(name='eyes', pos=np.concatenate([q[0] for q in e]), nor=np.concatenate([q[1] for q in e]), uv=up(np.concatenate([q[2] for q in e])), col=np.ones((2 * n, 3)), tri=np.concatenate([e[0][3], e[1][3] + n]), joints=jj, weights=one, mat=1))
    crook = np.max([st(.10, .05, np.linalg.norm(C['pos'] - B[f'lowerarm_{s}'][0], axis=1)) for s in 'lr'], 0); light = np.maximum(ao['cloth'], .80 * crook) # these folds open when his shoulders go up: no black in them
    j, x = tops(C['W'], C['names']); prims.append(dict(name='cloth', pos=G3(C['pos']), nor=G3(C['nor']), uv=up(C['uv'] / 2 + .5), col=C['tint'] * (.30 + .70 * light[:, None]), tri=flip(C['tri']), joints=j, weights=x, mat=2)); lim = (C['uv'].min(0), C['uv'].max(0)); print('uv in metres', lim); assert max(abs(lim[0]).max(), lim[1].max()) <= 1; np.round(C['kind'] * 36).astype('u1').tofile(OUT + 'kind.u8')
    n = len(H['pos']); jj = np.zeros((n, 4), int); jj[:, 0] = ORDER.index('head'); on = (S['part'] == 0) & (S['bag'] == 0); _, i = cKDTree(S['pos'][on]).query(m['hP'][H['root']], k=3); fm = {k: moves[k][on][i].mean(1) * H['brow'][:, None] for k in ('fear', 'talk')}; ha = a[on][i].mean(1); prims.append(dict(name='hair', pos=G3(H['pos']), nor=G3(H['nor']), uv=up(H['uv']), col=np.repeat((.35 + .65 * ha + (1 - .35 - .65 * ha) * np.clip(H['uv'][:, 1], 0, 1))[:, None] * np.where(H['uv'][:, :1] > .8, .62, 1), 3, 1), tri=flip(H['tri']), joints=jj, weights=np.tile([1., 0, 0, 0], (n, 1)), mat=3, targets=fm))
    v, nn, f = ring(); a, b = heads['ringL'], heads['ringL2']; d = unit(b - a); t_ = unit(np.cross([0, 1, 0], d)); u_ = np.cross(d, t_); at = a + (b - a) * .70; Rm = np.stack([t_, u_, d], 1); hang = np.array([0, -.0016, 0]); prims.append(dict(name='ring', pos=v @ Rm.T + at + hang, nor=nn @ Rm.T, uv=np.zeros((len(v), 2)), col=np.ones((len(v), 3)), tri=f, joints=np.tile([ORDER.index('ringL'), 0, 0, 0], (len(v), 1)), weights=np.tile([1., 0, 0, 0], (len(v), 1)), mat=4))
    k = pickle.load(open(OUT + 'dress.pkl', 'rb'))['parts']; print('ring', (at + hang).round(4), 'eyes', heads['eyeL'].round(4)); write(OUT + 'don.glb', bones, prims, {}, [dict(name=n, pbrMetallicRoughness=dict(metallicFactor=0)) for n in ('skin', 'eyes', 'cloth', 'hair', 'ring')], dict(ring=(at + hang).tolist(), axis=d.tolist(), hole=(k['knit']['hole_uv'] / 2 + .5).tolist(), tips={g + s.upper(): (lambda q: [q[0], q[2], -q[1]])(B[f'{f}_03_{s}'][1].tolist()) for g, f in FING.items() for s in 'lr'})); print('triangles', {p['name']: len(p['tri']) for p in prims}, sum(len(p['tri']) for p in prims))
if __name__ == '__main__': glb() if 'glb' in sys.argv else gather()
