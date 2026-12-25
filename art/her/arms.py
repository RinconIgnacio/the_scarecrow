"""Both arms as the player sees them: sleeves, hands, bones, paint. Needs out/sleeve.npz. Writes out/h-arms.glb and out/arms.npz (for body.py).   python arms.py"""
import json, os, sys, time
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
from human import human
from kitpaint import *
import tools
HERE = os.path.dirname(os.path.abspath(__file__)); W, HT = 2048, 1536; SW = 1024  # the sleeve has the left half of the picture, the hand the lower right, the torch and the crank the rest
FING = ['thumb', 'index', 'middle', 'ring', 'pinky']; unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
OCHRE, SLATE, DARK, STRIP = lin([132, 98, 52]), lin([50, 58, 66]), lin([27, 31, 35]), lin([168, 172, 172])

def grid(G, i, j):
    """Smooth lookup in the simulated sleeve: i ring 0..NS-1, j around 0..NT."""
    P = np.concatenate([G[:, -6:], G, G[:, :8]], 1); return np.stack([map_coordinates(P[..., k], [i, j % G.shape[1] + 6], order=3, mode='nearest') for k in range(3)], -1)

def drops(h, w, mpp, n, seed, r0, r1, where):
    """Rain that has not soaked in: little domes. Heights in metres, and how wet each pixel is."""
    g = np.random.default_rng(seed); H = np.zeros((h, w), 'f4')
    for _ in range(n):
        y, x = g.integers(0, h), g.integers(0, w)
        if g.random() > where[y, x]: continue
        r = r0 + (r1 - r0) * g.random() ** 3; k = int(r / mpp) + 2; ys, xs = np.arange(max(0, y - k), min(h, y + k + 1)), np.arange(max(0, x - k), min(w, x + k + 1)); d2 = (((ys[:, None] - y) * g.uniform(.6, 1)) ** 2 + (xs - x) ** 2) * mpp ** 2; b = np.sqrt(np.maximum(0, 1 - d2 / r ** 2)) * r * .38
        H[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] = np.maximum(H[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], b)
    return H

