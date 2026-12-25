# The wood of the board and of the posts, grown ring by ring and then left outside for thirty years: python art/gate/wood.py
# out/wood.png (colour), out/wood_n.png (bumps x, bumps y, how deep), out/wood_h.npy (the board's height, for the brush in words.py). Upper half: the two planks of the board, 1.05 m wide. Below: two sides of a post next to each other, 1.70 m from the ground up, .42 wide
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates, zoom
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; W, S = 2048, 2 # drawn twice as big as it is shipped
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
def noise(h, w, ly, lx, seed, p=1.6): # smooth to ly, lx pixels, rough above that
    f = np.fft.rfft2(np.random.default_rng(seed).normal(size=(h, w))); ky, kx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]; n = np.fft.irfft2(f / (1 + (ky * ly * 3) ** 2 + (kx * lx * 3) ** 2) ** p, (h, w)); return n / n.std()

def wood(long, wide, h, w, seed, faces=1, ring=.0046, pith=.030, taper=.05, knots=(), checks=(), wild=1.0):
    """long: metres along the grain (x of the picture), wide: across. Gives how high every point stands, 0..1, the grain it lies in, how close a knot is, the cracks."""
    y, x = np.mgrid[0:h, 0:w]; x = x / w * long; y = y / h * wide; px = long / w; r = np.random.default_rng(seed)
    bend = noise(h, w, 60, 500, seed + 1) * .0024 * wild + noise(h, w, 20, 160, seed + 2) * .0007 * wild; face = wide / faces; i = np.minimum((y / face).astype(int), faces - 1); mid = (i + .5) * face + np.array([r.uniform(-.25, .25) * face for _ in range(faces)])[i]
    d = pith + taper * (x / long - .5) * np.array([r.choice([-1, 1]) for _ in range(faces)])[i] + .006 * np.sin(x * 5 + i * 2.1 + seed); R = np.sqrt((y - mid + bend) ** 2 + np.maximum(d, .004) ** 2) + bend * .5; near = np.zeros_like(R)
    for kx, ky, a in knots: q = np.hypot((x - kx) * .62, y - ky); R = R + a * 1.5 * np.exp(-(q / (a * 1.9)) ** 2); near = np.maximum(near, soft(a * 1.12, a * .86, np.hypot((x - kx) * .86, y - ky) * (1 + .05 * noise(h, w, 9, 9, int(kx * 1e4)))))
    ph = R / ring + .35 * noise(h, w, 30, 260, seed + 3); f = ph - np.floor(ph); late = soft(.42, .90, f) * (1 - soft(.955, 1.0, f)); year = np.random.default_rng(seed + 4).uniform(.45, 1, 4096)[np.floor(ph).astype(int) % 4096]; late = late * year
    along = np.stack([(R / px * 1.0) % h, (x / px + 37 * np.sin(ph)) % w]); lay = lambda ly, lx, n, p: map_coordinates(noise(h, w, ly, lx, seed + n, p), along, order=1, mode='wrap'); fine = .7 * lay(.42, 34, 5, 1.0) + .6 * lay(1.1, 90, 21, 1.1); fibre = lay(3.2, 190, 6, 1.5)
    split = lay(.95, 150, 22, 1.2) + .35 * fibre; hair = np.maximum(np.maximum(.75 * soft(1.05, 1.5, lay(.60, 60, 20, 1.15) + .25 * fibre), soft(1.62, 1.95, split)), .5 * soft(1.2, 1.7, lay(.40, 16, 23, 1.0))) # it has opened along the grain in a thousand places
    H = .46 + .16 * late + .085 * fine + .07 * fibre - .46 * hair; gy, gx = np.gradient(R, px); steep = np.maximum(np.hypot(gx, gy), .25); C = np.zeros_like(R)
    for x0, x1, y0, wmax in checks: # it opens along the grain, from the middle to both ends, and never turns back on itself
        m = int(np.clip((x0 + x1) / 2 / px, 1, w - 2)); path = np.full(w, y0); lean = 0.
        for step in (1, -1):
            v, lean = y0, 0.
            for j in range(m, w if step > 0 else -1, step): q = int(np.clip(v / wide * h, 1, h - 2)); s_ = -gx[q, j] / (gy[q, j] if abs(gy[q, j]) > .2 else .2 * (1 if gy[q, j] >= 0 else -1)); lean += (np.clip(s_, -.10, .10) - lean) * .012; v += lean * px * step; path[j] = v
        t = np.clip((x - x0) / (x1 - x0), 0, 1); wide_ = wmax * np.sin(t * np.pi) ** .6 * (.72 + .30 * np.sin(x * 47 + y0 * 99) + .22 * np.sin(x * 131) + .1 * np.sin(x * 390 + y0 * 30)).clip(.12); far = np.abs(y - path[None] - .0008 * np.sin(x * 71 + y0 * 40) - .0004 * np.sin(x * 260)); C = np.maximum(C, soft(wide_ * .5 + px * 1.1, wide_ * .16, far) * (t > 0) * (t < 1))
    core = near > .01
    if core.any(): # the knot itself: tight rings, darker, split like a star
        for kx, ky, a in knots: q = np.hypot((x - kx) * .86, y - ky); g = np.arctan2(y - ky, (x - kx) * .86); k = soft(a * 1.12, a * .9, q); H = mix(H, .62 + .10 * np.sin(q / .0011 + 2 * np.sin(g * 2)) - .5 * np.exp(-((np.sin(g * 1.5 + kx * 9) * q) / .0011) ** 2) * (q < a * .8) - .45 * np.exp(-((q - a) / .0012) ** 2), k)
    return np.clip(H - C * .9, -.6, 1.2), late, near, C, x, y, fibre, fine, hair

