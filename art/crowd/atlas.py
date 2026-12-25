"""One picture for everybody's things: packs the pieces, paints them (paint.py), and bakes the folds the thinning took. python atlas.py -> out/j-crowd.png, out/j-crowd_n.png, out/crowd.bin + .json (for pack.mjs)"""
import sys, os, json, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, fast, outfit, things # first, while this folder is the first on the path
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image
IDS = ('mother', 'lantern', 'he', 'she', 'guitar', 'basket', 'jaguar', 'cane', 'crouch', 'cup', 'seller', 'candle', 'hat'); OLD = ('cane', 'basket', 'seller', 'candle'); SIZE, PAD, Q = 2048, 4, 2048.; FOLDS, STEEP = dict(crouch=.2), 1.3 # how much of the picture's folds are those of the pose he was stopped in, the rest is from the steps; how steep they get
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
class Patch:
    def __init__(o, key, kind, dens): o.key, o.kind, o.dens, o.users, o.lo, o.hi, o.fixed = key, kind, dens, [], np.full(2, 9.), np.full(2, -9.), False
    def grow(o, uv): o.lo, o.hi = np.minimum(o.lo, uv.min(0)), np.maximum(o.hi, uv.max(0))
    def px(o, uv, D): # pattern metres -> pixels, y down
        s = D * o.dens; a = (uv - o.lo) * s + PAD; h = (o.hi[1] - o.lo[1]) * s + 2 * PAD; return np.stack([o.x + a[..., 1], o.y + a[..., 0]], -1) if o.turned else np.stack([o.x + a[..., 0], o.y + h - a[..., 1]], -1)
    def uv(o, D):
        s = D * o.dens; X, Y = np.meshgrid(np.arange(o.w) + .5, np.arange(o.h) + .5); h = (o.hi[1] - o.lo[1]) * s + 2 * PAD; return (np.stack([Y - PAD, X - PAD], -1) if o.turned else np.stack([X - PAD, h - Y - PAD], -1)) / s + o.lo
def pack(P, D):
    """Best place for each, the big ones first. False when they do not fit"""
    free = np.array([(0, 0, SIZE, SIZE)])
    for p in sorted(P, key=lambda p: -max(*(p.hi - p.lo) * p.dens)):
        w, h = np.ceil((p.hi - p.lo) * p.dens * D + 2 * PAD).astype(int); best = None
        for t, (a, b) in enumerate(((w, h),) if p.fixed else ((w, h), (h, w))):
            r = free[:, 2:] - (a, b); ok = (r >= 0).all(1)
            if ok.any(): s = np.where(ok, r.min(1) * 1e4 + r.max(1), 1e12); i = s.argmin(); best = min(best or (1e13,), (s[i], int(free[i, 0]), int(free[i, 1]), int(a), int(b), t))
        if not best: return False
        _, p.x, p.y, p.w, p.h, p.turned = best; x, y, W, H = free.T; cut = (p.x < x + W) & (p.x + p.w > x) & (p.y < y + H) & (p.y + p.h > y); c = free[cut]; x, y, W, H = c.T; new = np.concatenate([free[~cut], np.stack([x, y, p.x - x, H], 1), np.stack([0 * x + p.x + p.w, y, x + W - p.x - p.w, H], 1), np.stack([x, y, W, p.y - y], 1), np.stack([x, 0 * y + p.y + p.h, W, y + H - p.y - p.h], 1)]); new = np.unique(new[(new[:, 2:] > 6).all(1)], axis=0); e = np.c_[new[:, :2], new[:, :2] + new[:, 2:]]; inside = (e[:, None, :2] >= e[None, :, :2]).all(-1) & (e[:, None, 2:] <= e[None, :, 2:]).all(-1); np.fill_diagonal(inside, False); free = new[~inside.any(1)]
    return True