def sleeve():
    z = np.load(HERE + '/out/sleeve.npz'); G, s = z['high'].astype('f8'), z['s']; NS, NT = G.shape[:2]; L = s[-1]
    # Low: rings close together at the elbow, wide apart where nothing bends
    rows = np.r_[np.linspace(0, .36, 12)[:-1], np.linspace(.36, .66, 20)[:-1], np.linspace(.66, .985, 19)[:-1], .985, 1.0]; cols = np.arange(29) / 28; I, J = np.meshgrid(rows * (NS - 1), (cols - .5) * NT, indexing='ij'); V = grid(G, I, J); n = V.shape
    line = lambda r: np.stack([np.interp(r * (NS - 1), np.arange(NS), z['line'][:, k]) for k in range(3)], -1)
    inner = [(1.0, .84), (.965, .80)]; V = np.concatenate([V] + [(line(np.array([r])) + (V[-1] - line(np.array([1.0]))) * f + (line(np.array([r])) - line(np.array([1.0]))) * 0)[None] for r, f in inner]); rows2 = np.r_[rows, .992, .975]  # the cuff turns inwards, so no one sees an edge without a thickness
    uv = np.stack(np.broadcast_arrays(.004 + .492 * cols[None], 1 - rows2[:, None]), -1) * [1, .994] + [0, .003]; R, C = V.shape[:2]; idx = np.arange(R * C).reshape(R, C); a, b, c, d = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel(); tri = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    nor = normals(V.reshape(-1, 3), tri); mid = np.repeat(line(rows2)[:, None], C, 1).reshape(-1, 3); m = slice(0, len(rows) * C)
    if (nor[m] * (V.reshape(-1, 3)[m] - mid[m])).sum() < 0: tri = tri[:, ::-1]; nor = -nor
    nor = nor.reshape(R, C, 3); nor[:, 0] = nor[:, -1] = unit(nor[:, 0] + nor[:, -1]); u = np.repeat(rows2, C)
    # Paint, in the sleeve's own metres
    h, w = HT, SW; y = np.linspace(-.003, 1.003, h) ; x = (np.arange(w) + .5) / SW / 2 * 2; t = (x * .5 - .004) / .492; th = (t - .5) * math2pi; Y, TH = np.meshgrid(y, th, indexing='ij'); soft = gaussian_filter(G, (2.4, 2.2, 0), mode=['nearest', 'wrap', 'nearest']); soft = soft + .16 * (G - soft)  # the simulation buckles at every ring it has: stiff canvas only keeps the big folds
    P = grid(soft, np.clip(Y, 0, 1) * (NS - 1), TH / math2pi * NT); mv = L / h; mu = .062 * math2pi / w
    dv, du = -np.gradient(P, axis=0), np.gradient(P, axis=1); nh = unit(np.cross(du, dv)); e = int(h * .005); nh[:e], nh[-e:] = nh[e], nh[-e - 1]; line_t = line(np.clip(y, 0, 1))[:, None]; nh *= np.sign((nh * (P - line_t)).sum(-1).mean())
    look = lambda A: np.stack([map_coordinates(A[:len(rows), :, k], [np.interp(Y, rows, np.arange(len(rows))), np.clip((TH / math2pi + .5) * 28, 0, 28)], order=1, mode='nearest') for k in range(3)], -1)
    lowV = look(V); N = unit(look(nor)); Tn = np.gradient(gaussian_filter(lowV, (3, 3, 0)), axis=1); Tn = unit(Tn - N * (Tn * N).sum(-1, keepdims=True)); Bn = -np.gradient(gaussian_filter(lowV, (3, 3, 0)), axis=0); Bn = unit(Bn - N * (Bn * N).sum(-1, keepdims=True)); base = np.stack([(nh * Tn).sum(-1), (nh * Bn).sum(-1), (nh * N).sum(-1)], -1); base[..., :2] *= .95; base[..., 2] = np.maximum(base[..., 2], .35)
    blur = gaussian_filter(P, (.011 / mv, .011 / mu, 0), mode=['nearest', 'wrap', 'nearest']); cav = ((P - blur) * nh).sum(-1); print('cavity mm', np.percentile(cav * 1e3, [2, 50, 98]).round(2))
    out = np.abs(TH); X = TH * .062; S = Y * L; wob = noise(np.stack([S, X, X * 0], -1), 18, 1) * .0015
    patch = step(-.0006, .0006, .062 * 1.25 - np.abs(X + wob)) * step(-.0006, .0006, S - (.385 * L)) * step(-.0006, .0006, .60 * L - S); cuff = step(-.0008, .0008, S - .932 * L); fore = step(-.0006, .0006, S - .615 * L + wob * .4); yoke = step(-.0006, .0006, .17 * L - S); band0, band1 = .800 * L, .800 * L + .046; band = step(-.0004, .0004, S - band0 - wob * .5) * step(-.0004, .0004, band1 - S + wob * .5)
    q = np.stack([S, X], -1); n1, n2, n3 = noise(P, 14, 2, 3), noise(P, 55, 3, 3), noise(P, 5, 4, 2); col = np.broadcast_to(SLATE, P.shape).copy()
    for k, c in ((np.maximum(fore, yoke), OCHRE), (patch, DARK * 1.25), (cuff, DARK * 1.9)): col = mix(col, np.broadcast_to(c, col.shape), k)
    # The weave: a coarse canvas, a coarser one on the patch, ribs on the cuff
    weave = (np.sin(X / .00085 * np.pi) * np.sin(S / .00085 * np.pi)) * .5; rib = np.abs(np.sin(X / .0034 * np.pi)); H = .00006 * weave * (1 - cuff) * (1 - band) + patch * .00016 * np.sign(np.sin(X / .0016 * np.pi) * np.sin(S / .0016 * np.pi)) + cuff * .00045 * rib + (noise(q, 260, 8, 2) * .00012 + noise(q, 90, 9, 2) * .00026) * (1 - cuff) * (1 - band * .6)
    H += .0010 * (patch - .3 * gaussian_filter(patch, 6)) + .0007 * band; col *= (1 + .16 * weave * (1 - cuff) + .25 * cuff * (rib - .5))[..., None]
    def seam(d, along, lay=1.0, two=True): # a line of thread each side of a felled seam
        nonlocal H, col, sew
        H -= .0010 * np.exp(-(d / .0009) ** 2) * lay; col *= (1 - .45 * np.exp(-(d / .0011) ** 2) * lay)[..., None]
        for o in ((.0035, .0085) if two else (.0035,)):
            for sg in ((1,) if not two else (1,)):
                e = np.exp(-(((d - sg * o) / .00062) ** 2)) * lay; on = step(.0, .35, np.sin(along / .0036 * math2pi)); H += e * (on * .00035 - .0003); sew = np.maximum(sew, e * on)
    sew = np.zeros_like(X); far = np.pi - np.abs(TH); seam(far * .062, S)
    seam(S - .615 * L + wob * .4, X, 1 - patch * .999, False); seam(.17 * L - S, X, 1, False); seam(.932 * L - S, X, 1, False); e = np.minimum(np.minimum(.062 * 1.25 - np.abs(X + wob), S - .385 * L), .60 * L - S); seam(e, X + S, step(-.004, -.001, e)); seam(S - band0 - wob * .5, X, 1, False); seam(band1 - S + wob * .5, X, 1, False)
    col = mix(col, np.broadcast_to(lin([128, 118, 96]) , col.shape), sew * .8)
    # Years: pale on the ridges, black in the folds, oil, and the soaking of tonight
    worn = np.clip(step(.0003, .0018, cav) * (.55 + .8 * n2) + patch * step(.1, .6, n2 + n1) * .25, 0, 1) * (1 - band); col = mix(col, col * 1.45 + .022, worn * .65); dirt = np.clip(step(.0002, -.0022, cav) * .75 + step(.05, .55, n1 + .4 * n2) * .45 + .25 * step(.75, .95, Y) * (1 - cuff), 0, 1); col = mix(col, lin([24, 21, 17]) * 1.0 + col * .12, dirt * .46)
    oil = step(.32, .5, noise(P, 26, 11, 3) + .18 * n3); col *= (1 - .5 * oil * (1 - band))[..., None]; fray = step(.25, .6, noise(q * [1, .25], 420, 12)) * step(.0025, 0, np.abs(S - .932 * L)); up = nh[..., 2]
    wet = np.clip(step(-.25, .75, up + .5 * n1 + .25 * n3) * .75 + step(.88, 1, Y) * .5, 0, 1) * (1 - band) * (1 - .85 * cuff); col *= (1 - .42 * wet)[..., None]; rough = .93 - .40 * wet - .1 * oil + .08 * n2; rough = rough + (.98 - rough) * cuff  # wool is dull, even in the rain
    # Glass-bead strip: a fine diamond grid, scuffed through in places
    dia = np.maximum(np.abs(np.sin((X + S) / .0026 * np.pi)), np.abs(np.sin((X - S) / .0026 * np.pi))); scuff = np.clip(step(.30, .62, noise(P, 190, 13, 3) + .35 * n1) + step(.90, .985, 1 - np.abs(noise(P, 38, 14))) * .40, 0, 1); shine = band * (1 - .45 * scuff) * (.86 + .14 * n1) * (.72 + .28 * step(.99, .9, dia)) * step(.0, .0022, S - band0) * step(0, .0022, band1 - S); col = mix(col, STRIP * (.62 + .2 * n2)[..., None] * (1 - .35 * scuff)[..., None], band); rough = np.where(band > .5, .42 + .3 * scuff, rough); H += band * (.00012 * dia - .0002 * scuff)
    D = np.zeros_like(H); wetd = D;  # drops looked like eyelets from close by H = H * (1 - .7 * wetd) + D; rough = np.where(wetd > .4, .08, rough); col *= (1 - .3 * wetd)[..., None]
    sx, sy = bumps(H, mu, mv); nn = base.copy(); nn[..., :2] *= (1 - .6 * band)[..., None]; nn[..., 0] -= sx * nn[..., 2]; nn[..., 1] -= sy * nn[..., 2]; ao = np.clip(1 + gaussian_filter(np.minimum(cav, 0), 2) * 170, .35, 1)
    # Weights along the arm. The elbow bone turns half as far as the forearm, so the bend stays round
    E = .5 * (.248 / L) + .5 * 0; j = np.interp(u, rows, rows); el = ELBOW / L; fa = np.clip((j - el) / (1 - el), 0, 1); k = step(el - .115, el + .115, j); eb = np.exp(-((j - el) / .085) ** 2) * .9; tw = step(.15, .95, fa); wt = np.zeros((len(u), len(ARM))); wt[:, 0] = (1 - k) * (1 - eb); wt[:, 1] = eb; wt[:, 2] = k * (1 - eb) * (1 - tw); wt[:, 3] = k * (1 - eb) * tw; hd = .3 * step(.94, 1, j); wt *= 1 - hd[:, None]; wt[:, 4] = hd
    return dict(v=V.reshape(-1, 3), n=nor.reshape(-1, 3), uv=uv.reshape(-1, 2), tri=tri, w=wt, rows=R, cols=C), dict(col=col, nor=pack(nn), orm=np.stack([ao, np.clip(rough, .05, 1), np.clip(shine, 0, 1)], -1)), (G, z)
