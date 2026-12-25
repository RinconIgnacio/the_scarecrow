"""The mother's right hand on her daughter's shoulder, twice: lying there, and holding on. python hand.py -> out/hand.pkl for masks.py (v, two, F, px, col, nor: a piece of the masks' picture three cells wide).
shoulder.npy: the triangles of the girl's cardigan while she looks down at that hand, read out of the running game, her own middle at 0, looking ahead (+z). ORIGIN and TURN are where the game puts the group and how it is turned (src/fair.js, crowd.hand)."""
import os, pickle, subprocess, sys, json
from outfit import *
from scipy.ndimage import distance_transform_edt, label, map_coordinates, gaussian_filter
from scipy.optimize import least_squares
from PIL import Image
from people import finer
import paint
from paint import grey, lin, mix, noise, srgb, step
ORIGIN, TURN = V(-.095, 1.018, .035), about((0, 1, 0), .25); GIRL = np.load(ME + '/shoulder.npy').astype(float); LOW, STEP, DIM = V(-.235, .812, -.128), .002, (186, 176, 158)
def field():
    """How far every place is from her clothes: outside > 0. Her neck counts as full"""
    full = np.zeros(DIM, bool); a, b, c = GIRL[:, 0], GIRL[:, 1], GIRL[:, 2]; n = int(np.ceil(max(np.linalg.norm(b - a, axis=1).max(), np.linalg.norm(c - a, axis=1).max()) / .0008))
    for i in range(n + 1):
        for j in range(n + 1 - i): q = np.round((a + (b - a) * i / n + (c - a) * j / n - LOW) / STEP).astype(int); q = q[((q >= 0) & (q < DIM)).all(1)]; full[tuple(q.T)] = True
    x, y, z = np.meshgrid(*[np.arange(d) * STEP + l for d, l in zip(DIM, LOW)], indexing='ij'); full |= (np.hypot(x, z) < .055) & (y > .85); g, _ = label(~full); out = g == g[2, -2, -2]; return (distance_transform_edt(out) - distance_transform_edt(~out)) * STEP
