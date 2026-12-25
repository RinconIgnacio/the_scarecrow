"""Four cloths and a felt in one picture. python cloth.py -> out/cloth.png (colour), out/cloth_n.png (red, green: slope; blue: how high, for the light between the stitches).
Tiles of 512: 0 knitted wool .150 m, 1 (left half) ribs .083 x .166 m, 4 (right half) felt .10 x .20 m, 2 flannel of the pyjamas .096 m, 3 the plaid of lane sets .562 x .474 m. Each with 16 pixels of itself around it, so that nothing of its neighbour shows from afar."""
import os; ME = os.path.dirname(os.path.abspath(__file__))
import sys; sys.path[:0] = [ME + '/../her']
import numpy as np
from kitpaint import lin, srgb, step
from scipy.ndimage import gaussian_filter as blur
from PIL import Image
r = np.random.default_rng(4); G = 16; wrap = lambda a, s: blur(a, s, mode='wrap'); OUT = ME + '/out/'
def fuzz(h, w, s, k=1.): a = wrap(r.normal(size=(h, w)), s); return a / a.std() * k
def knit(h, w, nx, ny, twist=.9):
    """Plaited stitches: nx across, ny up. -> how high 0..1, which stitch"""
    y, x = (np.mgrid[0:h, 0:w] + .5); x = x / w * nx + .05 * fuzz(h, w, 14); y = (1 - y / h) * ny + .10 * fuzz(h, w, 11); a = np.abs(x % 1 * 2 - 1); d = (a - .50) / .52; ph = (y + twist * a) % 1; H = np.sqrt(np.clip(1 - d * d, 0, 1)) * (.50 + .50 * np.sin(np.pi * np.clip(ph, 0, 1)) ** .7); ply = .5 + .5 * np.sin((ph * 2 + d * .9) * 2 * np.pi); i, j = np.floor(x).astype(int) % nx, np.floor(y + twist * a).astype(int) % ny; return H, r.random((ny, nx))[j, i], ply
