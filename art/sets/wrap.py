# An old man in his blanket, on two arms that are far apart: a tube of wool round him and a corner that hangs. The cloth falls here, bundle.py makes the model of it. Writes out/wrap.npz.   python art/sets/wrap.py
import numpy as np, os, time
from scipy.spatial import cKDTree
T0 = time.time(); r = np.random.default_rng(4); a_ = lambda *p: np.array(p, float)
# x along him, head at +x, y up from the lowest place under his hips, z towards whoever stands before the one who carries him. (from, to, thick, thick)
KNEE = [a_(-.455, .262, .080), a_(-.470, .226, -.082)]; ANKLE = [a_(-.560, -.115, .085), a_(-.625, -.065, -.070)]
HEAD, TOP, FACE = a_(.700, .172, .048), a_(.49, -.86, .12), a_(.86, .49, .12) # it has fallen back over the arm: where the crown is, where the face looks
CAPS = [(a_(-.03, .135, -.062), a_(-.03, .135, .062), .118, .118), (a_(.462, .285, -.120), a_(.462, .285, .120), .098, .098), (a_(.47, .300, 0), HEAD - FACE * .030 - TOP * .050, .058, .052), (HEAD - FACE * .022, HEAD + FACE * .016, .078, .077), (HEAD + FACE * .018 - TOP * .035, HEAD + FACE * .052 - TOP * .098, .064, .034), (HEAD + FACE * .098 - TOP * .014, HEAD + FACE * .104 - TOP * .040, .009, .013), (a_(.10, .285, -.045), a_(.13, .275, .050), .036, .036)]
for s in (1, -1): CAPS += [(a_(-.03, .140, s * .058), a_(.32, .258, s * .072), .106, .114), (a_(.32, .262, s * .072), a_(.462, .285, s * .105), .108, .098), (a_(.455, .300, s * .180), a_(.17, .215, s * .212), .046, .041), (a_(.17, .215, s * .212), a_(.11, .280, s * .040), .038, .032)]
for k, q in zip(KNEE, ANKLE): CAPS += [(a_(-.03, .140, k[2]), k, .082, .064), (k, q, .058, .036)]
ARMS = [(a_(x, .118, -.40), a_(x, .140, .55), .050, .044) for x in (.455, -.440)] # his
def push(P, caps, gap, on=None): # out of the body. on: which of them lie on top of it
    for a, b, ra, rb in caps:
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = P - (a + t[:, None] * ab); l = np.linalg.norm(d, axis=1); n = ra + (rb - ra) * t + gap; i = l < n; P[i] += d[i] * ((n[i] - l[i]) / np.maximum(l[i], 1e-6))[:, None]
        if on is not None: on |= i & (d[:, 1] > .15 * l)
    return P
def pull(P, i, j, rest, k=1., least=None, w=None): # two points and how far apart they are. least: only not nearer than that
    d = P[j] - P[i]; l = np.linalg.norm(d, axis=1); e = l - rest; e = np.where(e < 0, e, 0) if least else e; m = d * (k * e / np.maximum(l, 1e-9))[:, None]; wi, wj = (.5, .5) if w is None else (w[i] / np.maximum(w[i] + w[j], 1e-9), w[j] / np.maximum(w[i] + w[j], 1e-9)); wi, wj = (q if np.isscalar(q) else q[:, None] for q in (wi, wj)); P[i] += m * wi; P[j] -= m * wj

