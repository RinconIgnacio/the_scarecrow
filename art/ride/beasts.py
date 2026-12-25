# From the forms of herd.py to few triangles and two pictures. art/b.sh ride/beasts.py -- mesh, python -I art/ride/unwrap.py, -- out, -- bake horse 0, -- bake horse 1, -- bake horse 2, -- bake bull 0 ... (each does a third of one of them and keeps it in out/), then python -I art/ride/beasts_pic.py puts the pictures together
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from herd import *
import bpy
S = 2048; NAMES = list(HERD); MANY = dict(horse=1060, bull=1000, rooster=1060, pig=880, hare=880); arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['mesh']
def half(name): # one side of him, x from 0
    g = lambda p: HERD[name](p).d; lo, hi = BOX[name]; h = .0068; P, F = grown(g, (-1.5 * h, lo[1], lo[2]), (hi[0] + .06, hi[1], hi[2]), h); F = F[(P[F][:, :, 0] > -h * .4).all(1)]; ids = np.unique(F); m = -np.ones(len(P), int); m[ids] = np.arange(len(ids)); P, F = P[ids], m[F]; P[np.abs(P[:, 0]) < h * .3, 0] = 0; P = onto(g, P, 3); p, t = fewer(P, F, MANY[name]); e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); rim = np.unique(u[c == 1]); p = onto(g, p, 2, .003); p[rim, 0] = 0; p[:, 0] = np.maximum(p[:, 0], 0); N = unit(slope(g, p, .003)); fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); t = t if (fn * N[t[:, 0]]).sum() > 0 else t[:, ::-1]; print(name, len(t), 'rim', len(rim), round(time.time() - T0, 1), flush=True); return p, t, N
if arg[0] == 'marks': z = np.load(OUT + 'halves.npz'); np.savez(OUT + 'marks.npz', **{n: np.abs(HERD[n](z[n + '_P'][z[n + '_F']].mean(1), True).c - P_['mane']).sum(1) < .004 for n in NAMES}); print('marks')
elif arg[0] == 'mesh':
    all_ = {n: half(n) for n in NAMES}; np.savez(OUT + 'halves.npz', **{n + '_' + k: v for n in NAMES for k, v in zip('PFN', all_[n])})
    np.savez(OUT + 'marks.npz', **{n: np.abs(HERD[n](all_[n][0][all_[n][1]].mean(1), True).c - P_['mane']).sum(1) < .004 for n in NAMES})
elif arg[0] == 'out':
    z = np.load(OUT + 'beasts.npz')
    for n in NAMES: # out into the file: corners, light, where paint goes first
        p, t, N, u = (z[n + '_' + k] for k in 'PFNU'); u = u.reshape(-1, 2); f = t.reshape(-1); s = make(p[f], N[f], p[f][:, :2], np.arange(len(f)).reshape(-1, 3), 'beast', 0xffffff); s = of(s, 'beast'); s.C[:, 5:7] = u; s.U = np.stack([s.P[:, 2] + 1 + s.P[:, 0] * .8, s.P[:, 1] + 1 + s.P[:, 0] * .5], 1) * 1.05; mir = Soup(s.P * [-1, 1, 1], s.N * [-1, 1, 1], s.U, s.C, s.K, s.F[:, ::-1]); s = dark(s, [s, mir], reach=.14, k=1.2); lo, hi = BOX[n]; s.C[:, 4] = np.clip(.35 + .5 * soft(hi[2] - .16, hi[2], s.P[:, 2]) + .5 * soft(lo[1] + .16, lo[1], s.P[:, 1]) + .4 * np.exp(-norm((s.P - [0, .15, 0]) / [.10, .05, .13]) ** 2), 0, 1); write(n, s)
    close('beasts')
else:
    n, part = arg[1], int(arg[2]); z = np.load(OUT + 'beasts.npz'); P, F, N, U = (z[n + '_' + k] for k in 'PFNU'); uv = U * S; own = -np.ones((S, S), int); B = np.zeros((S, S, 3)); pad = 5.2
    for i, q in enumerate(uv): # every texel looks for its triangle, a few beyond the edge too
        lo = np.maximum(np.floor(q.min(0) - pad), 0).astype(int); hi = np.minimum(np.ceil(q.max(0) + pad), S - 1).astype(int); x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); c = np.stack([x + .5, y + .5], -1); a, b = q[1] - q[0], q[2] - q[0]; dt = a[0] * b[1] - a[1] * b[0]
        if abs(dt) < 1e-6: continue
        d = c - q[0]; v = (d[..., 0] * b[1] - d[..., 1] * b[0]) / dt; w = (a[0] * d[..., 1] - a[1] * d[..., 0]) / dt; u = 1 - v - w; h = np.abs(dt) / np.array([np.linalg.norm(q[2] - q[1]), np.linalg.norm(b), np.linalg.norm(a)]); out_ = np.maximum.reduce([-u * h[0], -v * h[1], -w * h[2]]); k = out_ < pad; Y_, X_ = y[k], x[k]; o_ = out_[k]; prev = DIST[Y_, X_] if i else None
        if not i: DIST = np.full((S, S), 9.); prev = DIST[Y_, X_]
        g = o_ < prev - 1e-6; Y_, X_ = Y_[g], X_[g]; DIST[Y_, X_] = np.maximum(o_[g], 0); own[Y_, X_] = i; B[Y_, X_] = np.stack([u[k][g], v[k][g], w[k][g]], 1)
    Y_, X_ = (q[part::3] for q in np.nonzero(own >= 0)); t = F[own[Y_, X_]]; b = B[Y_, X_][:, :, None]; p = (P[t] * b).sum(1); col = np.zeros((len(p), 3)); al = np.zeros(len(p)); nn = np.zeros((len(p), 3)); fd = lambda q: HERD[n](q).d
    for i in range(0, len(p), 60000):
        q = p[i:i + 60000]; g = unit(slope(fd, q, .0016)); 
        for _ in range(2): q = q - np.clip(fd(q), -.006, .006)[:, None] * g * .9
        nn[i:i + 60000] = unit(slope(fd, q, .0009)); f = HERD[n](q, True); col[i:i + 60000] = f.c; al[i:i + 60000] = f.w
    print(n, len(p), 'texels', round(time.time() - T0, 1)); np.savez(OUT + f'bake_{n}{part}', y=Y_, x=X_, c=col.astype('f4'), a=al.astype('f4'), n=nn.astype('f4'), d=DIST[Y_, X_].astype('f4'))