class Hand:
    def __init__(s):
        h = s.h = someone('mother'); J, ix, M = h['J'], h['ix'], h['M']; own = [i for k, i in ix.items() if k.endswith('_r') and any(q in k for q in ('hand', *FING))]; arm = [ix['lowerarm_r'], ix['roll_lowerarm_r'], ix['half_lowerarm_r']]; q = (M[:, own + arm].sum(1)[h['F']] > .5).all(1); s.F, s.FU = h['F'][q], h['FU'][q]; s.at = np.unique(s.F); s.v, s.M = h['v'][s.at], M[s.at]; N = qn(h['v'], h['F'])[s.at]
        s.palm = unit(np.cross(J['index_01_r'] - J['hand_r'], J['pinky_01_r'] - J['hand_r'])); s.ax = unit(J['middle_01_r'] - J['hand_r']); s.side = unit(np.cross(s.palm, s.ax)); s.side *= np.sign(s.side @ (J['index_01_r'] - J['pinky_01_r'])); under = N @ s.palm; s.pads = {}
        for f in FING:
            for i in (1, 2, 3): w = s.M[:, ix[f'{f}_0{i}_r']]; t = (s.v - J[f'{f}_0{i}_r']) @ unit(h['tip'][f + '_03_r'] - J[f'{f}_03_r']); k = (w > .55) & ((under if f != 'thumb' else N @ unit(s.palm * .75 + s.side * -.6)) > .75); s.pads[f, i] = np.nonzero(k & (t > .006) if i == 3 else k)[0]
        s.pads['palm'] = np.nonzero((s.M[:, ix['hand_r']] > .8) & (under > .85) & ((s.v - J['hand_r']) @ s.ax > .03))[0]; s.S = joints(h, stand(h, {}))['upperarm_r']; s.a, s.b = (np.linalg.norm(J[p] - J[q]) for p, q in (('lowerarm_r', 'upperarm_r'), ('hand_r', 'lowerarm_r'))); s.sd = field()
    def pose(s, x, fore=(.12, -.60, .79)):
        """x: wrist (3), hand's way: yaw, pitch, roll in degrees, spread, four fingers x three, thumb x three, thumb against"""
        yaw, pitch, roll = np.radians(x[3:6]); d = V(np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)); p = about(d, roll) @ V(0, -1, 0); u, f = unit(V(-.3, -.8, .3)), unit(V(*fore)); W = s.S + u * s.a + f * s.b; f4 = np.reshape(x[7:19], (4, 3)); s.T = stand(s.h, dict(armr=dict(to=W, elbow=s.S + u * s.a - (s.S + W) / 2, hand=d, palm=p), fingr=(tuple(x[19:22]), *map(tuple, f4)), spreadr=x[6], oppser=0, opposer=x[22])); s.t = x[:3] - W; return skin(s.h, s.T, s.v, s.M) + s.t
    def off(s, p): return map_coordinates(s.sd, ((p - LOW) / STEP).T, order=1, mode='nearest')
    def fit(s, x0, want, press, tight):
        """want: how deep the ends of the fingers lie. x0 is how the hand would like to be"""
        x0 = np.array(x0, float); k = np.r_[np.full(3, 1 / .02), 1 / 12, 1 / 12, 1 / 9, 1 / 4, np.full(12, 1 / tight), np.full(3, 1 / .2), 1 / .3]
        def r(x):
            d = s.off(s.pose(x)); o = [(x - x0) * k]; o += [[(np.sort(d[s.pads[f, 3]])[:12].mean() - want) / .0010 for f in FING[1:]], [(np.sort(d[s.pads['thumb', 3]])[:12].mean() - .001) / .0025], [(np.sort(d[s.pads[f, i]])[:8].mean() - .001) / (.006 if i == 2 else .008) for f in FING[1:] for i in (1, 2)], [(np.sort(d[s.pads['palm']])[:40].mean() - .0015) / .002]]; bad = np.minimum(d + press, 0); tip = np.zeros(len(d), bool); [tip.__setitem__(s.pads[f, 3], True) for f in FING]; o.append([np.sqrt((bad[~tip] ** 2).sum()) / .004, np.sqrt((np.minimum(d[tip] - want + .002, 0) ** 2).sum()) / .006]); return np.concatenate(o)
        q = least_squares(r, x0, diff_step=1e-3, max_nfev=25, x_scale=1 / k); print('left', round(float(q.cost), 2), 'wrist', q.x[:3].round(3), 'way', q.x[3:7].round(1), 'fingers', q.x[7:19].reshape(4, 3).round(2).tolist(), 'thumb', q.x[19:].round(2)); return q.x
