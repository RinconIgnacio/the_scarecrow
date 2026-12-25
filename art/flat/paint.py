"""The surfaces of her flat, seamless and drawn in code: python art/flat/paint.py
out/flat_n.png   half a metre of oil paint on plaster: brush strokes, roller, dust in it, runs. RG normal, B how deep a place lies (dirt stays there)
out/flat_r.png   1.6 m: R how long paint lasts here, evenly spread 0..1, G smears and hands, B hairlines
out/paper.png    one width of wallpaper, 53 cm"""
import numpy as np, os
from scipy.ndimage import gaussian_filter as blur, map_coordinates, distance_transform_edt, label
from PIL import Image, ImageDraw
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; N = 1024; r = np.random.default_rng(1928); Y, X = np.mgrid[0:N, 0:N].astype(float); TAU = 2 * np.pi
unit = lambda a: (a - a.mean()) / a.std()
soft = lambda sy, sx=None: unit(blur(r.normal(size=(N, N)), (sy, sx or sy), mode='wrap'))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
even = lambda a: (np.argsort(np.argsort(a, None)) / (a.size - 1)).reshape(a.shape)
def fbm(s, n=6): return unit(sum(soft(s / 2 ** i) * .56 ** i for i in range(n) if s / 2 ** i > .4))
def wavy(a, k, n): return map_coordinates(a, [Y, X + k * np.sin(TAU * n * Y / N + 5 * np.sin(TAU * X / N))], order=1, mode='grid-wrap')
def save(n, *c): Image.fromarray(np.clip(np.round(np.stack(c, -1)), 0, 255).astype('u1')).save(OUT + n + '.png')

# Oil paint, brushed up and down over plaster that was never quite flat
bristle = lambda: soft(75, 1.0) * .55 + soft(130, 2.6) * .9 + soft(38, .7) * .30
a, b, m = wavy(bristle(), 9, 1), wavy(bristle(), -7, 2), step(-.35, .35, fbm(90, 3)); h = (a * m + b * (1 - m)) * .55
h += .26 * soft(2.4) * step(-.4, .9, fbm(60, 3)) + 2.6 * fbm(70, 2) + .8 * soft(16)
for _ in range(9): # a run of paint that dried on its way
    x, y, l = r.uniform(0, N), r.uniform(0, N), r.uniform(60, 190); dx = (X - x + N / 2) % N - N / 2 + 3 * np.sin(Y / 40 + x); dy = (Y - y) % N; w = 3.2 + 2.2 * np.exp(-((dy - l) / 9) ** 2); h += 2.2 * np.exp(-(dx / w) ** 2) * step(0, l * .7, dy) * (dy < l + 6 * np.sqrt(np.clip(1 - (dx / 9) ** 2, 0, 1))) 
g = np.zeros((N, N)); k = r.integers(0, N, (2, 420)); g[k[0], k[1]] = r.uniform(.4, 1, 420); h += 26 * blur(g, 1.6, mode='wrap'); g[:] = 0; k = r.integers(0, N, (2, 260)); g[k[0], k[1]] = r.uniform(.4, 1, 260); h -= 22 * blur(g, 1.3, mode='wrap') # dust, and pinholes
for _ in range(10): # a hair out of the brush
    p = np.cumsum(np.concatenate([[r.uniform(0, N, 2)], np.cumsum(r.normal(0, .05, (90, 2)), 0) + r.normal(0, .55, 2)]), 0); im = np.zeros((N, N)); q = np.round(p).astype(int) % N; im[q[:, 1], q[:, 0]] = 1; h += 3.2 * blur(im, .9, mode='wrap')
h = blur(h, .55, mode='wrap'); gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * .5
deep = blur(h, 14, mode='wrap') - h; save('flat_n', 127.5 - 127.5 * np.clip(gx * .55, -1, 1), 127.5 - 127.5 * np.clip(gy * .55, -1, 1), 127.5 + 60 * unit(deep)); print('slope', gx.std() * .55, gy.std() * .55)

