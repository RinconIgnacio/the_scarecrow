"""Her head and hands: folds, wrinkles and colour painted in centimetres on one neutral face, on an unwrap of its own that gives the face three times the room MakeHuman's does.   python face.py -> out/skin.npz (mesh), out/skin_c.png, out/skin_h.npy (heights), out/skin_n.png"""
from woman import *
from hair import edge as hairline
import couriers as K, time
from kitpaint import raster, bleed, step, lin, srgb, mix
from scipy.ndimage import gaussian_filter as blur, map_coordinates
from PIL import Image
W, HT = 2048, 1024; V0, V1 = 127.4, 161.0; YC = -5.6; OUT = HERE + '/out/'
def unwrap(c):
    """Neutral place in cm -> head half of the picture. Round the head from the front, the back squeezed; up the face, tilted so that chin and nose underneath get some room."""
    x, y, z = c[:, 0], c[:, 1] - YC, c[:, 2]; t = np.arctan2(x, -y) / np.pi; r = np.hypot(x, y); return np.stack([(.5 + .5 * np.sign(t) * (1 - (1 - abs(t)) ** 1.5)) * .5, (z + .35 * r - V0) / (V1 - V0)], 1)
def skin(h, more=None):
    """The mesh that ships: head, neck, both hands and forearms. Everything per corner in the unwrap."""
    c0 = K.neutral(); v = h['v']; F, Fu = quads(h, 'body'); uv0 = h['uv']; n = len(v); w = {k: np.zeros(n) for k in ('head', 'handr', 'handl')}
    for k, l in h['w'].items():
        g = 'head' if k in ('head', 'neck_01') else 'hand' + k[-1] if k[-2:] in ('_l', '_r') and k.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')) else None
        if g:
            for i, x in l.items(): w[g][i] += x
    m = uv0[Fu].mean(1); mouth = (m[:, 0] > .75) & (m[:, 1] < .15); socket = (m[:, 0] < .16) & (m[:, 1] > .53) & (m[:, 1] < .65); cz, cx, cy = c0[F][:, :, 2].mean(1), abs(c0[F][:, :, 0]).mean(1), c0[F][:, :, 1].mean(1)
    headf = (cz > 126.5) & (abs(c0[F][:, :, 0]).max(1) < 13) & ~socket; fore = {}
    ear = headf & (cx > 6.55) & (cy > -8.05) & (cy < -3.6) & (cz > 144.2) & (cz < 150.6) & ~mouth
    nk = h['bone']['neck_01'][0]; deep = v[:, 2] - nk[2] + .055 - .62 * (v[:, 1] - nk[1]) - .9 * np.maximum(0, abs(v[:, 0]) - .05); eaten = headf & (((hairline(c0)[F].min(1) > 2.4) & (cx > 1.3)) | (deep[F].max(1) < 0) | ((cx <= 1.3) & (hairline(c0)[F].min(1) > 2.4) & ((cy > 2) | (cz < 156)))) # nobody sees skin far under the hair, or under the dress. The parting shows some
    D = {}; along = {}
    for s, k in (('r', -1), ('l', 1)): # hand and forearm: everything past the middle of the forearm
        a, b = h['rests'][f'lowerarm_{s}'][:2]; q = (h['rest'] - a) @ (b - a) / ((b - a) @ (b - a)); along[s] = q; armw = sum(np.array([l.get(i, 0) for i in range(n)]) for kk, l in h['w'].items() if kk == f'lowerarm_{s}'); isl = (m[:, 1] < .215) & (m[:, 0] > .35) & (m[:, 0] < .77); near_ = (w['hand' + s] + armw)[F].min(1); D[s] = near_ > .6; D[s + '2'] = (near_ > (.3 if s == 'r' else .6)) & ~isl & (q[F].min(1) > (.0 if s == 'r' else .55)); D[s] = D[s] & isl # the right sleeve has slid down to her elbow
    keep = (headf & ~eaten) | D['l'] | D['r'] | D['l2'] | D['r2']; tag = np.select([mouth, ear, headf, D['r'], D['l'], D['r2'], D['l2']], [3, 2, 1, 4, 5, 6, 7], 0)
    F, Fu, tag = F[keep], Fu[keep], tag[keep]; S, G = finer(F, n); T1, Gu = finer(Fu, len(uv0), False); return S, G, T1 @ uv0, Gu, np.repeat(tag, 4), along, (F, Fu, tag)
