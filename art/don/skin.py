"""His skin for the game: the coarse mesh that is shipped and one picture for head, throat, both hands and the eyes. python skin.py -> out/low.pkl, out/skin.png (colour), out/skin_n.png (red, green: normals for the frame three.js makes from the derivatives of uv; blue: how rough)."""
import pickle, time
from flesh import *
from sit import sit
from people import eye_picture, finer
from kitpaint import noise as cloud, raster, bleed, lin, srgb, png
from scipy.ndimage import gaussian_filter as blur, map_coordinates
from PIL import Image
t0 = time.time(); say = lambda *a: print(*a, round(time.time() - t0, 1), flush=True); SZ = 1024; unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); r = np.random.default_rng(8)
STOCK = ME + '/../../../assets-staging/house/don/'; m = np.load(OUT + 'skin.npz'); h = sit(man()); RH = h['G']['head'][0]
# Where the islands of MakeHuman's picture lie in his: left, top, pixels per unit, x, y
ISLE = {'head': (.6405, .1815, 1518, 2, 3), 'r': (.3605, .8025, 2300, 562, 4), 'l': (.5695, .8035, 2300, 562, 436), 'throat': (.262, .033, 690, 547, 868)}
def place(uv, k): u, v, s, x, y = ISLE[k]; return np.stack([(uv[..., 0] - u) * s + x, (1 - uv[..., 1] - v) * s + y], -1) # pixels, y down
EYE, DARK = (712, 870, 148), (880, 900) # the eye: left, top, size
def isle_of(uv, F): c = uv[F].mean(1); return np.where(c[:, 0] < .62, 'throat', 'head')
def bare(uv, F, R, f): i = isle_of(uv, F); C = R[f].mean(1); return (i == 'head') | (abs(C[:, 0]) < .066) & (C[:, 1] < 0) & (C[:, 2] > 1.33) # of his body only what the open collar shows
sock = lambda c: (c[:, 0] < .16) & (c[:, 1] > .53) & (c[:, 1] < .65); bag = lambda c: (c[:, 0] > .75) & (c[:, 0] < .93) & (c[:, 1] < .145)
# ---- fine: every little face laid into the picture
class Maps:
    def __init__(s, n): s.a = np.zeros((SZ * SZ, n)); s.w = np.zeros(SZ * SZ)
    def lay(s, px, F, FU, attr, M=3):
        g = (np.arange(M) + .5) / M; a, b = [q.ravel() for q in np.meshgrid(g, g)]; W = np.stack([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b], 1)
        for w in W: p = (px * w[None, :, None]).sum(1); A = (attr[F] * w[None, :, None]).sum(1); x, y = p[:, 0] - .5, p[:, 1] - .5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - i, y - j; [s.put(j + dj, i + di, A, (fx if di else 1 - fx) * (fy if dj else 1 - fy)) for di in (0, 1) for dj in (0, 1)]
    def put(s, j, i, A, w): ok = (i >= 0) & (i < SZ) & (j >= 0) & (j < SZ) & (w > 1e-3); k = j[ok] * SZ + i[ok]; w = w[ok]; s.w += np.bincount(k, w, SZ * SZ); [s.a.__setitem__((slice(None), c), s.a[:, c] + np.bincount(k, w * A[ok, c], SZ * SZ)) for c in range(A.shape[1])]
    def done(s): hit = s.w > .05; a = s.a / np.maximum(s.w, 1e-9)[:, None]; return bleed(a.reshape(SZ, SZ, -1), hit.reshape(SZ, SZ)), hit.reshape(SZ, SZ)
