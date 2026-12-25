"""One picture for everything of cloth, cotton, hair and wood in the workshop: packs, paints and bakes. The packing and the painter's tools are the fair's (../crowd/atlas.py, paint.py). python atlas.py -> out/s-kin.png, out/s-kin_n.png, out/kin.bin + .json (for pack.mjs)"""
import pickle, json
from folk import *
import sew, heads, paint
from paint import C, cloth, shirt, trousers as breeches, coat, leather, seam, ends, button, folds, grey, step, mix, dots, wood
import importlib.util as iu; _s = iu.spec_from_file_location('fair', ME_ + '/../crowd/atlas.py'); fair = iu.module_from_spec(_s); _s.loader.exec_module(fair)
from scipy.ndimage import distance_transform_edt
from PIL import Image
from scipy.spatial import cKDTree as fast_tree
SIZE, Q = 2048, 2048.; fair.IDS, fair.OLD = IDS, ('mother',)
KIND = dict(cloth=0, skin=0, thread=0, wool=1, knit=2, leather=3, glaze=3, metal=3, hair=4, fluff=5, wood=6, sheet=7); KNIT = {('cardi', 'jacket'), ('sing2', 'jacket')}
# What takes its colour from who wears it: 1 coat, 2 below, 3 hair, 4 tie. Those are painted grey, and the game mixes them
SLOT = dict(jacket=1, vest=1, trousers=2, skirt=2, tie=4, tieknot=4, ribbon=4, shawl=1); GREY = C(146, 146, 146)
paint.kind_of = lambda id, q: KIND['knit'] if (id, q['name']) in KNIT else KIND[q['kind']]
COTTON = C(142, 136, 121)
def glove(c): # what their hands are made of: cotton, sewn on the inside, a little darker where it was often held
    a, H = cloth(c, COTTON, 0, .0002, wear=.4); return a * grey(1 - .10 * step(.6, .1, c.ao)), H
def face(c):
    a, H = cloth(c, COTTON, 0, .0002, wear=.25, fade=.2); u, v = c.u, c.v; top = heads.arc(.72)
    for x0 in (-np.pi * .085, np.pi * .085): a, H = seam(c, a, H, u - x0, .22, .0010) # closed behind
    for s in (-1, 1): # two darts under the jaw: that is how it gets its chin
        d = np.abs(u - s * (.060 + .10 * (v - .02))); on = step(heads.arc(.30), heads.arc(.24), v); w = d + .02 * (1 - on); a = a * grey(1 - .26 * step(.0026, .0008, w)); H = H - .0011 * step(.0045, .0005, w) + .0008 * np.exp(-w / .007) * np.clip(np.sin(v * 1500), -.2, 1) * on
    pull = np.exp(-np.maximum(top - v, 0) / .016); H = H + .00045 * pull * (1 - np.abs(np.sin(u * 300 + 3 * c.n(24, 401)))) * (.4 + .6 * np.abs(c.n(18, 402))) # where the hair is sewn on it is drawn together
    return a * grey(1 - .05 * step(.9, .3, c.ao) - .05 * (.5 + .5 * c.n(7, 402, 2))), H + .0004 * c.n(38, 403, 2)