LIES = [-.130, 1.080, -.055, -6, -20, 12, -7, .16, .16, .12, .20, .20, .14, .25, .25, .16, .30, .30, .18, .25, .2, .15, .1]
def grips(s): a = s.fit(LIES, -.0010, .0020, .16); b = a.copy(); b[1] += .004; b[7:19] = (a[7:19].reshape(4, 3) + [[.10, .22, -.06]]).ravel(); b[19:22] += [.05, .15, .05]; return a, s.fit(b, -.0050, .0045, .10)
WANT = 2150
NAILS = os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/user_default/mpfb/data/textures/mpfb_fingernails.jpg'); W, H_ = 1536, 512 # MakeHuman's own drawing of where the nails are (CC0)
gauss = lambda d, w: np.exp(-(d / w) ** 2)
class Anatomy:
    """Places on the straight hand, in metres: u along the hand, w towards the forefinger, b how much a place looks up"""
    def __init__(s, h): J = s.J = h['J']; s.o, s.ax, s.palm, s.side = J['hand_r'], h['ax'], h['palm'], h['side']; s.tip = {f: h['tip'][f + '_03_r'] for f in FING}; s.K = {f: s.uw(J[f + '_01_r'][None])[0] for f in FING}
    def uw(s, P): return np.stack([(P - s.o) @ s.ax, (P - s.o) @ s.side], -1)
    def line(s, P, pts): # how far from a bent line on the back of the hand, and how far along it (0..1)
        q = s.uw(P); pts = np.array(pts, float); best, at = np.full(q.shape[:-1], 9.), np.zeros(q.shape[:-1])
        for i, (a, b) in enumerate(zip(pts, pts[1:])): d = b - a; t = np.clip((q - a) @ d / (d @ d), 0, 1); r = np.linalg.norm(q - a - t[..., None] * d, axis=-1); k = r < best; best, at = np.where(k, r, best), np.where(k, (i + t) / (len(pts) - 1), at)
        return best, at
    def cords(s): return [[(-.030, (1.4 - i) * .0052), (.012, (1.4 - i) * .0072), tuple(s.K[f])] for i, f in enumerate(FING[1:])]
    def veins(s): K = s.K; m = lambda a, b, t, k=0.: tuple((K[a] + K[b]) / 2 * [t, t] + [0, k + (1 - t) * .004]); return [[m('index', 'middle', .98), m('index', 'middle', .70, .004), m('index', 'middle', .38, .001), (.004, .012), (-.030, .016)], [m('ring', 'pinky', .98), m('ring', 'pinky', .72, -.001), m('middle', 'ring', .46, -.003), (.010, -.003), (-.026, -.009)], [m('middle', 'ring', .97), m('middle', 'ring', .70, -.004), m('ring', 'pinky', .56, .004)], [m('index', 'middle', .38, .001), m('middle', 'ring', .46, -.003)], [(K['index'][0] * .62, K['index'][1] + .008), (.030, .017), (.004, .012)]]
    def big(s, P, N): # bones and cords: moves the points themselves
        b = step(-.05, .45, -(N @ s.palm)); o = np.zeros(len(P))
        for c in s.cords(): r, t = s.line(P, c); o += .0010 * gauss(r, .0023) * step(.08, .35, t) * step(1.04, .86, t) * b
        for f, g in zip(FING[1:], FING[2:]): r, t = s.line(P, [tuple((s.K[f] + s.K[g]) / 2 * [k, 1]) for k in (1.02, .55)]); o -= .0014 * gauss(r, .0052) * step(1., .5, t) * b
        for f in FING[1:]: o += .0011 * gauss(np.linalg.norm(P - s.J[f + '_01_r'] + s.palm * .008, axis=1), .0080) * b; j = s.J[f + '_02_r']; o += .0006 * gauss(np.linalg.norm(P - j + s.palm * .005, axis=1), .0065) * b
        for v in s.veins(): r, t = s.line(P, v); o += .0005 * gauss(r, .0019) * b * step(0, .06, t) * step(1, .82, t)
        return o + .0022 * gauss(np.linalg.norm(P - (s.o - s.side * .020 - s.palm * .011 - s.ax * .010), axis=1), .0085)
def charts(s):
    """The base's own picture of a hand, cut in two: the back large, the palm small, the forearm beside them. -> places in the picture, one for every corner"""
    uv = s.h['uv']; fore = uv[s.FU].mean(1)[:, 1] > .5; q = uv[s.FU]; a, b = V(.355 + 200 / 4096, 1 - .007 - 0), 0; x, y = (q[..., 0] * 2048 - 727) * 2, ((1 - q[..., 1]) * 2048 - 1634) * 2; under = (y.mean(1) < 485 - .708 * (x.mean(1) - 200)) & ~fore; out = np.zeros(q.shape)
    for k, (x0, y0, w, h) in ((~under & ~fore, (3, 3, 596, 506)), (under, (1110, 3, 300, 270)), (fore, (604, 3, 500, 506))): c = q[k] * [1, -1]; lo, hi = c.reshape(-1, 2).min(0), c.reshape(-1, 2).max(0); out[k] = (c - lo) * min(w / (hi[0] - lo[0]), h / (hi[1] - lo[1])) + [x0, y0]
    return out
