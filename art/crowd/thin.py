"""What nobody can see goes, the rest gets by with few triangles: python thin.py id ... -> out/<id>.fine.pkl (all of it) and .low.pkl (which triangles stay)"""
import json, subprocess
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree, ConvexHull
from outfit import *
from outfit import tuck as beneath
WANT = dict(mother=8900, lantern=7280, he=6300, she=7000, guitar=6700, basket=8250, jaguar=7800, cane=6100, crouch=5600, cup=6550, seller=6700, candle=6950, hat=5500)
def normal_of(x, F, weld=None):
    F_ = F if weld is None else weld[F]; n = np.zeros((len(x), 3)); f = np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]]); [np.add.at(n, F_[:, i], f) for i in range(3)]; return unit(n if weld is None else n[weld])
def weld_of(*X_): q = np.round(np.concatenate(X_, 1) * 4096).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); return i[inv.ravel()]
def split_skin(q):
    """Arms, head and legs apart: hands need more, a face behind a mask less"""
    g = np.stack([q.W[:, 5:11].sum(1), q.W[:, 3:5].sum(1) + q.W[:, 1:3].sum(1), q.W[:, [0, *range(11, 17)]].sum(1)], 1).argmax(1); f = g[q.F]; k = np.where((f == f[:, :1]).all(1), f[:, 0], f.max(1)); o = []
    for i, n in enumerate(('arms', 'face', 'legs')): F = q.F[k == i]; u, inv = np.unique(F, return_inverse=True); o.append(Part(n, inv.reshape(-1, 3), q.uv[u], {p: x[u] for p, x in q.X.items()}, q.W[u], 'skin', 'skin', 0, q.tint[u]))
    return o
def calm(q, sharp=.72, turns=48):
    """Cloth that was caught between an arm and the hip is a knot of blades. Only where it is folded too sharply, it gives way until it is not"""
    w = weld_of(*q.X.values()); f = w[q.F]; n = len(q.uv); e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); A.data[:] = 1; D = 1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1); B = csr_matrix((np.ones(f.size), (f.T.ravel(), np.tile(np.arange(len(f)), 3))), (n, len(f))); C = np.maximum(np.asarray(B.sum(1)).ravel(), 1)
    for p, x in q.X.items():
        x = x.copy()
        for _ in range(turns):
            s = (np.linalg.norm(B @ unit(np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]])), axis=1) / C < sharp) & (C > 1)
            if not s.any(): break
            s |= A @ s > 0; x[s] += .7 * (((A @ x) * D[:, None])[s] - x[s])
        q.X[p] = x[w]
def off(q, skin):
    """Cloth lies on a hand, never in it. Where it became so smooth that a finger came through, it goes back to where it fell"""
    hv = np.flatnonzero(hands(skin.W)); w_ = weld_of(*q.X.values())
    for p, x in q.X.items():
        r, H, x = q.raw[p], skin.X[p][hv], x.copy(); t0, _, d0 = fast.near(r, q.F, H, .03)
        for _ in range(5):
            t, _, d = fast.near(x, q.F, H, .03); m = (t0 >= 0) & (t >= 0) & (np.sign(d0) * d < .0018); b = np.zeros(len(x), bool); b[w_[q.F[t[m]]]] = True; b[w_[q.F[b[w_[q.F]].any(1)]]] = True; b = b[w_]
            if not m.any() or np.allclose(x[b], r[b]): break
            x[b] = r[b]
        q.X[p] = x