SHARED = ('hair', 'braid', 'shoes', 'sandals', 'tin', 'glass', 'stick', 'brass', 'horn')
def load():
    import paint
    P, men = {}, []; h = outfit.someone('he'); uv, FU = h['uv'], fast.tris(h['FU']); n = len(uv)
    x = h['v'][fast.tris(h['F'])]; a = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); e, g = uv[FU[:, 1]] - uv[FU[:, 0]], uv[FU[:, 2]] - uv[FU[:, 0]]; ua = abs(e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]); uk = lambda u: [tuple(k) for k in np.round(u * 1e5).astype(np.int64)]; no = {k: i for i, k in enumerate(uk(uv))}; bare = {0: [], 1: []}
    for id in IDS: # only the skin somebody shows, in pieces that hang together
        for q in pickle.load(open(f'{fast.OUT}{id}.fine.pkl', 'rb'))['parts']:
            if q['kind'] == 'skin': i = np.array([no[k] for k in uk(q['uv'])]); bare[id in OLD].append(i[q['F']])
    labs = {}
    for old, t in bare.items():
        t = np.concatenate(t); l = np.arange(n)
        for _ in range(400):
            m = l[t].min(1); new = l.copy(); [np.minimum.at(new, t[:, i], m) for i in range(3)]
            if (new == l).all(): break
            l = new
        labs[old] = l
    for id in IDS:
        d = pickle.load(open(f'{fast.OUT}{id}.fine.pkl', 'rb')); men.append(d)
        for q in d['parts']:
            used = np.unique(q['low'])
            if q['kind'] == 'skin': isle = np.array([labs[id in OLD][no[k]] for k in uk(q['uv'])]); keys = {i: f'skin{int(id in OLD)}.{i}' for i in np.unique(isle[used])}
            elif q.get('pieces'): st = np.array([q['start'][p] for p in q['pieces']]); isle = np.searchsorted(st, np.arange(len(q['uv'])), 'right') - 1; keys = {i: f'{q["paint"]}/{q["pieces"][i]}' for i in np.unique(isle[used])}
            else: isle = np.zeros(len(q['uv']), int); keys = {0: q['paint']}
            q['isle_v'], q['keys'] = isle, keys
            for i, k in keys.items():
                if k not in P:
                    P[k] = Patch(k, q['kind'], q['dens']); 
                    if q['kind'] == 'skin': m = labs[id in OLD][FU].min(1) == i; m &= labs[id in OLD][FU].max(1) == i; P[k].dens = float(np.sqrt(a[m].sum() / max(ua[m].sum(), 1e-9))) * dict(arms=1.5, face=1.).get(q['name'], 1.1) if m.sum() > 20 else 1.
                P[k].grow(q['uv'][used[isle[used] == i]]); P[k].fixed |= paint.kind_of(id, q) in (5, 7, 8); P[k].users.append((d, q, i))
    return P, men
def low_normals(X_, F, w):
    f = np.cross(X_[F[:, 1]] - X_[F[:, 0]], X_[F[:, 2]] - X_[F[:, 0]]); n = np.zeros((w.max() + 1, 3)); [np.add.at(n, w[F[:, i]], f) for i in range(3)]; return unit(n[w])
def lamp(men, P, D):
    """The lantern somebody put down: the one he carries, standing on the ground, its handle fallen to one side"""
    d = men[IDS.index('lantern')]; q = [a for a in d['parts'] if a['name'] in ('tin', 'glass')]; out = []
    for a, g in zip(q, things.lantern()): v = g[0] + [0, .336, 0]; top = (np.abs(v[:, 2]) < .004) & (v[:, 1] > .185) & (np.abs(np.hypot(v[:, 0] / .0762, (v[:, 1] - .1624) / .1736) - 1) < .05); v[top] = np.c_[v[top, 0], .162 + (v[top, 1] - .162) * .42, (v[top, 1] - .162) * .90]; out.append(a | dict(X=dict(photo=v), ao=dict(photo=np.ones(len(v))), back=dict(photo=np.ones(len(v)))))
    n = np.cumsum([0] + [len(a['uv']) for a in out]); F = np.concatenate([a['low'] + k for a, k in zip(out, n)]); used, F = np.unique(F, return_inverse=True); return dict(id='lamp', T=d['T'], J=d['J'], parts=out, low=dict(X=dict(photo=np.round(np.concatenate([a['X']['photo'] for a in out]) * Q)[used]), F=F.reshape(-1, 3), used=used, px=np.concatenate([a['px'] for a in out])[used], poses=['photo'], n=n))