def lit(P, lines): return sum(a * gauss(P - o, w) for o, a, w in lines)
def skin_of(A, h, P, N, uv, hit, ao):
    """Colour (0..255), height of what is small (metres), roughness for places P that look towards N on the straight hand"""
    n = lambda f, k, o=1, q=P: noise(q, f, k, o); J, tip, back = A.J, A.tip, -(N @ A.palm); up = step(-.1, .45, back); Hh, ink, red = np.zeros(P.shape[:-1]), np.zeros(P.shape[:-1]), np.zeros(P.shape[:-1]); at = lambda im, q: np.stack([map_coordinates(im[..., i], [(1 - q[..., 1]) * im.shape[0] - .5, q[..., 0] * im.shape[1] - .5], order=1, mode='nearest') for i in range(im.shape[2])], -1); wob = n(150, 21, 2) * .0011; wob2 = n(420, 22) * .00035
    stock = lin(at(np.array(Image.open(paint.STOCK + 'mh-system/middleage_lightskinned_male_diffuse.png').convert('RGB'), 'f4'), uv)); nail = np.array(Image.open(NAILS).convert('L').resize((2048, 2048), 3), 'f4')[..., None] / 255; nail = step(.35, .65, at(nail, uv)[..., 0]) * step(-.2, .2, back + .4)
    r_ = np.stack([np.linalg.norm(P - J[f + '_01_r'] - np.clip(((P - J[f + '_01_r']) @ (d := tip[f] - J[f + '_01_r'])) / (d @ d), 0, 1.1)[..., None] * d, axis=-1) for f in FING]); own = r_.argmin(0)
    for i, f in enumerate(FING): # the skin over a joint lies in folds when the finger is straight, and shines when it is bent
        for j, k in ((2, 1.), (3, .7)):
            q = J[f'{f}_0{j}_r']; e = tip[f] if j == 3 else J[f'{f}_03_r']; d = unit(e - J[f'{f}_0{j - 1}_r']); x = (P - q) @ d + wob + wob2; o = -A.palm if f != 'thumb' else unit(-A.palm * .45 + A.side * .9); o = unit(o - d * (o @ d)); lat = np.cross(o, d); y = (P - q) @ lat; x = x + 18 * y * y * np.sign(x) ; z = step(-.05, .55, N @ o) * (own == i) * step(.0125, .0075, np.linalg.norm(P - q, axis=-1) - .003); a = lit(x, [(-.0042, .5, .00034), (-.0029, .8, .00036), (-.0015, 1., .00040), (.0001, .9, .00036), (.0017, 1., .00040), (.0031, .6, .00034), (.0045, .4, .0003)]) * (.65 + .5 * n(260, 30 + i)); Hh -= .00024 * k * a * z; ink += a * z * k * .5; red += gauss(x, .0065) * z * .9 * k
            u = step(.05, .5, -(N @ o)) * (own == i) * step(.013, .008, np.linalg.norm(P - q, axis=-1)); a = lit(x, [(-.0004, 1., .0005), (.0019, .6, .0004)]); Hh -= .0004 * a * u; ink += a * u * .5
        if f != 'thumb': r = np.linalg.norm((A.uw(P) - A.K[f]) * [.8, 1.15], axis=-1); red += .9 * gauss(r, .0085) * up; a = np.abs(np.sin((A.uw(P)[..., 0] - A.K[f][0]) / .00095 + wob * 2600)) ** 6; Hh -= .00010 * a * gauss(r, .0085) * up; ink += .22 * a * gauss(r, .0085) * up
    blue = np.zeros_like(Hh)
    for v in A.veins(): r, t = A.line(P + (n(75, 23)[..., None] * .0009) * A.side, v); k = step(.0, .06, t) * step(1, .82, t) * up; Hh += .00030 * gauss(r, .0011) * k; blue = np.maximum(blue, gauss(r, .0021) * k)
    cell = np.minimum(np.abs(n(520, 31)), .4) + np.minimum(np.abs(n(880, 32)), .4); Hh += (.00009 * cell + .00003 * n(1700, 33)) * (1 - nail); blot, fine = n(55, 34, 3), n(380, 35, 2); tone = np.array([.200, .112, .070]); m = np.median(stock[hit], 0); g = (stock / m) ** 1.15; col = tone * (g * .65 + g.mean(-1, keepdims=True) * .35) * grey(1 + .16 * fine + .26 * (cell - .4))
    col = mix(col, col * [1.16, .80, .74], np.clip(red * .60 + .30 * step(.1, .55, blot), 0, .85)); col = mix(col, col * [.90, .95, .98], .5 * step(.05, .5, -blot)); col = mix(col, col * [.74, .90, 1.02], .55 * blue); under = step(.15, .7, -back); col = mix(col, tone * [1.35, 1.40, 1.38] * grey(1 + .10 * blot + .06 * fine), under * .8) # the inside of a hand is paler
    ends = np.min([np.linalg.norm(P - tip[f], axis=-1) for f in FING], 0); col = mix(col, col * [1.12, .84, .80], step(.016, .004, ends) * .5 * (1 - nail)); g = np.random.default_rng(6); ys, xs = np.nonzero(hit & (back > .4))
    for k in g.integers(0, len(ys), 34): col = mix(col, col * [.62, .50, .44], gauss(np.linalg.norm(P - P[ys[k], xs[k]], axis=-1), g.uniform(.0005, .0013)) * g.uniform(.25, .7)) # the sun of forty years
    r, t = A.line(P, [(.040, .0165), (.0455, .0195), (.0495, .0245)]); k = step(.0016, .0004, r + abs(wob) * .5) * up * step(0, .3, t) * step(1, .7, t); col = mix(col, tone * [1.42, 1.40, 1.36], k * .45); Hh += .00012 * k # an old burn, from the pan
    big_, soft_ = gaussian_filter(nail, 4), gaussian_filter(nail, 2); fold = step(.05, .45, big_) * (1 - step(.5, .95, big_)); rim = nail * step(.0062, .0042, ends + .0004 * fine); col = mix(col, np.array([.345, .225, .175]) * grey(1 + .05 * fine), nail * .92); col = mix(col, np.broadcast_to([.36, .32, .25], col.shape), rim * .75); lun = nail * step(.0022, .0004, np.abs(ends - .0118)); col = mix(col, np.array([.36, .27, .22]), lun * .45); Hh += .00035 * soft_ - .00045 * fold + nail * .00002 * n(1, 36, 1, P * [900, 60, 900]); col = col * grey(1 - .32 * fold)
    dirt = np.clip(ink * .75 + fold * .25 + .20 * step(.2, .6, n(30, 37, 3)), 0, 1); col = mix(col, col * [.46, .38, .33], dirt * .80); rough = np.clip(.60 + .10 * n(120, 38, 2) - .22 * (cell - .4) - .06 * np.clip(red, 0, 1) + .08 * dirt, .3, 1); rough = np.where(nail > .5, .52, rough); return srgb(np.clip(col * grey(.55 + .45 * np.clip(ao * 1.15, 0, 1)), 0, .36)) * 255, Hh, rough