def hem(q, shoe, J, T, side, gap=.008):
    """Trousers fell on a bare foot, and the heel of the shoe came through them. There they go straight out until they lie on it, and what hangs beside goes along"""
    w_ = weld_of(*q.X.values()); f = w_[q.F]; n = len(q.uv); e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); A.data[:] = 1; A = csr_matrix(A.multiply(1 / np.maximum(np.asarray(A.sum(1)), 1)))
    for p, x in q.X.items():
        s, y, (R, t) = shoe.X[p], x[w_].copy(), T[p]['foot_' + side]; a, up, on = R @ J['foot_' + side] + t, unit(R @ V(0, 1, 0)), unit(R @ V(0, 0, 1)); leg = np.linalg.norm(y - a, axis=1) < .16
        if not leg.any(): continue
        if (low := y[leg, 1].min()) < .012: k = leg & (y[:, 1] < .11); y[k, 1] = .012 + (y[k, 1] - low) * (.11 - .012) / (.11 - low) # it fell through the ground
        k = (s - a) @ on < .055; top = s[k & ((s - a) @ up > ((s - a) @ up)[k].max() - .015)]; h = ConvexHull(np.concatenate([s[k], a + (top - a) * .8 + up * .05])).equations; r = y - a; r = unit(r - np.outer(r @ up, up)); d, c = y @ h[:, :3].T + h[:, 3] - gap, r @ h[:, :3].T; hit = leg & (d < 0).all(1) & (r @ on < .45); D = r * np.where(c > 1e-6, -d / np.maximum(c, 1e-6), 9.).min(1)[:, None] * hit[:, None]
        c = s[shoe.F].mean(1) - a - up * (((s - a) @ up).min() + .035); c -= np.outer(np.clip(c @ on, 0, .12), on); F = np.where(((c * np.cross(s[shoe.F[:, 1]] - s[shoe.F[:, 0]], s[shoe.F[:, 2]] - s[shoe.F[:, 0]])).sum(1) < 0)[:, None], shoe.F[:, ::-1], shoe.F); N = normal_of(s, F, weld_of(s)) # lining and leather, both look out
        for _ in range(4): # and off the rest of it, where it only just comes through
            t_, w, d = fast.near(s, F, y + D, .014); m = (t_ >= 0) & (d < gap * .6)
            if not m.any(): break
            D[m] += unit((N[F[t_[m]]] * w[m][..., None]).sum(1)) * (gap * .6 - d[m])[:, None]; hit |= m
        E = D.copy()
        for _ in range(24): E = np.where(hit[:, None], D, .93 * (A @ E))
        q.X[p] = (y + E)[w_]
def give(ps, poses, gap=.0015):
    """The same once more for the few triangles: a cloth that covers a hand, or lies under one, gives way"""
    a = next(q for q in ps if q.name == 'arms'); F = a.low[hands(a.W)[a.low].all(1)]
    if not len(F): return
    for p in poses:
        x = a.thin[p]; H = np.concatenate([x[np.unique(F)], x[F].mean(1), *(x[F[:, [i, i - 1]]].mean(1) for i in range(3))])
        for o in ps:
            if getattr(o, 'raw', None) is None or not len(o.low): continue
            w_ = weld_of(o.thin[p]); t0, _, d0 = fast.near(o.X[p], o.all, H, .02); s = np.sign(d0); c = lambda x, F: unit(np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]])); n0 = c(o.X[p], o.all)[t0]
            for _ in range(6):
                t, _, d = fast.near(o.thin[p], o.low, H, .02); need = gap - s * d; m = (t0 >= 0) & (t >= 0) & (need > 0) & ((c(o.thin[p], o.low)[t] * n0).sum(1) > .3)
                if not m.any(): break
                go = np.zeros(len(w_)); [np.maximum.at(go, w_[o.low[t[m], i]], need[m]) for i in range(3)]; side = np.zeros(len(w_)); [np.add.at(side, w_[o.low[t[m], i]], -s[m]) for i in range(3)]; o.thin[p] = o.thin[p] + normal_of(o.thin[p], o.low, w_) * (np.sign(side) * np.minimum(go, .006))[w_][:, None]
LIFTED = ('seller', 'guitar', 'lantern', 'he', 'basket', 'cane', 'jaguar') # their masks come up
MUCH = dict(face=1.6, poncho=.8, sash=.5, legs=.9, hat=.8, glass=1., tin=.8, guitar=.7, basket=1., flowers=1.3, skirt=1., scarf=.7, chain=.5, mug=.6, wax=.6, flame=.3)
OWN = dict(mother=dict(shawl=.42, blouse=.8, skirt=2.4, apron=.8), cup=dict(shirt=.6)) # she stands right behind the child, and nobody sees the hem of her skirt from near
HAIR = dict(lantern=.005, basket=.006, hat=.0036, guitar=.0036, seller=.0036) # how round a head is: less under a hat, .002 for everybody else
ROUNDS = 9
def hurts(q, poses):
    """Where the few triangles are too far from the many, or look the other way, in either pose: the worst of each neighbourhood"""
    if q.kind not in ('cloth', 'wool') and q.name != 'arms' or q.name == 'flowers' or not len(q.low): return np.zeros(0, int)
    u = np.unique(q.F); far, o = .0055 if q.name == 'arms' else .011, []
    for p in poses:
        x = q.X[p]; tri, w, d = fast.near(x, q.low, x[u], .06); a = x[q.low]; n = unit(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); b = np.where(tri < 0, .06, np.abs(d)) / far + ((n[tri] * normal_of(x, q.F)[u]).sum(1) < -.2) * (np.abs(d) > .002); t = cKDTree(x[u]); out = np.zeros(len(u), bool)
        for i in np.argsort(-b):
            if b[i] < 1: break
            if not out[i]: out[t.query_ball_point(x[u[i]], .018)] = True; o.append(u[i])
    return np.unique(np.array(o, int))
