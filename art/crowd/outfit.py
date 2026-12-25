"""Puts one person together: skin, clothes, and all he has on him. outfit(id) -> (h, poses {name: bones}, [Part])"""
from things import *
from scipy.sparse import coo_matrix
def smooth_graph(n, F):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A_ = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A_.data[:] = 1; d = np.asarray(A_.sum(1)).ravel(); return A_.multiply(1 / np.maximum(d, 1)[:, None]).tocsr()
def cloth_weights(h, l, X_):
    """What the body pulls along, and what only hangs"""
    n = l['name']; x = l['base']; tri, w, d = fast.near(h['v'], fast.tris(h['F']), x, .6); W = to_few(h, np.einsum('ij,ijk->ik', w, h['M'][fast.tris(h['F'])[tri]])); G = smooth_graph(len(x), l['f']); top_ = h['J']['spine_02'][1] + .03; hang = lambda a: np.stack([np.maximum(0, np.cos(a - q)) ** 2 for q in (0, np.pi / 2, np.pi, -np.pi / 2)], 1)
    leg = [BI[b + s] for b in ('thigh_', 'calf_', 'foot_') for s in 'lr']
    if n in ('skirt', 'apron'):
        t = np.clip((top_ - x[:, 1]) / (top_ - .05), 0, 1) ** 1.15 * .95; W[:] = 0; W[:, 0] = 1 - t; W[:, [BI[b] for b in ('hem_f', 'hem_l', 'hem_b', 'hem_r')]] = hang(np.arctan2(x[:, 0], x[:, 2] - .02)) * t[:, None]
    elif n != 'trousers': W[:, 0] += W[:, leg].sum(1); W[:, leg] = 0
    if n == 'trousers' and h['id'] == 'jaguar': c = np.clip((.060 - np.abs(x[:, 0])) / .045, 0, 1) * np.clip((x[:, 1] - .60) / .06, 0, 1) * np.clip((.90 - x[:, 1]) / .10, 0, 1); W *= 1 - c[:, None]; W[:, BI['hem_b']] += c # he runs: the low seat of his trousers is drawn up between his legs, or it would stand there like a board
    if n in ('shawl', 'poncho'): # the ends swing by themselves
        y = np.mean([v for v in X_.values()], 0) if len(X_) > 1 else next(iter(X_.values())); low = np.clip((h['J']['spine_03'][1] - .02 - y[:, 1]) / .30, 0, 1); arm = W[:, [BI[b + s] for b in ('uarm_', 'larm_', 'hand_') for s in 'lr']].sum(1); W[:, BI['larm_l']] += W[:, BI['hand_l']]; W[:, BI['larm_r']] += W[:, BI['hand_r']]; W[:, [BI['hand_l'], BI['hand_r']]] = 0; W *= (1 - low)[:, None]; front = low * np.clip(.5 + (y[:, 2] - h['J']['spine_03'][2]) / .12, 0, 1) * (n == 'poncho'); W[:, BI['tail']] += low - front; W[:, BI['hem_f']] += front # what hangs before his knees goes another way than what flies behind him
    for _ in range(10): W = .4 * W + .6 * (G @ W)
    return W / W.sum(1, keepdims=True)
def ease_(x, F, k=2, lam=.5, mu=-.52):
    """Takes the grain out of the cloth, not the folds"""
    G = smooth_graph(len(x), F)
    for _ in range(k): x = x + lam * (G @ x - x); x = x + mu * (G @ x - x)
    return x
