# The photographer's cloth: a field of maize under a big moon, 7.8 x 4.1 m, painted with a brush the way such a man paints: python art/plaza/field.py. out/canvas.png, sRGB
import numpy as np, os, math, sys
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur, map_coordinates
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; TAU = math.tau; W, H = 1536, 808; M = W / 7.8; R = np.random.default_rng(3); soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(h, w, sy, sx, seed): f = blur(np.random.default_rng(seed).normal(size=(h, w)), (sy, sx), mode='reflect'); return f / f.std()
rgb = lambda h: np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255.
y, x = np.mgrid[0:H, 0:W].astype(float); X = (x + .5) / M - 3.9; Y = 4.2 - (y + .5) / M # metres, as it hangs: x east, y up
MOON = (.08, 3.26, .60); FAR = 1.52 # right behind the head of whoever stands highest; how high the horizon lies

def target(): # what he had in mind
    c = np.zeros((H, W, 3)); t = soft(FAR, 4.2, Y); stops = [(0, rgb(0x9c9a72)), (.12, rgb(0x6f8478)), (.36, rgb(0x3d5e68)), (.7, rgb(0x24404f)), (1, rgb(0x182c3c))]
    for (a, p), (b, q) in zip(stops, stops[1:]): k = np.clip((t - a) / (b - a), 0, 1)[..., None]; c = np.where(t[..., None] >= a, p + (q - p) * k, c)
    d = np.hypot(X - MOON[0], Y - MOON[1]); c = c + (rgb(0x8a8c74) - c) * (.55 * np.exp(-np.maximum(0, d - MOON[2]) / .34))[..., None]
    for cx, cy, l, h, k in ((-2.7, 2.75, 1.5, .13, .8), (-1.35, 2.42, 1.2, .10, .9), (2.4, 2.62, 1.7, .14, .85), (1.2, 2.25, 1.1, .08, .8), (-3.3, 3.55, 1.0, .10, .5), (3.2, 3.62, 1.1, .11, .5), (-.75, 3.02, .85, .06, .9), (1.0, 3.42, .7, .05, .8)): # clouds, lit from the side of the moon
        q = ((X - cx) / l) ** 2 + ((Y - cy - .05 * np.sin(X * 5 + cx)) / h) ** 2; m = np.exp(-q * 1.6) * k; up = soft(-1, 1, (Y - cy) / h + (MOON[0] - X) * np.sign(cx) * -.3); c = c + ((rgb(0x4d5f63) * (1 - up[..., None]) + rgb(0xa39d7c) * up[..., None]) - c) * m[..., None]
    face = rgb(0xb4ae90) * (.90 + .10 * soft(.6, -.6, (X - MOON[0]) * .7 + (Y - MOON[1]) * -.7))[..., None] - .13 * soft(.3, 1.5, noise(H, W, 26, 30, 5))[..., None] * np.array([.9, .95, 1.]); c = c + (face - c) * soft(MOON[2] + .012, MOON[2] - .012, d)[..., None]
    hill = FAR + .16 + .10 * np.sin(X * .9 + 1) + .05 * np.sin(X * 2.3) + .012 * np.sin(X * 17); c = np.where((Y < hill)[..., None], rgb(0x33504f) * (.9 + .25 * soft(hill - .3, hill, Y))[..., None], c); hill = FAR + .05 + .05 * np.sin(X * 1.7 + 4) + .02 * np.sin(X * 6); c = np.where((Y < hill)[..., None], rgb(0x2a4240), c)
    # the field: rows that run to one point, and a way between them
    far = np.maximum(FAR - Y, .004); row = X / far * .9; near = soft(.02, 1.3, far); ridge = .5 + .5 * np.cos(row * TAU / 1.05); g = rgb(0x5c6f43) * (1 - near[..., None]) + rgb(0x344a2c) * near[..., None]; g = g * (.55 + .75 * ridge)[..., None]; way = soft(.46, .30, np.abs(row + .1 * np.sin(far * 5))); g = g + (rgb(0xa39a6c) * (.62 + .5 * (1 - near))[..., None] - g) * (way * .92)[..., None]; return np.clip(np.where((Y < FAR)[..., None], g, c), 0, 1)