math2pi = 2 * np.pi; ARM = ['upperarm', 'elbow', 'lowerarm', 'twist', 'hand'] + [f'{f}_0{k}' for f in FING for k in (1, 2, 3)]

def hand(h):
    """Her left hand from the wrist down, on its own big piece of the picture."""
    ids = {k: np.zeros(len(h['v'])) for k in ARM}
    for k in ARM:
        for i, x in h['w'].get(k + '_l', {}).items(): ids[k][i] = x
    hw = sum(ids[k] for k in ARM[4:]); Wp, Ep = h['bone']['hand_l'][0], h['bone']['lowerarm_l'][0]; ax = unit(Wp - Ep); F = [f for f in h['faces'] if f[0] == 'body' and min(hw[i] + ids['lowerarm'][i] for i in f[1]) > .9 and min((h['v'][i] - Wp) @ ax for i in f[1]) > -.032]
    allF = [f for f in h['faces'] if f[0] == 'body']; T = np.array([t for f in allF for t in ([f[1][0], f[1][1], f[1][2]], [f[1][0], f[1][2], f[1][3]])]); N = normals(h['v'], T); key = {}; tri = []
    for f in F: c = [key.setdefault((i, t), len(key)) for i, t in zip(f[1], f[2])]; tri += [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]
    tri = np.array(tri); vi = np.array([k[0] for k in key]); uv0 = h['uv'][[k[1] for k in key]]; v = h['v'][vi]; n = N[vi]; w = np.stack([ids[k][vi] for k in ARM], 1); w[:, 3] += w[:, 2]; w[:, 2] = 0; w /= w.sum(1, keepdims=True)
    isl = uv0[:, 1] < .2; a, b = uv0[isl].min(0), uv0[isl].max(0); side = .478; sc = min(side / (b[0] - a[0]), .62 / ((b[1] - a[1]) * W / HT)); uv = np.stack([.511 + (uv0[:, 0] - a[0]) * sc, .010 + (uv0[:, 1] - a[1]) * sc * W / HT], 1); arm = ~isl  # the few faces above the wrist line are on the forearm's own island and always inside the cuff
    uv[arm] = .515, .012
    mpp = np.median([np.linalg.norm(v[t[1]] - v[t[0]]) / np.hypot(*((uv[t[1]] - uv[t[0]]) * [W, HT])) for t in tri if isl[t].all()]); print('hand', len(tri), 'triangles', round(mpp * 1e3, 3), 'mm a pixel; island', uv[isl].max(0), 'faces up the arm', int(arm.sum()))
    x0, y1 = 1024, int(HT * .345); at = np.concatenate([v, n, uv0], 1); m, hit = raster(np.stack([(uv[:, 0] * W - x0) / (W - x0), uv[:, 1] * HT / (HT - y1)], 1), tri[isl[tri].all(1)], at, W - x0, HT - y1); m = bleed(m, hit); P, Nn, U0 = m[..., :3], unit(m[..., 3:6]), m[..., 6:]
    fl = np.asarray(Image.open(FLESH).convert('RGB').resize((4096, 4096), Image.LANCZOS), 'f4'); lo = gaussian_filter(np.asarray(Image.open(FLESH).convert('RGB'), 'f4'), (1, 1, 0)); col = lin(np.stack([map_coordinates(fl[..., k], [(1 - U0[..., 1]) * 4095, U0[..., 0] * 4095], order=1) for k in range(3)], -1)); nail = np.asarray(Image.open(NAILS).convert('L').resize((2048, 2048), Image.LANCZOS), 'f4') / 255; nail = step(.35, .65, map_coordinates(nail, [(1 - U0[..., 1]) * 2047, U0[..., 0] * 2047], order=1)); print('nails', round(float(nail[hit].mean()), 3))
    B = {k: np.array(h['bone'][k + '_l'][0]) for k in ARM if k + '_l' in h['bone']}; tip = {f: np.array(h['bone'][f + '_03_l'][1]) for f in FING}; axis = unit(B['middle_01'] - Wp); palm = unit(np.cross(B['index_01'] - Wp, B['pinky_01'] - Wp)); 
    dors_test = (Nn[nail > .5] @ palm).mean(); palm = palm * -np.sign(dors_test); back = np.clip(-(Nn @ palm), -1, 1)
    H = np.zeros(P.shape[:2]); red = np.zeros_like(H); ink = np.zeros_like(H); wv = noise(P, 120, 21, 2) * .0011
    def near(f): # which finger a pixel is on
        a, b = B[f + '_01'], tip[f]; d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1.1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1)
    dist = np.stack([near(f) for f in FING]); own = dist.argmin(0)
    for i, f in enumerate(FING):
        for b, amp in ((f + '_02', 1), (f + '_03', .75)):
            J = B[b]; d = unit((tip[f] if b.endswith('3') else B[f + '_03']) - B[f + '_01' if b.endswith('2') else f + '_02']); nb = -unit(palm - d * (palm @ d)) if f != 'thumb' else unit(np.cross(d, np.cross(-palm * .55 + unit(B['thumb_01'] - B['pinky_01']) * .8, d))); bk = Nn @ nb; x = (P - J) @ d; here = (own == i) * step(.026, .016, np.linalg.norm(P - J, axis=-1))
            top, low = here * step(.15, .6, bk), here * step(.1, .5, -bk); lines = sum(a * np.exp(-((x - o + wv * k) / .00042) ** 2) for o, a, k in ((-.0042, .45, 1), (-.0024, .8, 1.3), (-.0006, 1, .8), (.0013, .9, 1.2), (.0031, .6, 1), (.0047, .3, 1.4))); H -= .00026 * amp * lines * top; H += .0004 * amp * np.exp(-(x / .0055) ** 2) * top; ink += lines * top * .55 * amp; red += np.exp(-(x / .008) ** 2) * top * .8
            l2 = np.exp(-((x + .0006 + wv) / .0006) ** 2) + .55 * np.exp(-((x - .0022 + wv * 1.4) / .0005) ** 2); H -= .0005 * l2 * low; ink += l2 * low * .6
        if f != 'thumb':
            J = B[f + '_01']; x = P - J; r = np.linalg.norm(x - np.outer(x.reshape(-1, 3) @ palm, palm).reshape(x.shape), axis=-1); top = step(.1, .6, back) ; red += np.exp(-(r / .010) ** 2) * top * .8; H += .0007 * np.exp(-(r / .0065) ** 2) * top; q = (P - J) @ axis; H -= .00012 * top * np.exp(-(r / .009) ** 2) * np.abs(np.sin(q / .0011 + wv * 900)); 
            d = J - Wp; t = np.clip(((P - Wp) @ d) / (d @ d), 0, 1); r = np.linalg.norm(P - Wp - t[..., None] * d - ((P - Wp - t[..., None] * d) @ palm)[..., None] * palm, axis=-1); H += .0007 * np.exp(-(r / .0021) ** 2) * top * step(.15, .5, t) * step(1.0, .75, t)
    # Veins over the back of the hand
    lat = unit(B['index_01'] - B['pinky_01']); O = B['middle_01'] - axis * .045; L2 = lambda pts: np.min([np.linalg.norm((d := P - (O + axis * a[0] + lat * a[1])) - (e := (np.clip((d @ (g := axis * (b[0] - a[0]) + lat * (b[1] - a[1]))) / (g @ g), 0, 1))[..., None] * g) - ((d - e) @ palm)[..., None] * palm, axis=-1) for a, b in zip(pts, pts[1:])], 0)
    for pts in ([(-.03, .012), (-.012, .006), (.006, .011), (.028, .008), (.044, .013)], [(-.012, .006), (.004, -.004), (.02, -.007), (.042, -.006)], [(-.034, -.012), (-.01, -.015), (.012, -.02), (.034, -.022)], [(.004, -.004), (.012, -.02)], [(.006, .011), (.018, .022), (.032, .026)]):
        r = L2(pts) + noise(P, 90, 23) * .0008; k = np.exp(-(r / .0015) ** 2) * step(.2, .7, back); H += .00055 * k; col = mix(col, col * lin([205, 214, 226]) * 1.25, np.exp(-(r / .0024) ** 2) * step(.2, .7, back) * .55)
    # Skin itself
    cell = np.abs(noise(P, 620, 31)) + np.abs(noise(P, 900, 32)); H += (.00006 * np.minimum(cell, .5) * 2 + .00003 * noise(P, 1800, 33)) * (1 - nail); blot = noise(P, 60, 34, 3); fine = noise(P, 420, 35, 2)
    lum = col.mean(-1, keepdims=True); col = lin([206, 160, 134]) * (col / np.maximum(lin([214, 170, 145]).mean(), 1e-3)) ** .8 * .92; col = mix(col, col * [1.12, .74, .70], np.clip(red, 0, 1) * .55 + .28 * step(.1, .5, blot)); col = mix(col, col * [.93, .97, 1.05], .5 * step(.0, .5, -blot)); col *= (1 + .10 * fine)[..., None]; tips = np.min([np.linalg.norm(P - tip[f], axis=-1) for f in FING], 0); col = mix(col, col * [1.08, .72, .68], step(.016, .004, tips) * .5 * (1 - nail))
    mole = np.zeros_like(H); g = np.random.default_rng(4); ys, xs = np.where(hit & (back > .4))
    for k in g.integers(0, len(ys), 26): mole = np.maximum(mole, np.exp(-(np.linalg.norm(P - P[ys[k], xs[k]], axis=-1) / g.uniform(.0004, .0011)) ** 2) * g.uniform(.2, .6))
    col = mix(col, col * [.55, .42, .34], mole)
    col = mix(col, (col @ np.array([.3, .59, .11], 'f4'))[..., None] * lin([232, 206, 194]) / lin([232, 206, 194]).mean(), np.full(H.shape, .34)) * .86
    # Nails: short, a pale rim, a dark line of oil under it
    edge = nail - gaussian_filter(nail, 5); rim = nail * step(.0065, .0035, tips); col = mix(col, lin([214, 168, 152]) * (1 + .05 * fine)[..., None], nail * .8); col = mix(col, np.broadcast_to(lin([206, 188, 164]), col.shape), rim * .65); fold = step(.05, .45, gaussian_filter(nail, 3)) * (1 - step(.55, .95, gaussian_filter(nail, 3))); col *= (1 - .62 * fold)[..., None]; H += .0004 * gaussian_filter(nail, 2) - .0005 * fold; H += nail * .00003 * np.sin(((P @ lat)) / .0005)
    # Work and weather: oil in the creases, a graze on the knuckles, rain
    grime = np.clip(ink * .8 + step(.18, .55, noise(P, 34, 36, 3)) * .35 + fold * .6, 0, 1); col = mix(col, lin([46, 33, 25]) + col * .25, grime * .58); J = B['ring_01'] + axis * -.002; r = np.linalg.norm(P - J, axis=-1) + noise(P, 260, 37, 2) * .0035; cut = step(.0062, .0040, r) * step(.2, .5, back); col = mix(col, lin([112, 26, 20]) * (1 + .5 * fine)[..., None], cut * .8); H -= .0003 * cut * (1 + fine)
    up = back; D = drops(*H.shape, mpp, 800, 9, .0004, .0013, np.clip(back * .6 + .35, .05, 1)); wd = step(0, .0002, D); H = H * (1 - .8 * wd) + D; rough = np.clip(.50 + .14 * noise(P, 160, 38, 2) - .16 * step(-.1, .5, blot) + .12 * grime, .25, 1); rough = np.where(nail > .5, .30, rough); rough = np.where(cut > .4, .22, rough); rough = np.where(wd > .4, .06, rough)
    sx, sy = bumps(H, mpp); nn = np.stack([-sx, -sy, np.ones_like(sx)], -1); ao = np.clip(1 - ink * .35 - fold * .4, .4, 1)
    # How the fingers bend: the hinge of each joint, and which way the hand lies when nobody turns it
    hinge = {}
    for f in FING:
        d = unit(tip[f] - B[f + '_01']); side = np.cross(palm, d) if f != 'thumb' else np.cross(unit(B['pinky_01'] - B['thumb_02'] + palm * .02), unit(tip[f] - B['thumb_01'])); hinge[f] = unit(-side)
    # A positive turn must bring the tip nearer to the palm
    for f in FING:
        a, d, o = hinge[f], tip[f] - B[f + '_01'], (palm if f != 'thumb' else unit(B['pinky_01'] - B['thumb_01'])); hinge[f] = a if np.cross(a, d) @ o > 0 else -a
    info = dict(dir=axis, palm=palm, hinge=hinge); return dict(v=v, n=n, uv=uv, tri=tri, w=w), dict(col=col, nor=pack(nn), orm=np.stack([ao, rough, rough * 0], -1), at=(x0, y1)), info