def colour(late, near, C, fibre, fine, hair, seed, h, w, pale=(.560, .525, .465), dark=(.150, .120, .094), warm=(.45, .335, .225)):
    big, mid = noise(h, w, 110, 330, seed + 7), noise(h, w, 26, 120, seed + 8); k = np.clip(.62 + .17 * (late - .45) + .055 * fibre + .125 * fine - .58 * hair + .045 * mid, 0, 1)[..., None]; c = mix(np.array(dark), np.array(pale), k); tone = soft(-.6, 1.9, big + .35 * fibre)[..., None]; c = mix(c, c.mean(-1, keepdims=True) / .40 * np.array(warm) * 1.05, tone * .75); c = c * (1 + .11 * mid + .10 * big)[..., None]; c = mix(c, c * np.array([.60, .47, .38]), near[..., None] * .85)
    return c * (1 - .93 * C[..., None])
def stain(c, k, to): return mix(c, c * .30 + np.array(to) * .70, np.clip(k, 0, 1)[..., None])

# ---- the board: two planks out of two trees
P = 512; bh = []; bc = []; NAILS = [(.205, .055), (.215, .198), (.838, .048), (.846, .190)] # battens at x .21 and .84
for n, (seed, knots, checks, kw) in enumerate((
    (31, [(.655, .172, .0125), (.105, .060, .006)], [(-.03, .34, .150, .0019), (.40, .78, .062, .0012), (.70, 1.09, .205, .0024), (.10, .36, .226, .0011)], dict(pith=.030, taper=.052)),
    (57, [(.335, .088, .0150), (.93, .172, .007)], [(-.04, .27, .188, .0026), (.45, .93, .136, .0014), (.78, 1.10, .045, .0021), (.22, .5, .222, .0011)], dict(pith=.024, taper=-.040, ring=.0053)))):
    H, late, near, C, x, y, fibre, fine, hair = wood(1.05, .25, P, W, seed, knots=knots, checks=checks, **kw); saw = np.sin((x * 1.0 + .16 * (y / .25 - .5) ** 2) * 2 * np.pi / .0075 + 2 * noise(P, W, 80, 160, seed + 11)) * soft(-.2, 1.2, noise(P, W, 60, 200, seed + 12)); H = H + .016 * saw
    c = colour(late, near, C, fibre, fine, hair, seed, P, W, pale=(.490, .455, .400)); rough = noise(P, W, 5, 24, seed + 9)
    edge = np.minimum(y, .25 - y); end = np.minimum(x, 1.05 - x); H = H - .55 * np.exp(-(edge / .0032) ** 2) - .5 * np.exp(-(end / .004) ** 2) - .10 * np.exp(-(edge / .012) ** 2) * soft(0, 1.5, rough); c = c * (1 - .42 * np.exp(-edge / .010) * (.7 + .3 * rough.clip(-1, 1)) - .35 * np.exp(-end / .022) * (.7 + .3 * rough.clip(-1, 1)))[..., None]
    mould = soft(1.15, 1.9, noise(P, W, 1.3, 2.4, seed + 10, 1.2) + .70 * noise(P, W, 40, 120, seed + 13)); c = c * (1 - .42 * mould - .10 * soft(0, 1.6, noise(P, W, 30, 90, seed + 16)))[..., None]
    for nx, ny in NAILS: # the iron has bled into the grain and run down
        dx, dy = x - nx, y - ny; q = np.hypot(dx, dy); run = np.exp(-(dx / (.0050 + .10 * np.maximum(dy, 0) * .10)) ** 2) * (dy > -.004) * np.exp(-np.maximum(dy, 0) / (.050 + .02 * np.sin(nx * 77 + ny * 50))) ; soak = np.exp(-(dx / .034) ** 2 - (dy / .0065) ** 2); k = np.clip(.85 * run * (.75 + .35 * fibre.clip(-1, 1)) + .60 * soak * (1 - .4 * late) + np.exp(-(q / .009) ** 2), 0, 1); c = stain(c, k * .82, (.135, .062, .030))
        head = soft(.0054, .0044, q); dome = np.sqrt(np.clip(1 - (q / .0056) ** 2, 0, 1)); H = mix(H - .35 * np.exp(-((q - .0060) / .0016) ** 2), .45 + .75 * dome + .10 * noise(P, W, 2, 2, seed + 14), head); c = mix(c, np.array([.215, .118, .070]) * (1 + .22 * noise(P, W, 2.4, 2.4, seed + 15))[..., None], head[..., None])
    for hx in (.125, .925): # the hole its wire goes through, only in the upper plank
        if n == 0: q = np.hypot(x - hx, y - .026); k = soft(.0052, .0040, q); H = mix(H, -.6, k); c = mix(c, .012, k[..., None]); up = np.exp(-((x - hx) / .0032) ** 2) * (y < .026); H = H - .30 * up; c = stain(c, .55 * up + .5 * np.exp(-(q / .010) ** 2), (.12, .058, .03))
    bh.append(H); bc.append(c)