def bristles(l, w, seed): # what one stroke of a brush leaves: hairs, and the paint runs out at the end
    r = np.random.default_rng(seed); h = np.clip(.72 + .30 * blur(r.normal(size=(w, 1)), (max(.6, w / 14), 0), mode='nearest') / .35, 0, 1.2); a = np.repeat(h, l, 1); u = np.linspace(0, 1, l)[None]; v = np.abs(np.linspace(-1, 1, w))[:, None]; a = a * soft(0, .08, u) * soft(1.02, .55 + .4 * r.uniform(), u + .22 * (1 - h)) * soft(1.02, .74, v); return np.clip(a, 0, 1)
TIP = [bristles(96, 28, i) for i in range(14)]
def stroke(img, x, y, l, w, g, col, k=1.): # one of them on the cloth
    t = TIP[int(R.integers(len(TIP)))]; s = Image.fromarray((t * 255 * k).astype('u1')).resize((max(3, int(l)), max(2, int(w))), Image.BILINEAR).rotate(math.degrees(g), expand=True, resample=Image.BILINEAR); a, b = s.size; img.paste(tuple(int(np.clip(v, 0, 1) * 255) for v in col), (int(x - a / 2), int(y - b / 2)), s)
def layer(img, T, n, l, w, way, jitter, k=1., keep=None, col=None):
    px = R.uniform(0, W, n); py = R.uniform(0, H, n); order = np.argsort(R.uniform(size=n))
    for i in order:
        a, b = px[i], py[i]; j, q = min(H - 1, int(b)), min(W - 1, int(a))
        if keep is not None and not keep(X[j, q], Y[j, q]): continue
        c = (T[j, q] if col is None else col) * (1 + R.normal() * jitter) + R.normal(size=3) * jitter * .28; stroke(img, a, b, l * R.uniform(.7, 1.3), w * R.uniform(.7, 1.25), way(X[j, q], Y[j, q]) + R.normal() * .14, c, k)
def sky(a, b): d = math.hypot(a - MOON[0], b - MOON[1]); g = math.atan2(b - MOON[1], a - MOON[0]) + math.pi / 2; w = math.exp(-max(0, d - .6) / .42); flat = .12 * math.sin(a * 1.3 + b * 2); return g * w + flat * (1 - w) if d < 2.2 else flat
def land(a, b): return math.atan2(FAR - b, -(a - 0) * .55 + 1e-6) * -1 + math.pi if b < FAR else sky(a, b)

def leaf(d, p, g, l, w, col, dark, bend=1., n=9): # a leaf of maize: it rises, bends over and hangs. Light on one half, shade on the other
    t = np.linspace(0, 1, n); a = g + bend * t ** 1.5 * 1.9; s = np.stack([np.cumsum(np.cos(a)) / n * l, -np.cumsum(np.sin(a)) / n * l], 1) + p; o = np.stack([np.sin(a), np.cos(a)], 1) * (w * np.sin(np.clip(t * .94 + .06, 0, 1) * math.pi) ** .7)[:, None]; hexa = lambda c: tuple(int(np.clip(v, 0, 1) * 255) for v in c)
    d.polygon([tuple(v) for v in np.concatenate([s + o, (s)[::-1]])], fill=hexa(col)); d.polygon([tuple(v) for v in np.concatenate([s - o, (s)[::-1]])], fill=hexa(dark)); d.line([tuple(v) for v in s], fill=hexa(col * 1.35), width=max(1, int(w * .16)))
