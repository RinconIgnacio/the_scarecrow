# Six seamless pictures, 512 px each, for everything the merry-go-round and the camera are made of: out/tiles.png (colour) and out/tiles_r.png (how high it stands, or how long the paint lasts), two across, three down. python -I art/ride/tiles.py
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); STOCK = HERE + '/../../../assets-staging/'; OUT = HERE + '/out/'; n = 512; rng = np.random.default_rng(5)
load = lambda f, box=None, size=None, mode='RGB': np.asarray((lambda i: (i.crop(box) if box else i).resize(size, Image.LANCZOS) if size else (i.crop(box) if box else i))(Image.open(STOCK + f).convert(mode)), float) / 255
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k; lum = lambda c: c @ np.array([.3, .55, .15])
def blur(a, s, t=None): # goes round the edges
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]; g = np.exp(-2 * np.pi ** 2 * ((fx * (t or s)) ** 2 + (fy * s) ** 2)); return np.stack([np.fft.irfft2(np.fft.rfft2(q) * g, q.shape) for q in np.moveaxis(a, -1, 0)], -1) if a.ndim == 3 else np.fft.irfft2(np.fft.rfft2(a) * g, a.shape)
fog = lambda s, seed, t=None: (lambda q: q / q.std())(blur(np.random.default_rng(seed).normal(size=(n, n)), s, t))
def closes(a, k): # the last k rows run over into the first
    w = soft(0, 1, (np.arange(k) + .5) / k)[:, None]; w = w[..., None] if a.ndim == 3 else w; o = a[:-k].copy(); o[:k] = mix(a[-k:], a[:k], w); return o
unit = lambda q, lo=1, hi=99: np.clip((q - np.percentile(q, lo)) / (np.percentile(q, hi) - np.percentile(q, lo)), 0, 1)

def veneer():
    a = closes(load('house/sets/rosewood_veneer1/rosewood_veneer1_diff_1k.jpg', (0, 330, 512, 330 + n + 90)), 90); g = lum(a); return a, unit(g - blur(g, 9), .5, 99.5)
def plank(): # five old boards side by side, none of them with a joint in it
    o = np.zeros((n, n, 3)); w = [102, 103, 102, 103, 102]; x = 0
    for (a, b, top), k in zip([(14, 116, 0), (236, 338, 330), (351, 441, 90), (529, 612, 400), (936, 1015, 300)], w): p = load('mill/place/textures/worn_planks/worn_planks_diff_1k.jpg', (a, top, b, min(1024, top + n + 80)), (k, n + 80)); o[:, x:x + k] = closes(p, 80); x += k
    g = lum(o); return o, unit(g - blur(g, 7, 2), 1, 99)
def peel(): # what is left when the paint has gone, and how long it holds on: a line through the picture, moved up or down
    a = np.rot90(load('fair/ride/wood_peeling_paint_weathered/wood_peeling_paint_weathered_diff_1k.jpg', None, (n, n))); warm = a[..., 0] - a[..., 2]; bare = soft(.03, .13, warm); d = blur(bare, .5) * .48 + blur(bare, 4) * .28 + blur(bare, 16) * .24; fine = fog(1.3, 3, .8) * .022 + fog(5, 4, 2) * .03; hold = unit(1 - d + fine, .2, 99.8)
    w = np.where(bare[..., None] > .5, a, 0); k = (bare > .5) * 1.; far = blur(w, 14) / np.maximum(blur(k, 14), 1e-3)[..., None]; near = blur(w, 2.2) / np.maximum(blur(k, 2.2), 1e-3)[..., None]; t = soft(.02, .25, blur(k, 2.2))[..., None]; wood = mix(far, near, t); grain = 1 + .16 * fog(9, 6, .7)[..., None] + .10 * fog(26, 7, 1.6)[..., None]; wood = mix(wood * grain, a, bare[..., None]); return np.clip(wood, 0, 1), hold # bare wood everywhere, the real one where it was bare
def leather():
    a = load('mill/leather/Leather033B/Leather033B_1K-JPG_Color.jpg', None, (n, n)); h = load('mill/leather/Leather033B/Leather033B_1K-JPG_Displacement.jpg', None, (n, n), 'L'); return a, unit(h)
