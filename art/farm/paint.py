# White paint on old boards, the wallpaper's two inks and the lace: python art/farm/paint.py. Everything is drawn here, nothing is a photograph.
# out/paint_r.png, 1 m, seamless, the grain runs along x: red which part of the paint has gone when it goes there (1 = the last), green how high it stands, blue dirt. out/paper_r.png, .53 m, seamless: red the flowers, green stalks and dots, blue the paper itself. out/lace_r.png, .36 x 1.68 m, goes on to both sides: red where the net is filled, green where there is any
import numpy as np, os, math, sys
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; TAU = math.tau; soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(n, su, sv, seed): f = blur(np.random.default_rng(seed).normal(size=(n, n)), (sv, su), mode='wrap'); return f / f.std()
def rank(a): k = np.empty(a.size); k[np.argsort(a, None)] = np.linspace(0, 1, a.size); return k.reshape(a.shape)
def half(a): h, w = a.shape[:2]; return a.reshape(h // 2, 2, w // 2, 2, -1).mean((1, 3)).squeeze()
def save(a, f): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(OUT + f); print(f, a.shape)
def cells(n, cu, cv, seed, warp=0): # flakes: which one every point lies in, and how far it is to the crack
    r = np.random.default_rng(seed); nu, nv = int(round(n / cu)), int(round(n / cv)); g = np.stack(np.meshgrid(np.arange(nu), np.arange(nv)), -1).reshape(-1, 2) + r.uniform(0, 1, (nu * nv, 2)); p = g / [nu, nv]; k = cu / cv; P = np.concatenate([p + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); keep = ((P > -.06) & (P < 1.06)).all(1); at = np.tile(np.arange(len(p)), 9)[keep]; t = cKDTree(P[keep] * [1, k])
    y, x = np.mgrid[0:n, 0:n] / n; x = x + warp * noise(n, 10, 5, seed + 1) / n; y = y + warp * .4 * noise(n, 10, 5, seed + 2) / n; d, i = t.query(np.stack([x.ravel(), y.ravel() * k], 1), k=2, workers=6); return at[i[:, 0]].reshape(n, n), ((d[:, 1] - d[:, 0]) * n / 2).reshape(n, n) # pixels
def paint():
    n = 2048; big, bd = cells(n, 46, 20, 1, 5); small, sd = cells(n, 17, 8, 5, 3); r = np.random.default_rng(9); A, B = r.normal(size=big.max() + 1), r.normal(size=small.max() + 1)
    patch = noise(n, 170, 44, 11) + .55 * noise(n, 60, 13, 12); grain = noise(n, 60, 1.6, 13); fine = noise(n, 3.5, 1.4, 14); hold = .95 * patch + .42 * A[big] + .20 * B[small] + .24 * grain + .10 * fine - .34 * np.exp(-(bd / 2.2) ** 2) - .16 * np.exp(-(sd / 1.6) ** 2); hold = rank(hold)
    old = soft(-.4, 1.3, noise(n, 120, 60, 21)); line = np.exp(-(bd / 1.5) ** 2) * (.35 + .65 * old) + .5 * np.exp(-(sd / 1.1) ** 2) * old * soft(0, 1.2, noise(n, 50, 30, 22)); hair = soft(1.35, 2.1, noise(n, 70, .9, 23) + .4 * noise(n, 160, 30, 24))
    brush = .55 * noise(n, 220, 1.3, 25) + .45 * noise(n, 120, 3.2, 26); lift = np.exp(-bd / 5.) * (.5 + .5 * old); high = np.clip(.58 + .040 * brush + .10 * lift - .36 * np.clip(line + .8 * hair, 0, 1) + .012 * noise(n, 2, 2, 27), 0, 1)
    speck = soft(2.0, 2.8, noise(n, 1.7, 1.5, 31) + .8 * noise(n, 60, 40, 32)); dirt = np.clip(.30 + .16 * noise(n, 90, 60, 33) + .10 * noise(n, 20, 12, 34) + .05 * noise(n, 4, 3, 35) + .5 * speck + .25 * np.clip(line, 0, 1), 0, 1); save(half(np.stack([hold, high, dirt], -1)), 'paint_r.png')

def paper():
    n, S = 1024, 4; m = n * S; R = np.random.default_rng(3); im = [Image.new('L', (m, m), 0) for _ in range(2)]; dr = [ImageDraw.Draw(i) for i in im]; u = m / 53. # one centimetre
    def wrapped(f): # what leaves on one side comes in on the other
        for a in (-1, 0, 1):
            for b in (-1, 0, 1): f(a * m, b * m)
    def poly(k, pts, v): wrapped(lambda a, b: dr[k].polygon([(x + a, y + b) for x, y in pts], fill=v))
    def line(k, pts, w, v): wrapped(lambda a, b: dr[k].line([(x + a, y + b) for x, y in pts], fill=v, width=max(1, int(w)), joint='curve'))
    def dot(k, x, y, r, v): wrapped(lambda a, b: dr[k].ellipse((x + a - r, y + b - r, x + a + r, y + b + r), fill=v))
    def petal(x, y, g, l, w, v, k=0, notch=.0): # from its foot outwards
        t = np.linspace(0, 1, 14); s = np.sin(t * math.pi) ** .62 * (.35 + .65 * t) * w / .82; L = [(t[i] * l * (1 - notch * (i == 13)), s[i]) for i in range(14)] + [(t[i] * l, -s[i]) for i in range(13, -1, -1)]; c, q = math.cos(g), math.sin(g); return poly(k, [(x + a * c - b * q, y + a * q + b * c) for a, b in L], v)
    def rose(x, y, r, g, open_=1.): # five petals, each with an edge and a shadow in its foot, a heart of dots
        for ring_, (n_, l, w, off) in enumerate(((5, 1., .52, 0), (5, .66, .38, .6))):
            for i in range(n_):
                a = g + off + i / n_ * TAU * open_; e = r * l * R.uniform(.93, 1.06); petal(x, y, a, e * 1.05, e * w * 1.10, 235); petal(x, y, a, e * .965, e * w * .94, 120 if ring_ == 0 else 150)
                for s in (-.28, 0, .30): c, q = math.cos(a + s), math.sin(a + s); line(0, [(x + c * e * .22, y + q * e * .22), (x + c * e * (.62 if s else .74), y + q * e * (.62 if s else .74))], r * .035, 215)
        dot(0, x, y, r * .20, 255); [dot(1, x + math.cos(a) * r * .13, y + math.sin(a) * r * .13, r * .035, 200) for a in np.arange(6)]
    def leaf(x, y, g, l): petal(x, y, g, l, l * .27, 215, 1); c, q = math.cos(g), math.sin(g); line(1, [(x, y), (x + c * l * .9, y + q * l * .9)], l * .035, 90); [line(1, [(x + c * l * t, y + q * l * t), (x + c * l * (t + .16) - s * q * l * .13, y + q * l * (t + .16) + s * c * l * .13)], l * .025, 110) for t in (.25, .42, .6) for s in (-1, 1)]
    def stalk(pts, w): t = np.linspace(0, 1, 24); P = np.array(pts, float); c = [(1 - s) ** 2 * P[0] + 2 * s * (1 - s) * P[1] + s * s * P[2] for s in t]; line(1, [tuple(p) for p in c], w, 205); return c
    def spray(x, y, k, f): # a bunch: three roses, buds, leaves
        X = lambda a, b: (x + f * a * u * k, y + b * u * k)
        for q in (((0, 5.2), (.4, 2.4), (-.2, 0)), ((0, 5.2), (-1.8, 3.0), (-2.6, .9)), ((.1, 4.8), (1.8, 2.8), (2.5, 1.7)), ((0, 5.0), (-.8, 1.0), (-1.7, -2.4)), ((.2, 3.6), (1.3, .6), (1.6, -2.2))): stalk([X(*p) for p in q], u * .09 * k)
        for a, b, g, l in ((-.3, 3.6, 2.6, 1.7), (.4, 3.2, .4, 1.8), (-1.5, 2.4, 3.4, 1.5), (1.4, 2.7, -.5, 1.4), (-1.1, .4, 3.9, 1.5), (1.2, .2, -.9, 1.4), (.1, 4.5, 1.1, 1.3), (-1.9, -.9, 4.3, 1.0)): p = X(a, b); leaf(*p, g if f > 0 else math.pi - g, l * u * k)
        rose(*X(-.2, -.1), 1.45 * u * k, .3); rose(*X(-2.7, .7), 1.05 * u * k, 1.1); rose(*X(2.6, 1.5), 1.1 * u * k, 2.0)
        for a, b, r in ((-1.8, -2.6, .50), (1.65, -2.45, .46)): p = X(a, b); petal(p[0], p[1] + r * u * k, -math.pi / 2 - .3, 1.9 * r * u * k, .8 * r * u * k, 190); petal(p[0], p[1] + r * u * k, -math.pi / 2 + .3, 1.9 * r * u * k, .8 * r * u * k, 130); petal(p[0], p[1] + r * u * k * 1.1, -math.pi / 2, .9 * r * u * k, .5 * r * u * k, 200, 1)
    def twig(x, y, k, f): X = lambda a, b: (x + f * a * u * k, y + b * u * k); stalk([X(0, 2.2), X(.5, .8), X(0, -.5)], u * .07 * k); [leaf(*X(a, b), g if f > 0 else math.pi - g, l * u * k) for a, b, g, l in ((.2, 1.4, .3, 1.0), (.1, .8, 2.7, .95), (.15, 1.9, 2.4, .7))]; rose(*X(0, -.7), .74 * u * k, .8)
    q = m / 4 # half a drop from one column to the next
    for cx, s in ((1, 1), (3, -1)): # a garland climbs through every column, with leaves at its bends
        way = lambda y, s=s, cx=cx: (cx * q + s * 2.9 * u * math.sin(y / m * TAU + (cx - 1) * math.pi / 2), y); pts = [way(y) for y in np.linspace(-40, m + 40, 90)]; line(1, pts, u * .10, 170)
        for i, y in enumerate(np.arange(1.2, 53, 2.65) * u): x, _ = way(y); side = 1 if i % 2 else -1; leaf(x, y, -math.pi / 2 + side * .95, 1.35 * u); (petal(x + side * .5 * u, y + .9 * u, -math.pi / 2 - side * 1.0, .8 * u, .34 * u, 205), petal(x + side * .5 * u, y + .9 * u, -math.pi / 2 - side * .5, .8 * u, .34 * u, 150)) if i % 3 == 0 else None
    for cx, cy, f in ((1, 1, 1), (3, 3, -1)): spray(cx * q, (cy - .15) * q, 1.72, f)
    for cx, cy, f in ((1, 3, -1), (3, 1, 1)): twig(cx * q, cy * q, 2.0, f)
    for cx, cy, f in ((0, 0, 1), (2, 2, -1), (0, 2, 1), (2, 0, -1)): twig(cx * q, cy * q, 1.25, f)
    for x in np.arange(4) * q: # rows of dots between them, and a thin line on both sides
        for y in np.arange(0, 53, 1.0) * u: dot(1, x + .10 * u * math.sin(y / m * TAU * 2), y, .085 * u, 185)
        for s in (-.34, .34): line(1, [(x + s * u + .10 * u * math.sin(y / m * TAU * 2), y) for y in np.linspace(-20, m + 20, 80)], u * .028, 120)
    A, B = (np.asarray(i.resize((n, n), Image.BOX), float) / 255 for i in im); A, B = blur(A, .45, mode='wrap'), np.roll(blur(B, .45, mode='wrap'), (1, -1), (0, 1)) # the second roller was never quite where the first one had been
    tired = np.clip(.88 + .10 * noise(n, 9, 9, 41) + .06 * noise(n, 1.1, 1.1, 42), 0, 1); fibre = .30 * noise(n, 14, .8, 43) + .30 * noise(n, .8, 14, 44) + .4 * noise(n, 1.3, 1.3, 45); rib = np.sin(np.arange(n)[None] / n * TAU * 106) * np.ones((n, 1)); age = noise(n, 70, 70, 46) + .6 * noise(n, 22, 26, 47); save(np.stack([A * tired, B * tired, np.clip(.5 + .055 * fibre + .035 * rib + .12 * age, 0, 1)], -1), 'paper_r.png')

def lace(): # one repeat, 36 cm wide, 168 long, the same from the left and from the right. y = 0 is the top
    w, h, S = 512, 1536, 3; W, H_ = w * S, h * S; ux, uy = W / 36., H_ / 168.; im = Image.new('L', (W, H_), 0); d = ImageDraw.Draw(im)
    def poly(L, v=255):
        for m in (1, -1):
            for o in (-36, 0, 36): d.polygon([((x if m > 0 else 36 - x) * ux + o * ux, y * uy) for x, y in L], fill=v)
    def disc(x, y, r, v=255, k=1.): poly([(x + math.cos(a) * r, y + math.sin(a) * r * k) for a in np.linspace(0, TAU, 18)[:-1]], v)
    def petal(x, y, g, l, wd, v=255, vein=False):
        t = np.linspace(0, 1, 12); s = np.sin(t * math.pi) ** .62 * (.4 + .6 * t) * wd; c, q = math.cos(g), math.sin(g); poly([(x + a * c - b * q, y + a * q + b * c) for a, b in [(a * l, b) for a, b in zip(t, s)] + [(a * l, -b) for a, b in zip(t[::-1], s[::-1])]], v)
        if vein: poly([(x + a * c - b * q, y + a * q + b * c) for a, b in ((.25 * l, .02 * l), (.85 * l, .012 * l), (.85 * l, -.012 * l), (.25 * l, -.02 * l))], 60)
    def flower(x, y, r, n=8, g=.2): [petal(x, y, g + i / n * TAU, r, r * .30, 255, r > 2.4) for i in range(n)]; disc(x, y, r * .30, 0); disc(x, y, r * .20)
    def rose(x, y, r): [petal(x, y, .3 + i / 6 * TAU, r, r * .50) for i in range(6)]; [petal(x, y, .3 + (i + .5) / 6 * TAU, r * .80, r * .04, 40) for i in range(6)]; [petal(x, y, .9 + i / 5 * TAU, r * .62, r * .30, 70) for i in range(5)]; [petal(x, y, .9 + i / 5 * TAU, r * .54, r * .22) for i in range(5)]; disc(x, y, r * .16, 40); disc(x, y, r * .10)
    def scroll(pts, wd, l=0, every=11):
        P = np.array(pts, float); n = len(P) - 1; t = np.linspace(0, 1, 70); c = np.array([sum(math.comb(n, i) * (1 - s) ** (n - i) * s ** i * P[i] for i in range(n + 1)) for s in t]); g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); o = np.stack([-g[:, 1], g[:, 0]], 1) * (wd * (.35 + .65 * np.sin(t * math.pi) ** .7))[:, None]; poly([*map(tuple, c + o), *map(tuple, (c - o)[::-1])])
        if l: [petal(c[i][0], c[i][1], math.atan2(g[i][1], g[i][0]) + s * .85, l, l * .27) for i in range(5, 66, every) for s in (-1, 1)]
    def band(y0, y1, v=255): poly([(-1, y0), (37, y0), (37, y1), (-1, y1)], v)
    band(0, 5.6); band(1.2, 1.45, 0); band(4.6, 4.85, 0) # the hem the rod goes through
    for y in np.arange(12, 108, 8.): # garlands on both sides, sprigs strewn between them
        flower(0, y, 1.9 if (y // 8) % 2 else 1.35, 8); [petal(0, y + s * 2.4, s * math.pi / 2 + a, 2.7, .62) for s in (-1, 1) for a in (-.45, .45)]
    for i, y in enumerate(np.arange(14, 112, 12.)): X = 18 if i % 2 else 10.5; flower(X, y, 1.45, 6, .5); [petal(X, y + 1.6, math.pi / 2 + a, 2.3, .42) for a in (-.75, .75)]; petal(X, y + 1.6, math.pi / 2, 3.0, .22)
    for x in np.arange(3, 18, 3.): [disc(x, y, .24) for y in np.arange(10, 112, 6.)]
    scroll(((0, 112), (6, 118), (13, 112), (18, 118)), .42, 1.9, 13); rose(18, 131, 6.0); rose(8.2, 137, 3.9); flower(18, 120.5, 2.4, 8); flower(1.5, 127, 2.5, 8); [petal(18, 137, math.pi / 2 + a, 6.2, 1.35, 255, True) for a in (-1.15, -.6, 0)]; [petal(8.2, 133.4, -math.pi / 2 + a, 4.2, .95, 255, True) for a in (-.7, .1, .8)] # the big piece over the border
    scroll(((18, 146), (10, 149), (1, 144), (1, 135), (5, 132)), .62, 2.8, 12); scroll(((12, 124), (6, 122), (3, 128), (6, 131)), .45, 1.7, 14); scroll(((18, 149), (12, 152), (6, 148), (0, 150)), .5, 1.8, 12)
    band(153.6, 154.5); band(155.2, 155.5); [flower(x, 159.2, 2.35, 8) for x in (0, 6, 12, 18)]; [disc(x, 159.2, .8) for x in (3, 9, 15)]; band(162.6, 162.9); band(163.4, 164.2)
    a = np.asarray(im.resize((w, h), Image.BOX), float) / 255; y, x = np.mgrid[0:h, 0:w]; x = (x + .5) / w * 36; y = (y + .5) / h * 168; edge = 165.2 + 2.3 * np.abs(np.sin(x / 6 * math.pi + math.pi / 2)) ** .8; a = np.maximum(a, (y > 164) * (np.abs(y - edge) < .42)); a = np.maximum(a, (y > 164.4) * (y < edge) * (np.hypot((x + 3) % 6 - 3, (y - 166.) * 1.0) < .62)); save(np.stack([a, (y < edge + .4) * 1., a * 0], -1), 'lace_r.png')
if __name__ == '__main__': [globals()[k]() for k in (sys.argv[1:] or ('paint', 'paper', 'lace'))]