H, c = np.concatenate(bh), np.concatenate(bc)
# ---- a post, two of its sides next to each other: it goes round there and back
h2 = 1024; k_ = dict(faces=2, ring=.0062, pith=.055, taper=.05, wild=1.3)
H2, late, near, C, x, y, fibre, fine, hair = wood(1.70, .42, h2, W, 83, knots=[(1.18, .115, .021), (.52, .335, .017), (.24, .070, .011), (1.44, .300, .010)], checks=[(.42, 1.78, .095, .0062), (-.06, .62, .062, .0036), (.95, 1.75, .155, .0028), (.70, 1.80, .305, .0056), (-.05, .48, .372, .0032), (.10, .92, .262, .0024), (1.02, 1.74, .036, .0024), (.62, 1.30, .392, .0022)], **k_)
c2 = colour(late, near, C, fibre, fine, hair, 83, h2, W, pale=(.500, .472, .418), dark=(.140, .115, .092), warm=(.40, .305, .212)); side = np.abs((y / .21) % 1 - .5) * .21; edge = .105 - side; H2 = H2 - .16 * np.exp(-(edge / .010) ** 2) * (1 + .5 * noise(h2, W, 6, 50, 91)); c2 = c2 * (1 + .10 * np.exp(-(edge / .012) ** 2))[..., None]
adze = noise(h2, W, 14, 46, 92); H2 = H2 + .05 * adze; low = soft(.42, .0, x + .10 * noise(h2, W, 20, 40, 93)); c2 = mix(c2, c2 * np.array([.50, .47, .40]), low[..., None] * .85); algae = soft(.4, 1.7, noise(h2, W, 30, 90, 94) + 1.1 * soft(.7, .1, x)) * (.5 + .5 * soft(.2, .7, H2)); c2 = mix(c2, c2 * np.array([.62, .72, .46]), algae[..., None] * .55)
spot = noise(h2, W, 5, 6, 95, 2.4) + .55 * noise(h2, W, 1.6, 1.6, 97); lich = soft(.2, 1.1, spot) * soft(1.05, 1.9, noise(h2, W, 60, 150, 96) + .5 * soft(.6, 1.6, x)); c2 = mix(c2, np.array([.50, .515, .43]) * (1 + .12 * noise(h2, W, 2, 2, 98))[..., None], lich[..., None] * .55); H2 = H2 + .12 * lich
top = soft(1.55, 1.70, x); c2 = c2 * (1 - .28 * top)[..., None]; wet = soft(.34, .02, x); mud = soft(.3, 1.9, (.55 * noise(h2, W, 5, 8, 99, 1.2) + 1.9) * wet); speck = soft(1.35, 2.1, noise(h2, W, 1.3, 2.2, 100, 1.2) + .7 * noise(h2, W, 40, 110, 101)); c2 = c2 * (1 - .38 * speck)[..., None]; c2 = mix(c2, np.array([.155, .125, .092]), mud[..., None] * .7)
H = np.concatenate([H, H2]); c = np.concatenate([c, c2])
def bumps(H, deep): gx, gy = np.gradient(H, axis=1), np.gradient(H, axis=0); n = np.stack([-gx * deep, gy * deep, np.ones_like(H)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) # y up, as three.js wants it
deep = np.concatenate([np.full((2 * P, 1), 5.2), np.full((h2, 1), 6.0)]); n = bumps(H, deep); hollow = np.clip(.5 + .5 * (H - blur(H, 7)) * 2.2 + .10 * (H - .5), 0, 1); c = c * mix(.80, 1.10, hollow)[..., None]
c = c + .55 * (c - blur(c, (1.6, 1.6, 0))) # as a lens sees it
less = lambda a: a.reshape(a.shape[0] // S, S, a.shape[1] // S, S, -1).mean((1, 3)); n = less(n); n /= np.linalg.norm(n, axis=-1, keepdims=True); d = less(np.clip(.15 + H * .75, 0, 1)[..., None])
Image.fromarray((np.clip(less(c), 0, 1) * 255 + .5).astype('u1')).save(OUT + 'wood.png'); Image.fromarray((np.clip(np.concatenate([n[..., :2] * .5 + .5, d], -1), 0, 1) * 255 + .5).astype('u1')).save(OUT + 'wood_n.png'); np.save(OUT + 'wood_h.npy', H[:2 * P].astype('f4'))
