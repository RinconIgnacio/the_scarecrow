"""Finishes the old woman. python sew.py parts -> out/parts.npz (all her pieces, skinned); art/b.sh folk/shade.py -> out/ao.npz (how much sky every point sees); python sew.py glb -> out/f-woman.glb; node art/folk/pack.mjs -> assets/models/f-woman.glb"""
from dress import *
import pickle, json
from scipy.spatial import cKDTree
from kitpaint import step, srgb, mix, yup, top4, png, pack as toMap
from PIL import Image
BONES = [('hips', None, 'pelvis'), ('spine', 'hips', 'spine_01'), ('chest', 'spine', 'spine_03'), ('neck', 'chest', 'neck_01'), ('head', 'neck', 'head'), ('eyeL', 'head', None), ('eyeR', 'head', None), ('collar', 'chest', 'clavicle_r'), ('arm', 'collar', 'upperarm_r'), ('fore', 'arm', 'lowerarm_r'), ('hand', 'fore', 'hand_r')] + [(f'{f}{j}', 'hand' if j == 1 else f + '1', f'{g}_0{j}_r') for f, g in (('thumb', 'thumb'), ('index', 'index'), ('middle', 'middle'), ('ring', 'ring'), ('little', 'pinky')) for j in (1, 2)] + [('armL', 'chest', 'upperarm_l'), ('foreL', 'armL', 'lowerarm_l'), ('handL', 'foreL', 'hand_l')]
NAMES = [b[0] for b in BONES]; NB = len(BONES)
def mine(k): # MakeHuman's bone -> one of these
    s = k[-2:]; f = k.split('_')[0].replace('pinky', 'little')
    if k in ('spine_01', 'spine_02'): return 'spine'
    if k in ('spine_03', 'clavicle_l'): return 'chest'
    if k == 'neck_01': return 'neck'
    if k == 'head': return 'head'
    if f in ('thumb', 'index', 'middle', 'ring', 'little'): return 'handL' if s == '_l' else f + ('1' if '_01' in k else '2')
    return {'clavicle_r': 'collar', 'upperarm_r': 'arm', 'lowerarm_r': 'fore', 'hand_r': 'hand', 'upperarm_l': 'armL', 'lowerarm_l': 'foreL', 'hand_l': 'handL'}.get(k, 'hips')
def weights(h):
    W = np.zeros((len(h['v']), NB))
    for k, l in h['w'].items():
        j = NAMES.index(mine(k))
        for i, x in l.items(): W[i, j] += x
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def loops(F, n):
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); k = np.sort(e, 1); u, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); b = e[c[inv.ravel()] == 1]; nx = {int(a): int(q) for a, q in b}; out = []
    while nx:
        a = next(iter(nx)); l = [a]
        while l[-1] in nx: q = nx.pop(l[-1]); (l.append(q) if q != a else None); 
        out.append(np.array(l[:-1] if l[-1] == a else l))
    return sorted(out, key=len)[::-1]
def resample(P, d, closed=True, sm=4):
    P = np.concatenate([P, P[:1]]) if closed else P; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(4, int(s[-1] / d)); g = np.linspace(0, s[-1], n + (0 if closed else 1), endpoint=not closed); Q = np.stack([np.interp(g, s, P[:, i]) for i in range(3)], 1)
    for _ in range(sm): Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4 if closed else np.concatenate([Q[:1], (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4, Q[-1:]])
    return Q, s[-1]
def band(L, V, N, prof, closed=True, wide=None):
    """A strip laid along the line L on the surface (V, N): prof [(how far in, how high)] in metres. wide: per point, how much of the reach"""
    T = (np.roll(L, -1, 0) - np.roll(L, 1, 0)) if closed else np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); tr = cKDTree(V); n = N[tr.query(L, k=6)[1]].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True); I = np.cross(n, T); far = V[tr.query(L + I * .02)[1]] - L; I *= np.sign(np.median((far * I).sum(1))) or 1
    if closed: # let the way in turn slowly round corners
        for _ in range(12): I = np.roll(I, 1, 0) + 2 * I + np.roll(I, -1, 0); I /= np.linalg.norm(I, axis=1, keepdims=True)
    rows = []
    for s, hh in prof: q = L + I * (s * (1 if wide is None or s < .002 else wide[:, None])); i = tr.query(q, k=5)[1]; nn = N[i].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True); c = V[i].mean(1); q = q - nn * ((q - c) * nn).sum(1, keepdims=True) * (1 if s > .002 else 0); rows.append(q + nn * hh)
    P = np.stack(rows, 1); m, k = P.shape[:2]; r = range(m if closed else m - 1); F = np.array([(i * k + j, i * k + j + 1, (i + 1) % m * k + j + 1, (i + 1) % m * k + j) for i in r for j in range(k - 1)]); P = P.reshape(-1, 3); a = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); nn = N[tr.query(P[F].mean(1))[1]]; F = F if np.median((a * nn).sum(1)) > 0 else F[:, ::-1]; return P, F, (m, k)