fine = Maps(10) # normal, upright place, seated height above the smooth surface (for hollows), vein, which part, ear
low = []; pos = []; off = 0
def rough_height(P, N, F, n=22): A = links(F, len(P)); q = P.copy(); [q.__setitem__(slice(None), .35 * q + .65 * (A @ q)) for _ in range(n)]; return ((P - q) * N).sum(1)
for k in ('head', 'l', 'r'):
    s = '' if k == 'head' else k; F, FU, U, F0, FU0, P, R, N = (m[(s or 'h') + x] for x in ('F', 'FU', 'U', 'F0', 'FU0', 'P', 'R', 'N')); c = U[FU].mean(1); ok = ~(sock(c) | bag(c)) & (bare(U, FU, R, F) if k == 'head' else True); H = rough_height(P, N, F); say(k, 'heights', np.percentile(H[np.unique(F)] * 1e3, [1, 50, 99]).round(2)); v = m[s + 'v'] if s else 0 * H
    attr = np.c_[N, R, H, v, np.full(len(P), {'head': 0, 'l': 1, 'r': 2}[k]), 0 * H]
    for i in (('head', 'throat') if k == 'head' else (k,)): q = ok & (isle_of(U, FU) == i if k == 'head' else True); fine.lay(place(U[FU[q]], i), F[q], FU[q], attr)
    c = U[FU0].mean(1); ok = ~sock(c) & (bare(U, FU0, R, F0) if k == 'head' else True); front = np.ones(len(c), bool)
    if k == 'head': y = P[F0].mean(1)[:, 1]; lip = P[F0[bag(c)]][:, :, 1].min(); front = ~bag(c) | (y < lip + .020)
    q = ok & front; low.append((k, F0[q], FU0[q], bag(U[FU0[q]].mean(1)), P, U, R))
A, hit = fine.done(); say('fine', hit.mean().round(3))
# ---- coarse: corners, triangles across the shorter way that keeps the shape
pos, nor, uv, tri, src, part, bagged, up = [], [], [], [], [], [], [], []
for k, F0, FU0, bg, P, U, R in low:
    a, b, c, d = P[F0].transpose(1, 0, 2); one = np.linalg.norm(a - c, axis=1) <= np.linalg.norm(b - d, axis=1); T = np.where(one[:, None, None], np.arange(6).reshape(1, 2, 3) * 0 + np.array([[0, 1, 2], [0, 2, 3]]), np.array([[0, 1, 3], [1, 2, 3]])); r3 = np.arange(len(F0))[:, None, None]; tp, tu = F0[r3, T].reshape(-1, 3), FU0[r3, T].reshape(-1, 3); isl = np.repeat(isle_of(U, FU0) if k == 'head' else np.full(len(F0), k), 2); bb = np.repeat(bg, 2)
    key = np.stack([tp.ravel(), tu.ravel(), np.repeat(np.where(bb, 1, 0), 3)], 1); q, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); n = normals(P, np.c_[tp, tp[:, 2]]); px = np.where((q[:, 2] > 0)[:, None], np.array(DARK, float), 0); il = np.repeat(isl, 3)[first]
    for i in set(il.tolist()): w = (il == i) & (q[:, 2] == 0); px[w] = place(U[q[w, 1]], i)
    tri.append(inv.reshape(-1, 3) + sum(map(len, pos))); pos.append(P[q[:, 0]]); nor.append(n[q[:, 0]]); uv.append(np.stack([px[:, 0] / SZ, 1 - px[:, 1] / SZ], 1)); src.append(q[:, 0]); part.append(np.full(len(q), {'head': 0, 'l': 1, 'r': 2}[k])); bagged.append(q[:, 2]); up.append(R[q[:, 0]])