def metal(): # old lacquer on brass, 1 is clean. Brown where it has gone, a little green, scratches
    k = soft(.35, 1.5, fog(26, 11) * .8 + fog(7, 12) * .45 + fog(2, 13) * .22); spots = soft(1.9, 2.7, fog(1.6, 14)); green = soft(1.3, 2.4, fog(11, 15) + fog(2, 16) * .4); c = np.ones((n, n, 3)) * [.86, .85, .82]; c = mix(c, [.55, .41, .27], k[..., None] * .75); c = mix(c, [.30, .20, .13], spots[..., None] * .8); c = mix(c, [.42, .50, .40], green[..., None] * .35); c *= 1 + .05 * fog(1, 17)[..., None]
    i = Image.new('L', (n * 2, n * 2), 128); d = ImageDraw.Draw(i)
    for _ in range(420): x, y, a, l = *rng.uniform(0, n * 2, 2), rng.uniform(0, np.pi), rng.uniform(8, 120) ** 1; v = int(rng.choice([128 - rng.uniform(20, 90), 128 + rng.uniform(10, 50)])); [d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=v, width=int(rng.choice([1, 1, 2]))) for ox in (0, -n * 2, n * 2) for oy in (0, -n * 2, n * 2)]
    h = np.asarray(i.resize((n, n), Image.LANCZOS), float) / 255 - .5; pits = soft(2.3, 3.2, fog(1.1, 18)); return np.clip(c, 0, 1), np.clip(.55 + h * .9 + .05 * fog(1.4, 19) - .35 * pits, 0, 1)
def dust(): # trodden earth under a floor nobody sweeps: fine dust, straw, a leaf, small stones
    g = .5 + .05 * fog(40, 21) + .05 * fog(12, 22) + .05 * fog(4, 23) + .05 * fog(1.2, 24); c = np.array([.47, .36, .25]) * g[..., None] * 2.0; c = mix(c, c * [.80, .74, .66], soft(.3, 1.6, fog(18, 25))[..., None]); s = 2; i = Image.new('RGBA', (n * s, n * s), (0, 0, 0, 0)); hi = Image.new('L', (n * s, n * s), 0); d, e = ImageDraw.Draw(i), ImageDraw.Draw(hi)
    def line(p, col, w, h): [(d.line([(x + ox, y + oy) for x, y in p], fill=(*col, 255), width=w, joint='curve'), e.line([(x + ox, y + oy) for x, y in p], fill=h, width=w)) for ox in (0, -n * s, n * s) for oy in (0, -n * s, n * s)]
    for _ in range(300): # straw and husk
        x, y, a, l = *rng.uniform(0, n * s, 2), rng.uniform(0, 6.3), rng.uniform(10, 74); b = rng.normal(0, .35); q = [(x + np.cos(a + b * t) * l * t, y + np.sin(a + b * t) * l * t) for t in np.linspace(0, 1, 6)]; k = rng.uniform(.55, 1.15); line([(u + 2, v + 3) for u, v in q], (52, 38, 26), 3, 0); line(q, tuple(int(z * k) for z in (166, 134, 84)), int(rng.choice([2, 2, 3, 4])), int(150 + 70 * k))
    for _ in range(260): # small stones
        x, y, r = *rng.uniform(0, n * s, 2), rng.uniform(2, 7) * rng.uniform(.5, 1.6); k = rng.uniform(.5, 1.1); col = tuple(int(z * k) for z in (136, 116, 92)); [(d.ellipse([x + ox - r + 1, y + oy - r * .8 + 3, x + ox + r + 2, y + oy + r * .8 + 4], fill=(46, 34, 24, 200)), d.ellipse([x + ox - r, y + oy - r * .8, x + ox + r, y + oy + r * .8], fill=(*col, 255)), e.ellipse([x + ox - r, y + oy - r * .8, x + ox + r, y + oy + r * .8], fill=200)) for ox in (0, -n * s, n * s) for oy in (0, -n * s, n * s)]
    q = np.asarray(i.resize((n, n), Image.LANCZOS), float) / 255; z = np.asarray(hi.resize((n, n), Image.LANCZOS), float) / 255; c = mix(c, q[..., :3], (q[..., 3] * .82)[..., None]); return np.clip(c, 0, 1), np.clip(.35 + .10 * fog(5, 26) + .07 * fog(1.5, 27) + z * .45, 0, 1)
L = [f() for f in (veneer, plank, peel, leather, metal, dust)]; row = lambda k: np.concatenate([np.concatenate([L[i][k], L[i + 1][k]], 1) for i in (0, 2, 4)], 0)
Image.fromarray((np.clip(row(0), 0, 1) * 255 + .5).astype('u1')).save(OUT + 'tiles.png'); Image.fromarray((np.clip(row(1), 0, 1) * 255 + .5).astype('u1')).save(OUT + 'tiles_r.png'); print('tiles', [np.round(c.mean((0, 1)), 2).tolist() for c, _ in L])
