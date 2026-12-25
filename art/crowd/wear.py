"""What they wear, cut to measure. Every piece is drawn as one sees it from outside: u to the right, v up (v is the height it hangs at). A garment is sewn round the body as the base stands, then the body goes to its pose and the cloth goes with it."""
from cut import *

def quarter(h, y):
    """Half of the front and half of the back of the trunk at height y, and how far it goes: side, front, back"""
    c = hull(h, y); c = c[ConvexHull(c).vertices]; a, b = c, np.roll(c, -1, 0); l = np.linalg.norm(b - a, axis=1); L, R_ = c[c[:, 0].argmax()], c[c[:, 0].argmin()]; m = (a + b) / 2; z = L[1] + (R_[1] - L[1]) * (L[0] - m[:, 0]) / (L[0] - R_[0]); f = m[:, 1] > z; return l[f].sum() / 2, l[~f].sum() / 2, L[0], c[:, 1].max(), c[:, 1].min()
def crown(h, x, deep=False):
    """How high the shoulder is at x (deep: how far ahead that is)"""
    b = np.array(h['group']['body']); v = h['v'][b]; q = v[(abs(v[:, 0] - x) < .014) & (v[:, 1] > h['J']['spine_03'][1]) & (h['M'][b][:, [h['ix'][k] for k in ('head', 'half_head', 'neck_01')]].sum(1) < .3)]; i = q[:, 1].argmax(); return q[i, 2 if deep else 1]