SKIN = {k: tuple(np.array(v) / .28) for k, v in dict(mother=(.200, .112, .070), lantern=(.135, .070, .042), he=(.180, .098, .060), she=(.215, .122, .078), guitar=(.150, .080, .048), basket=(.160, .088, .056), jaguar=(.140, .074, .044), cane=(.170, .100, .068), crouch=(.195, .110, .068), cup=(.215, .124, .082), seller=(.125, .066, .040), candle=(.150, .086, .056), hat=(.165, .090, .054)).items()} # how much light it gives back, over the picture's own .28
INK, GREY, WHITE = (.10, .085, .08), (.34, .32, .30), (.62, .60, .56)
back_ = lambda a, b, c: lambda p: min(p[1] * a - p[2] * b + c, p[1] + 1.15 - p[2] * .3) # hair grows behind and above this
def outfit(id):
    h = someone(id); hull(h, 1.); J = h['J']; D = {p: pickle.load(open(f'{fast.OUT}{id}.{p}.pkl', 'rb')) for p in A[id]}; T = {p: D[p]['pose'][p]['T'] for p in D}; first = next(iter(D.values())); ps, L_ = [], {}
    # his skin
    f = fast.tris(h['F']); fu = fast.tris(h['FU']); k, inv = np.unique(np.stack([f.ravel(), fu.ravel()], 1), axis=0, return_inverse=True); W = to_few(h); ps.append(Part('skin', inv.reshape(-1, 3), h['uv'][k[:, 1]], {p: skin(h, T[p])[k[:, 0]] for p in T}, W[k[:, 0]], 'skin', 'skin', 0, SKIN[id])); ps[0].raw = dict(ps[0].X); ps[0].tall = h['v'][k[:, 0], 1]
    for i, l in enumerate(first['layers']):
        X_ = {p: ease_(D[p]['pose'][p]['X'][i], l['f']) for p in D}; W = cloth_weights(h, l, X_); b = l['back']; q = Part(l['name'], l['F'], l['uv'], {p: X_[p][b] for p in X_}, W[b], 'wool' if (id, l['name']) in WOOL else 'cloth', f'{id}.{l["name"]}', DENS.get((id, l['name']), 1.)); q.raw = {p: D[p]['pose'][p]['X'][i][b] for p in D}; q.isle = l['isle']; q.pieces = l['pieces']; q.side = l['side']; q.start = l['start']; ps.append(q); L_[l['name']] = q
    add = lambda name, g, on, **o: ps.append(Part(name, g[1], g[2], g[0], on, **o)) # g: ({pose: points}, triangles, uv)
    rig = lambda name, g, on, at, **o: add(name, ({p: put(g, *at(p))[0] for p in T}, g[1], g[2]), on, **o) # the same thing, somewhere else in every pose
    trunk = lambda p, *n, arms=.35: np.concatenate([L_[k].X[p][L_[k].W[:, 5:11].sum(1) < arms] for k in n]); hd = lambda g: (lambda p: T[p]['head'])
    def shoes(kind, **o):
        for s in 'lr': g = (shoe(h, s, **o) if kind == 'shoe' else sandal(h, s)); X_, W = shod(h, g, s, T); add('shoe_' + s, (X_, g[1], g[2] + ([0, 0] if s == 'l' else [.26, 0])), W, kind='leather', paint='shoes' if kind == 'shoe' else 'sandals', dens=1.4, tint=np.array(LEATHER.get(id, (.62, .47, .36))) * (.2 if kind == 'shoe' else 1))
    def hatted(g, up=.0, tilt=-6, ahead=.0, where=None, **o):
        H = h['v'][np.array(h['group']['body'])]; t0 = V(0, H[:, 1].max() - .062 + up, J['head'][2] + .012 + ahead); at = lambda p: (T[p]['head'][0] @ eul(tilt), T[p]['head'][0] @ t0 + T[p]['head'][1]) if not where or p not in where else where[p]; rig('hat', g, 'hat', at, kind='straw', paint=f'{id}.hat', dens=o.pop('dens', 1.)); return at
    def hair(line, thick=.012, tint=INK, **o): g = scalp(h, line, thick, seed=len(id), **o); W = np.zeros((len(g[0]), len(BONES))); W[:, BI['head']] = 1; ps.append(Part('hair', g[1], g[2], {p: g[0] @ T[p]['head'][0].T + T[p]['head'][1] for p in T}, W, 'hair', 'hair', 2.1, tint))
    def knot(name, at, r, tint=INK, on='head', squash=(1, .85, .8)): a = np.linspace(-np.pi / 2, np.pi / 2, 8); g = lathe([(np.cos(q) * r, np.sin(q) * r) for q in a], 12); g = (g[0] * squash, g[1], g[2] * [.4, .4] + [.0, .0]); add(name, ({p: (g[0] + at) @ T[p]['head'][0].T + T[p]['head'][1] for p in T}, g[1], g[2]), on, kind='hair', paint='hair', dens=2.1, tint=tint)
    def surface(p, x, y, front=1, names=None): # the outermost cloth there
        q = np.concatenate([L_[k].X[p] for k in (names or L_)] + [ps[0].X[p]]); m = (abs(q[:, 0] - x) < .022) & (abs(q[:, 1] - y) < .022); z = q[m, 2]; return (z.max() if front > 0 else z.min()) if len(z) else .1 * front
    def on_cloth(k, piece, u, v, p, up=.004):
        """That place of the cut, on the finished thing: where, and which way it looks"""
        q = L_[k]; i = q.start[piece]; F_ = q.F[q.isle == q.pieces.index(piece)]; a = q.uv[F_]; e0, e1 = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; dd = e0[:, 0] * e1[:, 1] - e0[:, 1] * e1[:, 0]; r = V(u, v) - a[:, 0]; s, t = (r[:, 0] * e1[:, 1] - r[:, 1] * e1[:, 0]) / dd, (e0[:, 0] * r[:, 1] - e0[:, 1] * r[:, 0]) / dd; j = np.minimum(np.minimum(s, t), 1 - s - t).argmax(); w = np.clip(V(1 - s[j] - t[j], s[j], t[j]), 0, 1); w /= w.sum(); P = q.X[p][F_[j]]; n = unit(np.cross(P[1] - P[0], P[2] - P[0])); return w @ P + n * up, n, w @ q.W[F_[j]]
    def buttons(k, piece, places, r=.0075, paint='brass'):
        for j, (u, v) in enumerate(places): g = lathe([(r, 0), (0, r * .5)], 8, True); g = g[0], g[1][:8], g[2]; at = {p: on_cloth(k, piece, u, v, p, .002) for p in T}; X_ = {p: put(g, basis(y=at[p][1], z=(0, 1, 0)), at[p][0])[0] for p in T}; ps.append(Part(f'button{j}', g[1], g[2] + [.02, .02], X_, np.tile(at[next(iter(T))][2], (len(g[0]), 1)), 'metal' if paint == 'brass' else 'leather', paint, 1.))
    def sash(name, at, n, wide, on='pelvis', src=('trousers', 'shirt'), kind='cloth', **o): g = {p: belt(trunk(p, *src), T[p][on][0] @ V(*at) + T[p][on][1], T[p][on][0] @ V(*n), wide, **o) for p in T}; a = next(iter(g.values())); add(name, ({p: g[p][0] for p in g}, a[1], a[2]), {'pelvis': 'pelvis', 'spine_02': 'spine', 'spine_03': 'chest'}[on], kind=kind, paint=f'{id}.{name}')
    def end(name, p0, dirs, wide, long, on='pelvis', kind='cloth', paint=None, seg=8, sway=.02, bone=None): # a loose end of ribbon or sash. p0(pose), hanging
        X_ = {}
        for p in T: a = p0(p); s = np.linspace(0, 1, seg + 1); d = V(*dirs[p] if isinstance(dirs, dict) else dirs); c = a + d * (s * .06)[:, None] - Y * (s * long)[:, None] + V(1, 0, .6) * (np.sin(s * 5) * sway * s)[:, None]; x = unit(np.cross(Y, d)); w = np.linspace(-1, 1, 4); X_[p] = np.array([[c[i] + x * (w[j] * wide / 2 * (.55 + .45 * min(1, s[i] * 3))) + d * (np.cos(j * 2.6 + s[i] * 3) * .006) for j in range(4)] for i in range(seg + 1)][::-1])
        a = grid(next(iter(X_.values())), np.array([[(w[j] * wide / 2, -(1 - s[i]) * long) for j in range(4)] for i in range(seg + 1)])); add(name, ({p: X_[p].reshape(-1, 3) for p in X_}, a[1], a[2]), bone or on, kind=kind, paint=paint or f'{id}.{name}')
    def bow(name, at, dirs, bone, L=.026, w=.016, tail=.05): # two loops, two ends and the knot
        X_, g = {}, None
        for p in T:
            c, d = at(p), unit(V(*(dirs[p] if isinstance(dirs, dict) else dirs))); y = unit(Y - d * (Y @ d)); x = np.cross(y, d); gs = []
            for k in (1, -1): t = np.linspace(0, np.pi, 7); gs.append(grid(np.array([[c + d * (.005 + .007 * np.cos(a) * np.sin(a) * 2) + x * k * L * np.sin(a) - y * .10 * L * np.sin(a) + y * s * w / 2 * (.35 + .65 * np.sin(a)) for s in (-1, 1)] for a in t]), np.array([[(s * w / 2, a / np.pi * 2 * L) for s in (-1, 1)] for a in t]))); u = np.linspace(0, 1, 5); tail and gs.append(grid(np.array([[c + d * (.004 + .004 * np.sin(a * 5 + k)) + (x * k * .34 - y) * tail * (1 + .15 * k) * a + x * s * w / 2 * (.35 + .65 * a) for s in (-1, 1)] for a in u]), np.array([[(s * w / 2 + .03, -a * tail) for s in (-1, 1)] for a in u])))
            q = lathe([(np.cos(a) * w * .36, np.sin(a) * w * .42) for a in np.linspace(-np.pi / 2, np.pi / 2, 4)], 6); gs.append((q[0] @ np.stack([x, y, d]) + c + d * .006, q[1], q[2] * .1 + [.06, 0])); n = np.cumsum([0] + [len(a[0]) for a in gs]); X_[p] = np.concatenate([a[0] for a in gs]); g = np.concatenate([a[1] + i for a, i in zip(gs, n)]), np.concatenate([a[2] for a in gs])
        add(name, (X_, *g), bone, kind='cloth', paint=f'{id}.bow')
    hang_ = lambda p, s='r': grip(h, T[p], s)
    DRESS[id](locals()); lay = [q for q in ps if q.name in L_]
    for q in lay: # a shawl may lie either way up
        p = next(iter(T)); x = q.X[p]; f = q.F; c = x[f].mean(1); tri, w, d = fast.near(ps[0].X[p], ps[0].F, c, .3); m = tri >= 0; g = c[m] - np.einsum('ij,ijk->ik', w[m], ps[0].X[p][ps[0].F[tri[m]]]); n = np.cross(x[f[m, 1]] - x[f[m, 0]], x[f[m, 2]] - x[f[m, 0]]); q.out = 1; q.F = f if (g * n).sum(1).sum() > 0 else f[:, ::-1]
    for i, q in reversed([*enumerate([ps[0], *lay])]): # what is worn under something stays under it, deeper than the thinning can lift it; the coat first, or it would press the shirt into the skin
        for u in lay[i:]: tuck(q, u, T)
    for q in ps:
        if q.name == 'belt': [tuck(q, u, T) for u in lay if u.name in ('jacket', 'vest')]
        if q.name == 'ribbon': [tuck(q, u, T, .045) for u in lay if u.name == 'shawl']
        if q.name == 'hair': [tuck(q, u, T, .03) for u in ps if u.name in ('hat', 'shawl') and id != 'hat']
    return h, T, ps