def hair(c): s = noise_(np.stack([c.u * 14, c.v * 520, 0 * c.u], -1), 1., 411, 2); k = noise_(np.stack([c.u * 9, c.v * 130, 0 * c.u], -1), 1., 412, 2); return GREY * grey(.80 + .22 * s + .20 * k), .0004 * s + .0011 * k
from kitpaint import noise as noise_
def patterned(c, part):
    i = c.id
    if part == 'shirt' and i == 'father': # checks, woven, not printed
        a, H = shirt(c, C(136, 126, 106), .3); p = .046; x, y = (c.u / p) % 1, (c.v / p) % 1; f = lambda t, m, w: step(w, w - .03, np.abs(t - m)); r = C(112, 44, 34); b = C(46, 50, 62); a = mix(a, r, .55 * f(x, .5, .20)); a = mix(a, r, .55 * f(y, .5, .20)); a = mix(a, b, .55 * f(x, .02, .06) + .55 * f(x, .98, .06)); return mix(a, b, .55 * f(y, .02, .06) + .55 * f(y, .98, .06)), H
    if part == 'shirt': a, H = shirt(c, C(138, 135, 124), .2, buttons=C(130, 126, 112)); return a, H
    if part == 'blouse':
        a, H = shirt(c, C(140, 133, 118), .2, buttons=C(150, 144, 128)); return (dots(c, a, .018, .0017, C(76, 82, 104), .75), H) if i == 'blouse' else (a, H)
    if part == 'trousers': return breeches(c, GREY, .25, iron=1.)
    if part == 'skirt': return cloth(c, GREY, .3, .026, wear=.8)
    if part == 'shawl': a, H = cloth(c, GREY, 0, .008, wear=.6); e = c.edge; m = step(.050, .046, e) * step(.036, .040, e) + step(.026, .024, e) * step(.020, .022, e); return a * grey(1 - .45 * m), H
    if part == 'jacket' and i in ('cardi', 'sing2'): # ribbed where a knitted thing is
        a, H = cloth(c, GREY, 0, .0005, wear=.4); e = c.edge; r = step(.036, .032, e); H = H + .0012 * r * np.sin(c.u * 2 * np.pi / .0065) - .0012 * step(.0025, .0, np.abs(e - .036)); a = a * grey(1 - .12 * r * (np.sin(c.u * 2 * np.pi / .0065) < 0)); return ends(a, H, .014 - np.abs(c.u), 1., .0014, .3) if c.piece == 'jF' else (a, H)
    if part == 'jacket' and i == 'beto': # the coat she wears too: brown, a pale band across the chest, a collar of cord
        a, H = cloth(c, C(92, 58, 26), .3, .018, wear=1.4); v, m, p = c.v, c.hit, c.piece[1:]; hi = v[m].max(); y = v - hi + (.215 if p in 'FB' else .16); k = step(.036, .034, np.abs(y)); a = mix(a, C(150, 144, 128) * grey(1 + .05 * c.n(50, 421)), k); a, H = ends(a, H, .036 - np.abs(y), 1., .0010, .30); a = mix(a, C(36, 32, 30) * grey(1 + .05 * c.n(50, 422)), step(-.036, -.038, y) * (p in 'FB'))
        if p == 'F': z = np.abs(c.u); t = np.sin(c.v * 2 * np.pi / .0042); a = mix(a, C(120, 114, 96) * grey(1 + .3 * t), step(.0042, .0034, z)); H = H + .0012 * step(.0042, .0034, z) * t; a, H = ends(a, H, z - .009, 1., .0016, .34)
        return a, H
    if part in ('jacket', 'vest'):
        a, H = coat(c, GREY, .15, pocket=(-.10 if part == 'jacket' else None)); v, m, p = c.v, c.hit, c.piece[1:]
        if p == 'F': a, H = ends(a, H, c.u + .018, step(.03, .02, np.abs(c.u + .01)), .0016, .34); x = np.abs(c.u - .085); y = v - np.percentile(v[m], 72); a, H = ends(a, H, .011 - np.abs(y), step(.052, .049, x), .0014, .34)
        return a, H
    if part in ('tie',): return cloth(c, GREY, 0, .002, wear=.3)
    if part == 'brace': a, H = cloth(c, C(66, 40, 30), 0, .001); return a * grey(1 - .3 * step(.0045, .0035, np.abs(c.u))), H
    return cloth(c, GREY, 0)
def page(c): # music without a letter in it: staves of thread, knots for notes
    a, H = cloth(c, C(140, 135, 120), 0, .006, wear=.8); u, v = c.u, c.v; row = (v - .028) / .048; f = (row % 1) * .048; on = (row > 0) & (row < 4.6) & (np.abs(u) < .128); l = np.min([np.abs(f - .008 - .0042 * k) for k in range(5)], 0); s = step(.0011, .0005, l) * (np.sin(u * 1500) > -.5) * on; r = np.random.default_rng(5); n = np.zeros(u.shape)
    for k in range(44): x, y = -.115 + .23 * r.random(), .028 + .048 * int(r.integers(0, 5)) + .008 + .0021 * int(r.integers(0, 9)); n = np.maximum(n, step(.0030, .0018, np.hypot((u - x) * .8, v - y))); n = np.maximum(n, step(.0009, .0004, np.abs(u - x - .0026)) * (v > y) * (v < y + .015))
    return mix(a, C(62, 48, 42), np.clip(.75 * s + .95 * n, 0, 1)), H + .0008 * np.maximum(s, n)