FLESH = HERE + '/out/flesh.jpg'; NAILS = os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/user_default/mpfb/data/textures/mpfb_fingernails.jpg')

def build():
    global ELBOW
    t = time.time(); h = human(); z = np.load(HERE + '/out/sleeve.npz'); Ep = np.array(h['bone']['lowerarm_l'][0]); ELBOW = float(z['s'][np.linalg.norm(z['line'] - Ep, axis=1).argmin()]); print('elbow at', ELBOW, 'of', z['s'][-1])
    sl, sp, _ = sleeve(); print('sleeve', round(time.time() - t, 1), flush=True); hd, hp, info = hand(h); print('hand', round(time.time() - t, 1), flush=True)
    img = {k: np.zeros((HT, W, 3), 'f4') for k in ('col', 'nor', 'orm')}; img['nor'][:] = [128, 128, 255]; img['orm'][:] = [1, .8, 0]; img['col'][:] = SLATE
    for k in img: img[k][:, :SW] = sp[k]; x0, y1 = hp['at']; img[k][y1:, x0:] = hp[k]
    tools.paint(img)
    pics = dict(color=(srgb(img['col']) * 255 + .5).astype('u1'), normal=img['nor'].astype('u1'), orm=(img['orm'] * 255 + .5).astype('u1'))
    names = [k for k in ARM]; heads = {**{k: h['bone'][k + '_l'][0] for k in ARM if k + '_l' in h['bone']}, 'elbow': Ep, 'twist': Ep}; parent = dict(upperarm=None, elbow='upperarm', lowerarm='upperarm', twist='lowerarm', hand='lowerarm', **{f'{f}_0{k}': 'hand' if k == 1 else f'{f}_0{k - 1}' for f in FING for k in (1, 2, 3)})
    np.savez_compressed(HERE + '/out/arms.npz', **{f'{a}_{k}': d[k] for a, d in (('sleeve', sl), ('hand', hd)) for k in ('v', 'n', 'uv', 'tri', 'w')}); json.dump(dict(heads={k: list(map(float, v)) for k, v in heads.items()}, parent=parent, order=names, dir=info['dir'].tolist(), palm=info['palm'].tolist(), hinge={k: v.tolist() for k, v in info['hinge'].items()}), open(HERE + '/out/arms.json', 'w'))
    for k, a in pics.items(): Image.fromarray(a).save(f'{HERE}/out/arms-{k}.png', compress_level=1)
    write(sl, hd, heads, parent, names, info, pics); print('all', round(time.time() - t, 1))