# What goes first, what hands leave, and the hairlines in old plaster
P = r.uniform(0, N, (46, 2)); d = np.sort(np.stack([np.hypot((X + 26 * np.sin(Y / 61) + 9 * np.sin(Y / 17) - p[0] + N / 2) % N - N / 2, (Y + 22 * np.sin(X / 53) + 8 * np.sin(X / 13) - p[1] + N / 2) % N - N / 2) for p in P]), 0)[:2]; near = d[1] - d[0]; near = np.minimum(near, 60); live = step(-.2, .9, fbm(120, 3))
f = fbm(70, 7); fy, fx = np.gradient(f); live = step(.15, 1.1, fbm(110, 3)); line = np.exp(-(np.abs(f) / np.maximum(np.hypot(fx, fy), .004) / .95) ** 2) * live; bits, _ = label(line > .2, np.ones((3, 3))); long = np.bincount(bits.ravel()) > 420; long[0] = True; line *= blur(long[bits].astype(float), 1.5) ** 2 * (bits > 0); last = fbm(44, 7) + .5 * step(0, 30, near) * live + .22 * soft(1.2); smear = fbm(80, 6) + .16 * wavy(soft(5, 34), 20, 1) + .12 * soft(40, 3)
save('flat_r', 255 * even(last), 255 * even(smear), 255 * blur(line, .5, mode='wrap'))

# Wallpaper: narrow stripes, and a sprig in every other one. It was cheap when it was new
S = 4 * N; im = Image.new('RGB', (S, S)); D = ImageDraw.Draw(im); K = 10; w = S / K; col = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)); A, B, L_, G, R_ = map(col, ('a89f7c', 'b9b08e', '86795a', '78805a', 'a06a55'))
for i in range(K):
    x = i * w; D.rectangle([x, 0, x + w / 2, S], fill=A); D.rectangle([x + w / 2, 0, x + w, S], fill=B)
    for e in (0, .5): D.rectangle([x + e * w - 5, 0, x + e * w + 5, S], fill=L_)
    for e in (.06, .44): D.rectangle([x + e * w - 2, 0, x + e * w + 2, S], fill=L_)
    for j in range(8):
        cx, cy = x + .75 * w, (j + (.5 if i % 2 else 0) + .25) * S / 8; D.line([(cx - 14, cy + 66), (cx - 4, cy + 20), (cx, cy - 20)], fill=G, width=8)
        for s, t in ((-1, 36), (1, 14), (-1, -2)): D.ellipse([cx + s * 30 - 22 - 6 * s, cy + t - 11, cx + s * 30 + 22 - 6 * s, cy + t + 11], fill=G)
        for q in range(5): u, v = np.cos(q * TAU / 5 - 1.57) * 17, np.sin(q * TAU / 5 - 1.57) * 17; D.ellipse([cx + u - 13, cy - 40 + v - 13, cx + u + 13, cy - 40 + v + 13], fill=R_)
        D.ellipse([cx - 7, cy - 47, cx + 7, cy - 33], fill=B)
p = np.asarray(im.resize((N, N), Image.LANCZOS), float) / 255; p = blur(p, (.7, .7, 0), mode='wrap'); gone = step(-.2, 1.6, fbm(30, 6) + .3 * soft(1.0))[..., None] # printed on, and rubbed off
base = np.array(B) / 255 * .985; p = p * (1 - .62 * gone) + base * .62 * gone; p *= (1 + .030 * soft(.7) + .022 * soft(9, 1.) + .03 * fbm(90, 4))[..., None]; f = np.zeros((N, N)); k = r.integers(0, N, (2, 700)); f[k[0], k[1]] = 1; p *= (1 - .55 * np.clip(blur(f, (.6, 2.0), mode='wrap') * 5, 0, 1))[..., None]; save('paper', *(p[..., i] * 255 for i in range(3)))