def plant(img, a, b, h, lit, seed): # a, b: where it stands, in metres. h: how high. lit: from which side the moon comes
    r = np.random.default_rng(seed); d = ImageDraw.Draw(img); px = lambda u, v: np.array([(u + 3.9) * M, (4.2 - v) * M]); k = h * M; far = np.clip((h - .25) / 1.8, 0, 1); green = rgb(0x6f8450) * (1 - far) + rgb(0x4f6a3a) * far; night = rgb(0x31473a) * (1 - far) + rgb(0x1a2b1e) * far; lean = r.uniform(-.05, .05); foot, top = px(a, b), px(a + lean * h, b + h); hexa = lambda c: tuple(int(np.clip(v, 0, 1) * 255) for v in c); n = 5 + int(4 * far + r.integers(2))
    d.line([tuple(foot), tuple(top)], fill=hexa(night * 1.2), width=max(1, int(k * .030)))
    for i in range(n): t = (i + .6) / n * .9; s = 1 if (i + seed) % 2 else -1; p = foot + (top - foot) * t; g = (math.pi / 2 - s * r.uniform(.30, .62)); c = green * (1.32 if s == lit else .78) * r.uniform(.86, 1.14); leaf(d, p, g, k * r.uniform(.46, .66) * (1 - .35 * t), k * .030, c, night * r.uniform(.9, 1.3), -s * r.uniform(.75, 1.15))
    for i in range(7): g = math.pi / 2 + (i - 3) * .20; q = top + np.array([math.cos(g), -math.sin(g)]) * k * .15; d.line([tuple(top), tuple(q)], fill=hexa(rgb(0xb3a566) * r.uniform(.7, 1.1)), width=max(1, int(k * .010)))
    if h > .5: p = foot + (top - foot) * .46; g = math.pi / 2 - lit * .35; e = p + np.array([math.cos(g), -math.sin(g)]) * k * .16; d.line([tuple(p), tuple(e)], fill=hexa(rgb(0x9a9a55)), width=max(2, int(k * .052))); d.line([tuple(e), tuple(e + (lit * k * .02, -k * .05))], fill=hexa(rgb(0x8a5a34)), width=max(1, int(k * .014)))

def cloth(a): # and forty fairs later: sewn from three widths, rolled up, folded, rained on
    g = a.mean(-1, keepdims=True); weave = np.random.default_rng(8).normal(size=(H, W)); a = a * (1 + .035 * blur(weave, (.5, 1.6)) / .3 * .5 + .035 * blur(weave.T[:W].T if False else weave[::-1], (1.6, .5)) / .3 * .5)[..., None]
    thin = soft(.5, 2.0, noise(H, W, 70, 60, 11) + .5 * noise(H, W, 9, 12, 12)); raw = rgb(0xa89878); a = a + (raw * (.65 + .35 * g) - a) * (.30 * thin)[..., None] # where the paint has rubbed off the cloth looks through
    for i in (1, 2): cx = W * i / 3 + 3 * np.sin(y / 90 + i); d_ = x - cx; a = a * (1 - .30 * np.exp(-(d_ / 1.6) ** 2) + .10 * np.exp(-((d_ - 5) / 2.5) ** 2))[..., None]
    for i, cy in enumerate((.17, .335, .50, .665, .83)): # the creases it was rolled up with
        d_ = y - H * cy - 5 * np.sin(x / 210 + i * 2) - 1.5 * noise(H, W, 30, 30, 20 + i); m = soft(-.7, .9, noise(H, W, 3, 40, 30 + i)); a = a + (raw * 1.05 - a) * (.42 * np.exp(-(d_ / 1.5) ** 2) * m)[..., None]; a = a * (1 - .10 * np.exp(-((d_ - 7) / 6) ** 2) + .05 * np.exp(-((d_ + 7) / 6) ** 2))[..., None]
    wet = noise(H, W, 60, 90, 41) + .4 * noise(H, W, 14, 18, 42); q = wet - 1.35; ring = np.where(q > 0, np.exp(-q * 4), np.exp(-(q / .05) ** 2)); a = a * (1 - .11 * ring[..., None] * np.array([.7, .95, 1.2])); run = soft(1.0, 2.2, noise(H, W, 130, 2.6, 43)) * soft(H * .1, H * .9, y); a = a * (1 - .16 * run)[..., None]
    low = soft(H * .84, H, y + 16 * noise(H, W, 14, 20, 44)); a = a + (rgb(0x5d4a34) * (.6 + .6 * g) - a) * (.62 * low)[..., None]; e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); a = a + (raw * .72 - a) * (soft(13, 9, e + 1.5 * noise(H, W, 3, 3, 45)) * .85)[..., None]; hem = np.exp(-((e - 12) / 1.3) ** 2); return a * (1 - .32 * hem)[..., None]