def tuck(q, over, T, deep=.022, gap=.007):
    for p in T:
        s = getattr(over, 'out', 1); N = np.zeros_like(over.X[p]); f = np.cross(over.X[p][over.F[:, 1]] - over.X[p][over.F[:, 0]], over.X[p][over.F[:, 2]] - over.X[p][over.F[:, 0]]) * s; [np.add.at(N, over.F[:, i], f) for i in range(3)]; tri, w, d = fast.near(over.X[p], over.F, q.X[p], deep); i = over.F[tri]; c = np.einsum('ij,ijk->ik', w, over.X[p][i]); n = unit(np.einsum('ij,ijk->ik', w, N[i])); g = q.X[p] - c; h_ = (g * n).sum(1); m = (tri >= 0) & (h_ > -gap) & (np.linalg.norm(g - n * h_[:, None], axis=1) < .3 * np.abs(h_) + .0015) & ~(hands(q.W) & (q.kind == 'skin'))
        if q.kind == 'skin': a = q.X[p][q.F]; f = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); k = np.zeros_like(q.X[p]); [np.add.at(k, q.F[:, i], f) for i in range(3)]; m &= (k * n).sum(1) > 0 # where a lapel folds over, its inside looks out: that would push him out of his shirt
        if q.kind == 'skin' and hasattr(over, 'raw'): r, _, d = fast.near(over.raw[p], over.F, q.raw[p], .03); loose = over.name in ('shawl', 'poncho'); m &= (r < 0) | (d * s < (.001 if loose else .006)) | ~(loose | (q.W[:, [BI['larm_l'], BI['larm_r']]].sum(1) > .3)) # only what it covered when it had fallen: a bare arm on a shawl stays an arm
        q.X[p] = np.where(m[:, None], q.X[p] - n * (h_ + gap)[:, None], q.X[p])