if __name__ == '__main__':
    import paint
    P, men = load(); lo, hi = 150., 420.
    for _ in range(9): D = (lo + hi) / 2; lo, hi = (D, hi) if pack(P.values(), D) else (lo, D)
    D = lo; pack(P.values(), D); print('pixels a metre', round(D), 'patches', len(P), 'filled', round(sum(p.w * p.h for p in P.values()) / SIZE ** 2, 2)); big = sorted(P.values(), key=lambda p: -p.w * p.h)[:26]; print([(p.key, p.w, p.h) for p in big])
    # the two surfaces, side by side in the picture
    fu, fa, lu, la, out = [], [], [], [], []
    for d in men:
        poses = list(d['T']); star = poses[-1]; n = np.cumsum([0] + [len(q['uv']) for q in d['parts']]); X_ = {p: np.concatenate([np.round(q['thin'][p] * Q) for q in d['parts']]) for p in poses}; F = np.concatenate([q['low'] + a for q, a in zip(d['parts'], n)]); used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); X_ = {p: X_[p][used] for p in poses}; _, w = np.unique(np.concatenate([X_[p] for p in poses], 1).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); keep = (w[F[:, 0]] != w[F[:, 1]]) & (w[F[:, 1]] != w[F[:, 2]]) & (w[F[:, 0]] != w[F[:, 2]]); F = F[keep]; px = []
        for q in d['parts']:
            xy = np.zeros((len(q['uv']), 2)); [xy.__setitem__(q['isle_v'] == i, P[k].px(q['uv'][q['isle_v'] == i], D)) for i, k in q['keys'].items()]; q['px'] = xy; px.append(xy); _, wf = np.unique(np.round(np.concatenate([q['X'][p] for p in poses], 1) * 8192).astype(np.int64), axis=0, return_inverse=True); N = np.concatenate([low_normals(q['X'][p], q['all'], wf.ravel()) for p in (star, poses[0])], 1); own = q['paint'] not in SHARED and q['kind'] != 'skin'; il = q['isle_v'][q['all']]; m = np.isin(il[:, 0], list(q['keys'])) & (il == il[:, :1]).all(1); at = np.array([(P[k].x, P[k].y, P[k].x + P[k].w, P[k].y + P[k].h) for k in map(q['keys'].get, il[m, 0])]).reshape(-1, 1, 4); t = xy[q['all'][m]]; g = q['all'][m][((t >= at[..., :2]) & (t <= at[..., 2:])).all((1, 2))] # the rest of a cut nobody sees would lie on its neighbours
            if q['paint'] in SHARED and P[q['paint']].users[0][1] is not q: continue
            if q['kind'] == 'skin' and not any(P[k].users[0][1] is q for k in q['keys'].values()): pass
            fu.append(xy[g]); fa.append(np.concatenate([N[g] if own else np.zeros((*g.shape, 6)), q['X'][poses[0]][g][..., 1:2], np.mean([q['ao'][p] for p in poses], 0)[g][..., None], np.full((*g.shape, 1), float(own))], -1))
        px = np.concatenate(px)[used]; s = px / SIZE; sa, sb, sc = (s[F[:, i]] for i in range(3)); s0, s1 = sb - sa, sc - sa; d['low'] = dict(X=X_, F=F, used=used, px=px, poses=poses, n=n); lu.append(px[F]); la.append([])
        for p in (star, poses[0]): # as three.js turns the picture's bumps: getTangentFrame in normalmap_pars_fragment
            t0, t1 = (X_[p][F[:, i]] - X_[p][F[:, 0]] for i in (1, 2)); Nf = low_normals(X_[p], F, w)[F]; e0, e1 = np.repeat(t0[:, None], 3, 1), np.repeat(t1[:, None], 3, 1); q1p, q0p = np.cross(e1, Nf), np.cross(Nf, e0); s0_, s1_ = np.repeat(s0[:, None], 3, 1) * [1, -1], np.repeat(s1[:, None], 3, 1) * [1, -1]; Tn = (q1p * s0_[..., :1] + q0p * s1_[..., :1]); Bn = (q1p * s0_[..., 1:] + q0p * s1_[..., 1:]); det = np.maximum((Tn ** 2).sum(-1), (Bn ** 2).sum(-1)); sc_ = np.where(det > 0, 1 / np.sqrt(np.maximum(det, 1e-30)), 0)[..., None]; la[-1] += [Nf, Tn * sc_, Bn * sc_]
        la[-1] = np.concatenate(la[-1] + [np.full((*F.shape, 1), FOLDS.get(d['id'], .7))], -1)
    fine, hit = fast.raster(np.concatenate(fu), np.concatenate(fa), SIZE, SIZE); low, hl = fast.raster(np.concatenate(lu), np.concatenate(la), SIZE, SIZE)
    def lean(n, L): # how the folds the thinning took lean out of the thin mesh, in the picture's own two directions
        N, T, B = unit(L[..., :3]), L[..., 3:6], L[..., 6:9]; z = (n * N).sum(-1); f = n - N * z[..., None]; tt, bb, tb, tf, bf = (T * T).sum(-1), (B * B).sum(-1), (T * B).sum(-1), (T * f).sum(-1), (B * f).sum(-1); s = np.stack([tf * bb - bf * tb, bf * tt - tf * tb], -1) / (np.maximum(tt * bb - tb * tb, 1e-9) * np.maximum(z, .3))[..., None]; return s * paint.step(.25, .6, z)[..., None] / np.sqrt(1 + (s ** 2).sum(-1, keepdims=True) / STEEP ** 2)
    k = low[..., 18:]; r = (lean(unit(fine[..., :3]), low[..., :9]) * k + lean(unit(fine[..., 3:6]), low[..., 9:18]) * (1 - k)) * (hit & hl & (fine[..., 8] > .5))[..., None]; r = np.concatenate([r, np.ones_like(k)], -1)
    col, height = np.zeros((SIZE, SIZE, 3), 'f4'), np.zeros((SIZE, SIZE), 'f4'); full = np.zeros((SIZE, SIZE), bool)
    for p in P.values():
        w = (slice(p.y, p.y + p.h), slice(p.x, p.x + p.w)); h_ = hit[w]; c = paint.Ctx(p, p.uv(D), distance_transform_edt(np.pad(h_, 1))[1:-1, 1:-1] / (D * p.dens), fine[w][..., 6], fine[w][..., 7], h_); a, b = paint.colour(c); i = distance_transform_edt(~h_, return_distances=False, return_indices=True) if h_.any() else None; col[w] = a[i[0], i[1]] if i is not None else a; b = b[i[0], i[1]] if i is not None else b; gy, gx = np.gradient(b * D * p.dens); m = 1.; r[w][..., 0] -= gx * m; r[w][..., 1] += gy * m
        if i is not None: r[w] = r[w][i[0], i[1]]
        full[w] = True
    Image.fromarray((np.clip(col, 0, paint.TOP) + .5).astype('u1')).save(fast.OUT + 'j-crowd.png'); Image.fromarray((unit(r) * 127.5 + 128).clip(0, 255).astype('u1')).save(fast.OUT + 'j-crowd_n.png')
    # what the game gets
    KIND = paint.KINDS; blob, meta = [], dict(q=Q, bones=None, people={}); BONES, BI = outfit.BONES, outfit.BI; meta['bones'] = BONES
    def add(a): blob.append(np.ascontiguousarray(a)); return a
    for d in [*men, lamp(men, P, D)]:
        l = d['low']; n = l['n']; X_, F, poses, u = l['X'], l['F'], l['poses'], l['used']; q = d['parts']; W = np.concatenate([a['W'] for a in q])[u]; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1); i = np.where(w > 0, i, 0); tint = np.concatenate([np.clip(np.asarray(a['tint']), 0, 1) for a in q])[u]; kind = np.concatenate([np.full(len(a['uv']), paint.kind_of(d['id'], a)) for a in q])[u]; ao = np.stack([np.concatenate([a['ao'][p] for a in q])[u] for p in (poses[0], poses[-1])], 1); R_, t_ = d['T'][poses[0]]['head']; hp = (X_[poses[0]] / Q - t_) @ R_ - d['J']['head']; under = paint.step(.035, .060, hp[:, 2]) * paint.step(-.055, -.030, hp[:, 1]) * paint.step(.20, .17, np.abs(hp).max(1)) * (kind == 3); back = np.stack([np.concatenate([a['back'][p] for a in q])[u] for p in (poses[0], poses[-1])], 1)
        for a, k in zip(q, l['n']):
            if a['name'] == 'wax': fl = next(b for b in q if b['name'] == 'flame')['X'][poses[0]].mean(0); m = (u >= k) & (u < k + len(a['uv'])); under[m] = np.clip(1.05 - np.linalg.norm(X_[poses[0]][m] / Q - fl, axis=1) / .085, 0, 1) ** 1.6 # wax lets the light of its flame through
        dt = [(X_[poses[0]], 'i2'), (X_[poses[-1]], 'i2'), (np.clip(np.stack([l['px'][:, 0] / SIZE, 1 - l['px'][:, 1] / SIZE], 1) * 65535, 0, 65535), 'u2'), (np.c_[tint * 255, kind], 'u1'), (np.c_[ao, np.where(np.isin(kind, (0, 1, 2, 7, 8))[:, None], back, under[:, None])] * 255, 'u1'), (i, 'u1'), (w, 'u1')]; [add(np.round(a).astype(t)) for a, t in dt]; add(F.astype('u4'))
        J, T_ = d['J'], d['T']; at = lambda p, b: (T_[p][b][0] @ J[b] + T_[p][b][1]).round(4).tolist(); m = dict(v=len(u), t=len(F), poses={}); names = dict(pelvis='pelvis', spine='spine_01', chest='spine_03', neck='neck_01', head='head', **{a + s: b + s for a, b in (('uarm', 'upperarm'), ('larm', 'lowerarm'), ('hand', 'hand'), ('thigh', 'thigh'), ('calf', 'calf'), ('foot', 'foot')) for s in ('_l', '_r')})
        for p in poses:
            g = {b: at(p, k) for b, k in names.items()}; st = {a['name']: a for a in q}; waist = at(p, 'spine_01'); g |= {b: waist for b in ('hem_f', 'hem_l', 'hem_b', 'hem_r')}; g['tail'] = (np.array(at(p, 'spine_03')) + [0, .02, 0]).round(4).tolist(); g |= {'hem_f': g['tail']} if d['id'] == 'jaguar' else {}; # his poncho hangs from the shoulders
            R = T_[p]['head'][0]; hd = dict(at=at(p, 'head'), turn=R.round(5).ravel().tolist())
            for b in ('prop', 'hat'):
                a = next((a for a in q if a['W'][0, BI[b]] == 1), None); g[b] = g['hand_r'] if a is None else (a['X'][p].mean(0) if b == 'hat' else a['X'][p][a['X'][p][:, 1].argmax()]).round(4).tolist()
            gl = [a for a in q if a['kind'] == 'glow']; m['poses'][p] = dict(j=[g[b] for b in BONES], head=hd, **(dict(glow=gl[0]['X'][p].mean(0).round(4).tolist()) if gl else {}), **(dict(wheels=[[np.round(c, 4).tolist(), np.round(e, 4).tolist()] for c, e in d['wheels'][p]]) if d.get('wheels') else {}))
        meta['people'][d['id']] = m
        if d['id'] == 'she': # her braids fly in the dance. When she stands still they hang straight down from where they grow: where the bone that carries them is then, its turn, and where they grow
            A_, B_, C_ = (np.mean([a['X']['frozen'][c].mean(0) for a in q if a['name'].startswith('braid')], 0) for c in (slice(0, 9), slice(54, 63), slice(-9, None))); down = unit(np.array([0, -1, -.06])); R = outfit.between(C_ - B_, down); w = np.trace(R); e = np.r_[R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], 1 + w]; m['poses']['frozen']['hang'] = [(A_ + down * .5 + R @ (np.array(g['tail']) - C_)).round(4).tolist(), (e / np.linalg.norm(e)).round(5).tolist(), A_.round(4).tolist()]
    open(fast.OUT + 'crowd.bin', 'wb').write(b''.join(a.tobytes() for a in blob)); json.dump(meta, open(fast.OUT + 'crowd.json', 'w')); print({k: (m['v'], m['t']) for k, m in meta['people'].items()}, sum(m['t'] for m in meta['people'].values()))
