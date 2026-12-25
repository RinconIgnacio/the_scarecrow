"""What the things in his workshop are made of, as two grey pictures that repeat: height and shade in one.   PY art/gear/paint.py cotton|wood
out/cotton.png .34 m of matted cotton: thousands of fine curled hairs, laid over each other from the deepest to the highest
out/wood.png 1 m of planed wood along u: rings cut lengthwise, pores, one or two knots"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); N = 1024; R = np.random.default_rng(5); blur = lambda a, s: gaussian_filter(a, s, mode='wrap')
def cloud(f, seed, n=N, fy=None): # noise that repeats
    r = np.random.default_rng(seed); k = np.fft.fftfreq(n) * n; kx, ky = np.meshgrid(k, k); g = np.fft.fft2(r.normal(size=(n, n))) * np.exp(-((kx / f) ** 2 + (ky / (fy or f)) ** 2)); a = np.fft.ifft2(g).real; return (a - a.mean()) / a.std()
even = lambda a, lo=1, hi=99: np.clip((a - np.percentile(a, lo)) / (np.percentile(a, hi) - np.percentile(a, lo)), 0, 1)
def cotton():
    h = np.zeros((N, N)); lumps = .30 * even(cloud(6, 1)) + .45 * even(np.abs(cloud(13, 2))) ** .7 + .25 * even(cloud(34, 3)); flow = cloud(4, 4) * 1.3
    for layer in range(26): # each layer lies on the one before and is a little brighter
        im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); t = layer / 25
        for _ in range(1500 if layer < 22 else 420):
            x, y = R.uniform(0, N, 2); a = flow[int(y), int(x)] + R.normal(0, .9); c = R.normal(0, .035); n = R.integers(16, 60); p = []
            for i in range(n): p.append((x, y)); c += R.normal(0, .014); a += c; x += np.cos(a) * 3.2; y += np.sin(a) * 3.2
            g = int(R.uniform(110, 255))
            for ox in (-N, 0, N):
                for oy in (-N, 0, N):
                    if -200 < p[0][0] + ox < N + 200 and -200 < p[0][1] + oy < N + 200: d.line([(q + ox, w + oy) for q, w in p], fill=g, width=1 + (R.random() < .22))
        s = np.asarray(im, float) / 255; s = blur(s, .75); k = np.clip(s * 1.2, 0, 1) * (.45 + .55 * even(lumps + .35 * cloud(18, 40 + layer), 20, 90)); h = h * (1 - k * .8) + (.25 + .75 * t) * k * .8 * (.6 + .4 * lumps) + 0
    h = even(.50 * even(h) + .20 * even(blur(h, 1.6)) + .62 * lumps, .3, 99.8); Image.fromarray(np.uint8(h * 255)).save(HERE + '/out/cotton.png')
def wood():
    y, x = np.mgrid[0:N, 0:N] / N; TAU = 2 * np.pi; bend = .020 * cloud(1.1, 7, fy=2.5) + .0035 * cloud(3, 8, fy=9); knots = [(.23, .31, .030), (.71, .78, .022)]; v = y * 1.0 + bend; dist = np.zeros((N, N)); eye = np.zeros((N, N)); ring = np.zeros((N, N))
    for a, b, r in knots:
        dx = (x - a + .5) % 1 - .5; dy = (y - b + .5) % 1 - .5; q = np.hypot(dx * .55, dy) / r; dist += .022 * np.sign(dy) * np.exp(-q / 1.7) ; eye = np.maximum(eye, np.exp(-(q / .62) ** 4)); ring += np.sin(q * 16 + cloud(8, 3)) * np.exp(-(q / 1.05) ** 4)
    v = v - dist; f = v * 27 + .9 * np.sin(TAU * v * 2) + .5 * np.sin(TAU * v * 5 + 1) # whole number of rings from edge to edge
    s = f % 1; late = np.clip((s - .15) / .75, 0, 1) ** 2.2 * np.clip((1 - s) / .08, 0, 1); fib = even(cloud(6, 11, fy=330)); fib2 = even(cloud(18, 12, fy=200)); tone = even(cloud(2, 13, fy=9)); h = .70 - .36 * late * (.55 + .45 * tone) + .20 * (fib - .5) + .16 * (fib2 - .5) + .10 * (tone - .5) - .10 * ring - .34 * eye
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for _ in range(5200): px, py, l = R.uniform(0, N), R.uniform(0, N), R.uniform(5, 26); [d.line([(px + o, py), (px + o + l, py + R.uniform(-.6, .6))], fill=int(R.uniform(90, 255)), width=1) for o in (-N, 0, N)]
    h -= .22 * blur(np.asarray(im, float) / 255, .5) * (.4 + .6 * even(late)); Image.fromarray(np.uint8(np.clip(h, 0, 1) * 255)).save(HERE + '/out/wood.png')
dict(cotton=cotton, wood=wood)[sys.argv[1]]()