def sided(p, sign): # the right side is the left one in a mirror
    v, n = yup(p['v']).copy(), yup(p['n']).copy(); v[:, 0] *= sign; n[:, 0] *= sign; return v, n, p['tri'] if sign > 0 else p['tri'][:, ::-1]
def write(sl, hd, heads, parent, names, info, pics):
    bones = [('chest', -1, [0, float(heads['upperarm'][2]), 0])]; prims = {k: [] for k in ('pos', 'nor', 'uv', 'tri', 'joints', 'weights')}; n = 0
    for sign, s in ((1, 'l'), (-1, 'r')):
        first = len(bones)
        for k in names: p = yup(np.array(heads[k])); bones.append((f'{k}_{s}', first + names.index(parent[k]) if parent[k] else 0, (p * [sign, 1, 1]).tolist()))
        for p in (sl, hd): v, m, t = sided(p, sign); j, w = top4(p['w']); prims['pos'].append(v); prims['nor'].append(m); prims['uv'].append(p['uv']); prims['tri'].append(t + n); prims['joints'].append(j + first); prims['weights'].append(w); n += len(v)
    one = {k: np.concatenate(v) for k, v in prims.items()}; one.update(mat=0, name='arms'); print('arms', len(one['tri']), 'triangles', n, 'vertices')
    more = []
    for k, st in enumerate(tools.stitches(sl)): j, w = top4(st.pop('w')); more.append(dict(st, joints=j + 1, weights=w, mat=2, name=f'stitch{k}'))
    for k, m in (('torch', tools.torch()), ('box', tools.slab(0, .40, .17, .27, (0, 0, 500, 330), (0, 334, 500, 190))), ('handle', tools.crank())): more.append(dict(m, mat=1, name=k)); print(k, len(m['tri']))
    y = lambda a: yup(np.array(a)).tolist(); extras = dict(dir=y(info['dir']), palm=y(info['palm']), hinge={k: y(v) for k, v in info['hinge'].items()})
    glb(HERE + '/out/h-arms.glb', bones, [one] + more, {k: png(a) for k, a in pics.items()}, [dict(name='arms', pbrMetallicRoughness=dict(baseColorTexture='color', metallicRoughnessTexture='orm'), normalTexture='normal', occlusionTexture='orm'), dict(name='tools', pbrMetallicRoughness=dict(baseColorTexture='color', metallicRoughnessTexture='orm'), normalTexture='normal', occlusionTexture='orm'), dict(name='thread', pbrMetallicRoughness=dict(baseColorFactor=[.012, .011, .012, 1], metallicFactor=0, roughnessFactor=.6))], extras)
if __name__ == '__main__': build()