def tuck(ps, poses, deep=.0045):
    """Few triangles cut corners. What lies under a cloth goes a little deeper there, or it would come through"""
    for q in ps: q.thin = {p: x.copy() for p, x in q.X.items()}
    at = lambda N, F, t, w: unit((N[F[t]] * w[..., None]).sum(1)); mid = lambda x, F: np.concatenate([x[np.unique(F)], x[F].mean(1), *(x[F[:, [i, i - 1]]].mean(1) for i in range(3))])
    for p in poses:
        for o in reversed(ps):
            if o.kind not in ('cloth', 'wool') or not len(o.low) or o.name.startswith(('bow', 'tie', 'flowers')): continue
            M, N = normal_of(o.X[p], o.all, weld_of(o.X[p])), normal_of(o.thin[p], o.low, weld_of(o.thin[p]))
            for q in ps:
                if q is o or not len(q.low) or q.kind not in ('cloth', 'wool', 'skin') and q.name not in ('belt', 'shoe_l', 'shoe_r'): continue
                u = np.unique(q.low); n = normal_of(q.X[p], q.all, weld_of(q.X[p])); t, w, d = fast.near(o.X[p], o.all, q.X[p][u], .02); near = (t >= 0) & ((at(M, o.all, t, w) * n[u]).sum(1) > .3); under = near & (d < -.0003)
                if under.sum() < .7 * near.sum() or not under.any(): continue # it lies over that one
                far = cKDTree(q.X[p][u[~under]]).query(q.X[p][u[under]])[0] / .035 if (~under).any() else 1.; q.W[u[under]] += ((o.W[o.all[t]] * w[..., None]).sum(1)[under] - q.W[u[under]]) * np.clip(far, 0, 1)[..., None] * ((q.name, o.name) != ('trousers', 'poncho')) # and it goes where the cloth goes, or a breath would bring it out. Not the legs of the one who runs
                dip = .009 if q.kind == 'skin' else deep; w_ = weld_of(q.X[p]); hid = np.zeros(len(q.uv), bool); hid[w_[u[under]]] = True; hid = hid[w_] & ~(hands(q.W) & (q.kind == 'skin')) # a finger that is pushed turns into a splinter
                for _ in range(4):
                    x = q.thin[p]; go = np.zeros(len(x)); v = u[hid[u]]; t, w, d = fast.near(o.thin[p], o.low, x[v], .03); m = (t >= 0) & (d > -dip) & ((at(N, o.low, t, w) * n[v]).sum(1) > .3); go[v[m]] = d[m] + dip # its corners under the cloth
                    c, C = mid(o.thin[p], o.low), mid(N, o.low); t, w, d = fast.near(x, q.low, c, .02); m = (t >= 0) & (d < dip) & ((at(n, q.low, t, w) * unit(C)).sum(1) > .3); [np.maximum.at(go, q.low[t[m], i], dip - d[m]) for i in range(3)] # the cloth's corners over it
                    go = np.minimum(np.where(hid, go, 0), .010); g = np.zeros(len(x)); np.maximum.at(g, w_, go); x -= n * g[w_][:, None]
                    if go.max() < .0005: break