def sleeve(s, two, n=16):
    """The end of her blue sleeve below the elbow, so that the arm does not end in the open. two: the turns of the forearm in both grips"""
    J = s.h['J']; w, e = J['hand_r'], J['lowerarm_r']; d = unit(e - w); x = unit(np.cross(d, V(0, 0, 1))); y = np.cross(d, x); a = np.arange(n + 1) / n * 2 * np.pi; r = np.random.default_rng(3).uniform(-1, 1, (n, 5)); r = np.concatenate([r, r[:1]]); P, U = [], []
    for k, (l, R) in enumerate(((.152, .0385), (.141, .0415), (.150, .0450), (.172, .0480), (.200, .0500), (.232, .0490))): q = R + (.0010 + .0026 * (k > 2)) * r[:, max(k - 1, 0)] + .0022 * np.sin(a * 3 + l * 60) * (k > 1); P.append(w + d * (l + .0016 * np.sin(a * 4)[:, None] * (k == 1)) + x * (np.cos(a) * q)[:, None] + y * (np.sin(a) * q)[:, None]); U.append(np.stack([1112 + a / (2 * np.pi) * 410, np.full(n + 1, 300 + (l - .141) * 1500 if k else 296)], 1))
    P.append((w + d * .236)[None]); U.append(np.array([[1520., 500.]])); P.append(P[-2]); U.append(np.full((n + 1, 2), [1520., 500.])); P, U = np.concatenate(P), np.concatenate(U); F_, m = [], n + 1; i = np.arange(n)
    for k in range(5): F_ += [np.stack([k * m + i, k * m + i + 1, (k + 1) * m + i + 1], 1), np.stack([k * m + i, (k + 1) * m + i + 1, (k + 1) * m + i], 1)]
    F_ = np.concatenate(F_ + [np.stack([0 * i + 6 * m, 6 * m + 1 + i + 1, 6 * m + 1 + i], 1)]); g = P[F_[n * 6]]; F_ = F_ if np.cross(g[1] - g[0], g[2] - g[0]) @ (g.mean(0) - w - d * ((g.mean(0) - w) @ d)) > 0 else F_[:, ::-1]
    y_, x_ = np.mgrid[284:H_, 1104:W]; u, v = (x_ - 1112) / 410 * .30, (y_ - 300) / 1500; q = np.stack([u, v, 0 * u], -1); c = np.array([92, 110, 134.]) * grey(1 + .06 * noise(q, 26, 5, 2) + .05 * noise(q, 160, 6) + .04 * noise(q * [1, 7, 1], 90, 7)); i = np.floor(v / .015); c = mix(c, np.array([150, 150, 146.]), .8 * step(1.15, .8, np.hypot(((u / .030 + (i % 2) * .5) % 1 - .5) * .030, ((v / .015) % 1 - .5) * .015) / .0030)); c = c * grey(1 - .30 * step(.0016, .0006, np.abs(v - .009)) * (np.sin(u * 2400) > -.2)); c[210:, 380:] = 5; return [P @ R.T + t for R, t in two], F_, U, c