def bow(a, b, sag, n=8): a, b = V(*a), V(*b); t = np.linspace(0, 1, n + 1)[:, None]; return a + (b - a) * t + V(*sag) * 4 * t * (1 - t) # from a to b in a bow
def cap(b, c, n=24): s = np.linspace(0, 1, n + 1); return np.stack([b * (1 - s), -c * (1 + np.cos(np.pi * s)) / 2], 1) # half of the head of a sleeve, from under the arm up to the top
length = lambda p: np.linalg.norm(np.diff(np.asarray(p, float), axis=0), axis=1).sum()
def top(h, name, hem, ease=.12, neck=(.072, .025, .085), tip=.0, under=.035, fit=0., sleeve=(1., .115, .06), vee=0, open=0, collar=0, fall=0, s=0, hang=0., flare=0., over=0.):
    """Shirt, blouse, waistcoat, jacket. hem: height. neck: half as wide as it is, how deep behind, in front. tip: how far the shoulder seam goes past the joint. fit 1: follows the waist (never on a belly, the cloth would climb up on it like a ring on an egg). sleeve: (how much of the arm, half the cuff's girth, how high its head) or None. vee: front cut down so far (waistcoat). open: two fronts that do not meet, this far apart. collar: how high it stands. fall: how far it folds down. over: how far outside him it begins, when there is something under it. s: how far apart its threads are: wool falls in few folds, cotton in many"""
    s = s or (.014 if name in 'jv' else .010); J, tall = h['J'], h['tall']; sh = J['upperarm_l']; ua = sh[1] - .085 * tall / 1.7 - under; ys = np.linspace(hem, ua, 9); q = np.array([quarter(h, y)[:2] for y in ys]) + ease / 4; q = q * fit + np.maximum.accumulate(q[::-1])[::-1] * (1 - fit) + (ua - ys)[:, None] * flare; nx, nb, nf = neck; ny, sx = crown(h, nx) + .004, sh[0] + tip; sy = crown(h, sx) + .006; zf, zb = max(quarter(h, y)[3] for y in ys[5:]) + .02 + over, min(quarter(h, y)[4] for y in ys[5:]) - .02 - over; low = [quarter(h, y) for y in (hem, ua)]
    prof = [quarter(h, y)[3] for y in np.linspace(max(hem, J['thigh_l'][1]), ua, 12)]; drop = max(0, length(np.c_[prof, np.linspace(max(hem, J['thigh_l'][1]), ua, 12)]) - (ua - max(hem, J['thigh_l'][1]))) * .8 # the belly wants cloth
    pcs, seams, n = [], [], lambda p: max(2, round(length(p) / s)); arm = lambda w: np.concatenate([bow((w, ua), (sx - .012, ua + (sy - ua) * .42), (-.012, -.018)), bow((sx - .012, ua + (sy - ua) * .42), (sx, sy), (-.004, 0))[1:]]); fa, ba = arm(q[-1, 0]), arm(q[-1, 1]); cnt = {'arm': n(fa), 'armb': n(ba), 'side': n(np.c_[q[:, 0], ys]), 'sho': n([(sx, sy), (nx, ny)])}
    def lay(front):
        w = lambda y: np.interp(y, ys, q[:, 0 if front else 1])
        def to(uv): u, v = uv.T; y = np.clip(v, hem, ua); a = u / w(y) * np.pi / 2 if front else np.pi + u / w(y) * np.pi / 2; r = round_(h, y, over + .008 + .016 * np.clip((v - hem) / .10, 0, 1), a); r[:, 1] = v; t = st(ua - .10, ua + .03, v)[:, None]; return r * (1 - t) + np.stack([u if front else -u, v + .02 + over, np.full(len(u), zf if front else zb)], 1) * t
        return to
    for front in (True, False):
        w, A, L_, R_ = q[:, 0 if front else 1], fa if front else ba, *('LR' if front else 'RL'); d = nf if front else nb; dn = -drop if front else 0; cut = bow((nx, ny), (0, ny - d), (d * .10 + .004, -d * .22)) if not (vee and front) else bow((nx, ny), (0, ny - vee), (.008, 0)); hc = (0, hem + dn - hang); E = lambda i: (w[i], ys[i] + (dn * (1 - i / 8) if front else 0)); up = [E(i) for i in range(9)]; m = lambda p: [(-x, y) for x, y in np.asarray(p)[::-1]]; cu = {f'side{L_}': cnt['side'], f'side{R_}': cnt['side'], f'arm{L_}': cnt['arm' if front else 'armb'], f'arm{R_}': cnt['arm' if front else 'armb'], f'sho{L_}': cnt['sho'], f'sho{R_}': cnt['sho']}; halfL = [(f'side{L_}', up), (f'arm{L_}', A), (f'sho{L_}', [(sx, sy), (nx, ny)]), (f'neck{L_}', cut)]; halfR = [(f'neck{R_}', m(cut)), (f'sho{R_}', [(-nx, ny), (-sx, sy)]), (f'arm{R_}', m(A)), (f'side{R_}', m(up))]; h0 = bow(hc, up[0], (0, 0)); lay_ = lay(front)
        if front and open:
            g = open; sL = [('mid', [(cut[-1][0] + g / 2, cut[-1][1]), (g / 2, hem + dn - hang)]), ('hem', [(g / 2, hem + dn - hang), up[0]])] + halfL[:3] + [('neckL', [*cut[:-1], (g / 2, cut[-1][1])])]; pcs.append(Piece(name + 'FL', sL, lay_, s, cu)); pcs.append(Piece(name + 'FR', [('hem', [(-up[0][0], up[0][1]), (-g / 2, hem + dn - hang)]), ('mid', [(-g / 2, hem + dn - hang), (-g / 2, cut[-1][1])]), ('neckR', [(-g / 2, cut[-1][1]), *m(cut)[1:]])] + halfR[1:], lay_, s, cu)); fr = {'L': name + 'FL', 'R': name + 'FR'}
        else: pcs.append(Piece(name + ('F' if front else 'B'), [('hem', [(-up[0][0], up[0][1]), *([hc] if front else []), up[0]])] + halfL + halfR, lay_, s, cu)); fr = {'L': name + 'F', 'R': name + 'F'} if front else fr
    B = name + 'B'
    for S in 'LR': seams += [(fr[S], 'side' + S, B, 'side' + S, 1), (fr[S], 'sho' + S, B, 'sho' + S, 1)]
    if sleeve:
        far, cuff, c = sleeve; want = (length(fa) + length(ba)) / 2 * 1.01; lo, hi = .02, .5
        for _ in range(40): b = (lo + hi) / 2; lo, hi = (b, hi) if length(cap(b, c)) < want else (lo, b)
        for S, k in (('L', 1), ('R', -1)):
            l_ = S.lower(); P = [J[f'upperarm_{l_}'], J[f'lowerarm_{l_}'], J[f'hand_{l_}']]; seg = np.r_[0, np.cumsum([np.linalg.norm(P[i + 1] - P[i]) for i in (0, 1)])]; full = seg[-1] * far - max(tip, 0); w = lambda v, b=b, full=full: np.interp(-v, [c, full], [b, cuff])
            def to(uv, P=P, seg=seg, k=k, w=w):
                u, v = uv.T; t = -v + max(tip, 0) * .8; C = np.stack([np.interp(t, seg, [p[i] for p in P]) for i in range(3)], 1); D = np.where((t < seg[1])[:, None], unit(P[1] - P[0]), unit(P[2] - P[1])); T_ = unit(Y - D * (D @ Y)[:, None]); N_ = np.cross(D, T_); N_ = N_ * np.sign(N_[:, 2:3]); hw = np.maximum(w(np.minimum(v, -c)), .01); r = np.maximum(hw / np.pi, .062) + over * .6; a = u / hw * np.pi; C = C + D * (t < 0)[:, None] * t[:, None]; return C + r[:, None] * (np.cos(a)[:, None] * T_ - k * np.sin(a)[:, None] * N_)
            m = cap(b, c); ny_ = round((full - c) / s); up, dn_ = ('B', 'F') if k > 0 else ('F', 'B'); pcs.append(Piece(name + 'S' + S, [('cuff', [(-cuff, -full), (cuff, -full)]), ('u1', [(cuff, -full), (b, -c)]), ('cap' + up, m), ('cap' + dn_, [(-x, y) for x, y in m[::-1]]), ('u2', [(-b, -c), (-cuff, -full)])], to, s, {'u1': ny_, 'u2': ny_, 'capF': cnt['arm'], 'capB': cnt['armb']})); N = name + 'S' + S; seams += [(N, 'u1', N, 'u2', 1), (N, 'capF', fr[S], 'arm' + S, 1), (N, 'capB', B, 'arm' + S, 1)]
    if collar:
        g = Garment('_', pcs); ln = [length(g.uv[g.at(p, k)]) for p, k in ((fr['L'], 'neckL'), (B, 'neckL'), (B, 'neckR'), (fr['R'], 'neckR'))]; ct = [len(g.at(p, k)) - 1 for p, k in ((fr['L'], 'neckL'), (B, 'neckL'), (B, 'neckR'), (fr['R'], 'neckR'))]; u = np.r_[0, np.cumsum(ln)]; Lc = u[-1]; nk = J['neck_01']
        def ringc(uv, out=0.): a = uv[:, 0] / Lc * 2 * np.pi; r = .078 + out + over; return np.stack([np.sin(a) * r, ny + .015 + over + uv[:, 1] - (np.cos(a) + 1) * .012, nk[2] + .012 + np.cos(a) * r], 1)
        names = ('c1', 'c2', 'c3', 'c4'); pcs.append(Piece(name + 'C', [(names[i], [(u[i], 0), (u[i + 1], 0)]) for i in range(4)] + [('e1', [(Lc, 0), (Lc, collar)]), ('up', [(Lc, collar), (0, collar)]), ('e2', [(0, collar), (0, 0)])], ringc, s, {**dict(zip(names, ct)), 'up': sum(ct)})); N = name + 'C'; seams += [(N, 'c1', fr['L'], 'neckL', 1), (N, 'c2', B, 'neckL', 1), (N, 'c3', B, 'neckR', 1), (N, 'c4', fr['R'], 'neckR', 1)] + ([(N, 'e1', N, 'e2', 1)] if not open and not vee else [])
        if fall: pcs.append(Piece(name + 'D', [('low', [(-fall * .35, -fall), (Lc + fall * .35, -fall)]), ('e1', [(Lc + fall * .35, -fall), (Lc, 0)]), ('up', [(Lc, 0), (0, 0)]), ('e2', [(0, 0), (-fall * .35, -fall)])], lambda uv: ringc(uv + [0, collar], .02 - uv[:, 1] * .5), s, {'up': sum(ct)})); g = None; seams += [(name + 'D', 'up', name + 'C', 'up', 0)]
    g = Garment(name, pcs, seams); i = np.concatenate([g.at(p, 'sho' + S) for p in g.pieces for S in 'LR' if 'sho' + S in g.pieces[p].side]); u = g.uv[i]; xs = np.linspace(nx, sx, 5); g.lead = i, np.stack([np.abs(u[:, 0]) * np.sign(g.x[i, 0]), np.interp(abs(u[:, 0]), xs, [crown(h, x) for x in xs]) + .008 + over * .4, np.interp(abs(u[:, 0]), xs, [crown(h, x, True) for x in xs])], 1); return g # its shoulders lie on his