LEATHER = dict(she=(.55, .20, .16), mother=(.36, .29, .25), cup=(.30, .25, .23), cane=(.40, .36, .33), candle=(.28, .26, .26), hat=(.62, .42, .27), guitar=(.45, .33, .25), crouch=(.33, .29, .27), basket=(.42, .33, .28), jaguar=(.60, .46, .34), seller=(.50, .40, .32))
WOOL = {('he', 'vest'), ('he', 'trousers'), ('guitar', 'jacket'), ('guitar', 'trousers'), ('cup', 'jacket'), ('cup', 'vest'), ('cup', 'trousers'), ('cane', 'jacket'), ('cane', 'trousers'), ('jaguar', 'poncho'), ('crouch', 'jacket'), ('seller', 'vest'), ('hat', 'vest'), ('hat', 'trousers'), ('basket', 'shawl'), ('candle', 'shawl')}
DENS = {('mother', 'shawl'): 1.7, ('mother', 'blouse'): 1.7, ('mother', 'apron'): 1.1, ('mother', 'skirt'): .55} # what the child has before her eyes, and what she never sees from near
DRESS = {}
class N_:
    def __init__(o, d): o.__dict__.update(d)
def dresses(id):
    def f(g): DRESS[id] = lambda d: g(N_(d), d['h'], d['T']); return g
    return f
