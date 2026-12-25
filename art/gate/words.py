# What stands on the board, painted stroke by stroke by a tired hand with one brush: python art/gate/words.py
# out/words.png: how much paint there is, English in the upper half, Spanish below, each 1.05 x .50 m like the two planks in wood.py. No typeface: every letter is drawn anew, so no two are the same
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; W, H, M = 2048, 1024, 2048 / 1.05; wood = np.load(OUT + 'wood_h.npy')
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(ly, lx, seed, p=1.6): f = np.fft.rfft2(np.random.default_rng(seed).normal(size=(H, W))); ky, kx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]; n = np.fft.irfft2(f / (1 + (ky * ly * 3) ** 2 + (kx * lx * 3) ** 2) ** p, (H, W)); return n / n.std()
ring = [(.5 + .47 * np.sin(a) * (1 + .05 * np.sin(2 * a)), .5 - .5 * np.cos(a)) for a in np.linspace(-.25, 6.45, 15)]
# the strokes of a letter in the order one paints them, 0..1 wide, 0..1 from the top down
A_ = [[(.50, .0), (.27, .5), (.02, 1.)], [(.47, .02), (.72, .48), (.98, 1.)], [(.17, .67), (.84, .64)]]
FORM = dict(K=[[(.10, .0), (.07, .5), (.08, 1.)], [(.93, .02), (.55, .32), (.12, .58)], [(.36, .44), (.68, .74), (.97, 1.)]], E=[[(.10, .0), (.07, .5), (.08, 1.)], [(.08, .03), (.50, .02), (.90, .0)], [(.08, .50), (.76, .46)], [(.06, .98), (.5, .98), (.94, .95)]],
  Y=[[(.03, .0), (.26, .28), (.50, .52)], [(.98, .0), (.72, .28), (.50, .54), (.46, 1.)]], O=[ring], N=[[(.09, .02), (.07, .5), (.08, 1.)], [(.09, .02), (.48, .5), (.90, .97)], [(.92, .0), (.93, .5), (.91, 1.)]], T=[[(.0, .04), (.5, .02), (1., .0)], [(.51, .02), (.49, .5), (.50, 1.)]],
  H=[[(.09, .0), (.07, .5), (.08, 1.)], [(.93, .0), (.92, .5), (.94, 1.)], [(.08, .52), (.93, .48)]], S=[[(.92, .17), (.70, .02), (.36, .01), (.10, .17), (.17, .38), (.52, .50), (.85, .64), (.92, .82), (.68, .98), (.32, 1.), (.04, .85)]],
  C=[[(.95, .20), (.74, .03), (.42, .01), (.13, .23), (.05, .53), (.17, .83), (.46, 1.), (.76, .98), (.97, .81)]], A=A_, R=[[(.10, .0), (.08, .5), (.08, 1.)], [(.10, .03), (.55, .0), (.90, .14), (.86, .36), (.50, .50), (.12, .53)], [(.42, .51), (.70, .74), (.97, 1.)]],
  W=[[(.0, .0), (.11, .5), (.25, 1.)], [(.25, 1.), (.38, .62), (.50, .26)], [(.50, .26), (.62, .64), (.75, 1.)], [(.76, 1.), (.90, .5), (1., .0)]], L=[[(.10, .0), (.08, .5), (.08, 1.)], [(.06, .98), (.5, .98), (.94, .95)]], V=[[(.0, .0), (.24, .5), (.49, 1.)], [(.49, 1.), (.74, .5), (.98, .0)]],
  P=[[(.10, .0), (.08, .5), (.08, 1.)], [(.10, .03), (.55, .0), (.92, .16), (.88, .40), (.52, .55), (.12, .58)]], J=[[(.28, .03), (.98, .0)], [(.70, .02), (.71, .55), (.64, .88), (.38, 1.), (.06, .86)]])