def legs(h, y, k=1, w=.02):
    v, ix = h['v'], h['ix']; b = np.array(h['group']['body']); q = v[b[(abs(v[b, 1] - y) < w) & (v[b, 0] * k > -.002) & (h['armw'][b] < .3)]]; return (q[:, 0].min() + q[:, 0].max()) / 2, np.ptp(q[:, 0]) / 2, (q[:, 2].min() + q[:, 2].max()) / 2, np.ptp(q[:, 2]) / 2
def trousers(h, name, waist, hem, ease=.10, knee=.23, foot=.20, sink=.03, s=.010, high=0.):
    """knee, foot: half the girth of the leg there. sink: how much lower the crotch hangs than his. high: how much the back stands up"""
    hull(h, 1.); m = tape(h); cr = m['crotch'] - sink; hip = m['hip']; qf, qb = quarter(h, hip)[:2]; wf, wb = quarter(h, waist)[:2]; W = {0: qf + ease / 4, 1: qb + ease / 4}; w = {0: wf + ease / 5, 1: wb + ease / 5}; ext = {0: .05, 1: .095}; pcs = []; kn = h['J']['calf_l'][1]; cnt = {'side': round((waist - hem) / s), 'in': round((cr - hem) / s), 'crotch': None}
    for back in (0, 1):
        A, a, e = max(W[back], w[back]), w[back], ext[back]; c = (A - e) / 2; g = .012 if back else -.012; crn = np.concatenate([bow((0, waist + high * back), (0, cr + .09), (0, 0), 4), bow((0, cr + .09), (-e, cr), (.022 if not back else .03, -.024))[1:]]); cnt['crotch'] = round(length(crn) / s); o = [('hem', [(c - foot / 2 - g, hem), (c + foot / 2 + g, hem)]), ('side', [(c + foot / 2 + g, hem), (c + knee / 2 + g, kn), (A, cr + .02), (A, hip), (a, waist)]), ('waist', [(a, waist), (0, waist + high * back)]), ('crotch', crn), ('in', [(-e, cr), (c - knee / 2 - g, kn), (c - foot / 2 - g, hem)])]; ys = [hem, kn, cr, hip, waist]; out = [c + foot / 2 + g, c + knee / 2 + g, A, A, a]; inn = [c - foot / 2 - g, c - knee / 2 - g, -e, 0, 0]
        for k, S in ((1, 'L'), (-1, 'R')):
            def to(uv, back=back, k=k, flip=k * (-1 if back else 1), out=out, inn=inn):
                u, v = uv[:, 0] * flip, uv[:, 1]; t = np.clip((u - np.interp(v, ys, inn)) / (np.interp(v, ys, out) - np.interp(v, ys, inn)), 0, 1); yy = np.linspace(hem, cr - .015, 14); C = np.array([legs(h, y, k) for y in yy]); cx, rx, cz, rz = (np.interp(v, yy, C[:, i]) for i in range(4)); th = np.pi * (1 - t); L_ = np.stack([cx + (rx + .02) * np.cos(th) * k, v, cz + (rz + .02) * np.sin(th) * (-1 if back else 1)], 1); L_[:, 0] = np.where(L_[:, 0] * k < .004, .004 * k, L_[:, 0]); an = t * np.pi / 2; T_ = round_(h, np.clip(v, cr + .02, waist), .02, (np.pi - an if back else an) * k); T_[:, 1] = v; q = st(cr - .02, cr + .07, v)[:, None]; return L_ * (1 - q) + T_ * q
            fl = k * (-1 if back else 1); oo = o if fl > 0 else [(n, [(-x, y) for x, y in np.asarray(p)[::-1]]) for n, p in o[:1] + o[:0:-1]]; pcs.append(Piece(name + ('B' if back else 'F') + S, oo, to, s, {'side': cnt['side'], 'in': cnt['in'], 'crotch': cnt['crotch'] if not back else round(cnt['crotch'])}))
    n = name; return Garment(n, pcs, [(n + 'FL', 'side', n + 'BL', 'side', 1), (n + 'FR', 'side', n + 'BR', 'side', 1), (n + 'FL', 'in', n + 'BL', 'in', 1), (n + 'FR', 'in', n + 'BR', 'in', 1), (n + 'FL', 'crotch', n + 'FR', 'crotch', 1), (n + 'BL', 'crotch', n + 'BR', 'crotch', 1)])