pos, nor, uv, src, part, bagged, up, tri = (np.concatenate(q) for q in (pos, nor, uv, src, part, bagged, up, tri)); say('coarse', len(pos), 'points', len(tri), 'triangles')
# his mouth is cut off behind the lips and closed there, or one looks through it at his collar
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
b = tri[bagged[tri].min(1) > 0]; e = np.concatenate([b[:, [0, 1]], b[:, [1, 2]], b[:, [2, 0]]]); _, k, n = np.unique(np.sort(src[e], 1), axis=0, return_index=True, return_counts=True); e = e[k[n == 1]]; w = src[e]; w = connected_components(coo_matrix((np.ones(len(w)), w.T), shape=[src.max() + 1] * 2), directed=False)[1][w[:, 0]]; e = e[w == max(set(w), key=lambda q: pos[e[w == q]][..., 1].mean())]
c = pos[e].mean((0, 1)); k = e[abs(pos[e[:, 0]] - c)[:, 2].argmin(), 0]; tri = np.concatenate([tri, np.c_[e[:, ::-1], np.full(len(e), len(pos))]]); pos, nor, uv, src, part, bagged, up = (np.concatenate([q, [v]]) for q, v in ((pos, c + [0, .003, 0]), (nor, [0, -1., 0]), (uv, uv[k]), (src, src[k]), (part, 0), (bagged, bagged[k]), (up, up[k]))); say('mouth closed, corners', len(e), 'at', c.round(4))
# the hands with fewer corners: nobody counts them, and hair and wool need theirs
import subprocess, os
def fewer(pick, target, name):
    d = OUT + name; os.makedirs(d, exist_ok=True); g = tri[pick]; u, inv = np.unique(g, return_inverse=True); pos[u].astype('f4').tofile(d + '/pos.f32'); uv[u].astype('f4').tofile(d + '/uv.f32'); inv.reshape(-1).astype('u4').tofile(d + '/tri.u32'); print(subprocess.run(['node', ME + '/../her/simp.mjs', d, str(target)], capture_output=True, text=True, check=True).stdout.strip()); return u[np.fromfile(d + '/out.u32', 'u4').reshape(-1, 3)]
tp = part[tri[:, 0]]; tb = bagged[tri[:, 0]] > 0; tri = np.concatenate([tri[(tp == 0) & ~tb], fewer((tp == 0) & tb, 110, 'bag'), fewer(tp == 1, 1950, 'hand1'), fewer(tp == 2, 1950, 'hand2')]); u, inv = np.unique(tri, return_inverse=True); pos, nor, uv, src, part, bagged, up = (q[u] for q in (pos, nor, uv, src, part, bagged, up)); tri = inv.reshape(-1, 3); say('fewer', len(pos), len(tri))
# the frame of three.js at every pixel: cross(e2, N) du1 + cross(N, e1) du2 and the same for v, both over the longer of the two
e1, e2 = pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]; d1, d2 = uv[tri[:, 1]] - uv[tri[:, 0]], uv[tri[:, 2]] - uv[tri[:, 0]]; flat = np.arange(3 * len(tri)); per = lambda x: np.repeat(x, 3, 0); clean = bagged[tri].max(1) == 0; ar = np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1, keepdims=True), 1e-12)
at, on = raster(uv[tri.ravel()], flat.reshape(-1, 3)[clean], np.c_[nor[tri.ravel()], per(e1), per(e2), per(d1), per(d2), per(ar)].astype('f4'), SZ, SZ); at = bleed(at, on).astype(float); Nn = unit(at[..., :3]); E1, E2, D1, D2, AR = at[..., 3:6], at[..., 6:9], at[..., 9:11], at[..., 11:13], at[..., 13:]; T_ = np.cross(E2, Nn) * D1[..., :1] + np.cross(Nn, E1) * D2[..., :1]; B_ = np.cross(E2, Nn) * D1[..., 1:] + np.cross(Nn, E1) * D2[..., 1:]; big = np.sqrt(np.maximum((T_ ** 2).sum(-1), (B_ ** 2).sum(-1)))[..., None]; per_m = (big / AR)[..., 0]; T_, B_ = T_ / big, B_ / big; say('frames', on.mean().round(3), 'pixels per mm', np.percentile(per_m[on] * SZ / 1e3, [5, 50, 95]).round(2))
# ---- photographs of skin (CC0), only for what is small: pores, veins, little lines
def photo(f):
    im = lin(np.asarray(Image.open(STOCK + f).convert('RGB'), 'f4')); o = np.zeros((SZ, SZ, 3)); K = im.shape[0]; yy, xx = np.mgrid[0:SZ, 0:SZ] + .5
    for k, (u, v, s, x, y) in ISLE.items(): w = {'head': (0, 0, 545, 1024), 'r': (546, 0, 1024, 433), 'l': (546, 433, 1024, 866), 'throat': (545, 866, 706, 1024)}[k]; b = np.s_[w[1]:w[3], w[0]:w[2]]; X, Y = (xx[b] - x) / s + u, (yy[b] - y) / s + v; o[b] = np.stack([map_coordinates(blur(im[..., c], .6 * K / s) if s < K else im[..., c], [Y * K - .5, X * K - .5], order=1, mode='nearest') for c in range(3)], -1)
    return o