def slope(H, mm): # H in mm, mm per pixel -> along u, along v (up)
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 / mm; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 / mm; return -gx, gy
def tile(c, H, mm, high): a, b = slope(H, mm); n = np.sqrt(1 + a * a + b * b); p = np.dstack([a / n * .5 + .5, b / n * .5 + .5, high]); f = lambda q: np.pad(q, ((G, G), (G, G), (0, 0)), 'wrap'); return f(np.clip(c, 0, 1)), f(np.clip(p, 0, 1))
S = 512 - 2 * G
# wool, sheep's grey-brown with lighter and darker hairs spun in, balls of fluff where it rubs
H, st, ply = knit(S, S, 36, 48); f1, f2 = fuzz(S, S, 1.0), fuzz(S, S, 26); y, x = np.mgrid[0:S, 0:S]; ball = np.zeros((S, S))
for _ in range(46): cx, cy, q = r.uniform(0, S), r.uniform(0, S), r.uniform(2.2, 5.0); d = np.hypot((x - cx + S / 2) % S - S / 2, (y - cy + S / 2) % S - S / 2); ball = np.maximum(ball, np.clip(1 - (d / q) ** 2, 0, 1) ** .5 * r.uniform(.5, 1))
WOOL = lin([134, 116, 92]); c = WOOL * (.30 + .70 * wrap(H, .7) + .10 * (ply - .5) + .10 * f1 + .05 * f2)[..., None] * (.80 + .42 * st)[..., None]; c = c + (lin([196, 184, 160]) - c) * (.10 * np.clip(f1, 0, 2) + .30 * ball)[..., None]; c = np.where((st < .10)[..., None], c * .86, c); knit_ = tile(c, wrap(H, .8) * 1.05 + ball * .9 + .06 * f1, 150 / S, np.clip(.25 + .75 * H + .4 * ball, 0, 1))
# ribs
w = 256 - 2 * G; H, st, ply = knit(S, w, 16, 46, .7); y, x = np.mgrid[0:S, 0:w]; rib = np.clip(np.cos((x + .5) / w * 2 * np.pi * 16 + np.pi) * .5 + .5, 0, 1) ** .7; f1 = fuzz(S, w, 1.); c = lin([140, 119, 95]) * (.26 + .74 * rib + .14 * (wrap(H, .8) - .5) + .10 * f1)[..., None] * (.84 + .30 * st)[..., None]; ribs = tile(c, rib * 1.7 + wrap(H, .8) * .4 + .05 * f1, 83 / w, .2 + .8 * rib)
# felt: only its own light and dark, the colour comes with the thing
f1, f2 = fuzz(S, w, .8), fuzz(S, w, 7); lay = np.zeros((S, w))
for _ in range(900): a = r.uniform(0, np.pi); n = int(r.uniform(6, 22)); q = np.stack([r.uniform(0, S) + np.sin(a) * np.arange(n), r.uniform(0, w) + np.cos(a) * np.arange(n)]).astype(int); lay[q[0] % S, q[1] % w] += r.uniform(-.5, 1)
c = np.ones((S, w, 3)) * .80 * (1 + .09 * f1 + .07 * f2 + .16 * wrap(lay, .5))[..., None]; felt = tile(c, .05 * f1 + .10 * f2 + .14 * wrap(lay, .5), 100 / w, .8 + .1 * f1)
# flannel: washed blue, broad stripes, a thin red one and a thin white one beside each
y, x = np.mgrid[0:S, 0:S]; u = (x + .5) / S * 3 % 1; e = lambda a, b, s=.012: step(a - s, a + s, u) * (1 - step(b - s, b + s, u)); f1, f2 = fuzz(S, S, .8), fuzz(S, S, 18); BLUE, PALE, RED, WHITE = lin([80, 88, 101]), lin([140, 143, 142]), lin([116, 70, 66]), lin([170, 167, 156]); c = np.broadcast_to(PALE, (S, S, 3)).copy()
for k, a, b in ((BLUE, .12, .36), (WHITE, .40, .43), (RED, .47, .505), (WHITE, .545, .575), (BLUE, .84, .875)): q = (e(a, b) * (.86 + .10 * f1.clip(-1, 1)))[..., None]; c = c + (k - c) * q
warp_, weft = np.sin((x + .5) / S * 2 * np.pi * 120), np.sin((y + .5) / S * 2 * np.pi * 120); c = c * (.94 + .06 * warp_ * weft + .05 * f1 + .05 * f2)[..., None]; nap = tile(c, .05 * warp_ * weft + .035 * f1 + .10 * f2, 96 / S, .85 + .1 * f1)
# the plaid, as lane sets painted it
P = Image.open(ME + '/in/plaid.png').convert('RGB').resize((S, S), Image.LANCZOS); PH = np.asarray(Image.open(ME + '/in/plaid_h.png').convert('L').resize((S, S), Image.LANCZOS), 'f4') / 255; f1 = fuzz(S, S, .9); c = lin(np.asarray(P, 'f4')) * (.80 + .4 * PH + .07 * f1)[..., None]; plaid = tile(c, (PH - PH.mean()) * 2.2 + .10 * f1, 1.08, np.clip(.45 + .55 * PH, 0, 1))
C, N = (np.vstack([np.hstack([knit_[i], np.hstack([ribs[i], felt[i]])]), np.hstack([nap[i], plaid[i]])]) for i in (0, 1)); Image.fromarray((srgb(C) * 255 + .5).astype('u1')).save(OUT + 'cloth.png'); Image.fromarray((N * 255 + .5).astype('u1')).save(OUT + 'cloth_n.png'); print('cloth', C.shape, 'mean', [np.round(srgb(q.mean((0, 1))) * 255) for q in (knit_[0], ribs[0], felt[0], nap[0], plaid[0])])