def skirt(h, name, waist, hem, wide=2.4, s=.018, span=None, off=.012, tucks=26, flare=.82):
    """A straight length of cloth gathered on a band. span: (from, to) in turns for an apron, 0 is ahead"""
    a0, a1 = (span or (-.5, .5)); L_ = waist - hem; q = quarter(h, waist); n = round(wide / s)
    def to(uv):
        t = uv[:, 0] / wide + .5; a = 2 * np.pi * (a0 + (a1 - a0) * t); d = waist - uv[:, 1]; r = round_(h, np.full(len(a), waist), off, a); w = np.cos(t * tucks * 2 * np.pi) * .009; o = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); out = np.minimum(d, .34) * flare; down = d - np.minimum(d, .34) + np.minimum(d, .34) * (1 - flare ** 2) ** .5; return r + o * (out + w)[:, None] - Y * down[:, None]
    P = Piece(name, [('hem', [(-wide / 2, hem), (wide / 2, hem)]), ('e1', [(wide / 2, hem), (wide / 2, waist)]), ('waist', [(wide / 2, waist), (-wide / 2, waist)]), ('e2', [(-wide / 2, waist), (-wide / 2, hem)])], to, s, {'e1': round(L_ / s), 'e2': round(L_ / s)}); return Garment(name, [P], [] if span else [(name, 'e1', name, 'e2', 1)])
