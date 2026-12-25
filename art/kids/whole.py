"""One child in one file: python whole.py boy|girl -> out/<who>-whole.pkl, what ao.py lights; python whole.py boy|girl glb -> out/<who>.glb. Every part is a dict in the axes of Blender: name, pos, nor, uv, tri, W (bone -> weight a point), col (shade), and moves (name -> how far) if its face does something. pack.mjs puts both children into j-kids.glb."""
import pickle
from child import *
from gltf import write
who = sys.argv[1]; h, M = moves(who); B = h['bone']; G3 = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); have = lambda f: pickle.load(open(OUT + f, 'rb')) if os.path.exists(OUT + f) else None
FING = dict(thumb='thumb', index='index', middle='middle', ring='ring', little='pinky')
BONES = dict(hips=('pelvis', None), spine=('spine_01', 'hips'), chest=('spine_03', 'spine'), neck=('neck_01', 'chest'), head=('head', 'neck'), eyeL=('eyeL', 'head'), eyeR=('eyeR', 'head'))
for S, s in (('L', '_l'), ('R', '_r')):
    BONES |= {'collar' + S: ('clavicle' + s, 'chest'), 'arm' + S: ('upperarm' + s, 'collar' + S), 'fore' + S: ('lowerarm' + s, 'arm' + S), 'roll' + S: ('roll' + s, 'fore' + S), 'hand' + S: ('hand' + s, 'fore' + S), 'leg' + S: ('thigh' + s, 'hips'), 'shin' + S: ('calf' + s, 'leg' + S), 'foot' + S: ('foot' + s, 'shin' + S), 'toes' + S: ('ball' + s, 'foot' + S)}
    for f, b in FING.items(): BONES |= {f + S: (f'{b}_01{s}', 'hand' + S), f + S + '2': (f'{b}_02{s}', f + S), f + S + '3': (f'{b}_03{s}', f + S + '2')}
E_ = eyes(h); heads = {k: E_[k[-1]][0] if k.startswith('eye') else (np.array(B['lowerarm_' + k[-1].lower()][0]) + B['hand_' + k[-1].lower()][0]) / 2 if k.startswith('roll') else np.array(B[b][0]) for k, (b, _) in BONES.items()}
HUNG = have(who + '-hung.pkl') or dict(bones={}, extras={}); own = (have(who + '-bones.pkl') or {}) | HUNG['bones'] # what cloth and hair bring along: name -> (where, parent)
for k, (p, up) in own.items(): BONES[k] = (k, up); heads[k] = np.array(p)
ORDER = list(BONES); INV = {b: k for k, (b, _) in BONES.items()} | {'spine_02': 'spine', 'Root': 'hips'}
def tops(W, n, pos): # four bones a point. Half of the turn of a hand happens in the lower half of his forearm
    M_ = np.zeros((n, len(ORDER)))
    for b, w in W.items(): M_[:, ORDER.index(INV.get(b, b))] += w
    for S in 'LR': a, b = heads['fore' + S], heads['hand' + S]; t = (pos - a) @ (b - a) / ((b - a) @ (b - a)); i, j = ORDER.index('fore' + S), ORDER.index('roll' + S); k = st(.15, .85, t); M_[:, j] += M_[:, i] * k; M_[:, i] *= 1 - k
    i = np.argsort(-M_, 1)[:, :4]; w = np.take_along_axis(M_, i, 1); w = np.where(w < .02, 0, w); assert (w.sum(1) > .2).all(), 'a point without a bone'; return i, w / w.sum(1, keepdims=True)
def ball(c, R, px, sz, iris=.0062, n=22, m=8):
    """The front of an eye, its picture laid on from the front. In the picture the iris fills .485 of the ball, in his head less: the ball of the base is large"""
    x, y, s = px; g = np.arange(n) / n * 2 * np.pi; th = np.linspace(0, 1.80, m)[1:]; v = np.array([(0, -1., 0)] + [(np.sin(t) * np.cos(a), -np.cos(t), np.sin(t) * np.sin(a)) for t in th for a in g]); f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [t for j in range(m - 2) for i in range(n) for t in ((1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n), (1 + j * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n))]; q = v[:, [0, 2]]; r = np.hypot(*q.T); r = np.where(v[:, 1] > 0, 1, r); k = np.interp(r, [0, iris / R, 1], [0, .485, .985]) / np.maximum(np.hypot(*q.T), 1e-9); q = q * k[:, None]
    return c + v * R, v, np.stack([(x + s / 2 + q[:, 0] * s / 2) / sz, 1 - (y + s / 2 - q[:, 1] * s / 2) / sz], 1), np.array(f)