ONE = dict(page=page, shoes=lambda c: (lambda a, H: (a * .8, H))(*paint.shoes(c)), face=face, hair=hair, lips=lambda c: (cloth(c, C(136, 128, 113), 0, .0002, wear=.2)[0], .0005 * c.n(60, 431)), cord=lambda c: (C(92, 70, 44) * grey(1 + .25 * np.sin(c.v * 2600 + c.u * 900)), .0004 * np.sin(c.v * 2600 + c.u * 900)), thread=lambda c: (C(150, 142, 122) * grey(1 + .1 * c.n(300, 432)), 0 * c.u), dark=lambda c: (C(66, 50, 40) * grey(1 + .1 * c.n(300, 433)), 0 * c.u), cap=lambda c: (lambda a, H: (a, H))(*cloth(c, C(74, 66, 54), 0, .0005, wear=1.)), stump=lambda c: cloth(c, COTTON, 0, .0002, wear=.5), bowl=lambda c: (mix(C(150, 148, 140), C(44, 56, 88), step(.0016, .0006, np.abs(c.v - c.v.max() * .56)) * .8) * grey(1 + .02 * c.n(30, 434)), 0 * c.u), fluff=lambda c: (C(160, 158, 150) * grey(1 + .06 * c.n(40, 435, 2)), .0015 * c.n(60, 436, 3)), plank=lambda c: wood(c, C(122, 92, 58), 0, .4), horn=lambda c: (C(60, 46, 36) * grey(1 + .1 * c.n(200, 437)), 0 * c.u), pearl=lambda c: (C(148, 142, 128) * grey(1 + .06 * c.n(200, 438)), 0 * c.u), brass=lambda c: (C(140, 112, 54) * grey(1 + .1 * c.n(200, 439)), 0 * c.u))
def colour(c):
    if c.p.kind == 'skin': return glove(c)
    if c.who in ONE: return ONE[c.who](c)
    i, _, part = c.who.partition('.'); return cloth(c, C(74, 64, 56), .5, .03) if i == 'old' else patterned(c, part)
def load():
    """The people's pieces, and then what heads.py made: each of its paints lies in the picture once"""
    keep = pickle.load; P, men = fair.load(); more = keep(open(fast.OUT + 'heads.pkl', 'rb')); E = np.eye(3)
    for d in men:
        for q in d['parts']: q['slot'] = SLOT.get(q['name'], 0) if (d['id'], q['name']) != ('beto', 'jacket') else 0
    for id, ps in more.items():
        for q in ps:
            k = q['paint']; q['isle_v'], q['keys'] = np.zeros(len(q['uv']), int), {0: k}; P.setdefault(k, fair.Patch(k, q['kind'], q['dens'])).grow(q['uv']); P[k].fixed |= q['kind'] in ('hair',); P[k].users.append((None, q, 0))
        men.append(dict(id=id, T=dict(photo={}), J={}, parts=ps))
    for k, w in (('hair', .5), ('plank', .5), ('fluff', .3), ('cord', .05), ('thread', .02), ('dark', .02)): p = P[k]; p.lo, p.hi = np.maximum(p.lo, -w), np.minimum(p.hi, w)
    return P, men