def sheet(name, a, b, to, s=.014, hole=None):
    """A flat length of cloth, a across and b up, its middle at 0. hole: a slit of that length in the middle, up and down"""
    if not hole: return Garment(name, [Piece(name, [('low', [(-a / 2, -b / 2), (a / 2, -b / 2)]), ('e1', [(a / 2, -b / 2), (a / 2, b / 2)]), ('up', [(a / 2, b / 2), (-a / 2, b / 2)]), ('e2', [(-a / 2, b / 2), (-a / 2, -b / 2)])], to, s)])
    q = [(-b / 2, -hole / 2), (-hole / 2, hole / 2), (hole / 2, b / 2)]; k = [round((y1 - y0) / s) for y0, y1 in q]; A = Piece(name + 'R', [('low', [(-a / 2, -b / 2), (0, -b / 2)]), *[(f'm{i}', [(0, y0), (0, y1)]) for i, (y0, y1) in enumerate(q)], ('up', [(0, b / 2), (-a / 2, b / 2)]), ('e', [(-a / 2, b / 2), (-a / 2, -b / 2)])], to, s, {f'm{i}': k[i] for i in range(3)}); B = Piece(name + 'L', [('low', [(0, -b / 2), (a / 2, -b / 2)]), ('e', [(a / 2, -b / 2), (a / 2, b / 2)]), ('up', [(a / 2, b / 2), (0, b / 2)]), *[(f'm{i}', [(0, y1), (0, y0)]) for i, (y0, y1) in reversed(list(enumerate(q)))]], to, s, {f'm{i}': k[i] for i in range(3)}); return Garment(name, [A, B], [(name + 'R', 'm0', name + 'L', 'm0', 1), (name + 'R', 'm2', name + 'L', 'm2', 1)])