old, gray = photo('mh-system/old_lightskinned_male_diffuse.png'), photo('mh-skins02/Jartur_old_Slavic_Male_with_Genitals_and_beard_lsdif.png'); say('photos')
lum = lambda c: c @ [.3, .59, .11]; X, Y, Z = (A[..., 3 + i] * 1e3 for i in range(3)); Q = A[..., 3:6]; ax = abs(X); H = A[..., 6] * 1e3; which = np.rint(A[..., 8]); face = which == 0; hands = ~face; W = lambda s: blur(hit.astype(float), s); soft_ = lambda a, s: blur(a * hit, s) / np.maximum(W(s), .05)
L = lum(old); Lw = np.stack([soft_(old[..., c], 14) for c in range(3)], -1); near = old / np.maximum(Lw, 1e-3) # how a place differs from its surroundings
wide = Lw / np.array([np.median(Lw[..., c][hit & face]) for c in range(3)]); wide = np.where(face[..., None], np.clip(wide, .55, 1.4), 1)
# places on his head, upright, mm: across, forward -Y, up
bump = lambda cx, cz, rx, rz, x=ax: np.exp(-(((x - cx) / rx) ** 2 + ((Z - cz) / rz) ** 2)); ahead = st(-20, -60, Y); eye = mid(dict(h, v=h['rest']), 'helper-l-eye') * 1e3 if False else np.array([33., 0, 1604.]); scalp = st(1648, 1676, Z + .22 * np.clip(Y + 60, 0, 90) + 4 * cloud(Q, 30, 3, 2)) * face; nape = st(1650, 1600, Z) * st(-5, 25, Y) * face
SKIN = np.array(lin([180, 154, 125])); PALE, RED, PINK, BROWN, BLUE, LIP = (np.array(lin(c)) for c in ([194, 174, 147], [156, 104, 85], [180, 135, 112], [118, 86, 58], [122, 122, 134], [150, 102, 90])) # sallow: the light of the set is blue, and in it a rosy skin turns to pink rubber
mix = lambda a, b, k: a + (b - a) * np.asarray(k)[..., None]; c = np.broadcast_to(SKIN, (SZ, SZ, 3)).copy(); n1, n2, n3 = cloud(Q, 22, 1, 3), cloud(Q, 60, 2, 3), cloud(Q, 190, 4, 2)
c = mix(c, PALE, np.clip(.45 * scalp + .25 * bump(0, 1662, 60, 22) * ahead + .15 + .3 * n1, 0, 1)); thr = face * (np.mgrid[0:SZ, 0:SZ][1] > 545); c = c * wide ** .35 * near ** np.where(thr > 0, .35, np.where(face, 1.15 - .90 * np.clip(st(1640, 1664, Z) + st(-30, 5, Y) * st(1560, 1600, Z), 0, 1), 1.0))[..., None]
# nothing on him has one colour: redder and sallower patches, and at the temples the veins
b1, b2 = cloud(Q, 70, 12, 3), cloud(Q, 130, 13, 2); much = face * (.55 + .45 * scalp) + .6 * hands; c = mix(c, c * [1.04, .82, .76], .60 * much * st(.02, .5, b1)); c = mix(c, c * [.88, .84, .70], .55 * much * st(.02, .5, -b1)); c = c * (1 + .09 * b2 * much)[..., None]
worm = face * bump(63, 1640, 15, 24) * st(-88, -62, Y) * st(5, -15, Y) * np.exp(-(cloud(Q * [1, .8, 1], 30, 27, 1) / .06) ** 2); c = mix(c, c * [.80, .87, .97], .8 * worm)
c = mix(c, RED, np.clip(ahead * face * (.24 * bump(44, 1566, 17, 15) + .32 * bump(0, 1562, 15, 9) + .10 * bump(0, 1520, 20, 10)) * (.7 + .8 * n2), 0, .6)); ear = face * st(66, 74, ax) * st(-30, -14, Y) * st(1530, 1540, Z) * st(1625, 1615, Z); c = mix(c, PINK, .55 * ear * (.8 + .5 * n2))
sockets = ahead * face * bump(33, 1601, 21, 13); c = mix(c, c * [.74, .60, .66], .62 * sockets); lids = ahead * face * bump(33, 1594, 15, 6); c = mix(c, RED, .30 * lids)
# little red threads on cheeks and nose
def threads(n, where, long, wide_, seed): # random walks on the picture
    q = np.random.default_rng(seed); ink = np.zeros((SZ, SZ)); idx = np.argwhere(where > .3); p = where[idx[:, 0], idx[:, 1]]; S = idx[q.choice(len(idx), n, p=p / p.sum())].astype(float); a = q.uniform(0, 6.3, n); st_ = q.uniform(.4, 1, n)
    for i in range(long): a += q.normal(0, .42, n); S += np.stack([np.sin(a), np.cos(a)], 1) * .8; j = np.clip(np.rint(S).astype(int), 0, SZ - 1); np.maximum.at(ink, (j[:, 0], j[:, 1]), st_ * (1 - i / long))
    return blur(ink, wide_) * 1.9