T = target(); img = Image.fromarray((blur(T, (6, 6, 0)) * 255).astype('u1')); up = lambda a, b: b > FAR + .1
layer(img, T, 2600, 120, 34, land, .075); layer(img, T, 6500, 62, 15, land, .07); layer(img, T, 5200, 34, 8, land, .06, .9)
layer(img, T, 1500, 40, 9, sky, .05, .9, lambda a, b: math.hypot(a - MOON[0], b - MOON[1]) < MOON[2] + .05); d = np.linspace(0, TAU, 90)
for i in range(110): g = R.uniform(0, TAU); stroke(img, (MOON[0] + math.cos(g) * (MOON[2] - .015) + 3.9) * M, (4.2 - MOON[1] - math.sin(g) * (MOON[2] - .015)) * M, 34, 6, g + math.pi / 2, rgb(0xbcb698) * R.uniform(.92, 1.02), .9)
for i in range(70): a, b = R.uniform(-3.8, 3.8), R.uniform(2.5, 4.15); (math.hypot(a - MOON[0], b - MOON[1]) > 1.0) and stroke(img, (a + 3.9) * M, (4.2 - b) * M, R.uniform(4, 8), R.uniform(3, 6), R.uniform(0, 3), rgb(0xd8d6b0) * R.uniform(.7, 1.05), .9)
rows = [(FAR - .03 - .012 * i ** 1.55, .10 + .024 * i ** 1.36) for i in range(0, 21)] # plants, the far ones first
for j, (b, h) in enumerate(rows):
    f = max(FAR - b, .01) / .9; n = int(4.6 / (f * 1.05)) + 1; dense = 1.05 * f
    for i in range(-min(n, 46), min(n, 46) + 1):
        a = (i + .5 * np.sign(i or 1) * .12) * dense + R.normal() * .05 * f
        if i == 0 or abs(a) > 4.1: continue
        plant(img, a, b + R.normal() * .02 * f, h * R.uniform(.86, 1.14), -1 if a > MOON[0] else 1, int(R.integers(1e6)))
    if j in (6, 11, 15): layer(img, T, 260, 30, 7, land, .10, .55, lambda a, q, b=b: b - .06 < q < b + .12) # haze and earth between them
for a, b, h, s in ((-3.55, .02, 2.15, 1), (-2.95, -.12, 1.75, 1), (3.60, .0, 2.25, -1), (3.02, -.10, 1.70, -1), (-3.95, -.05, 1.6, 1), (3.98, -.1, 1.75, -1)): plant(img, a, b, h, s, int(abs(a) * 1000))
C = np.asarray(img, float) / 255; P = Image.fromarray((np.clip(C, 0, 1) * 255).astype('u1')); layer(P, C, 15000, 22, 6, lambda a, b: land(a, b) if b > FAR else math.pi / 2 + .5 * math.sin(a * 9 + b * 7), .05, .75); C = .35 * C + .65 * np.asarray(P, float) / 255 # once more over all of it, so that nothing has a drawn edge
C = cloth(C); Image.fromarray((np.clip(C, 0, 1) * 255 + .5).astype('u1')).save(OUT + 'canvas.png'); print('canvas', W, H)