# ---- Sewn, then worn ----------------------------------------------------------------------------------------------------------------------------------------
class Body:
    """Somebody on his way into a pose, as F + 1 pictures of what the cloth lies on"""
    def __init__(o, h, pose, T=1.7, F=34, go=.5):
        o.h, o.T, o.F, o.first = h, T, F, None; o.faces = fast.tris(h['F']); o.use = np.unique(o.faces); back = np.full(len(h['v']), -1); back[o.use] = np.arange(len(o.use)); o.faces = back[o.faces]; Ts = way(h, pose['T'], 25); spin, move = pose.get('spin', 0), V(*pose.get('move', (0, 0, 0))); o.frames, o.Ts = [], []
        for i in range(F + 1):
            t = i / F; k = min(1, t / go) * 24; a = int(min(k, 23)); u = k - a; T_ = {b: (Ts[a][b][0] * (1 - u) + Ts[a + 1][b][0] * u, Ts[a][b][1] * (1 - u) + Ts[a + 1][b][1] * u) for b in Ts[0]}; tau = np.linspace(t, 1, 33); s = np.trapezoid(st(go, go + .18, tau), tau) * T if t < 1 else 0; R = about(Y, -rad(spin) * s); m = -move * s; T_ = {b: (R @ r, R @ q + m) for b, (r, q) in T_.items()}; o.Ts.append(T_); o.frames.append(skin(h, T_)[o.use]); o.first = o.first if i else (R, m)
        o.x = np.array(o.frames, 'f4'); o.t = o.faces; o.off = np.full(len(o.use), .004, 'f4')
    def add(o, frames, faces, off=.0035): n = o.x.shape[1]; o.x = np.concatenate([o.x, frames], 1); o.t = np.concatenate([o.t, faces + n]); o.off = np.r_[o.off, np.full(frames.shape[1], off, 'f4')]
def sew(g, h, calm=.35, g_=2., self=0., on=None, fix=()):
    """Its seams are drawn together round the base, a little at a time. -> welded: x, F (corners into points), uv per corner"""
    b = fast.tris(h['F']); use = np.unique(b); back = np.full(len(h['v']), -1); back[use] = np.arange(len(use)); body, bt = h['v'][use], back[b]; off = np.full(len(use), .006, 'f4')
    for x_, f_ in on or []: bt = np.concatenate([bt, f_ + len(body)]); off = np.r_[off, np.full(len(x_), .004)]; body = np.concatenate([body, x_])
    x, v = g.x.copy(), None; e, r, c = g.threads(); s = r == 0; d0 = np.linalg.norm(x[e[s, 0]] - x[e[s, 1]], axis=1); w = np.ones(g.n); steps = 12
    w[np.asarray(fix, int)] = 0
    ld = getattr(g, 'lead', None)
    for i in range(steps):
        q = min(1, (i + 1) / (steps - 4)); pins = (ld[0], (g.x[ld[0]] * (1 - q) + ld[1] * q)[None], np.full(len(ld[0]), .3)) if ld else None
        r[s] = d0 * max(0, 1 - (i + 1) / (steps - 3)); x, v, _ = fast.sim(x, w, e, r, c, body[None], bt, off, steps=int(calm * 900 / steps), dt=1 / 900, g=(0, -g_, 0), air=6., rub=.1, vel=v, pins=pins) 
    if ld: x, v, _ = fast.sim(x, w, e, r, c, body[None], bt, off, steps=600, dt=1 / 900, g=(0, -9.8, 0), air=3., rub=.15, vel=v, pins=(ld[0], ld[1][None], np.full(len(ld[0]), .2))) # shaken out
    W, i = np.unique(g.weld, return_inverse=True); x = g.snap(x)[W]; g.back = i; g.idx = W; k = lambda a: i[g.weld[a]] if False else i[a]; e, r, c = g.threads(); e = k(e); ok = e[:, 0] != e[:, 1]; e, r, c = np.sort(e[ok], 1), r[ok], c[ok]; _, j = np.unique(e, axis=0, return_index=True); j = np.random.default_rng(1).permutation(j); g.net = (e[j], r[j], c[j]); g.f = k(g.F); g.f_ok = np.array([len(set(t)) == 3 for t in g.f]); g.sx = x; return g