def corners(h, S, G, uvm, Gu, tag):
    """uv per corner, then points split where the unwrap is cut."""
    c = S @ K.neutral(); uv = np.zeros((len(G), 4, 2)); u = unwrap(c)[G]; back = np.ptp(u[..., 0], 1) > .25; u[back, :, 0] = np.where(u[back, :, 0] < .25, u[back, :, 0] + .5, u[back, :, 0]) # the cut at the back
    uv[:] = u; q = c[G]; e = tag == 2; uv[e] = np.stack([.52 + (q[e][..., 1] + 8.6) / 6.2 * .11, .02 + (q[e][..., 2] - 143.4) / 7.6 * .27], -1) # ears from the side
    e = tag == 3; uv[e] = np.stack([.525 + .02 * (uvm[Gu][e][..., 0] - .75), .985 + .01 * uvm[Gu][e][..., 1]], -1) # inside the mouth: one dark place
    for k, s in ((6, 'r'), (7, 'l')): # what shows of the forearm, rolled off
        e = tag == k; a, b = h['rests'][f'lowerarm_{s}'][:2]; ax = (b - a) / np.linalg.norm(b - a); q = (S @ h['rest'])[G[e]] - a; x = np.array([0, -1., 0]); x -= ax * (x @ ax); x /= np.linalg.norm(x); y = np.cross(ax, x) * (1 if s == 'r' else -1); th = np.arctan2(q @ y, q @ x) / 6.2832 + .5; j = np.ptp(th, 1) > .5; th[j] = np.where(th[j] < .5, th[j] + 1, th[j]); uv[e] = np.stack([.525 + th * .09, .33 + (1 - (q @ ax) / np.linalg.norm(b - a)) * .56], -1)
    e = (tag == 4) | (tag == 5); m = uvm[Gu][e]; L = m.copy(); s = tag[e] == 5; L[s, :, 0] = 1.1222 - L[s, :, 0]; uv[e] = np.stack([.655 + (L[..., 0] - .355) / .21 * .335, .01 + (L[..., 1] - .005) / .205 * .665], -1); return uv, c
# ---- What age did ------------------------------------------------------------------------------------------------------------------------
FOLDS.update({
  'bag3': ('f', [(1.95, 148.62), (2.5, 148.12), (3.2, 147.95), (3.95, 148.2)], .7, .35, .5), 'bag4': ('f', [(1.7, 148.3), (2.1, 147.55), (2.9, 147.05), (3.7, 147.1)], .9, .4, .5),
  'crow6': ('s', [(-13.5, 148.95), (-12.7, 148.35), (-12.1, 147.55), (-11.8, 146.7)], .8, .45, .5), 'crow7': ('s', [(-13.6, 150.0), (-12.9, 150.5), (-12.3, 151.2)], .7, .4, .4), 'crow8': ('s', [(-12.6, 149.0), (-11.7, 148.6), (-10.9, 148.0)], .6, .35, .4),
  'smile3': ('s', [(-12.4, 147.6), (-11.5, 146.6), (-11.1, 145.2), (-11.2, 143.6), (-11.7, 142.4)], 1.5, .55, .6), 'smile4': ('s', [(-11.6, 147.0), (-10.7, 145.8), (-10.4, 144.2), (-10.7, 142.6)], 1.4, .4, .6), 'smile5': ('f', [(3.6, 144.4), (3.75, 143.3), (3.55, 142.2), (3.15, 141.4)], 1.3, .7, .6),
  'lipside': ('f', [(2.45, 144.6), (2.6, 143.9), (2.62, 143.2)], .9, .5, .5), 'temple': ('s', [(-12.0, 151.6), (-11.2, 152.0), (-10.5, 152.2)], .9, .3, .4), 'chin2': ('f', [(-1.0, 141.0), (-.3, 140.85), (.5, 140.95), (1.05, 141.1)], 1.6, .4, .3),
  'neck4': ('f', [(-3.8, 134.6), (-1.8, 134.0), (.2, 133.8), (2, 134.0), (3.8, 134.7)], 1.6, .6, .6), 'neck5': ('f', [(-3.5, 137.9), (-1.5, 137.1), (.4, 136.95), (2.2, 137.3)], 1.0, .5, .5), 'neck6': ('f', [(-2.6, 136.0), (-.6, 135.8), (1.6, 135.7), (3.4, 136.3)], .9, .4, .5)})