def bake():
    import masks
    s = Hand(); h = s.h; h |= dict(ax=s.ax, palm=s.palm, side=s.side); A = Anatomy(h); a, b = grips(s); px4 = charts(s); F = np.searchsorted(s.at, s.F); out = np.unique(np.nonzero((((s.v - A.o) @ s.ax)[F] < -.165).any(1))[0]); keep = np.setdiff1d(np.arange(len(F)), out); F, FU, px4 = F[keep], s.FU[keep], px4[keep]
    key = np.round(np.concatenate([FU.reshape(-1, 1), px4.reshape(-1, 2) * 64], 1)).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); FP = inv.reshape(-1, 4); px, uv = px4.reshape(-1, 2)[first], h['uv'][FU.reshape(-1)[first]]; v, M, Fv = s.v, s.M, F
    for _ in range(2): m, Fv = finer(Fv, len(v)); v, M = m @ v, m @ M; m, FP = finer(FP, len(px), False); px, uv = m @ px, m @ uv
    N = qn(v, Fv); rest = v; v = v + N * A.big(v, N)[:, None]; N0 = qn(v, Fv); two, arm = [], []
    for x in (a, b): s.pose(x); two.append((skin(h, s.T, v, M) + s.t - ORIGIN) @ TURN); arm.append((TURN.T @ s.T['lowerarm_r'][0], TURN.T @ (s.T['lowerarm_r'][1] + s.t - ORIGIN)))
    c = np.stack([Fv.ravel(), FP.ravel()], 1); c, inv = np.unique(c, axis=0, return_inverse=True); T = fast.tris(inv.reshape(-1, 4)); f = fast.OUT + 'hand-low'; x = [q[c[:, 0]] for q in two]; near = (step(-.015, .012, (rest - A.o) @ s.ax) * (1 - .8 * step(.1, .5, -qn(two[1], Fv)[:, 1])))[c[:, 0], None] * (x[1] - (s.T['hand_r'][0] @ A.o + s.T['hand_r'][1] + s.t - ORIGIN) @ TURN) # she sees the back of it from 15 cm: that is where the triangles go, not to the forearm or under the palm
    open(f + '.bin', 'wb').write((x[0] * .16).astype('f4').tobytes() + near.astype('f4').tobytes() + T.astype('u4').tobytes()); json.dump(dict(bin=f + '.bin', out=f + '.idx', want=WANT, parts=[dict(name='hand', n=len(c), k=3, t=len(T), size=.25 * .16, uv=.0, much=1., keep=False)]), open(f + '.json', 'w')); subprocess.run(['node', ME + '/thin.mjs', f + '.json'], check=True, capture_output=True); L = np.fromfile(f + '.idx', 'u4').reshape(-1, 3).astype(int); [os.remove(f + e) for e in ('.bin', '.idx', '.json')]
    G, GF = (GIRL.reshape(-1, 3) - ORIGIN) @ TURN, np.arange(len(GIRL) * 3).reshape(-1, 3); t4 = fast.tris(Fv); Nf = [qn(q, Fv) for q in two]; ao = np.mean([fast.sky(np.concatenate([q, G]), np.concatenate([t4, GF + len(q)]), q, k, 64, .10, .0015) for q, k in zip(two, Nf)], 0)
    fa = np.concatenate([v, N0, Nf[1], ao[:, None]], 1)[c[:, 0]]; m, hit = fast.raster(px[c[:, 1]][T], np.concatenate([fa, uv[c[:, 1]]], 1)[T], W, H_); i = distance_transform_edt(~hit, return_distances=False, return_indices=True); m = m[i[0], i[1]]; P, Nn, Np, AO, UV = m[..., :3], unit(m[..., 3:6]), unit(m[..., 6:9]), m[..., 9], m[..., 10:]; near = distance_transform_edt(~hit) < 9; col, Hh, rough = skin_of(A, h, P, Nn, UV, hit, AO)
    used, L = np.unique(L, return_inverse=True); L = L.reshape(-1, 3); lo, hi, lp = *(np.round(q[used] * masks.Q) / masks.Q for q in x), px[c[used, 1]]; Nl, T_, B_, scale = masks.frames(hi, L, lp); low, h2 = fast.raster(lp[L], np.concatenate([Nl, T_, B_, np.repeat(scale[:, None, None], 3, 1)], -1), W, H_); j = distance_transform_edt(~h2, return_distances=False, return_indices=True); low = low[j[0], j[1]]; r = masks.slopes(low, Np); gy, gx = np.gradient(gaussian_filter(Hh, .5) * 1.9); k = np.maximum(low[..., 9], .0002); r[..., 0] -= np.clip(gx / k, -1.2, 1.2); r[..., 1] += np.clip(gy / k, -1.2, 1.2); r = unit(r); r[..., 2] = rough; r[~near] = (0, 0, .8); print('hand', len(L), 'triangles', len(lo), 'points; pushed out up to mm', round(float(abs(v - rest).max() * 1e3), 2)); col = np.where(near[..., None], col, 90); sv, sf, su, sc = sleeve(s, arm); col[284:, 1104:] = sc; r[284:, 1104:] = (0, 0, .92); return dict(v=np.concatenate([lo, sv[0]]), two=np.concatenate([hi, sv[1]]), F=np.concatenate([L, sf + len(lo)]), px=np.concatenate([lp, su]), col=col.astype('f4'), nor=r.astype('f4')), (s, a, b)
if __name__ == '__main__':
    from PIL import Image
    d, (s, a, b) = bake(); pickle.dump(d, open(fast.OUT + 'hand.pkl', 'wb')); im = lambda a, n: Image.fromarray(a.clip(0, 255).astype('u1')).save(fast.OUT + n)
    im(d['col'] * 1.45, 'hand-col.png'); im(np.concatenate([d['nor'][..., :2] * .5 + .5, d['nor'][..., 2:]], -1) * 255, 'hand-nor.png')