def gather():
    D = have(who + '-skin.pkl'); W = weights(h); parts = []
    for name, C in D['ship'].items():
        on = C['src'] >= 0; w = {b: np.where(on, a[C['src']], 0) for b, a in W.items() if a[C['src']].max() > 0}; w['head'] = np.where(on, w.get('head', 0 * on), 1.); p = dict(name=name, pos=C['pos'], nor=C['nor'], uv=C['uv'], tri=C['tri'], W=w, tag=C['tag'], src=C['src'])
        if name == 'head':
            mv = {}
            for k, d in M.items(): q = np.where(on[:, None], d[C['src']], 0); R, a, b = jaw(h, d); low = C['tag'] == 9; q[low] = (C['pos'][low] - a) @ R.T + b - C['pos'][low]; mv[k] = q
            p['moves'] = mv
        parts.append(p)
    e = [ball(*D['E'][S], D['eye']['px'], D['eye']['sz']) for S in 'LR']; n = len(e[0][0]); parts.append(dict(name='eyes', pos=np.concatenate([q[0] for q in e]), nor=np.concatenate([q[1] for q in e]), uv=np.concatenate([q[2] for q in e]), tri=np.concatenate([e[0][3], e[1][3] + n]), W={'eyeL': np.r_[np.ones(n), np.zeros(n)], 'eyeR': np.r_[np.zeros(n), np.ones(n)]}))
    for f in ('cloth', 'hair', 'mask'): parts += have(f'{who}-{f}.pkl') or []
    from scipy.spatial import cKDTree; hr = [p for p in parts if p['name'] in ('hair', 'mask')]
    if hr: p = parts[0]; d, _ = cKDTree(np.concatenate([q['pos'][q.get('heavy', slice(None))] for q in hr])).query(p['pos']); p['under'] = .42 + .58 * st(.003, .017, d) # what hangs over a forehead keeps the light off it
    pickle.dump(parts, open(OUT + who + '-whole.pkl', 'wb')); print(who, {p['name']: (len(p['pos']), len(p['tri'])) for p in parts}, sum(len(p['tri']) for p in parts), 'triangles')
def level(a, p): # a corner that lies just inside something else came out black by itself: none is further than .2 from the middle one of its neighbours
    one = np.unique(np.round(p['pos'] * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); near = [set() for _ in range(one.max() + 1)]; b = np.zeros(len(near)); np.maximum.at(b, one, a)
    for i, j, k in one[p['tri']]: near[i] |= {j, k}; near[j] |= {i, k}; near[k] |= {i, j}
    m = np.array([np.median(b[list(q - {i}) or [i]]) for i, q in enumerate(near)]); return np.clip(a, m[one] - .2, m[one] + .2)
def glb():
    parts = have(who + '-whole.pkl'); ao = np.load(OUT + who + '-ao.npz') if os.path.exists(OUT + who + '-ao.npz') else {}; pre = who[0] + '_'; prims = []; up = np.array([0, 0, SOLE[who]])
    for p in parts:
        n = len(p['pos']); j, w = tops(p['W'], n, p['pos']); a = level(ao[p['name']], p) if p['name'] in ao and len(ao[p['name']]) == n else np.ones(n); col = np.repeat(a[:, None], 3, 1)
        if p['name'] == 'limbs': col[:, 1:] = 0 # no light comes through an arm
        if p['name'] == 'head': # between two locks one sees the ground of the hair and no hole. Nothing in his mouth gets darker because it is closed now. Red is shade, green is how thin he is there: the light shines through his ears
            t, y = p['tag'], p['pos'][:, 1]; f = p['pos'][t >= 8][:, 1].min(); back = st(.026, .002, y - f); inside = np.where(t == 7, 0, np.where(t >= 8, .22 + .70 * back, .12 + .5 * back)); col[:, 0] = np.where((t == 2) | (t >= 7), inside, np.maximum((.24 + .76 * a) * p.get('under', 1), .60 * st(1, 8, scalp(who, p['pos'], E_['L'][0][2])))); col[:, 1] = np.where(p['src'] >= 0, ears(h)[p['src']], 0); col[:, 2] = (t == 2) | (t >= 7)
        elif 'col' in p: col = p['col'] * (.25 + .75 * a[:, None])
        if 'way' in p: d = G3(p['way']); d = d / np.maximum(abs(d).sum(1, keepdims=True), 1e-9); col[:, 1:] = np.where(d[:, 2:] < 0, (1 - abs(d[:, 1::-1])) * np.where(d[:, :2] < 0, -1, 1), d[:, :2]) * .5 + .5 # which way a hair lies, folded into green and blue
        prims.append(dict(name=pre + p['name'].replace('head', 'face'), pos=G3(p['pos'] + up), nor=G3(p['nor']), uv=np.stack([p['uv'][:, 0], 1 - p['uv'][:, 1]], 1), col=col, tri=p['tri'], joints=j, weights=w, mat=0, targets={k: G3(d) for k, d in p.get('moves', {}).items()}))
    tips = {f + S: G3(np.array(B[f'{b}_03_{S.lower()}'][1]) + up).tolist() for f, b in FING.items() for S in 'LR'}
    write(OUT + who + '.glb', [(pre + k, ORDER.index(BONES[k][1]) if BONES[k][1] else -1, G3(heads[k] + up)) for k in ORDER], prims, {}, [dict(name='plain')], dict(tips=tips, **(have(who + '-extras.pkl') or {}), **HUNG['extras'])); print(who, 'bones', len(ORDER), 'triangles', {p['name']: len(p['tri']) for p in prims}, sum(len(p['tri']) for p in prims))
glb() if 'glb' in sys.argv else gather()