red = .55 * threads(300, ahead * face * np.clip(bump(42, 1570, 17, 13) + 1.1 * bump(0, 1566, 14, 9), 0, 1), 15, .7, 5); c = mix(c, RED * [.92, .55, .55], np.clip(red, 0, .55))
# age: brown spots, on temples, skull and the backs of the hands; whiter ones between
back = np.zeros((SZ, SZ))
for s, k in (('l', 1), ('r', -1)): B = h['rests']; w, a, b, i = B[f'hand_{s}'][0], B[f'middle_01_{s}'][0], B[f'index_01_{s}'][0], B[f'pinky_01_{s}'][0]; d = unit(a - w); sd = unit((b - i) - d * ((b - i) @ d)); up_ = np.cross(d, sd) * k; up_ = up_ if up_[2] > 0 or abs(up_[2]) < .3 and up_[0] * k > 0 else -up_; NR = m[s + 'R']; nr = Maps(1); n_ = normals(NR, m[s + 'F']) @ up_; nr.lay(place(m[s + 'U'][m[s + 'FU']], s), m[s + 'F'], m[s + 'FU'], n_[:, None]); q, _ = nr.done(); w_ = which == (1 if k > 0 else 2); back = np.where(w_, st(-.15, .45, q[..., 0]), back)
spotty = np.clip(face * (st(1640, 1668, Z) * .9 + .55 * bump(62, 1625, 16, 26) + .20 * bump(48, 1580, 20, 20)) + hands * back * .95, 0, 1) * hit; idx = np.argwhere(spotty > .15); p = spotty[idx[:, 0], idx[:, 1]]; n = 235; S = idx[r.choice(len(idx), n, p=p / p.sum())]; age = np.zeros((SZ, SZ)); yy, xx = np.mgrid[0:SZ, 0:SZ]
for (y, x), rad, k in zip(S, np.r_[r.uniform(1.1, 2.6, n - 60), r.uniform(2.8, 7.5, 60)], r.uniform(.25, .9, n)):
    b = np.s_[max(0, y - 16):y + 17, max(0, x - 16):x + 17]; d = np.hypot((yy[b] - y) * r.uniform(.75, 1.3), (xx[b] - x)) / rad + .55 * n3[b] + .35 * n2[b]; age[b] = np.maximum(age[b], k * st(1.12, .72, d))