def thin(id):
    h, T, ps = outfit(id)
    q = ps[0]; q.F = q.F[~(q.W[:, [11, 12, *(() if id in ('he', 'she') else (5, 6)), *((0, 1, 2) if id == 'crouch' else ())]].sum(1) > .55)[q.F].any(1)] # thighs, arms down to the elbow, and the breast of who has it shut up to the neck
    if any(q.name == 'shoe_l' and q.paint == 'shoes' for q in ps): q = ps[0]; q.F = q.F[~(q.tall < .092)[q.F].any(1)] # nobody looks into his shoes
    if id == 'crouch': q = next(q for q in ps if q.name == 'trousers'); x = q.X['photo']; k = ~((x[:, 1] > .82) & (x[:, 2] > -.02))[q.F].all(1); q.F, q.isle = q.F[k], q.isle[k]; ps = [o for o in ps if o.name != 'belt'] # they came through his coat
    if id == 'crouch': # and out of it at the small of his back, where he bends, the trousers
        c = next(q for q in ps if q.name == 'jacket'); C = c.X['frozen']; e = np.sort(np.concatenate([weld_of(C)[c.F][:, [i, i - 1]] for i in range(3)]), 1); _, i, k = np.unique(e, axis=0, return_inverse=True, return_counts=True); rim = (k[i.ravel()].reshape(3, -1) == 1).any(0); N = normal_of(C, c.F, weld_of(C))
        x = q.X['frozen']; t, w, d = fast.near(C, c.F, x, .04); n = unit((N[c.F[t]] * w[..., None]).sum(1)); m = (t >= 0) & ~rim[t] & (d > -.008) & (n @ V(0, .7, -.7) > .2); x[m] -= n[m] * (d[m] + .008)[:, None]
    for q in ps:
        if hasattr(q, 'isle'): calm(q); q.name in ('shawl', 'poncho') and off(q, ps[0]); beneath(ps[0], q, T)
    if (q := next((q for q in ps if q.name == 'trousers'), None)): [hem(q, o, h['J'], T, o.name[-1]) for o in ps if o.name in ('shoe_l', 'shoe_r')]
    ps = split_skin(ps[0]) + ps[1:]; poses = list(T); n0 = np.cumsum([0] + [len(q.uv) for q in ps]); F = np.concatenate([q.F + a for q, a in zip(ps, n0)]); seen = np.zeros(n0[-1]); ao = {}
    for p in poses:
        X_ = np.concatenate([q.X[p] for q in ps]); w = weld_of(X_); N = normal_of(X_, F, w); g = V((-6, 0, -6), (6, 0, -6), (6, 0, 6), (-6, 0, 6)); X2, F2 = np.concatenate([X_, g - [0, .002, 0]]), np.concatenate([F, np.array([[0, 2, 1], [0, 3, 2]]) + len(X_)]); a = [fast.sky(X2, F2, X_, k * N, 96, 6., .0025, False) for k in (1, -1)]; seen = np.maximum(seen, np.maximum(*a)); ao[p] = [fast.sky(X2, F2, X_, k * N, 48, .22, .004) for k in (1, -1)]
    over = [q for q in ps if q.kind in ('cloth', 'wool')]; Fo = np.concatenate([q.F + a for q, a in zip(over, np.cumsum([0] + [len(q.uv) for q in over]))]); bad = []
    for q, a in zip(ps, n0):
        s = seen[a:a + len(q.uv)]; q.all = q.F; keep = s[q.F].max(1) > (.004 if q.name == 'face' else .035 if q.kind == 'skin' and id != 'mother' else .012); hand = hands(q.W); keep |= (hand & (s > 0))[q.F].any(1); near = np.zeros(len(q.uv), bool); near[q.F[keep]] = True; w_ = weld_of(*q.X.values()); on = np.zeros(len(q.uv), bool); np.logical_or.at(on, w_, near); keep |= (q.kind in ('cloth', 'wool')) & on[w_][q.F].any(1); keep |= (cKDTree(q.X[poses[-1]][near]).query(q.X[poses[-1]])[0] < .022)[q.F].all(1) if q.name == 'arms' else False; q.F = q.F[keep]; q.isle = q.isle[keep] if hasattr(q, 'isle') else None; q.ao, q.back = ({p: ao[p][k][a:a + len(q.uv)] for p in poses} for k in (0, 1))
        if q.kind not in ('cloth', 'wool', 'skin', 'straw'): q.ao = {p: np.maximum(q.ao[p], q.back[p]) for p in poses} # of a solid thing one only sees the outside, whichever way it was wound
        if q.kind == 'skin' and len(q.F): # under a sleeve only the three fingers' breadth one looks into
            bare = hand.copy() # what holds cloth is not under it
            for p in poses: bare |= ~((d := fast.near(np.concatenate([o.X[p] for o in over]), Fo, q.X[p], .05)[2]) < -.0005)
            on = np.zeros(len(q.uv), bool); on[q.F] = True; b = np.flatnonzero(bare & on); bare |= np.min([cKDTree(q.X[p][b]).query(q.X[p])[0] for p in poses], 0) < (.055 if q.name == 'face' else .045) if len(b) else False; q.F = q.F[bare[q.F].any(1)]
    ps = [q for q in ps if len(q.F)]
    f = fast.OUT + id; stay = [np.zeros(len(q.uv), 'u4') for q in ps]
    for turn in range(ROUNDS):
        parts_, blob = [], []
        for q, l in zip(ps, stay):
            a, b_ = q.X[poses[-1]], q.X[poses[0]]; att = np.c_[b_, q.uv].astype('f4'); parts_.append(dict(name=q.name, n=len(a), k=5, t=len(q.F), size=float(np.ptp(a[np.unique(q.F)], axis=0).max()), uv=.0 if q.kind == 'skin' else .12, much=.42 if q.name == 'face' and id in LIFTED else .7 if q.name == 'face' and id in ('mother', 'candle') else OWN.get(id, {}).get(q.name) or MUCH.get(q.name.rstrip('0123456789-'), .7 if q.kind in ('leather', 'metal', 'wood') else 1.), fix=dict(hair=HAIR.get(id, .0020), arms=.0022 if id in ('he', 'she') else .0010 if id == 'mother' else .0017, **(dict(tin=.0010, glass=.0014, hat=.0016) if id == 'lantern' else dict(tin=.0016, glass=.0014) if id == 'jaguar' else dict(hat=.0024) if id == 'seller' else dict(guitar=.0022, hat=.0016) if id == 'guitar' else dict(hat=.0014) if id == 'hat' else dict(mug=.0011) if id == 'cup' else {})).get(q.name, 0), keep=q.name in ('flowers', 'wax', 'strings') or q.name.startswith('button'))); blob += [a.astype('f4').tobytes(), att.tobytes(), q.F.astype('u4').tobytes(), l.tobytes()]
        open(f + '.bin', 'wb').write(b''.join(blob)); json.dump(dict(bin=f + '.bin', out=f + '.idx', want=WANT[id], stay=True, parts=parts_), open(f + '.json', 'w')); r = json.loads(subprocess.run(['node', ME + '/thin.mjs', f + '.json'], check=True, capture_output=True, text=True).stdout); i = np.fromfile(f + '.idx', 'u4').reshape(-1, 3); c = np.cumsum([0] + r['counts'])
        for q, a, b_ in zip(ps, c[:-1], c[1:]): q.low = i[a:b_].astype(int)
        hurt = [hurts(q, poses) for q in ps]; bad.append(sum(len(k) for k in hurt))
        for l, k in zip(stay, hurt): l[k] = 1
    tuck(ps, poses); give(ps, poses)
    for (who, p), b in UNDER.items():
        if who == id: q = next(q for q in ps if q.name == 'arms'); m = q.W[:, BI[b]] > .5; c = T[p][b][0] @ h['J'][b] + T[p][b][1]; q.thin[p][m] = c + (q.thin[p][m] - c) * .25
    pickle.dump(dict(id=id, T=T, J=h['J'], parts=[q.__dict__ for q in ps], wheels=WHEELS.get(id)), open(f + '.fine.pkl', 'wb')); os.remove(f + '.bin'); os.remove(f + '.idx'); print(id, 'error', r['error'], 'bad', bad, 'seen', sum(len(q.F) for q in ps), {q.name: len(q.low) for q in ps}); return h, T, ps
if __name__ == '__main__':
    from PIL import Image
    for id in sys.argv[1:]:
        h, T, ps = thin(id); im = []
        for p in T:
            X_ = [(q.thin[p], q.low, q.tint[0] * .5 if q.kind in ('skin', 'hair') else COL[q.kind]) for q in ps]; im += [show(X_, (1.3, 1.45, 3.7), (0, .92, .05), 31, (300, 520)), show(X_, (-2., 1.4, -3.3), (0, .92, .05), 31, (300, 520), lamp=(-2, 3, -3))]
        Image.fromarray(np.concatenate(im, 1)).save(f'{fast.OUT}{id}.low.jpg', quality=88)