wy = lambda h, up=.02: h['J']['spine_02'][1] + .01 + up # where the waist is on the base
def lantern_at(o, h, T, on='prop', fwd=(0, 0, 0)):
    tin, glass = lantern(); at = lambda p: (basis(y=(0, 1, 0), x=grip(h, T[p], 'r')[3] * [1, 0, 1]), grip(h, T[p], 'r')[0] + V(0, .012, 0) + V(*fwd)); o.rig('tin', tin, on, at, kind='metal', paint='tin', dens=1.4); o.rig('glass', glass, on, at, kind='glow', paint='glass', dens=.8)
@dresses('mother')
def _(o, h, T):
    o.hair(back_(1., .72, .30), .016); o.shoes('shoe'); o.sash('ribbon', (0, wy(h, .03), 0), (0, 1, 0), .035, src=('skirt', 'apron', 'blouse'), lift=.003, K=40)
    for k in (1, -1):
        p = 'photo'; J = h['J']; R, t = T[p]['head']; at = lambda *v: R @ (J['head'] + V(*v)) + t; ys = np.linspace(1.275, 1.175, 6); xs = np.linspace(k * .085, k * .093, 6); Q = np.concatenate([[at(k * .058, .014, -.054), at(k * .072, -.030, -.050), at(k * .083, -.068, -.026), at(k * .086, -.100, .024)], np.stack([xs, ys, [o.surface(p, x, y, 1, ['blouse', 'apron', 'shawl']) + .014 for x, y in zip(xs, ys)]], 1)]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; Q = np.stack([np.interp(np.linspace(0, l[-1], 15), l, c) for c in Q.T], 1) # from behind the ear over the shoulder
        for _ in range(2): Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4
        g = braid(Q, .0155); W = np.zeros((len(g[0]), len(BONES))); q = np.clip((g[0][:, 1] - 1.30) / .1, 0, 1); W[:, BI['head']] = q; W[:, BI['chest']] = 1 - q; o.ps.append(Part(f'braid{k}', g[1], g[2] * [1, 1], {p: g[0]}, W, 'hair', 'braid', 2.4, INK)); e = g[0][-9:].mean(0); o.bow(f'bow{k}', lambda p, e=e: e + V(0, .016, .008), (k * .25, 0, 1), 'chest', .024, .014, .042)
@dresses('lantern')
def _(o, h, T): o.hair(back_(1., .7, .18), .010); o.shoes('sandal'); o.sash('sash', (0, wy(h, .015), 0), (0, 1, 0), .105, rows=6, lift=.006, fold=.007); o.end('sash_end', lambda p: T[p]['pelvis'][0] @ V(.155, wy(h, .0), .06) + T[p]['pelvis'][1], (1, 0, .35), .085, .34, paint='lantern.sash'); o.hatted(straw(.265, .135, .096, .03, .012, 2), up=.036, tilt=-17); lantern_at(o, h, T)
@dresses('he')
def _(o, h, T):
    o.hair(back_(1., .60, .24), .013); o.shoes('shoe', boot=.02, point=.012); w = wy(h); o.buttons('vest', 'vF', [(0, w - .035 + i * .062) for i in range(5)], .0070, 'horn'); o.sash('belt', (0, w - .012, 0), (0, 1, 0), .042, src=('trousers',), kind='leather', lift=.004)
    n = h['J']['neck_01']; X_ = {}; ring = [(np.sin(a) * .069, n[1] + .008 + .022 * (1 - np.cos(a)) / 2 - .012 * (1 + np.cos(a)) / 2, n[2] + .008 + np.cos(a) * .073) for a in np.linspace(0, 2 * np.pi, 21)]; g = tube(ring, .0125, 7, flat=1.35, caps=False); o.add('scarf', ({p: g[0] @ T[p]['spine_03'][0].T + T[p]['spine_03'][1] for p in T}, g[1], g[2]), 'chest', paint='he.scarf')
    f = lambda p, k: T[p]['spine_03'][0] @ V(k * .012, n[1] - .012, n[2] + .088) + T[p]['spine_03'][1]
    for k in (1, -1): o.end(f'scarf{k}', lambda p, k=k: f(p, k), (k * .35, 0, .35), .05, .085, 'chest', paint='he.scarf', seg=4)
@dresses('she')
def _(o, h, T):
    o.hair(back_(1., .72, .30), .016); o.shoes('shoe'); o.sash('ribbon', (0, wy(h, .03), 0), (0, 1, 0), .05, src=('skirt', 'blouse'), lift=.004, K=40)
    for k in (1, -1): # two braids; when she turns they fly
        X_ = {}
        for p in T: J = h['J']; R, t = T[p]['head']; a = R @ (J['head'] + V(k * .066, .02, -.055)) + t; s = np.linspace(0, 1, 13); fly = p == 'frozen'; x = a[0] + k * .02 * s + (.16 * s ** 1.6 if fly else 0) + (.05 * s * (k < 0) if fly else 0); y = a[1] - .50 * s * (1 - .30 * s * fly); z = np.array([min(a[2] - .012 * j, o.surface(p, xx, yy, -1, ['blouse', 'skirt']) - .016) for j, (xx, yy) in enumerate(zip(x, y))]) - (.17 * s ** 1.5 if fly else 0); z[0] = a[2]; z[1:-1] = (z[:-2] + z[1:-1] * 2 + z[2:]) / 4; X_[p] = braid(np.stack([x, y, z], 1), .0155)
        g = next(iter(X_.values())); q = np.clip((g[2][:, 1]) / .46, 0, 1) ** 1.4; W = np.zeros((len(g[0]), len(BONES))); W[:, BI['head']] = 1 - q; W[:, BI['tail']] = q; o.ps.append(Part(f'braid{k}', g[1], g[2], {p: X_[p][0] for p in X_}, W, 'hair', 'braid', 2.4, INK)); o.bow(f'bow{k}', lambda p, X_=X_: X_[p][0][-9:].mean(0) + V(0, .015, -.006), {'photo': (k * .2, 0, -1), 'frozen': (.7, 0, -.7)}, 'tail', .032, .019, .075)
@dresses('guitar')
def _(o, h, T):
    o.hair(back_(1., .7, .18), .010, (.14, .125, .12)); o.shoes('shoe', boot=.02, point=.01); o.hatted(straw(.285, .125, .098, .034, .016, 5), up=.040, tilt=-20); o.sash('belt', (0, wy(h, .008), 0), (0, 1, 0), .05, src=('trousers', 'shirt'), kind='leather', lift=.004); g, st = guitar()
    def at(p):
        r, l = grip(h, T[p], 'r'), grip(h, T[p], 'l')
        if p == 'photo': y = unit(V(.06, 1, -.10)); R = basis(y=(0, 0, 1), x=y); R = np.stack([y, unit(np.cross(V(-.35, 0, 1), y)), unit(np.cross(y, np.cross(V(-.35, 0, 1), y)))], 1); return R, r[0] - R @ V(.40, 0, -.004)
        c = V(r[0][0] + .055, r[0][1] - .045, r[0][2] + .018); x = unit(l[0] - c); z = V(.10, .22, 1); z = unit(z - x * (z @ x)); return np.stack([x, np.cross(z, x), z], 1), c - z * .02
    o.rig('guitar', g, 'prop', at, kind='wood', paint='guitar', dens=1.7); o.rig('strings', st, 'prop', at, kind='wood', paint='guitar', dens=1.7)
    for j, c in enumerate(('a', 'b', 'c')): o.end(f'ribbon{j}', lambda p, j=j: at(p)[0] @ V(.60, (-.03, .0, .03)[j], -.02) + at(p)[1], (.5 - j * .4, 0, .7), .022, .26 - .05 * j, bone='prop', paint=f'ribbon.{c}', seg=7, sway=.03)
@dresses('basket')
def _(o, h, T):
    o.hair(back_(1., .72, .30), .014, (.20, .185, .175)); o.shoes('shoe'); o.knot('bun', h['J']['head'] + V(0, .075, -.105), .046, (.20, .185, .175)); o.sash('ribbon', (0, wy(h, .035), 0), (0, 1, 0), .04, src=('skirt', 'apron', 'blouse'), lift=.004, K=40); w, f = basket()
    def at(p): R, t = T[p]['lowerarm_l']; J = h['J']; a = R @ J['lowerarm_l'] + t; b = T[p]['hand_l'][0] @ J['hand_l'] + T[p]['hand_l'][1]; d = (b - a) * [1, 0, 1]; q = .42 if p == 'photo' else .45; return basis(y=(.06, 1, -.05) if p == 'photo' else (-.25, 1, .16), x=np.cross(Y, d)), a + (b - a) * q + V(0, .045, 0)
    o.rig('basket', w, 'prop', at, kind='straw', paint='wicker', dens=1.3); o.rig('flowers', f, 'prop', at, kind='cloth', paint='flowers', dens=2.)
@dresses('jaguar')
def _(o, h, T): o.hair(back_(1., .66, .18), .014); o.shoes('sandal'); lantern_at(o, h, T)
@dresses('cane')
def _(o, h, T):
    o.hair(lambda p: min(back_(1., .55, .05)(p), 1.25 - p[1]), .010, WHITE); o.shoes('shoe'); o.buttons('shirt', 'sF', [(0, wy(h) + .05 + i * .075) for i in range(4)], .0055, 'horn'); o.buttons('jacket', 'jFL', [(.045, wy(h) - .05 + i * .10) for i in range(3)], .0085, 'horn'); o.sash('belt', (0, wy(h, .008), 0), (0, 1, 0), .04, src=('trousers', 'shirt'), kind='leather', lift=.004)
    X_ = {}
    for p in T: g = grip(h, T[p], 'r'); foot = V(-.01, .0, .40) if p == 'photo' else V(-.235, 0, .60); a = g[0] + V(0, -.004, 0); d = unit(a - foot); s = np.linspace(0, 1, 7)[:, None]; path = np.concatenate([foot + (a - foot) * s, [a + d * .022 + V(0, 0, .004), a + d * .036 + V(0, 0, -.018), a + d * .034 + V(0, 0, -.044), a + d * .016 + V(0, 0, -.060)]]); X_[p] = tube(path, np.r_[np.full(7, .0105), .012, .012, .0115, .010], 8)
    g = next(iter(X_.values())); o.add('cane', ({p: X_[p][0] for p in X_}, g[1], g[2]), 'prop', kind='wood', paint='stick', dens=1.)
@dresses('crouch')
def _(o, h, T): o.hair(back_(1., .60, .24), .014); o.shoes('shoe'); w = wy(h); o.buttons('jacket', 'jF', [(0, w - .06 + i * .075) for i in range(6)], .0095, 'brass'); o.sash('belt', (0, w - .03, 0), (0, 1, 0), .046, src=('jacket',), kind='leather', lift=.003)
@dresses('cup')
def _(o, h, T):
    o.hair(lambda p: min(back_(1., .55, .05)(p), 1.12 - p[1] * 1.0), .010, GREY); o.shoes('shoe', point=.006); w = wy(h); o.buttons('vest', 'vF', [(0, w - .09 + i * .066) for i in range(6)], .0075, 'brass'); m = mug(); n = h['J']['neck_01']
    o.sash('sash', (.02, w + .16, 0), (-.62, 1, .0), .105, on='spine_03', src=('vest', 'jacket'), lift=.015, rows=4, K=48, fold=.003)
    X_ = {p: tube([o.on_cloth('vest', 'vF', .005 + .110 * s, w + .055 - .025 * s - .180 * s * (1 - s), p, .0065)[0] for s in np.linspace(0, 1, 13)], .0024, 5) for p in T}; g = next(iter(X_.values())); o.add('chain', ({p: X_[p][0] for p in T}, g[1], g[2]), 'spine', kind='metal', paint='brass')
    f = lambda p: T[p]['spine_03'][0] @ V(0, n[1] - .022, n[2] + .096) + T[p]['spine_03'][1]
    o.bow('tie', f, {p: T[p]['spine_03'][0] @ V(0, .1, 1) for p in T}, 'chest', .050, .046, 0)
    def at(p): g = grip(h, T[p], 'r'); y = V(.0, 1, .0) if p == 'photo' else V(.05, .80, -.52); return basis(y=y, x=(-1, 0, .3)), g[0] + g[2] * .030 - unit(y) * .045
    o.rig('mug', m, 'prop', at, kind='leather', paint='clay', dens=1.5)
WHEELS = {}
@dresses('seller')
def _(o, h, T):
    o.hair(back_(1., .62, .20), .010, GREY); o.shoes('sandal'); w, b, at_ = pole(2.12); n = h['J']['neck_01']
    o.hatted(straw(.255, .115, .094, .0, .03, 9, torn=.30), tilt=-4, where={'photo': (T['photo']['spine_03'][0] @ basis(y=(0, .22, -1), z=(0, 1, 0)), T['photo']['spine_03'][0] @ V(.0, n[1] - .10, -.155) + T['photo']['spine_03'][1])})
    def at(p):
        g = grip(h, T[p], 'r')
        if p == 'photo': return basis(y=(-.03, 1, -.02), z=(0, 0, 1)), V(g[0][0] + .02, 0, g[0][2] + .012)
        s = T[p]['upperarm_r'][0] @ h['J']['upperarm_r'] + T[p]['upperarm_r'][1] + V(-.035, .085, -.02); d = unit(s - g[0]); return basis(y=d, z=(0, 1, .6)), g[0] - d * .42
    o.rig('pole', w, 'prop', at, kind='wood', paint='stick', dens=1.); o.rig('straw', b, 'prop', at, kind='straw', paint='bundle', dens=1.); WHEELS['seller'] = {p: [(put((np.array([c]),), *at(p))[0] if False else at(p)[0] @ c + at(p)[1], at(p)[0] @ d) for c, d in at_] for p in T}
    hold = {p: (lambda q: (q[0], q[3] * np.sign(q[3][1]), q[1]))(grip(h, T[p], 'l')) for p in T}; X_ = {p: tube([c - d * .06, c + d * .20], .0032, 5) for p, (c, d, _) in hold.items()}; a = next(iter(X_.values())); o.add('stick', ({p: X_[p][0] for p in T}, a[1], a[2]), 'hand_l', kind='wood', paint='stick')
    for p, (c, d, m) in hold.items(): WHEELS['seller'][p].append((c + d * .20, unit(V(0, .15, 1) + m * .4)))
@dresses('candle')
def _(o, h, T):
    o.shoes('shoe'); wax, fl = candle(); at = lambda p: (basis(y=(-.03, 1, .06), z=(0, 0, 1)), grip(h, T[p], 'r')[0] + V(0, .02, 0)); o.rig('wax', wax, 'prop', at, kind='wax', paint='wax', dens=1.6); o.rig('flame', fl, 'prop', at, kind='glow', paint='flame', dens=1.6)
@dresses('hat')
def _(o, h, T):
    o.hair(back_(1., .60, .24), .014); o.shoes('shoe', boot=.02, point=.01); w = wy(h); o.sash('belt', (0, w - .012, 0), (0, 1, 0), .044, src=('trousers',), kind='leather', lift=.004)
    if 'photo' in T: a, b = (grip(h, T['photo'], s)[0] for s in 'lr')
    c = grip(h, T['frozen'], 'r')
    o.hatted(straw(.235, .115, .094, .012, .006, 11, flat=True), where={'photo': (basis(y=(0, .18, 1), z=(0, -1, .2)), (a + b) / 2 + V(0, .0, .045)), 'frozen': (basis(y=(-.35, 1, .28), z=(0, -.2, 1)), c[0] + V(.12, .03, -.17))})
COL = dict(skin=None, cloth=(.36, .34, .29), wool=(.09, .08, .075), leather=(.07, .045, .03), straw=(.33, .25, .12), hair=None, metal=(.2, .2, .19), glow=(.8, .5, .15), wood=(.2, .1, .045), wax=(.36, .33, .25))
def view(ps, pose, eye=(1.3, 1.45, 3.7), to=(0, .92, .05), wide=31, size=(300, 520), **k): return show([(q.X[pose], q.F, np.array(q.tint) * .5 if q.kind in ('skin', 'hair') else COL[q.kind]) for q in ps], eye, to, wide, size, **k)
if __name__ == '__main__':
    from PIL import Image
    for id in sys.argv[1:]: h, T, ps = outfit(id); Image.fromarray(np.concatenate([view(ps, p, *e, **k) for p in T for e, k in (((), {}), (((-2., 1.4, -3.3),), dict(lamp=(-2, 3, -3))))], 1)).save(f'{fast.OUT}{id}.out.jpg', quality=88); print(id, sum(len(q.F) for q in ps), len(ps), 'parts')