MID.update({'chin2', 'neck4', 'neck5', 'neck6'})
DEEP = {'all': 1.15, **{f'crow{i}': 1.7 for i in range(1, 9)}, 'nasolabial': 1.45, 'smile1': 1.8, 'smile2': 1.5, 'smile3': 1.5, 'smile4': 1.1, 'smile5': 1.3, 'bag1': 1.5, 'bag2': 1.7, 'lid': 1.2, 'marionette': 1.7, **{f'lip{i}': 1.7 for i in range(9)}, **{f'under{i}': 1.3 for i in range(6)}, 'neck1': 1.8, 'neck2': 1.8, 'neck3': 1.6, 'cord': 1.8, 'cord2': 1.5, 'brow1': 1.3, 'brow2': 1.35, 'brow3': 1.1, 'brow4': .9, 'frown1': 1.3}
# soft shapes: where (|x|, z) in cm, how wide, how far out in mm. This is what is left of her at ten steps: the hollows of the eyes, the cheeks lifted by the smile and empty below, the jaw that hangs beside the chin
HEAPS = [((3.9, 146.9), (1.35, 1.0), 2.6), ((3.6, 145.0), (1.0, .9), 1.2), ((5.3, 144.0), (1.15, 1.7), -4.2), ((3.75, 141.2), (1.05, .9), 3.8), ((2.45, 140.2), (.55, .8), -2.6), ((4.9, 141.9), (.8, .8), -1.2), ((2.9, 148.0), (.95, .36), 1.6), ((2.1, 147.35), (.9, .35), -1.4), ((3.75, 150.5), (.75, .36), 1.3), ((2.3, 150.4), (.75, .36), -2.0), ((1.75, 149.4), (.32, .55), -1.6), ((5.7, 151.4), (1.0, 1.7), -3.6), ((0, 145.95), (.75, .6), 1.2), ((1.45, 146.3), (.42, .42), .9), ((0, 138.0), (.9, 1.6), 3.6), ((1.9, 137.8), (.6, 1.8), -2.6), ((3.1, 137.2), (.45, 1.9), 1.8), ((0, 144.9), (.5, .5), -.7), ((0, 143.0), (1.8, .5), -.9)]
def flow(c):
    """Which way the fine lines of old skin run at every place, as (cos 2a, sin 2a) in the front view, and how deep they are (mm)."""
    x, z, y = abs(c[..., 0]), c[..., 2], c[..., 1]; out = np.zeros((*x.shape, 2)); amp = np.zeros(x.shape); tot = np.zeros(x.shape) + 1e-6; g = lambda a, b, sa, sb: np.exp(-((x - a) / sa) ** 2 - ((z - b) / sb) ** 2)
    def put(w, a, k): nonlocal out, amp, tot; out = out + w[..., None] * np.stack([np.cos(2 * a), np.sin(2 * a)], -1); amp = amp + w * k; tot = tot + w
    put(step(150.8, 152.5, z) + .02, 0 * x, .035) # brow: across
    ex, ez = x - 2.95, z - 149.4; r = np.hypot(ex, ez * 1.3); phi = np.arctan2(ez, ex); out_ = np.exp(-(phi / .95) ** 2) * step(.6, 1.6, ex); put(3 * np.exp(-(r / 2.0) ** 4) * (1 - out_), phi + np.pi / 2, .085); put(3 * out_ * np.exp(-(r / 3.4) ** 4), phi, .10)
    mx, mz = x, z - 143.3; put(4 * np.exp(-(np.hypot(mx * .8, mz) / 1.75) ** 4), np.arctan2(mz, mx * .75 + .02), .10)
    put(1.2 * g(4.6, 145.0, 2.6, 3.2), np.radians(-72 + 26 * np.clip((x - 3.5) / 3, -.6, 1)), .050); put(1.0 * step(141.6, 140.2, z) * step(138.8, 139.6, z), 0 * x + .3, .05); put(2 * step(139.6, 138.0, z), .12 * np.sin(x * 1.1), .085); put(1.5 * g(0, 147.5, 1.1, 2.0), 0 * x + 1.2, .02); return out / tot[..., None], amp / tot
def streaks(du, dv, seed, grain, steps=12, hop=1.4):
    """Noise combed along a field given in pixels (du, dv of length 1)."""
    n = np.random.default_rng(seed).normal(0, 1, du.shape).astype('f4'); n = blur(n, grain); n /= n.std(); yy, xx = np.mgrid[0:du.shape[0], 0:du.shape[1]].astype('f4'); acc = n.copy(); tot = 1.
    for s in (1, -1):
        X, Y = xx.copy(), yy.copy(); pu, pv = du * s, dv * s
        for i in range(steps):
            X += pu * hop; Y += pv * hop; q = [Y, X]; a, b = map_coordinates(du, q, order=1, mode='nearest'), map_coordinates(dv, q, order=1, mode='nearest'); k = np.sign(a * pu + b * pv); k[k == 0] = 1; pu, pv = a * k, b * k; w = 1 - i / steps; acc += map_coordinates(n, q, order=1, mode='nearest') * w; tot += w * w
    return acc / np.sqrt(tot)