c = mix(c, c * [.62, .47, .37] + BROWN * .12, np.clip(age, 0, 1) * .85); c = mix(c, PALE * 1.06, .30 * st(.35, .6, cloud(Q, 130, 9, 2)) * (hands * back + scalp))
# veins shine through: hands, and one at each temple
vein = np.clip(A[..., 7] * 1e3 / 1.6, 0, 1) if A[..., 7].max() < .1 else np.clip(A[..., 7], 0, 1); c = mix(c, c * [.80, .90, 1.02], .75 * soft_(vein, 1.5)); c = np.where(hands[..., None], mix(c, RED, .16 * back * np.clip(.4 + n2, 0, 1)), c)
# hollows darker and redder, ridges paler
cav = np.clip(-H / np.where(face, .55, .60), 0, 1.4); ris = np.clip(H / .6, 0, 1); c = c * (1 - .46 * np.clip(cav, 0, 1)[..., None] * np.array([.62, 1, 1.05])) * (1 + .10 * ris[..., None])
lips = ahead * face * np.clip(st(26, 20, ax) * (1 - st(1.8, 4.4, abs(Z - 1528.7))), 0, 1); c = mix(c, LIP * (.92 + .2 * n3[..., None]), .55 * lips)
# the triangle of chest in the open collar: the sun of eighty summers, spots, creases round the throat
low_ = thr * st(1455, 1430, Z); c = mix(c, c * [.92, .74, .66], .55 * low_ * (.6 + .8 * n2)); c = mix(c, c * [.60, .46, .38], .8 * low_ * st(.42, .62, cloud(Q, 210, 41, 2))); skull = np.clip(scalp * (1 - st(-15, 25, Y)) + ahead * face * bump(0, 1662, 62, 24), 0, 1)
c = c * np.where(hands[..., None], [.90, .82, .74], [.80, .70, .60]) # darker and warmer than skin in daylight: in the pale light of the set he turned to plaster
# where hair still grows the skin is greyer; the stubble of three days, white
grow = face * np.clip(st(-15, 25, Y) * st(1700, 1668, Z) * st(1545, 1570, Z) + st(58, 68, ax) * st(-45, -20, Y) * st(1590, 1612, Z) * st(1700, 1670, Z), 0, 1); c = mix(c, np.array(lin([146, 134, 126])), .55 * grow)
jaw = face * st(1590, 1560, Z + .40 * np.clip(-Y - 40, 0, 60) - 14) * (1 - st(-28, -8, Y)) * st(1440, 1478, Z) * (1 - .9 * lips); mou = ahead * face * st(30, 22, ax) * st(1558, 1552, Z) * st(1505, 1512, Z); jaw = np.clip(np.maximum(jaw * (1 - .5 * ahead * bump(40, 1560, 16, 16)), mou) * (1 - .9 * lips), 0, 1)
def bristles(n, where, seed, lo, hi, down=True): # short strokes that follow the fall of the beard; u of the head is up
    q = np.random.default_rng(seed); ink = np.zeros((SZ, SZ)); idx = np.argwhere(where > .06); p = where[idx[:, 0], idx[:, 1]]; S = idx[q.choice(len(idx), n, p=p / p.sum())].astype(float) + q.random((n, 2)); up_x = np.where(True, 1, 1); a = q.normal(0, .5, n); d = np.stack([np.sin(a), -np.cos(a)], 1); l = q.uniform(lo, hi, n); k = q.uniform(.45, 1, n)
    for t in np.linspace(0, 1, 6): j = np.rint(S + d * (l * t)[:, None] - .5).astype(int); ok = ((j >= 0) & (j < SZ)).all(1); np.maximum.at(ink, (j[ok, 0], j[ok, 1]), k[ok])
    return ink