# ---- the tube: rows along him, NV points round him, 0 at the bottom, a quarter at +z, a half on top
LINE = np.array([(-.560, .040), (-.548, .100), (-.520, .165), (-.455, .245), (-.33, .225), (-.18, .178), (-.03, .150), (.15, .190), (.32, .262), (.47, .295), (.555, .272), (.625, .226), (.697, .172), (.734, .108), (.747, .084)]); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(LINE, axis=0), axis=1))]); LONG = l[-1]; NU, NV = 116, 92
s = np.linspace(0, LONG, NU); axis = np.stack([np.interp(s, l, LINE[:, i]) for i in (0, 1)], 1); k = np.exp(-(np.arange(-14, 15) / 6.) ** 2); k /= k.sum(); tan = np.gradient(axis, axis=0); tan = np.stack([np.convolve(np.pad(tan[:, i], 14, 'edge'), k, 'valid') for i in (0, 1)], 1); tan /= np.linalg.norm(tan, axis=1, keepdims=True)
round_ = np.interp(s, l, [.66, .68, .72, .78, .80, .87, .97, 1.06, 1.06, 1.00, .64, .40, .555, .38, .08]); wide = np.interp(s, l, [.62, .62, .62, .60, .60, .58, .56, .58, .60, .66, .56, .52, .52, .5, .5]) # how much cloth there is round him, and how flat it lies
g = np.arange(NV) / NV * 2 * np.pi; R = np.maximum(round_, .16) / (2 * np.pi) * 1.42; up = np.stack([-tan[:, 1], tan[:, 0]], 1); P = np.zeros((NU, NV, 3)); a, b = R * 2 * wide * 1.02, R * 2 * (1 - wide) * 1.02; P[..., 0] = axis[:, 0:1] - up[:, 0:1] * b[:, None] * np.cos(g); P[..., 1] = axis[:, 1:2] - up[:, 1:2] * b[:, None] * np.cos(g); P[..., 2] = a[:, None] * np.sin(g) + np.interp(s, l, [0] * 10 + [.01, .035, .05, .06, .065])[:, None]
P = (P + r.normal(0, .0016, P.shape)).reshape(-1, 3); I = np.arange(NU * NV).reshape(NU, NV); du = LONG / (NU - 1) * 1.13; dv = (round_ / NV)[:, None] * np.ones(NV); bend = np.interp(s, l, [1.] * 8 + [.96, .90, .82, .76, .72, .70, .70])[:, None] - .62 * np.exp(-((s - l[3] + .01) / .085) ** 2)[:, None] * np.clip(np.cos(g), 0, 1)[None] ** .7 + np.exp(-((s - l[11]) / .065) ** 2)[:, None] * (.42 * np.clip(-np.cos(g), 0, 1) - .40 * np.clip(np.cos(g), 0, 1))[None] # less cloth in the hollow of his knees and his nape, more over his throat
E = [(I[k:-1:2], I[k + 1::2], du * bend[k:-1:2]) for k in (0, 1)] + [(I[:, k::2], np.roll(I, -1, 1)[:, k::2], dv[:, k::2]) for k in (0, 1)]; dg = np.sqrt((du * bend[:-1]) ** 2 + dv[:-1] ** 2); E2 = [(I[k:-1:2], np.roll(I, q, 1)[1:][k::2], dg[k::2]) for k in (0, 1) for q in (1, -1)]
B = [(I[:-n], I[n:], du * bend[:-n] * n * f) for n, f in ((2, .95), (5, .76))] + [(I, np.roll(I, -n, 1), dv * n * f) for n, f in ((2, .95), (5, .80), (9, .48))]; flat = lambda c: [(i.ravel(), j.ravel(), np.broadcast_to(q, i.shape).ravel()) for i, j, q in c]; E, E2, B = flat(E), flat(E2), flat(B)
low = I[:, 1:NV // 4 + 6].ravel(), I[:, NV - 1:NV - NV // 4 - 6:-1].ravel() # what hangs under him has a front and a back
Q = P.copy(); h = 1 / 150; STEPS = 330; END = I[-1], P[I[-1]].copy()
for n in range(STEPS):
    v = (P - Q) * (.985 if n < STEPS - 60 else .90); Q = P.copy(); P = P + v; P[:, 1] -= 9.8 * h * h
    on = np.zeros(len(P), bool)
    for q in range(6):
        for c in E: pull(P, *c)
        for c in E2: pull(P, *c, k=.25)
        for c in B: pull(P, *c, k=.35, least=True)
        if q % 2: push(P, CAPS, .007, on); push(P, ARMS, .005, on); i, j = low; e = np.maximum(.012 - (P[i, 2] - P[j, 2]), 0) * .5; P[i, 2] += e; P[j, 2] -= e
    if n < STEPS - 130: P[END[0]] = END[1]
    moved = P - Q; moved[on] *= .25; m = np.linalg.norm(moved, axis=1); P = Q + moved * np.minimum(1, .015 / np.maximum(m, 1e-9))[:, None]; last = m
push(P, CAPS, .007); tube = P.reshape(NU, NV, 3); print('moves still', np.round(np.percentile(last, [50, 99]) / h, 3), 'm/s, tube', np.round(tube.min((0, 1)), 3), np.round(tube.max((0, 1)), 3), round(time.time() - T0, 1), 's', flush=True)
def normals(G, shut): a = np.gradient(G, axis=0); b = (np.roll(G, -1, 1) - np.roll(G, 1, 1)) / 2 if shut else np.gradient(G, axis=1); n = np.cross(b, a); return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
N = normals(tube, True); c = tube.mean(1, keepdims=True); N = N if (N * (tube - c)).sum() > 0 else -N

# ---- the corner that hangs: held behind on top of him, it comes over his belly and falls
NS, NT = 72, 84; WIDE = .74; x0 = .40; st = np.linspace(0, 1, NS); LEN = .40 + .40 * (1 - np.abs(1 - 2 * st) ** 1.0); hold = np.zeros((NS, 3)); hn = np.zeros((NS, 3))
for i, q in enumerate(st): x = x0 - WIDE * .93 * q; k = np.argmin(np.abs(tube[:, NV // 2, 0] - x) + 9 * (np.abs(axis[:, 0] - x) > .12)); w = tube[k]; j = NV // 2 + int(round(NV * (.115 + .02 * np.sin(q * 5)))); hold[i], hn[i] = w[j], N[k, j]
tt = np.linspace(0, 1, NT); F = np.zeros((NS, NT, 3)); top = hold[:, 1] + .05
for j, t in enumerate(tt): run = t * LEN; over = np.minimum(run, .42); F[:, j] = np.stack([hold[:, 0], top + .03 - np.maximum(run - .42, 0), hold[:, 2] + over + .004 * np.sin(st * 40 + j * .2)], 1)
F[:, 0] = hold + hn * .010; F = F.reshape(-1, 3); J = np.arange(NS * NT).reshape(NS, NT); ds = WIDE / (NS - 1); dt = (LEN / (NT - 1))[:, None] * np.ones(NT); W = np.ones(NS * NT); W[J[:, 0]] = 0; W[J[:, 1]] = .2
E = flat([(J[k:-1:2], J[k + 1::2], ds) for k in (0, 1)] + [(J[:, k:-1:2], J[:, k + 1::2], dt[:, k:-1:2]) for k in (0, 1)]); B = flat([(J[:-n], J[n:], ds * n * f) for n, f in ((2, .95), (6, .78), (11, .60))] + [(J[:, :-n], J[:, n:], dt[:, n:] * n * f) for n, f in ((2, .95), (6, .84))]); Q = F.copy(); tree = cKDTree(tube.reshape(-1, 3)); TP, TN = tube.reshape(-1, 3), N.reshape(-1, 3)
for n in range(300):
    on = np.zeros(len(F), bool); v = (F - Q) * (.985 if n < 240 else .90); v[J[:, 0]] = 0; Q = F.copy(); F = F + v; F[:, 1] -= 9.8 * h * h * (W > 0); F[:, 0] += .00004 * np.sin(np.arange(len(F)) // NT * .55 + 1) * (W > 0)
    for q in range(7):
        for c in E: pull(F, *c, w=W)
        for c in B: pull(F, *c, k=.35, least=True, w=W)
        if q % 3 == 2: d, i = tree.query(F, workers=4); e = .0150 - ((F - TP[i]) * TN[i]).sum(1); e = np.where((d < .05) & (W > 0), np.maximum(e, 0), 0); F += TN[i] * e[:, None]; on |= (e > 0) & (TN[i][:, 1] > .2); push(F, CAPS, .024, on)
    moved = F - Q; moved[on] *= .35; m = np.linalg.norm(moved, axis=1); F = Q + moved * np.minimum(1, .015 / np.maximum(m, 1e-9))[:, None]
flap = F.reshape(NS, NT, 3); print('corner', np.round(flap.min((0, 1)), 3), np.round(flap.max((0, 1)), 3), round(time.time() - T0, 1), 's')
np.savez(os.path.dirname(os.path.abspath(__file__)) + '/out/wrap.npz', tube=tube, flap=flap, round=round_, long=s * 1.13, wide=WIDE, len=LEN, knee=np.array(KNEE), ankle=np.array(ANKLE))