def polyline(P, d=.02):
    P = np.asarray(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; g = np.arange(0, s[-1] + d, d); 
    from scipy.interpolate import PchipInterpolator as I
    return I(s, P)(np.minimum(g, s[-1])), g / s[-1]
def near(Q, P):
    """Distance from every place in Q (…,k) to a line of points P, and which point"""
    from scipy.spatial import cKDTree
    d, i = cKDTree(P).query(Q.reshape(-1, Q.shape[-1])); return d.reshape(Q.shape[:-1]), i.reshape(Q.shape[:-1])
def paint(h, S, G, uvm, Gu, tag, uv, c, along, coarse, uvl):
    """-> displaced points, colour (linear), what is left of the heights, bumps as a picture, roughness"""
    t0 = time.time(); p = S @ h['v']; rest = S @ h['rest']; n = normals(p, G); nr = normals(rest, G); say = lambda *a: print(*a, round(time.time() - t0, 1), flush=True)
    one = np.isin(tag, (1, 2, 3, 4, 6)); f = np.nonzero(one)[0]; q = uv[f].reshape(-1, 2); k = np.arange(len(f)) * 4; tri = np.concatenate([np.stack([k, k + 1, k + 2], 1), np.stack([k, k + 2, k + 3], 1)]); at = np.concatenate([c, p, n, rest, nr], 1)[G[f]].reshape(-1, 15); at = np.concatenate([at, np.repeat(tag[f], 4)[:, None]], 1); M, hit = raster(q, tri, at, W, HT); M = bleed(M, hit); C, P, N, R, NR, TG = M[..., :3], M[..., 3:6], M[..., 6:9], M[..., 9:12], M[..., 12:15], np.round(M[..., 15]); face = (TG == 1); hand = (TG == 4) | (TG == 6); say('raster')
    x, y, z = abs(C[..., 0]), C[..., 1], C[..., 2]; front = step(-6, -9, y) * face
    H = np.zeros((HT, W)); m = face & hit; H[m] = folds(P[m], N[m] / np.linalg.norm(N[m], axis=1, keepdims=True), h['v'], DEEP, 4); H = blur(H, .9); say('folds'); cut = H.copy(); soft = np.zeros((HT, W))
    for (a, b), (sa, sb), mm in HEAPS: soft += front * mm * 1e-3 * np.exp(-((x - a) / sa) ** 2 - ((z - b) / sb) ** 2)
    soft += face * 5e-4 * noise(C, .55, 5, 2) * step(1.0, 3.0, np.hypot(x, z - 143.3))
    # which way lines run, turned into pixels
    cs, ct = np.gradient(C, axis=1), np.gradient(C, axis=0); F2, am = flow(C); a = np.arctan2(F2[..., 1], F2[..., 0]) / 2; sg = np.where(C[..., 0] < 0, -1, 1); T = np.stack([np.cos(a) * sg, 0 * a, np.sin(a)], -1); nn = np.cross(cs, ct); nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9; T -= nn * (T * nn).sum(-1, keepdims=True); E, Fm, Gm = (cs * cs).sum(-1), (cs * ct).sum(-1), (ct * ct).sum(-1); ds, dt = (T * cs).sum(-1), (T * ct).sum(-1); det = E * Gm - Fm * Fm + 1e-12; du, dv = (Gm * ds - Fm * dt) / det, (E * dt - Fm * ds) / det
    if True: # hands: across the fingers on the back, everywhere on the palm
        bone = h['rests']; wr = bone['hand_r'][0]; mk = bone['middle_01_r'][0]; ax = (mk - wr) / np.linalg.norm(mk - wr); side = bone['index_01_r'][0] - bone['pinky_01_r'][0]; side = side - ax * (side @ ax); wide = np.linalg.norm(side); side /= wide; back = np.cross(ax, side); up = (NR @ back); up = up * np.sign(np.median(up[(TG == 4) & hit & (np.arange(W)[None] > 1650)]) or 1); la, sa_ = (R - wr) @ ax * 100, (R - wr) @ side * 100
        rs, rt = np.gradient(R, axis=1), np.gradient(R, axis=0); Eh, Fh, Gh = (rs * rs).sum(-1), (rs * rt).sum(-1), (rt * rt).sum(-1); dh = Eh * Gh - Fh * Fh + 1e-18; tt = side + 0 * R; ds, dt = (tt * rs).sum(-1), (tt * rt).sum(-1); du = np.where(hand, (Gh * ds - Fh * dt) / dh, du); dv = np.where(hand, (Eh * dt - Fh * ds) / dh, dv)
    l = np.hypot(du, dv) + 1e-9; du, dv = du / l, dv / l; A = streaks(du, dv, 1, 1.3, 14, 1.8); B = streaks(du, dv, 2, 3.4, 16, 2.6); X2 = streaks(-dv, du, 3, 1.6, 8); say('streaks')
    palm = hand * step(.15, -.25, up); dorsal = hand * step(-.1, .3, up); am = np.where(face, am * 2.1, np.where(TG == 2, .05, .10)) * 1e-3; groove = lambda q: -np.clip(q - .2, 0, 2.2) ** 1.2; calm = 1 - .75 * np.exp(-((C[..., 0]) / 1.4) ** 2 - ((z - 147) / 1.7) ** 2) * face; fine = am * calm * (groove(A) * .75 + groove(B) * 1.0 + groove(X2) * .35); fine *= np.clip(.55 + .9 * noise(C, .9, 9, 2), 0, 1.3); pores = noise(P, 1500, 4, 1); por2 = noise(P, 2600, 6, 1); H = H + fine - 2.2e-5 * np.clip(pores, 0, 1) * (1 + 1.6 * np.exp(-((x - .6) / 1.2) ** 2 - ((z - 146.3) / 1.2) ** 2) * face)
    # the hand: creases, knuckles, tendons, veins
    HH = np.zeros((HT, W)); vein = np.zeros((HT, W)); Q = np.stack([la, sa_], -1)
    def draw(pts, w, d, mask, wob=.05, seed=0): L, u = polyline(pts, .03); r = np.random.default_rng(seed); L = L + np.cumsum(r.normal(0, wob * .06, L.shape), 0); dd, i = near(Q, L); e = np.clip(u[i] / .12, 0, 1) ** .7 * np.clip((1 - u[i]) / .2, 0, 1) ** .8; return d * 1e-3 * np.exp(-(dd / w) ** 1.6) * e * mask
    lk = np.linalg.norm(mk - wr) * 100; ws = wide * 100
    for pts, w, d in (([(lk * .92, ws * .62), (lk * .80, ws * .25), (lk * .74, -.1 * ws), (lk * .78, -.50 * ws)][::-1], .09, -1.3), ([(lk * .70, ws * .60), (lk * .62, ws * .2), (lk * .50, -.15 * ws), (lk * .36, -.42 * ws)], .08, -1.1), ([(lk * .72, ws * .62), (lk * .58, ws * .30), (lk * .36, ws * .10), (lk * .06, ws * .08)], .10, -1.4), ([(lk * .60, -.02 * ws), (lk * .35, -.02 * ws), (lk * .12, -.06 * ws)], .05, -.6), ([(lk * .98, ws * .35), (lk * .93, ws * .1), (lk * .95, -.15 * ws)], .05, -.5)): HH += draw(pts, w, d, palm, .1, int(w * 1000))
    r = np.random.default_rng(8); wa, wb = noise(R, 160, 3, 1), noise(R, 200, 7, 1)
    for i, fn in enumerate(('index', 'middle', 'ring', 'pinky')):
        for j in (1, 2, 3):
            o = bone[f'{fn}_0{j}_r'][0]; fx = bone[f'{fn}_0{j}_r'][1] - o; fx /= np.linalg.norm(fx); d = R - o; s = d @ fx * 100; off = np.linalg.norm(d - (d @ fx)[..., None] * fx, axis=-1) * 100; nearf = step(1.35, .95, off) if j > 1 else step(1.2, .8, off)
            if j > 1:
                for e, dp in ((0, 1.0), (.17, .5), (-.18, .45)): HH -= dp * 1.1e-3 * np.exp(-((s - e - .05 * wa) / .055) ** 2) * nearf * palm
                for e in (-.42, -.28, -.15, -.03, .1, .22, .36): HH -= r.uniform(.4, .9) * 6e-4 * np.exp(-((s - e - .06 * wb) / .045) ** 2) * nearf * dorsal
                HH += 8e-4 * np.exp(-(s / .55) ** 2) * nearf * dorsal
            else: HH -= 9e-4 * np.exp(-((s - 1.75) / .07) ** 2) * nearf * palm; HH += 2.2e-3 * np.exp(-(s / .7) ** 2 - (off / .75) ** 2) * dorsal
        a, b = bone[f'{fn}_01_r'][0], wr + side * wide * (.12 - .09 * i) + ax * .01; L, u = polyline([((q - wr) @ ax * 100, (q - wr) @ side * 100) for q in (a, a * .5 + b * .5, b)], .05); dd, ii = near(Q, L); HH += 1.5e-3 * np.exp(-(dd / .16) ** 2) * step(0, .1, u[ii]) * step(1, .75, u[ii]) * dorsal
    for pts, w in (([(lk * .88, ws * .22), (lk * .62, ws * .16), (lk * .42, ws * .28), (lk * .1, ws * .22), (-3, ws * .1)], .13), ([(lk * .86, -ws * .08), (lk * .66, -ws * .02), (lk * .42, ws * .02), (lk * .40, ws * .24)], .12), ([(lk * .84, -ws * .36), (lk * .60, -ws * .30), (lk * .38, -ws * .12), (lk * .08, -ws * .18), (-4, -ws * .12)], .14), ([(lk * .60, -ws * .30), (lk * .5, -ws * .05), (lk * .42, ws * .02)], .09), ([(lk * .7, ws * .5), (lk * .4, ws * .45), (lk * .1, ws * .4), (-2, ws * .3)], .11)): e = draw(pts, w, 1.0, dorsal, .25, int(w * 999)); HH += e * 1.1; vein = np.maximum(vein, e / 1e-3)
    H = H + np.where(HH < 0, .55, 1) * HH; say('hand'); H = np.where(hit, H, 0); dent = blur(hit.astype(float), 5) + 1e-3; low = blur(H, 5) / dent; big = (soft + low * (face | hand))
    px = np.clip((uv[..., 0] * W).astype(int), 0, W - 1), np.clip(((1 - uv[..., 1]) * HT).astype(int), 0, HT - 1); D = np.zeros(len(p)); cnt = np.zeros(len(p)); np.add.at(D, G.ravel(), np.where(tag[:, None] == 2, 0, big[px[1], px[0]]).ravel()); np.add.at(cnt, G.ravel(), 1); D /= np.maximum(cnt, 1); lid = lambda p0: 0
    pd = p + n * D[:, None]; Fl, _, tl = coarse; fl = np.nonzero(np.isin(tl, (1, 2, 3, 4, 6)))[0]; kl = np.arange(len(fl)) * 4; back_, _ = raster(uvl[fl].reshape(-1, 2), np.concatenate([np.stack([kl, kl + 1, kl + 2], 1), np.stack([kl, kl + 2, kl + 3], 1)]), D[Fl[fl]].reshape(-1, 1), W, HT); back_ = np.where(hit[..., None], back_, 0); res = np.where(hit, H + soft * 0 + (soft - soft) - 0, 0) + np.where(hit, soft - back_[..., 0], 0); res[TG == 2] = fine[TG == 2]; res[TG == 3] = 0
    ps, pt = np.gradient(P, axis=1), np.gradient(P, axis=0); E, Fm, Gm = (ps * ps).sum(-1), (ps * pt).sum(-1), (pt * pt).sum(-1); det = np.maximum(E * Gm - Fm * Fm, 1e-16); gs, gt = np.sqrt(Gm / det), np.sqrt(E / det); gs, gt = np.minimum(gs, 9000), np.minimum(gt, 9000); r0 = bleed(res, hit); hx, hy = np.gradient(r0, axis=1), np.gradient(r0, axis=0); nx, ny = -hx * np.maximum(gs, 2 * gt), hy * np.maximum(gs / 2, gt); l = np.hypot(nx, ny); k = np.minimum(1, 1.6 / np.maximum(l, 1e-6)); nm = np.stack([nx * k, ny * k, np.ones_like(nx)], -1); say('bumps')
    # ---- Colour, in linear light
    base = np.array([.330, .182, .112]); col = np.ones((HT, W, 3)) * base; mott = noise(C, .45, 11, 3) * .6 + noise(C, 1.7, 12, 2) * .4; spot = lambda a, b, sa, sb, X=x: np.exp(-((X - a) / sa) ** 2 - ((z - b) / sb) ** 2) * front
    col = col * (1 + .24 * mott[..., None] * np.array([.7, 1, 1.15])); sun = spot(0, 153.4, 5.0, 2.2) + .9 * spot(4.4, 147.6, 1.8, 1.5) + .8 * spot(0, 147.2, .9, 1.8); pale_ = spot(0, 142.4, 2.6, 1.9); col = col * (1 - sun[..., None] * np.array([.10, .17, .22])) * (1 + pale_[..., None] * np.array([.10, .13, .12])); red = .55 * spot(3.9, 146.2, 1.7, 1.4) + .75 * spot(0, 146.0, .9, .8) + .4 * spot(1.5, 146.4, .5, .5) + .35 * spot(0, 140.4, 1.2, .8) + .5 * (TG == 2) + .15; red = red * (1 + .5 * noise(C, 1.2, 14, 3)); col = col * (1 - red[..., None] * np.array([-.06, .20, .24]))
    dark = .85 * np.exp(-(np.hypot((x - 2.9) / 2.0, (z - 149.6) / 1.25)) ** 4) * front + .30 * spot(2.2, 148.0, 1.0, .5) + .22 * spot(2.7, 142.6, .7, 1.1) + .16 * spot(0, 144.7, 1.8, .5) + .18 * step(141, 137, z) * face; col = col * (1 - dark[..., None] * np.array([.42, .50, .46])); col = col * (1 - (.34 * spot(5.4, 144.0, 1.3, 1.9) + .30 * spot(5.8, 151.2, 1.0, 1.8) + .30 * spot(2.3, 150.3, .9, .45))[..., None] * np.array([.8, 1, 1]))
    n7 = noise(C, 7, 31, 2); r7 = noise(R, 700, 33, 2); rr = np.random.default_rng(21); spots = np.zeros((HT, W)); mole = np.zeros((HT, W)) # what seventy summers leave
    for _ in range(150):
        a, b = rr.uniform(-7.5, 7.5), rr.uniform(140.5, 156.5); s = rr.lognormal(-2.35, .62); w = .25 + abs(a) / 7 + (b > 150) * .3
        if rr.random() > w: continue
        dd = np.hypot(C[..., 0] - a, (z - b) * rr.uniform(.8, 1.3)) + (.35 * s + .02) * n7; spots = np.maximum(spots, step(s * 1.25, s * .55, dd) * front * rr.uniform(.25, .75))
    for a, b, s in ((3.35, 144.0, .16), (-4.55, 147.3, .11), (-1.05, 140.75, .10), (2.2, 152.6, .08)): dd = np.hypot(C[..., 0] - a, z - b); mole = np.maximum(mole, step(s, s * .6, dd) * front)
    for _ in range(46): # on the backs of the hands
        a, b = rr.uniform(-6, lk * 1.05), rr.uniform(-.6, .6) * ws; s = rr.lognormal(-1.9, .5); dd = np.hypot(la - a, sa_ - b) + .3 * s * r7; spots = np.maximum(spots, step(s * 1.2, s * .5, dd) * dorsal * rr.uniform(.2, .6))
    col = col * (1 - spots[..., None] * np.array([.46, .58, .64])); col = col * (1 - mole[..., None] * np.array([.66, .74, .76]))
    lx = C[..., 0]; top = 144.02 + .10 * np.exp(-((abs(lx) - .5) / .35) ** 2) - .32 * (abs(lx) / 2.1) ** 2.2; bot = 142.28 + .85 * (abs(lx) / 2.15) ** 3; edge = .10 + .05 * noise(C, 3, 41, 2); lip = step(top + edge, top - edge, z) * step(bot - edge, bot + edge, z) * step(2.25, 1.95, abs(lx)) * (y < -12) * face; col = mix(col, np.array([.300, .118, .088]) * (1 + .22 * noise(C * [3, 1, .7], 1.6, 43, 3))[..., None], lip * .80); 
    col = col * (1 - np.clip(-cut / 1.7e-3, 0, 1)[..., None] * np.array([.46, .60, .62])); col = col * (1 - np.clip(-fine / 2.6e-4, 0, 1.6)[..., None] * np.array([.10, .135, .14])); col = col * (1 + np.clip(cut / 1e-3, 0, 1)[..., None] * .10); col *= (1 - .10 * np.clip(pores, 0, 1) - .06 * np.clip(por2, 0, 1))[..., None]
    pal = palm * (1 - .25 * np.clip(noise(R, 60, 51, 3), 0, 1)); col = mix(col, np.array([.50, .275, .185]) * (1 + .13 * noise(R, 90, 52, 3))[..., None], pal * .85); fing = step(lk * .95, lk * 1.5, la) * palm; col = col * (1 - fing[..., None] * .25 * np.array([-.1, .5, .5])); col = col * (1 - np.clip(-HH / 1.5e-3, 0, 1)[..., None] * np.array([.20, .32, .34])); col = col * (1 - .42 * np.clip(vein, 0, 1)[..., None] * np.array([1, .55, .42]))
    # eyebrows: what is left of them; a line where the lashes grow
    from scipy.spatial import cKDTree
    ff = np.argwhere(face & hit & (y < -9)); kd = cKDTree(np.stack([C[ff[:, 0], ff[:, 1], 0], C[ff[:, 0], ff[:, 1], 2]], 1)); ink = np.zeros((HT, W)); pale = np.zeros((HT, W))
    def hair(a, b, dx, dz, L, dark_, bend=0):
        """one hair on the face: from (a, b) in cm, L cm long"""
        s = np.linspace(0, 1, max(4, int(L * 60))); X = a + dx * L * s; Z = b + dz * L * s - bend * L * s * s; i = kd.query(np.stack([X, Z], 1))[1]; i = ff[i]; u = np.linspace(0, 1, len(s)); wgt = np.sin(np.pi * np.clip(u * .85 + .12, 0, 1)); t_ = ink if dark_ else pale; np.maximum.at(t_, (i[:, 0], i[:, 1]), wgt)
    for s in (1, -1):
        for _ in range(250):
            u = rr.beta(1.1, 1.5); a = .95 + 3.7 * u; b = 150.62 + .50 * np.sin(np.clip(u, 0, 1) * np.pi * .62) - .40 * step(.72, 1, u) + rr.normal(0, .15 * (1 - .5 * u)); g = np.interp(u, [0, .3, .7, 1], [1.05, .5, .1, -.45]) + rr.normal(0, .3); hair(s * a, b, s * np.cos(g), np.sin(g), rr.uniform(.35, .75), rr.random() < .45, .15)
    ink, pale = np.clip(blur(ink, .55) * 1.6, 0, 1), np.clip(blur(pale, .55) * 1.6, 0, 1); col = mix(col, np.array([.05, .036, .028]), ink * .60); col = mix(col, np.array([.30, .27, .235]), pale * .50)
    under = np.where(face, step(-.25, 1.5, hairline(C.reshape(-1, 3)).reshape(HT, W) + .25 * noise(C * [6, 1, 1], 1.5, 61, 2)), 0); under *= 1 - .92 * step(.42, .10, x + .06 * noise(C, 1.6, 63, 2)) * (z > 153); col = mix(col, np.array([.215, .180, .145]) * (1 + .25 * noise(C * [9, 1, 1], 2.0, 62, 2))[..., None], .85 * under); col = col * (1 + .25 * step(.6, .1, x) * step(.2, 1.2, hairline(C.reshape(-1, 3)).reshape(HT, W)) * (z > 153))[..., None]
    col[TG == 3] = (.035, .010, .008); rough = .56 - .10 * front * spot(0, 147, 2, 4) - .08 * lip + .05 * mott + .06 * hand - .05 * np.exp(-(np.hypot((x - 3.0) / 1.7, (z - 149.4) / .9)) ** 4) * front; rough[TG == 3] = .35; say('colour'); return pd, bleed(np.clip(col, 0, 1), hit), res, nm, rough, hit
PATCH = {'tooth': (.70, .93), 'gold': (.76, .93), 'gum': (.82, .93), 'gold2': (.88, .93)} # small places of one colour in the empty corner of the picture
def teeth(p, c, G, tag):
    """The upper row, hung behind her upper lip. -> points, quads, uv per corner"""
    rim = np.intersect1d(np.unique(G[tag == 3]), np.unique(G[tag == 1])); q = p[rim]; up = c[rim, 2] > 143.3; X = np.linspace(-.026, .026, 27); o = np.argsort(q[up][:, 0]); lipz = np.interp(X, q[up][o, 0], q[up][o, 2]); lipy = np.interp(X, q[up][o, 0], q[up][o, 1]); o = np.argsort(q[~up][:, 0]); lowz = np.interp(X, q[~up][o, 0], q[~up][o, 2]); r = np.random.default_rng(4); P, F, UV = [], [], []
    yf = lambda x: lipy[13] + .0042 + 27 * x * x; widths = (.0084, .0066, .0074, .0068, .0066, .009)
    for s in (1, -1):
        x = .0002
        for i, w in enumerate(widths):
            cx = x + w / 2; x += w * (1 - .10 * i) + .0003; k = min(1, cx / .024); lz = np.interp(s * cx, X, lipz); bz = np.interp(s * cx, X, lowz); edge = min(lz - .0052 * (1 - .55 * k), max(bz + .0012, lz - .0066)) + (.0011 if i == 1 else 0) + r.normal(0, .0003); top = lz + .006; slope = 54 * cx; o = len(P) * 0 + sum(len(a) for a in P); g = []; tw = r.normal(0, .07)
            for b in np.linspace(0, 1, 7):
                for a in np.linspace(-1, 1, 7): half = w / 2 * (.90 + .13 * min(1, b * 1.6)) * (1 - .10 * max(0, b - .85) / .15); xx = cx + a * half; z = top + (edge - top) * b + .0007 * a * a * (b > .9) ; bul = .0011 * (1 - a ** 4) * (1 - max(0, b - .82) * 2.2) - .0004 * (a ** 6); g.append((s * xx, yf(xx) - bul + tw * a * w / 2 * .35, z))
            P.append(np.array(g)); f = np.array([(j * 7 + l, j * 7 + l + 1, j * 7 + l + 8, j * 7 + l + 7) for j in range(6) for l in range(6)]) + o; f = f if s < 0 else f[:, ::-1]; F.append(f); pc = 'gold' if (s, i) == (1, 2) else 'tooth'; u = np.array([(PATCH[pc][0] + .012 * a, PATCH[pc][1] - .03 * (b - .5)) for b in np.linspace(0, 1, 7) for a in np.linspace(-1, 1, 7)]); UV.append(u[f - o])
    return np.concatenate(P), np.concatenate(F), np.concatenate(UV)
def ring(at, R=.0052, r=.0009, n=20, k=6): # a small hoop in her ear
    a = np.arange(n) / n * 6.2832; b = np.arange(k) / k * 6.2832; P = np.array([(np.cos(q) * r, (R + r * np.cos(0) * 0 + np.sin(q) * r) * np.sin(p), -(R + np.sin(q) * r) * np.cos(p)) for p in a for q in b]) + at + [0, 0, -R * .8]; F = np.array([(i * k + j, i * k + (j + 1) % k, (i + 1) % n * k + (j + 1) % k, (i + 1) % n * k + j) for i in range(n) for j in range(k)]); return P, F, np.full((len(F), 4, 2), PATCH['gold2'])
def patches(col, rough, nm, res):
    y, x = np.mgrid[0:HT, 0:W]; u, v = x / W, 1 - y / HT; r = np.random.default_rng(6)
    for k, (a, b) in PATCH.items():
        m = (abs(u - a) < .025) & (abs(v - b) < .04); t = np.clip((b + .015 - v) / .03, 0, 1)[..., None]; g = noise(np.stack([u * 2, v], -1), 90, 3, 2)[..., None]; c = {'tooth': np.array([.46, .36, .215]) * (1 - .30 * (1 - t) ** 2) * (1 + .12 * g), 'gold': np.array([.62, .40, .13]) * (1 + .1 * g), 'gold2': np.array([.62, .42, .15]) + 0 * g, 'gum': np.array([.30, .09, .075]) * (1 + .2 * g)}[k]; col[m] = np.broadcast_to(c, col.shape)[m]; rough[m] = {'tooth': .22, 'gold': .2, 'gold2': .25, 'gum': .35}[k]; nm[m] = (0, 0, 1); res[m] = 0
def eyes(h):
    R = np.ptp(h['rest'][h['group']['helper-l-eye']], 0).max() / 2; out = {'R': R}
    for k in 'lr': e = mid(h, f'helper-{k}-eye'); out['eye' + k] = e; P, F, q = K.ball(e, R * .995, np.array([0, -1.2, 1.55]) - e, 28); out |= {f'ball{k}.p': P, f'ball{k}.f': F, f'ball{k}.uv': q}
    return out
if __name__ == '__main__':
    h = body(); S, G, uvm, Gu, tag, along, low = skin(h); uv, c = corners(h, S, G, uvm, Gu, tag); nv = len(h['v']); uvl, _ = corners(h, S[:nv], low[0], h['uv'], low[1], low[2]); p, col, res, nm, rough, hit = paint(h, S, G, uvm, Gu, tag, uv, c, along, low, uvl); res, rough, nm = bleed(res, hit), bleed(rough, hit), bleed(nm, hit); patches(col, rough, nm, res); from kitpaint import pack; n1 = normals(p, G); T = teeth(p, c, G, tag); p, n1, c, G, uv, tag = p[:nv], n1[:nv], c[:nv], low[0], uvl, low[2]; n0 = nv
    ear = np.nonzero((abs(abs(c[:, 0]) - 7.0) < .8) & (c[:, 2] < 145.3) & (c[:, 1] > -7.6) & (c[:, 1] < -5))[0]
    for q in [T] + [ring(p[i]) for i in [ear[c[ear, 0] > 0][np.argmin(c[ear[c[ear, 0] > 0], 2])], ear[c[ear, 0] < 0][np.argmin(c[ear[c[ear, 0] < 0], 2])]]]: G = np.concatenate([G, q[1] + len(p)]); p = np.concatenate([p, q[0]]); uv = np.concatenate([uv, q[2]]); tag = np.concatenate([tag, np.full(len(q[1]), 8)])
    Image.fromarray((srgb(col) * 255 + .5).astype('u1')).save(OUT + 'skin_c.png'); Image.fromarray(pack(nm)).save(OUT + 'skin_n.png'); np.save(OUT + 'skin_h.npy', res.astype('f4')); Image.fromarray((np.clip(rough, 0, 1) * 255).astype('u1')).save(OUT + 'skin_r.png')
    import pickle; pickle.dump((S[:nv], n1), open(OUT + 'skinS.pkl', 'wb')); pickle.dump(dict(n0=n0, p=p, G=G, uv=uv, c=c, tag=tag, h=h), open(OUT + 'skin.pkl', 'wb')); np.savez(OUT + 'skin.npz', n=np.concatenate([n1, normals(p, G)[n0:]]).astype('f4'), p=p.astype('f4'), G=G.astype('i4'), uv=uv.astype('f4'), tag=tag, c=c.astype('f4'), **eyes(h))