FORM['Á'] = A_ + [[(.46, -.09), (.74, -.25)]]; WIDE = dict(E=.84, L=.82, O=1.1, W=1.34, T=1., S=.96, J=.86, K=1.02, C=1.0, A=1.08, Y=1.02); WIDE['Á'] = 1.08
def smooth(p, n): # through all its points
    P = np.array(p, float); P = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); u = np.linspace(0, len(P) - 3 - 1e-6, n); k = u.astype(int); t = (u - k)[:, None]; a, b, c, d = P[k], P[k + 1], P[k + 2], P[k + 3]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
class Hand:
    def __init__(s, seed): s.r = np.random.default_rng(seed); s.thick = np.zeros((H, W)); s.load = 1.; s.drips = []
    def stroke(s, p, brush): # p in metres. The bristles stick together in tufts, and each tuft runs dry when it likes
        r = s.r; long = np.linalg.norm(np.diff(np.array(p), axis=0), axis=1).sum(); n = max(8, int(long * M * 1.6)); q = smooth(p, n); t = np.linspace(0, long, n)
        for k in (0, 1): # he is not steady
            for size, much in ((190, .0034), (62, .0012)): c = np.convolve(r.normal(size=n + 2 * size), np.hanning(size * 2 + 1), 'valid'); q[:, k] += c / max(c.std(), np.sqrt(size) * .6) * much * soft(0, .03, t)
        d = np.gradient(q, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); d = np.stack([np.convolve(np.pad(d[:, k], 20, 'edge'), np.ones(41) / 41, 'valid') for k in (0, 1)], 1); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); side = np.stack([-d[:, 1], d[:, 0]], 1)
        hold = .70 + .30 * np.abs(side @ np.array([.92, -.39])) # a flat brush, held a little askew
        press = (.84 + .16 * soft(0, .02, t)) * (1 - .10 * soft(long - .03, long, t)) * (1 + .07 * np.sin(t * 36 + r.uniform(0, 6))); m = 72; h = np.linspace(-1, 1, m) + r.normal(0, .010, m); tufts = int(15 * brush / .02); of = np.minimum((h + 1) / 2 * tufts + .35 * np.sin(h * 9 + r.uniform(0, 6)), tufts - 1).astype(int).clip(0); at = q[:, None] + side[:, None] * (h[None, :, None] * (brush / 2 * hold * press)[:, None, None]) + d[:, None] * (r.normal(0, .0022, tufts)[of] + r.normal(0, .0008, m))[None, :, None]
        wet, dry, gap = s.tufts[of % len(s.tufts)], r.uniform(.5, 2.6, tufts)[of], np.stack([np.convolve(r.normal(size=n + 120), np.hanning(121) / 7, 'valid') for _ in range(tufts)], 1)[:, of]; ink = s.load * wet[None] - t[:, None] * dry[None] + .13 * gap; give = soft(-.12, .55, ink) * (1 + .9 * np.exp(-((np.abs(h) - .95) / .06) ** 2)[None] * soft(.2, .8, ink)) * (1 + .7 * np.exp(-t / .010) * (s.load > .5))[:, None]
        x, y = at[..., 0] * M + r.normal(0, .35, give.shape), at[..., 1] * M + r.normal(0, .35, give.shape); i, j = x.astype(int), y.astype(int); ok = (i >= 0) & (i < W - 1) & (j >= 0) & (j < H - 1); u, v = (x - i)[ok], (y - j)[ok]; i, j, g = i[ok], j[ok], give[ok] * brush / .0225
        for a, b, k in ((0, 0, (1 - u) * (1 - v)), (1, 0, u * (1 - v)), (0, 1, (1 - u) * v), (1, 1, u * v)): np.add.at(s.thick, (j + b, i + a), g * k * .5)
        if s.load > .85 and r.random() < .40: k = r.integers(0, max(1, n // 5)) if r.random() < .5 else r.integers(n * 3 // 5, n); s.drips.append((*(q[k] + [r.uniform(-.3, .3) * brush, brush * .3]), r.uniform(.010, .055) * s.load, r.uniform(.0010, .0017)))
        s.load -= long * .85
    def dip(s): s.load = s.r.uniform(.95, 1.15); s.tufts = s.r.uniform(.55, 1.2, 24)
    def line(s, text, x0, x1, top, high, brush, tight=()):
        gap = .30 if len(text) < 12 else .27; w = [0.62 if c == ' ' else WIDE.get(c, .98) * (tight[k - len(text)] if len(text) - k <= len(tight) else 1) for k, c in enumerate(text)]; unit = (x1 - x0) / (sum(w) + gap * (len(text) - 1)); x = x0; base = 0
        for k, c in enumerate(text):
            if c == ' ': x += (w[k] + gap) * unit; continue
            r = s.r; lean = r.normal(0, .045); size = r.uniform(.90, 1.05); base = base * .6 + r.normal(0, .0050); wide = w[k] * unit * r.uniform(.93, 1.05); y0 = top + base + high * (1 - size) * r.uniform(.2, .9)
            if s.load < .55 or r.random() < .30: s.dip()
            for st in FORM[c]:
                p = [(x + (u + r.normal(0, .024)) * wide - (v - .5) * lean * high, y0 + (v + r.normal(0, .015)) * high * size) for u, v in st]
                if s.load < .34: s.dip()
                s.stroke(p, brush)
            x += (w[k] + gap) * unit
    def done(s, seed): # it ran, it dried, and then the weather had it
        yy, xx = np.mgrid[0:H, 0:W] / M; run = np.zeros((H, W))
        for x, y, l, w in s.drips: t = np.clip((yy - y) / l, 0, 1); c = x + .0007 * np.sin(yy * 210 + x * 50); wide = w * (1 - .35 * t); run = np.maximum(run, soft(wide + .0007, wide - .0005, np.abs(xx - c)) * (yy > y) * (yy < y + l) * .85); run = np.maximum(run, soft(w * 1.25 + .0006, w * 1.25 - .0006, np.hypot(xx - c, (yy - y - l) * .8)) * 1.1)
        t = 1 - np.exp(-blur(s.thick, 1.0) * 1.15); t = np.maximum(t, run); rough = wood[:H]; keep = t + (rough - .44) * .55 * (1 - .8 * t) # thin, it only stays on what stands up of the grain
        old = soft(-.6, 1.5, noise(60, 150, seed + 4)); fl = .60 * noise(2.2, 15, seed) + .45 * noise(8, 70, seed + 1) + .35 * noise(1.2, 3, seed + 2) + .8 * soft(.30, .02, rough) + .55 * old - .35 * soft(.8, 1.05, t); gone = soft(1.35, 1.75, fl); body = soft(.06, .72, keep) * (1 - gone); return np.clip(body * (.82 + .05 * noise(1.5, 9, seed + 3) + .09 * noise(30, 45, seed + 5)), 0, 1)
en = Hand(21); en.dip(); en.line('KEY ON THE', .060, .985, .036, .176, .0225); en.dip(); en.line('SCARECROW', .048, 1.014, .288, .180, .0225, (1., .96, .88, .84))
es = Hand(44); es.dip(); es.line('LLAVE EN EL', .055, .965, .040, .170, .0205); es.dip(); es.line('ESPANTAPÁJAROS', .032, 1.022, .302, .164, .0158, (.95, .93, .90, .86, .82))
o = np.concatenate([en.done(5), es.done(15)]); o = o.reshape(H, 2, W // 2, 2).mean((1, 3)); Image.fromarray((o * 255 + .5).astype('u1')).save(OUT + 'words.png')
c = np.asarray(Image.open(OUT + 'wood.png')).astype(float)[:512] / 255; Image.fromarray((np.concatenate([c + (np.array([.80, .77, .68]) - c) * o[a:a + 512, :, None] for a in (0, 512)]) * 255).astype('u1')).save(OUT + 'board.png') # only to look at