white = bristles(15000, jaw * hit, 21, .8, 2.4); dark = bristles(3000, jaw * hit, 22, .8, 2.0); c = mix(c, c * [.84, .85, .88], .55 * soft_(jaw, 3)); c = mix(c, np.array([.10, .09, .085]), .30 * blur(dark, .45) * 1.5); st_w = np.clip(blur(white, .5) * 1.3, 0, 1); c = mix(c, np.array(lin([206, 200, 190])), .40 * st_w)
chest = bristles(420, thr * st(1425, 1395, Z) * hit, 43, 3, 8); c = mix(c, np.array(lin([170, 162, 150])), .32 * np.clip(blur(chest, .45) * 1.5, 0, 1)); short = bristles(12500, (grow + .03 * scalp) * hit, 23, 1.5, 4.5); c = mix(c, np.array(lin([180, 175, 166])), .55 * np.clip(blur(short, .45) * 1.5, 0, 1)); c = np.clip(c, .004, .92); say('colour')
# ---- how rough
rough = .57 + .05 * n2 + .07 * b2 - .10 * face * ahead * (bump(0, 1572, 13, 20) + .5 * bump(0, 1650, 50, 26)) - .04 * scalp * (1 - grow) + .14 * soft_(jaw, 2) + .10 * grow - .10 * lips + .10 * np.clip(cav, 0, 1) + hands * (.09 + .12 * back) + .13 * thr + .11 * skull * cloud(Q, 330, 35, 2) + .04 * skull
rim = ahead * face * np.exp(-(((np.hypot((ax - 33) / 14.5, (Z - 1602.5) / 6.8)) - .92) / .16) ** 2) * st(1605, 1600, Z); c = mix(c, RED * [1.02, .8, .8], .45 * rim); rough = rough - .28 * rim; rough = np.clip(rough, .16, .85)
# ---- normals
n = unit(A[..., :3]); cc = (n * Nn).sum(-1); tt, bb, tb = (T_ ** 2).sum(-1), (B_ ** 2).sum(-1), (T_ * B_).sum(-1); nt, nb = (n * T_).sum(-1), (n * B_).sum(-1); det = np.maximum(tt * bb - tb * tb, 1e-4); a_, b_ = (nt * bb - nb * tb) / det, (nb * tt - nt * tb) / det
pore = np.log(np.maximum(L, 1e-3)); pore = pore - soft_(pore, 5); g2 = np.log(np.maximum(lum(gray), 1e-3)); g2 = g2 - soft_(g2, 3); h_ = (np.clip(pore, -.35, .3) * np.where(face, .00034, .00042) * np.where(thr > 0, .3, 1) + .00005 * st_w + .00006 * cloud(Q, 900, 6, 1) + .00055 * blur(worm, .8) + .00016 * face * b2 + skull * (.00009 * cloud(Q, 420, 31, 2) - .00020 * np.exp(-(cloud(Q * [.42, .42, 1.7], 62, 33, 2) / .055) ** 2)) + thr * (.00012 * cloud(Q, 300, 37, 2) - .00034 * np.exp(-(cloud(Q * [.35, .6, 1.8], 46, 39, 2) / .06) ** 2))) * hit; gy, gx = np.gradient(h_); a_ = a_ - gx * SZ * per_m; b_ = b_ + gy * SZ * per_m; keep = np.maximum(cc, .25); v = unit(np.stack([a_, b_, keep], -1)); lim = np.hypot(v[..., 0], v[..., 1]); v = v * np.where(lim > .86, .86 / np.maximum(lim, 1e-6), 1)[..., None]; say('normals', np.percentile(lim[hit], [50, 90, 99]).round(2))
# ---- the eyes lie in the same picture, and the dark behind his lips
c, rough = bleed(c, hit), bleed(rough, hit)
x, y, s = EYE; e = eye_picture(s, (.168, .164, .128), 7, .9, .33); rr = np.hypot(*(np.mgrid[0:s, 0:s] + .5 - s / 2)) / (s / 2); c[y:y + s, x:x + s] = e; rough[y:y + s, x:x + s] = .1; v[y - 1:y + s + 1, x - 1:x + s + 1] = (0, 0, 1); x, y = DARK; c[y - 24:y + 24, x - 24:x + 24] = (.020, .008, .007); v[y - 24:y + 24, x - 24:x + 24] = (0, 0, 1); rough[y - 24:y + 24, x - 24:x + 24] = 1
C8 = (srgb(c) * 255 + .5).astype('u1'); N8 = (np.clip(np.dstack([v[..., 0] * .5 + .5, v[..., 1] * .5 + .5, rough]), 0, 1) * 255 + .5).astype('u1'); Image.fromarray(C8).save(OUT + 'skin.png'); Image.fromarray(N8).save(OUT + 'skin_n.png')
pickle.dump(dict(pos=pos, nor=nor, uv=uv, tri=tri, src=src, part=part, bag=bagged, up=up, eye=EYE, sz=SZ, scalp=None), open(OUT + 'low.pkl', 'wb')); say('done')