def button(c, n, r, up=(0, 0, 1)):
    n = n / np.linalg.norm(n); x = np.cross(up, n); x /= np.linalg.norm(x); y = np.cross(n, x); k = 14; g = np.arange(k) / k * 6.2832; P = np.concatenate([c + (np.cos(g)[:, None] * x + np.sin(g)[:, None] * y) * r * a + n * b for a, b in ((1, -.001), (1, .0016), (.8, .0026), (.62, .0018), (.02, .0016))]); F = np.array([(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(4) for j in range(k)]); return P, F
def join(*ps): o = np.cumsum([0] + [len(p[0]) for p in ps[:-1]]); return [np.concatenate([p[0] for p in ps]), np.concatenate([p[1] + a for p, a in zip(ps, o)]), np.concatenate([p[2] for p in ps])]
def calm(P, F, A, k):
    """The edges of a cloth run in one line, and the cloth beside them comes along. A cuff does not get narrower"""
    d, e = np.zeros_like(P), np.zeros(len(P), bool)
    for l in [l for l in loops(F, len(P)) if len(l) > 12]:
        Q = P[l]
        for i in range(2 * k if len(l) < 100 else k // 2): Q = Q + (.5 if len(l) >= 100 else (.5, -.52)[i % 2]) * ((np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) / 2 - Q)
        d[l], e[l] = Q - P[l], True
    return P + smooth(d, A, 14, e)
PLACE = {'sock': (.70, .84), 'shoe': (.78, .84), 'linen': (.86, .84), 'pearl': (.93, .84), 'horn': (.93, .93)} # more small places of one colour, 5 x 8 hundredths of the skin picture
def at(name, F, P=None, k=.02): c = PLACE[name]; return np.full((len(F), 4, 2), c) if P is None else np.stack([c[0] + ((P[F][..., 0] * 9) % 1 - .5) * k, c[1] + ((P[F][..., 2] * 9) % 1 - .5) * k], -1) * 0 + np.array(c)
if __name__ == '__main__' and sys.argv[1] == 'parts':
    t0 = time.time(); D = pickle.load(open(OUT + 'skin.pkl', 'rb')); h = D['h']; v = h['v']; Wb = weights(h); tb = cKDTree(v[:13380]); out = {}
    def near(P, k=4): d, i = tb.query(P, k=k); w = 1 / (d + .002); return (Wb[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    def put(name, P, F, uv, W, n=None): n = normals(P, F) if n is None else n; F2, u, (P, W, n) = compact(F, P, W, n); out.update({f'{name}.p': P, f'{name}.f': F2, f'{name}.uv': uv, f'{name}.w': W, f'{name}.n': n}); return u
    C = np.load(OUT + 'cut.npz'); bod, bf, skt, sf, car, cf = C['bodice.p'], C['bodice.f'], np.load(OUT + 'skirt.npy').astype(float), C['skirt.f'], np.load(OUT + 'cardigan.npy').astype(float), C['cardigan.f']; nz, na = C['skirt.grid']
    # ---- the dress
    bn = normals(bod, bf); lp = [l for l in loops(bf, len(bod))]; neck = max(lp, key=lambda l: bod[l][:, 2].mean() - 9 * (np.ptp(bod[l][:, 0]) > .5)); neck = min((l for l in lp if len(l) > 20), key=lambda l: abs(bod[l][:, 0].mean()) + 5 * (bod[l][:, 2].mean() < 1.1)); g = skt.reshape(nz, na, 3); hem0 = g[0].copy(); th = np.arctan2(g[0][:, 0], -(g[0][:, 1] - g[0][:, 1].mean())); cy = g[0][:, 1].mean()
    fr = bn[:, 1] < -.05; from scipy.interpolate import LinearNDInterpolator as L2; Yf = L2(bod[fr][:, [0, 2]], bod[fr][:, 1]); 
    def onfront(x, z, e): y = Yf(x, z); return np.stack([x, np.where(np.isnan(y), -.12, y) - e, z], -1)
    X, Z = np.meshgrid(np.linspace(-.016, .016, 5), np.linspace(1.165, .90, 40)); pl = onfront(X, Z, .0030 - .0025 * (abs(X) > .015)).reshape(-1, 3); pf = np.array([(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(39) for j in range(4)])
    r = lambda P: np.hypot(P[:, 0], P[:, 1] - cy); rb = bod[(abs(bod[:, 2] - .915) < .012)]; a = np.arctan2(rb[:, 0], -(rb[:, 1] - cy)); o = np.argsort(a); g8 = np.linspace(-np.pi, np.pi, 97)[:-1]; R0 = np.maximum(np.interp(g8, np.r_[a[o] - 6.2832, a[o], a[o] + 6.2832], np.tile(r(rb)[o], 3)), np.interp(g8, np.r_[np.sort(th) - 6.2832, np.sort(th), np.sort(th) + 6.2832], np.tile(r(g[0])[np.argsort(th)], 3))); R0 = np.convolve(np.r_[R0[-3:], R0, R0[:3]], np.ones(7) / 7, 'valid'); bl = [(.901, .0005), (.903, .0032), (.915, .0038), (.927, .0032), (.929, .0005)]; bp = np.stack([np.stack([(R0 + e) * np.sin(g8), cy - (R0 + e) * np.cos(g8), 0 * g8 + z], -1) for z, e in bl], 1).reshape(-1, 3); be = np.array([(i * 5 + j, (i + 1) % 96 * 5 + j, (i + 1) % 96 * 5 + j + 1, i * 5 + j + 1) for i in range(96) for j in range(4)])
    U = 1 / .22; fb = np.where((bn[bf].mean(1)[:, 1] < 0)[:, None], bod[bf][..., 0], .11 - bod[bf][..., 0]) * U; ubod = np.stack([fb, bod[bf][..., 2] * U], -1); j, i = np.arange(na), np.arange(nz); per = round(np.linalg.norm(np.diff(g[-1], axis=0), axis=1).sum() * 1.0 * U); us = np.array([[(b / na * per, -a * (.63 / (nz - 1)) * U) for a, b in ((ii, jj), (ii + 1, jj), (ii + 1, jj + 1), (ii, jj + 1))] for ii in range(nz - 1) for jj in range(na)]); pick = lambda P, F, dx=.03: np.stack([P[F][..., 0] * U + dx, P[F][..., 2] * U], -1); ubelt = np.stack([np.array([[(b / 96 * 4, c / 4 * .16) for b, c in ((ii, jj), (ii + 1, jj), (ii + 1, jj + 1), (ii, jj + 1))] for ii in range(96) for jj in range(4)])], 0)[0]
    show = ((abs(bod[bf][..., 0]).max(1) < .150) & (bn[bf].mean(1)[:, 1] < .25)) | (bod[bf][..., 2].max(1) > 1.225); P, F, uv = join((bod, bf[show], ubod[show]), (skt, sf, us), (pl, pf, pick(pl, pf)), (bp, be, ubelt)); nn = np.concatenate([bn, normals(skt, sf), normals(pl, pf), normals(bp, be)]); W = near(P); sk = np.arange(len(bod), len(bod) + len(skt)); W[sk] = 0; W[sk, 0] = 1; put('dress', P, F, uv, W, nn); dn = nn
    # ---- the cardigan: outside of what is under it, then its ribbed edges
    small = []; q = resample(bod[neck], .006, True, 3)[0]; k0 = np.argmin(q[:, 1] + 3 * abs(q[:, 0])); q = np.roll(q, -k0, 0); s = np.linspace(0, 1, len(q)); keep = (s > .012) & (s < .988); q, s = q[keep], s[keep]; wide = np.sqrt(1 - (1 - np.clip(np.minimum(s - .012, .988 - s) / .085, 0, 1)) ** 2) * .92 + .08; L, F_, _ = band(q, bod, bn, [(-.003, -.001), (-.0035, .0040), (.003, .0078), (.011, .0080), (.021, .0070), (.030, .0058), (.0335, .0036), (.0325, .0004)], False, wide); small.append((L, F_, at('linen', F_), 'c'))
    n = normals(car, cf); under = np.concatenate([P, v[:13380], L]); ln_ = normals(L, F_); un = np.concatenate([dn, normals(v, quads(h, 'body')[0])[:13380], ln_ * np.sign((ln_ * bn[cKDTree(bod).query(L)[1]]).sum(1, keepdims=True))]); ut = cKDTree(under)
    A = links(cf, len(car)); car = calm(car, cf, A, 90); k_ = (np.clip((car[:, 2] - 1.17) / .05, 0, 1) * np.clip((.24 - abs(car[:, 0])) / .06, 0, 1))[:, None]; car = car * (1 - k_) + k_ * smooth(car, A, 14, C['cardigan.rim']) # no folds where it lies on her shoulders
    for turn_ in range(6): # off whatever is below it, and the push fades out over a hand's width so that nothing shows where it ends
        d, i = ut.query(car, k=3); e = ((car[:, None] - under[i]) * un[i]).sum(-1).min(1); m = (d[:, 0] < .022) & (e < .006); push = np.where(m, .006 - e, 0)[:, None] * un[i[:, 0]]; car = car + (np.where(m[:, None], push, smooth(push, A, 10) * 2.2) if turn_ < 5 else push)
        if turn_ < 5: car = np.where(m[:, None], car, smooth(car, A, 2, C['cardigan.rim']))
    car = calm(smooth(car, A, 1, C['cardigan.rim']), cf, A, 12); n = normals(car, cf); el = np.linalg.norm(car[cf[:, 1]] - car[cf[:, 0]], axis=1); ul = np.linalg.norm(C['cardigan.luv'][:, 1] - C['cardigan.luv'][:, 0], axis=1); K = np.median(el / np.maximum(ul, 1e-6)); KN = 1 / .05; ucar = C['cardigan.luv'] * K * KN; prof = [(-.0010, -.0020), (-.0022, .0004), (-.0008, .0024), (.005, .0032), (.014, .0033), (.023, .0030), (.0275, .0018), (.0285, -.0004)]; pieces = [(car, cf, ucar)]; ns = [n]; big = None
    for l in [l for l in loops(cf, len(car)) if len(l) > 12]:
        Q, ln = resample(car[l], .009, True, 12); B, bf2, (m, k) = band(Q, car, n, prof); rep = round(ln * KN * .62); s_ = np.array([q[0] for q in prof]); ii, jj = np.divmod(np.arange(m * k), k); q = bf2; uu = np.stack([ii[q] / m * rep, s_[jj[q]] * KN * .8], -1); w = np.ptp(uu[..., 0], 1) > rep / 2; uu[w, :, 0] = np.where(uu[w, :, 0] < rep / 2, uu[w, :, 0] + rep, uu[w, :, 0]); pieces.append((B, bf2, uu)); ns.append(normals(B, bf2)); big = B.reshape(m, k, 3) if big is None else big
    P, F, uv = join(*pieces); put('cardigan', P, F, uv, near(P, 6), np.concatenate(ns)); ct = cKDTree(P)
    # ---- small things that share the skin's picture
    N0 = D['n0']
    for z in np.linspace(1.150, .935, 6): c = onfront(np.array(0.), np.array(z), .0036); small.append((*button(c, np.array([0, -1, .10]), .0056), None, 'c', 'pearl'))
    side = big[:, 4]; fl = [i for i in range(len(side)) if .02 < side[i, 0] < .20 and side[i, 1] < -.13 and .79 < side[i, 2] < 1.19]; zz = np.linspace(.835, 1.175, 5)
    for z in zz: i = min(fl, key=lambda i: abs(side[i, 2] - z)); a = big[i, 6] - big[i, 2]; b = big[(i + 1) % len(big), 4] - big[i, 4]; m = np.cross(a, b); m *= np.sign(-m[1]); small.append((*button(side[i] + m / np.linalg.norm(m) * .0006, m, .0095), None, 'c', 'horn'))
    BF, _ = quads(h, 'body'); z = v[:, 2]
    for s in 'lr': # her stockings, and slip-ons with room for the toes
        ft = weight(h, 'foot', 'ball', side='_' + s); leg = ft + weight(h, 'calf', side='_' + s); a, b = h['bone'][f'foot_{s}'][0], h['bone'][f'ball_{s}'][1]; d = (b - a)[:2] / np.linalg.norm((b - a)[:2]); e = np.array([-d[1], d[0]]); Q = v[np.unique(BF[ft[BF].min(1) > .5])]; t_, w_ = Q[:, :2] @ d, Q[:, :2] @ e; lo, hi = t_.min() - .003, t_.max() + .007; tv = (v[:, :2] @ d - lo) / (hi - lo)
        lf = BF[(leg[BF].min(1) > .5) & (z[BF].max(1) < .40) & ((ft[BF].max(1) < .5) | (z[BF].min(1) > .030)) & (tv[BF].max(1) < .70)]; lf, _, (p_,) = compact(lf, v + normals(v, BF) * .0012); small.append((p_, lf, at('sock', lf), 'l'))
        n_ = 34; k_ = 25; T_ = np.linspace(0, 1, n_) ** 1.0; T_ = .5 - .5 * np.cos(np.pi * T_) * (1 - .0 * T_); near_ = [abs(t_ - (lo + (hi - lo) * np.clip(x, .06, .93))) < .014 for x in T_]; sm = lambda q: np.convolve(np.r_[q[:1].repeat(3), q, q[-1:].repeat(3)], np.ones(7) / 7, 'valid'); L_, R_, top = [sm(np.array([f(m) for m in near_])) for f in (lambda m: w_[m].min() - .0045, lambda m: w_[m].max() + .0045, lambda m: Q[m, 2].max() + .004)]; mid_, half = (L_ + R_) / 2, (R_ - L_) / 2
        cap = np.sqrt(np.clip(1 - np.clip(1 - T_ / .13, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip(1 - (1 - T_) / .20, 0, 1) ** 2.2, 0, 1)); half = half * np.maximum(cap, .02); top = np.where(T_ > .5, np.minimum(top, .062 - .055 * np.clip((T_ - .5) / .5, 0, 1) ** 1.3 + .004), top); rim_ = np.interp(T_, [0, .10, .30, .50, .60, .66, 1], [.056, .055, .037, .036, .044, .080, .2]); full = np.maximum(np.minimum(top, .075), .020) * np.maximum(cap, .25) ** .35
        rows = []
        for i in range(n_):
            H_ = full[i]; an = np.linspace(-1, 1, k_); hh = min(rim_[i], H_); up = np.arcsin(np.clip(2 * hh / H_ - 1, -1, 1) ** 1.0) if hh < H_ else np.pi / 2; an = an * (np.pi / 2 + up); c_, s_ = np.sin(an), -np.cos(an); x_ = mid_[i] + half[i] * np.sign(c_) * abs(c_) ** .72; y_ = H_ / 2 + H_ / 2 * np.sign(s_) * abs(s_) ** np.where(s_ < 0, .45, 1.0); rows.append(np.concatenate([(lo + (hi - lo) * T_[i]) * d + x_[:, None] * e, y_[:, None]], 1))
        P_ = np.stack(rows); f_ = np.array([(i * k_ + j, i * k_ + j + 1, (i + 1) * k_ + j + 1, (i + 1) * k_ + j) for i in range(n_ - 1) for j in range(k_ - 1)]); P_ = P_.reshape(-1, 3); m_ = normals(P_, f_); f_ = f_ if (m_[P_[:, 2] < .004][:, 2]).mean() < 0 else f_[:, ::-1]; small.append((P_, f_, at('shoe', f_), 'l'))
    SP, SG, SU, ST, SW, SN = [D['p']], [D['G']], [D['uv']], [], [], []; S_, n1 = pickle.load(open(OUT + 'skinS.pkl', 'rb')); Wsk = np.zeros((len(D['p']), NB)); Wsk[:N0] = S_ @ Wb; Wsk[N0:, 4] = 1; SW.append(Wsk); SN.append(np.concatenate([n1, normals(D['p'], D['G'])[N0:]])); off = len(D['p'])
    for t in small: p_, f_, u_, kind = t[:4]; u_ = at(t[4], f_) if u_ is None else u_; SP.append(p_); SG.append(f_ + off); SU.append(u_); off += len(p_); SN.append(normals(p_, f_)); w = near(p_, 6); (w.__setitem__(slice(None), np.eye(NB)[0]) if kind == 'l' else None); SW.append(w)
    P = np.concatenate(SP); hv = {k: body(m)['v'] for k, m in (('blink', BLINK), ('soft', SOFT))}; kept = put('skin', P, np.concatenate(SG), np.concatenate(SU), np.concatenate(SW), np.concatenate(SN))
    for k, w in hv.items():
        d = np.zeros((len(P), 3)); d[:N0] = S_ @ (w - v); out['skin.' + k] = d[kept]; print(k, 'moves', abs(d).max().round(4))
    # ---- eyes and hair
    E = np.load(OUT + 'skin.npz'); pe, fe, ue = join(*[(E[f'ball{k}.p'], E[f'ball{k}.f'], E[f'ball{k}.uv'][E[f'ball{k}.f']]) for k in 'lr']); w = np.zeros((len(pe), NB)); m = len(pe) // 2; w[:m, 5] = 1; w[m:, 6] = 1; put('eyes', pe, fe, ue, w); H = np.load(OUT + 'hair.npz'); hp = H['p'].astype(float); w = np.zeros((len(hp), NB)); w[:, 4] = 1; k_ = H['near']; w[k_] = near(hp[k_], 6); put('hair', hp, H['G'], H['uv'], w); out['hair.kind'] = H['kind']
    B = h['bone']; heads = [B[b[2]][0] if b[2] else E['eyel' if b[0] == 'eyeL' else 'eyer'] for b in BONES]; out['bones'] = np.array(heads); out['tips'] = np.array([B[b[2]][1] if b[2] else E['eyel' if b[0] == 'eyeL' else 'eyer'] for b in BONES]); rest = h['rests']; out['turns'] = np.array([h['G'][b[2]][0] if b[2] else h['G']['head'][0] for b in BONES])
    np.savez(OUT + 'parts.npz', **out); print({k: len(out[k + '.f']) for k in ('skin', 'eyes', 'hair', 'dress', 'cardigan')}, round(time.time() - t0, 1))
if __name__ == '__main__' and sys.argv[1] == 'glb':
    from gltf import write; D, A = np.load(OUT + 'parts.npz'), np.load(OUT + 'ao.npz'); prims = []; Y = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
    # the skin's picture, with the last few places of plain colour
    col, rough, nm = [np.array(Image.open(OUT + f'skin_{k}.png')) for k in 'crn']; HT, W = rough.shape; r = np.random.default_rng(3); g = r.normal(0, 1, (HT, W))
    for k, (c, ro, sp) in {'sock': ((.255, .150, .098), .62, .05), 'shoe': ((.022, .017, .015), .38, .10), 'linen': ((.31, .295, .245), .85, .03), 'pearl': ((.62, .57, .47), .22, .04), 'horn': ((.10, .058, .032), .30, .12)}.items():
        a, b = PLACE[k]; s = np.s_[int((1 - b - .035) * HT):int((1 - b + .035) * HT), int((a - .025) * W):int((a + .025) * W)]; col[s] = srgb(np.clip(np.array(c) * (1 + sp * g[s][..., None]), 0, 1)) * 255; rough[s] = ro * 255; nm[s] = (128, 128, 255)
    orm = np.stack([np.full_like(rough, 255), rough, np.zeros_like(rough)], -1); m = np.zeros((HT, W), bool)
    for k in ('gold', 'gold2'): import face; a, b = face.PATCH[k]; orm[int((1 - b - .035) * HT):int((1 - b + .035) * HT), int((a - .024) * W):int((a + .024) * W), 2] = 235
    img = {'skin': png(col), 'skin_n': png(nm), 'skin_r': png(np.asarray(Image.fromarray(orm).resize((W // 2, HT // 2)))), **{k: open(OUT + f + '.png', 'rb').read() for k, f in (('eye', 'eye'), ('hair', 'hair'), ('print', 'print'), ('knit', 'knit_c'), ('knit_n', 'knit_n'))}}
    pbr = lambda **k: dict(metallicFactor=0, roughnessFactor=1, **k); mats = [dict(name='skin', pbrMetallicRoughness=dict(metallicFactor=1, roughnessFactor=1, baseColorTexture='skin', metallicRoughnessTexture='skin_r'), normalTexture='skin_n'), dict(name='eyes', pbrMetallicRoughness=pbr(baseColorTexture='eye')), dict(name='hair', pbrMetallicRoughness=pbr(baseColorTexture='hair'), alphaMode='BLEND', doubleSided=True), dict(name='dress', pbrMetallicRoughness=pbr(baseColorTexture='print'), doubleSided=True), dict(name='cardigan', pbrMetallicRoughness=pbr(baseColorTexture='knit'), normalTexture='knit_n', doubleSided=True)]
    for i, k in enumerate(('skin', 'eyes', 'hair', 'dress', 'cardigan')):
        P, F, uv, w, n, ao = (D[f'{k}.{q}'] for q in ('p', 'f', 'uv', 'w', 'n')) if 0 else [D[f'{k}.{q}'] for q in ('p', 'f', 'uv', 'w', 'n')] + [A[k]]; key = np.concatenate([F.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 8192)], 1).astype('i8'); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]; inv = inv.reshape(-1, 4); tri = np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]); jn, wt = top4(w[vi]); ao = ao[vi]
        c = {'skin': .12 + .88 * ao, 'eyes': np.clip(.20 + ao * 1.25, 0, 1), 'hair': .15 + .85 * ao, 'dress': .10 + .90 * ao, 'cardigan': .10 + .90 * ao}[k]; prims.append(dict(name=k, pos=Y(P[vi]), nor=Y(n[vi]), uv=uv.reshape(-1, 2)[first], col=np.repeat(c[:, None], 3, 1), tri=tri, joints=jn, weights=wt, mat=i, targets={q: Y(D[f'skin.{q}'][vi]) for q in ('blink', 'soft')} if k == 'skin' else None))
    # how the right arm hangs, and how it gets up: turns of every bone in the world, from the pose the model is built in
    h = body(); M = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); from scipy.spatial.transform import Rotation as Rn
    def turns(way):
        T = standing(h, way); g = turned({**h, 'v': h['rest'], 'bone': h['rests']}, T)[2]; return {b[0]: Rn.from_matrix(M @ g[b[2]][0] @ h['G'][b[2]][0].T @ M.T).as_quat().round(5).tolist() for b in BONES if b[2] and b[0] in ('collar', 'arm', 'fore', 'hand') or b[0][-1] in '12'}
    hinge = Y(D['turns'][NAMES.index('hand')] @ (h['rests']['index_01_r'][0] - h['rests']['pinky_01_r'][0])); extras = dict(hang=turns('hang'), mid=turns('mid'), hinge=(-hinge / np.linalg.norm(hinge)).round(5).tolist(), tip=Y(D['tips'][NAMES.index('middle2')]).round(4).tolist()); par = {b[0]: b[1] for b in BONES}
    write(OUT + 'f-woman.glb', [(b, NAMES.index(par[b]) if par[b] else -1, Y(q)) for b, q in zip(NAMES, D['bones'])], prims, img, mats, extras); print({p['name']: (len(p['pos']), len(p['tri'])) for p in prims}, os.path.getsize(OUT + 'f-woman.glb') >> 10, 'KB')