if __name__ == '__main__':
    P, men = load(); lo, hi = 100., 420.
    for _ in range(10): D = (lo + hi) / 2; lo, hi = (D, hi) if fair.pack(P.values(), D) else (lo, D)
    D = lo; fair.pack(P.values(), D); print('pixels a metre', round(D), 'patches', len(P), 'filled', round(sum(p.w * p.h for p in P.values()) / SIZE ** 2, 2)); print([(p.key, p.w, p.h) for p in sorted(P.values(), key=lambda p: -p.w * p.h)[:14]])
    fu, fa, lu, la = [], [], [], []; from thin import weld_of
    for d in men:
        n = np.cumsum([0] + [len(q['uv']) for q in d['parts']]); X_ = np.concatenate([np.round(q['thin']['photo'] * Q) for q in d['parts']]); F = np.concatenate([q['low'] + a for q, a in zip(d['parts'], n)]); used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); X_ = X_[used]; _, w = np.unique(X_.astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); F = F[(w[F[:, 0]] != w[F[:, 1]]) & (w[F[:, 1]] != w[F[:, 2]]) & (w[F[:, 0]] != w[F[:, 2]])]; px = []
        for q in d['parts']:
            xy = np.zeros((len(q['uv']), 2)); [xy.__setitem__(q['isle_v'] == i, P[k].px(np.clip(q['uv'][q['isle_v'] == i], P[k].lo, P[k].hi), D)) for i, k in q['keys'].items()]; q['px'] = xy; px.append(xy)
            if d['T']['photo'] == {} and P[q['paint']].users[0][1] is not q: continue
            N = fair.low_normals(q['X']['photo'], q['all'], weld_of(q['X']['photo'])); own = d['T']['photo'] != {} and q['paint'] not in fair.SHARED and q['kind'] != 'skin'; il = q['isle_v'][q['all']]; m = np.isin(il[:, 0], list(q['keys'])) & (il == il[:, :1]).all(1); at = np.array([(P[k].x, P[k].y, P[k].x + P[k].w, P[k].y + P[k].h) for k in map(q['keys'].get, il[m, 0])]).reshape(-1, 1, 4); t = xy[q['all'][m]]; g = q['all'][m][((t >= at[..., :2]) & (t <= at[..., 2:])).all((1, 2))]
            if q['paint'] in fair.SHARED and P[q['paint']].users[0][1] is not q: continue
            fu.append(xy[g]); fa.append(np.concatenate([N[g] if own else np.zeros((*g.shape, 3)), q['X']['photo'][g][..., 1:2], q['ao']['photo'][g][..., None], np.full((*g.shape, 1), float(own))], -1))
        px = np.concatenate(px)[used]; s = px / SIZE; sa, sb, sc = (s[F[:, i]] for i in range(3)); s0, s1 = sb - sa, sc - sa; d['low'] = dict(X=X_, F=F, used=used, px=px); lu.append(px[F]); t0, t1 = (X_[F[:, i]] - X_[F[:, 0]] for i in (1, 2)); Nf = fair.low_normals(X_, F, w)[F]; e0, e1 = np.repeat(t0[:, None], 3, 1), np.repeat(t1[:, None], 3, 1); a, b = np.cross(e1, Nf), np.cross(Nf, e0); s0, s1 = np.repeat(s0[:, None], 3, 1) * [1, -1], np.repeat(s1[:, None], 3, 1) * [1, -1]; Tn, Bn = a * s0[..., :1] + b * s1[..., :1], a * s0[..., 1:] + b * s1[..., 1:]; det = np.maximum((Tn ** 2).sum(-1), (Bn ** 2).sum(-1)); k = np.where(det > 0, 1 / np.sqrt(np.maximum(det, 1e-30)), 0)[..., None]; la.append(np.concatenate([Nf, Tn * k, Bn * k], -1))
    fine, hit = fast.raster(np.concatenate(fu), np.concatenate(fa), SIZE, SIZE); low, hl = fast.raster(np.concatenate(lu), np.concatenate(la), SIZE, SIZE); n = unit(fine[..., :3]); N, T, B = unit(low[..., :3]), low[..., 3:6], low[..., 6:9]; z = (n * N).sum(-1); f = n - N * z[..., None]; tt, bb, tb, tf, bf = (T * T).sum(-1), (B * B).sum(-1), (T * B).sum(-1), (T * f).sum(-1), (B * f).sum(-1); s = np.stack([tf * bb - bf * tb, bf * tt - tf * tb], -1) / (np.maximum(tt * bb - tb * tb, 1e-9) * np.maximum(z, .3))[..., None]; r = s * step(.25, .6, z)[..., None] / np.sqrt(1 + (s ** 2).sum(-1, keepdims=True) / 1.3 ** 2) * (hit & hl & (fine[..., 5] > .5))[..., None]; r = np.concatenate([r, np.ones((SIZE, SIZE, 1))], -1); col = np.zeros((SIZE, SIZE, 3), 'f4')
    for p in P.values():
        w = (slice(p.y, p.y + p.h), slice(p.x, p.x + p.w)); h_ = hit[w]; h_ = np.ones_like(h_) if p.key in ('hair', 'plank', 'fluff', 'thread', 'dark', 'cord', 'face') else h_; c = paint.Ctx(p, p.uv(D), distance_transform_edt(np.pad(h_, 1))[1:-1, 1:-1] / (D * p.dens), fine[w][..., 3], fine[w][..., 4], h_); c.ao = np.where(hit[w], c.ao, 1.) if p.users[0][0] else np.ones(h_.shape); a, b = colour(c); a = np.broadcast_to(a, (*h_.shape, 3)); i = distance_transform_edt(~h_, return_distances=False, return_indices=True) if h_.any() else None
        if i is not None: a, b = a[i[0], i[1]], b[i[0], i[1]]
        col[w] = a; gy, gx = np.gradient(b * D * p.dens); r[w][..., 0] -= gx; r[w][..., 1] += gy
        if i is not None: r[w] = r[w][i[0], i[1]]
    Image.fromarray((np.clip(col, 0, 168) + .5).astype('u1')).save(fast.OUT + 's-kin.png'); Image.fromarray((unit(r) * 127.5 + 128).clip(0, 255).astype('u1')).save(fast.OUT + 's-kin_n.png')
    blob, meta = [], dict(q=Q, fine=D, all={})
    for d in men:
        l, q = d['low'], d['parts']; u = l['used']; at = lambda f: np.concatenate([f(a) for a in q])[u]; tint = at(lambda a: np.clip(np.broadcast_to(np.asarray(a['tint'] if a['kind'] not in ('skin',) else 1. + 0 * a['tint']), (len(a['uv']), 3)), 0, 1)); kind = at(lambda a: np.full(len(a['uv']), paint.kind_of(d['id'], a))); m = dict(v=len(u), t=len(l['F']))
        if d['id'] == 'blouse': # the hand that lies beside the empty chair opens: where its points go
            h = body.someone('blouse'); a = sits(h); A_, B_ = body.skin(h, stand(h, a)), body.skin(h, stand(h, a | {k: OPEN[k] for k in ('fingr', 'spreadr', 'opposer')})); i = fast_tree(A_).query(l['X'] / Q)[1]; go = np.where((at(lambda a: np.full(len(a['uv']), a['name'] == 'arms')) & (l['X'][:, 0] < 0))[:, None], (B_ - A_)[i], 0)
        else: go = np.zeros((len(u), 3))
        for a, t in ((l['X'], 'i2'), (go * Q * 4, 'i2'), (np.clip(np.stack([l['px'][:, 0] / SIZE, 1 - l['px'][:, 1] / SIZE], 1) * 65535, 0, 65535), 'u2'), (np.c_[tint * 255, kind], 'u1'), (np.c_[at(lambda a: a['ao']['photo']) * 255, at(lambda a: a['back']['photo']) * 255, at(lambda a: np.full(len(a['uv']), a.get('slot', 0))), at(lambda a: a['edge'] if a.get('edge') is not None else np.zeros(len(a['uv']))) * 255], 'u1')): blob.append(np.ascontiguousarray(np.round(a).astype(t)))
        blob.append(l['F'].astype('u4'))
        if d['T']['photo']: R, t = d['T']['photo']['head']; m['neck'] = (R @ d['J']['neck_01'] + t).round(4).tolist(); m['turn'] = R.round(5).ravel().tolist()
        meta['all'][d['id']] = m
    open(fast.OUT + 'kin.bin', 'wb').write(b''.join(a.tobytes() for a in blob)); json.dump(meta, open(fast.OUT + 'kin.json', 'w')); print({k: m['t'] for k, m in meta['all'].items()}, sum(m['t'] for m in meta['all'].values()))