root = lambda q: np.sign(q) * np.abs(q) ** (1 / .74)
def hold(h, B, x, which, off=None):
    """Where points stay when they are tied to the body, taken along by it. off: on a ring so far off his skin, None: just as they lie on the base"""
    p = x[which].copy()
    if off is not None: r0 = round_(h, p[:, 1], 0, np.zeros(len(p))); rb = round_(h, p[:, 1], 0, np.full(len(p), np.pi)); rx = round_(h, p[:, 1], 0, np.full(len(p), np.pi / 2))[:, 0]; zc, rz = (r0[:, 2] + rb[:, 2]) / 2, (r0[:, 2] - rb[:, 2]) / 2; p = round_(h, p[:, 1], off, np.arctan2(root(p[:, 0] / rx), root((p[:, 2] - zc) / rz)))
    b = fast.tris(h['F']); tri, w, d = fast.near(h['v'], b, p, .4); assert (tri >= 0).all(); return np.array([skin(h, T_, p, np.einsum('ij,ijk->ik', w, h['M'][b[tri]])) for T_ in B.Ts], 'f4')
def wear(g, h, B, pins=None, self=.0, air=1.2, rub=.5, bend=1., wind=None, steps=None, add=True, off=.0035, dt=1 / 900):
    """-> where the cloth is at the end; B gets it as one more layer"""
    e, r, c = g.net; steps = steps or int(B.T / dt); steps -= steps % B.F; w = np.ones(len(g.sx)); 
    if pins: w[pins[0][pins[2] >= 1]] = 0
    x0 = g.sx @ B.first[0].T + B.first[1]; x, v, way_ = fast.sim(x0, w, e, r, c * bend, B.x, B.t, B.off, steps=steps, dt=dt, go=1., air=air, rub=rub, self=self, wind=wind, pins=pins, every=steps // B.F); way_ = np.concatenate([x0[None], way_]).astype('f4')
    if add: B.add(way_, g.f, off)
    return x
def show(parts, eye=(1.2, 1.2, 3.6), to=(0, .85, 0), wide=30, size=(420, 760), **k):
    """parts: [(x, triangles, colour)]"""
    X_, T_, N_, C_, n = [], [], [], [], 0
    for x, t, c in parts: t = np.asarray(t); N = np.zeros((len(x), 3)); f = np.cross(x[t[:, 1]] - x[t[:, 0]], x[t[:, 2]] - x[t[:, 0]]); [np.add.at(N, t[:, i], f) for i in range(3)]; X_.append(x); T_.append(t + n); N_.append(unit(N)); C_.append(np.tile(c, (len(x), 1)) if np.ndim(c) < 2 else c); n += len(x)
    return fast.look(np.concatenate(X_), np.concatenate(T_), np.concatenate(N_), np.concatenate(C_), eye, to, wide, size, **k)
