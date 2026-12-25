"""The dancing man's two pictures, painted here. out/dancer.png: his face, .80 x 1.20 m, R black paint, G white paint, B how bare it is worn. out/nylon.png: creases, a tile of .58 m, xy the slope, z how high.  python -B nylon.py"""
import os
import numpy as np
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; dice = np.random.default_rng(12)

def soft(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def cloud(h, w, size, seed, wide=1.0):
    """Seamless noise, about -1 to 1. size: how big its lumps are, in pixels; wide: how much longer they are upwards"""
    f = np.fft.rfft2(np.random.default_rng(seed).standard_normal((h, w))); y, x = np.fft.fftfreq(h)[:, None] * wide, np.fft.rfftfreq(w)[None]; r = np.hypot(x, y) * size
    n = np.fft.irfft2(f * r * np.exp(-r * r * 2), (h, w)); return n / (2.2 * n.std())

# ---- Creases ---------------------------------------------------------------------------------------------------------------------------------
N = 512; h = np.zeros((N, N)); weight = 1.0
for i, size in enumerate((210, 120, 66, 36, 20)): h += weight * (1 - np.minimum(1, np.abs(cloud(N, N, size, 30 + i, 1.0 if i else .8)) * 1.5)) ** 1.5; weight *= .56  # sharp where the noise goes through nothing: that is how thin cloth breaks
h += .05 * cloud(N, N, 7, 40); h = (h - h.min()) / (h.max() - h.min())
dx, dy = [(np.roll(h, -1, a) - np.roll(h, 1, a)) / 2 for a in (1, 0)]; k = 11.0; nx, ny = -dx * k, dy * k; l = np.sqrt(nx * nx + ny * ny + 1)
Image.fromarray((np.stack([nx / l * .5 + .5, ny / l * .5 + .5, h], 2) * 255 + .5).clip(0, 255).astype('u1')).save(OUT + 'nylon.png')

# ---- The face: somebody at the station painted it, with a broad brush and what was left in two tins -----------------------------------------------
W, H = 640, 960; y, x = np.mgrid[0:H, 0:W]; x = (x + .5) / W * .8 - .4; y = .6 - (y + .5) / H * 1.2; wob = lambda s, a, seed: a * cloud(H, W, s, seed)
x0, y0 = x + wob(90, .007, 1) + wob(26, .0022, 2), y + wob(90, .007, 3) + wob(26, .0022, 4)
def oval(cx, cy, a, b, turn=0): c, s = np.cos(turn), np.sin(turn); u, v = x0 - cx, y0 - cy; u, v = u * c + v * s, v * c - u * s; r = np.hypot(u / a, v / b); return (r - 1) * min(a, b)  # below nothing inside
def stroke(points, wide):
    """A line painted in one go. wide: how broad at its beginning, middle and end"""
    P = np.array(points, float); t = np.linspace(0, 1, 60); n = len(P) - 1; from math import comb; C = sum(comb(n, i) * (1 - t)[:, None] ** (n - i) * t[:, None] ** i * P[i] for i in range(n + 1)); best = np.full_like(x, 9.0); r = np.interp(t, np.linspace(0, 1, len(wide)), wide) / 2
    for a, b, ra, rb in zip(C[:-1], C[1:], r[:-1], r[1:]): d = b - a; q = np.clip(((x0 - a[0]) * d[0] + (y0 - a[1]) * d[1]) / (d @ d), 0, 1); best = np.minimum(best, np.hypot(x0 - a[0] - q * d[0], y0 - a[1] - q * d[1]) - (ra + (rb - ra) * q))
    return best
paint = lambda d, e=.0022: soft(-d, -e, e)
white, black = np.zeros((H, W)), np.zeros((H, W))
def lay(d, ink):
    """One coat over what is there"""
    global white, black; c = paint(d); white = white * (1 - c) + c * (1 - ink); black = black * (1 - c) + c * ink
eyes = [(-.172, .205, .128, .165, .10, (-.150, .172), .060), (.176, .222, .121, .172, -.06, (.158, .186), .064)]
for cx, cy, a, b, turn, (px, py), r in eyes:
    e = oval(cx, cy, a, b, turn); lay(e - .020, 1); lay(e, 0); lay(oval(px, py, r, r * 1.16), 1); lay(oval(px - .020, py + .030, .015, .018), 0)
lay(stroke([(-.315, .425), (-.20, .515), (-.075, .455)], [.018, .046, .024]), 1); lay(stroke([(.085, .470), (.20, .560), (.310, .440)], [.026, .048, .014]), 1)  # he is delighted to see you
low = lambda q, u=x0: -.045 - q * (1 - np.clip(np.abs(u / .335), 0, 1) ** 2.2); up, down = low(.155), low(.365); lips = np.maximum(np.abs(x0) - .335, np.maximum(y0 - up, down - y0)); lay(lips - .024, 1); lay(np.maximum(lips, 0) + np.where(lips < 0, lips, 0), 0)
for i, tx in enumerate(np.linspace(-.27, .27, 9)): lay(np.maximum(np.abs(x0 - tx - .10 * tx * (y0 + .25) + .006 * np.sin(i * 5)) - .0055, lips + .002), 1)
lay(np.maximum(np.abs(y0 - low(.262)) - .0045, lips + .002), 1)
lay(stroke([(-.375, -.075), (-.350, -.015), (-.300, .010)], [.014, .030, .012]), 1); lay(stroke([(.300, .012), (.352, -.010), (.378, -.070)], [.012, .032, .014]), 1)
for px, top, long, wide in ((-.247, .070, .16, .011), (-.152, .046, .075, .008), (.118, .080, .115, .010), (.232, .092, .21, .009), (.05, -.41, .09, .010), (-.12, -.385, .13, .009)):  # too much paint on a thing that stands upright
    q = np.clip((top - y) / long, 0, 1); run = np.maximum(np.abs(x - px - .004 * np.sin(y * 31 + px * 50)) - wide / 2 * (1 - .45 * q) * (1 + .7 * soft(q, .9, .98)), np.maximum(y - top, top - long - y)); c = paint(run, .0016); black = black * (1 - c) + c * .92; white *= 1 - c
# Years of folding: paint comes off along the creases, thin where the brush was dry
hairs = cloud(H, W, 5, 8, .16); crack = np.abs(cloud(H, W, 60, 9, .55)); fine = np.abs(cloud(H, W, 24, 10, .7)); off = np.maximum(soft(-crack, -.030, -.012) * soft(cloud(H, W, 150, 11), -.35, .35), soft(-fine, -.026, -.008) * soft(cloud(H, W, 120, 13), .0, .6)); left = (1 - .92 * off) * (1 - .30 * soft(hairs, .35, 1.1)) * (1 - .8 * soft(cloud(H, W, 34, 14) + .6 * cloud(H, W, 11, 15), 1.05, 1.3))
Image.fromarray((np.stack([black * left, white * left * (.86 + .14 * soft(cloud(H, W, 40, 16), -1, 1)), off], 2) * 255 + .5).clip(0, 255).astype('u1')).save(OUT + 'dancer.png')
base = np.array([.45, .03, .02]); see = base[None, None] * (1 - black[..., None] * left[..., None]) * (1 - white[..., None] * left[..., None]) + white[..., None] * left[..., None] * np.array([.8, .74, .62]); Image.fromarray((see.clip(0, 1) ** (1 / 2.2) * 255).astype('u1')).save(OUT + 'dancer-see.jpg')
