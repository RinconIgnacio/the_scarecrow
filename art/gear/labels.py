"""The three parcel labels on the chairs, written by one hand with a broad pencil.   PY art/gear/labels.py   out/labels.png 768 x 1024: three labels one above the other"""
import os, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur
R = np.random.default_rng(11); W, H = 1536, 2048; h3 = H // 3; HERE = os.path.dirname(os.path.abspath(__file__))
arc = lambda cx, cy, rx, ry, a, b, n=16: [(cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t))) for t in np.linspace(a, b, n)]
L = dict(B=[[(.08, 0), (.05, 1)], [(.0, .04)] + arc(.22, .25, .32, .24, -88, 88) + [(.08, .50)] + arc(.24, .75, .36, .25, -88, 92) + [(.0, .97)]], E=[[(.10, .02), (.04, .50), (.02, .98), (.52, .94)], [(.06, .04), (.56, .0)], [(.05, .49), (.44, .46)]], T=[[(.30, .02), (.27, .55), (.26, 1.02)], [(-.04, .07), (.64, .0)]], O=[arc(.32, .50, .31, .50, -70, 300, 30)], I=[[(.10, 0), (.06, 1)]], N=[[(.04, 1), (.08, .02), (.50, .98), (.56, -.02)]], S=[arc(.30, .25, .25, .25, -35, -262, 16) + arc(.27, .74, .26, .26, -80, 145, 18)])
wide = dict(B=.62, E=.60, T=.62, O=.70, I=.22, N=.66, S=.60); paper = np.zeros((H, W, 3)); yy, xx = np.mgrid[0:H, 0:W]; n1, n2 = blur(R.normal(size=(H, W)), 40), blur(R.normal(size=(H, W)), 1.2); n1 /= n1.std(); n2 /= n2.std(); paper[:] = np.array([200, 178, 134]); paper *= (1 + .045 * n1 + .030 * n2)[..., None]
ink = Image.new('L', (W, H)); d = ImageDraw.Draw(ink)
for i, word in enumerate(('BETO', 'INES', 'TEO')):
    size = 300; tot = sum(wide[c] + .20 for c in word) * size; x = (W - tot) / 2 + 60; y0 = i * h3 + 215
    for c in word:
        dy = R.normal(0, 5); sl = -.10 + R.normal(0, .02)
        for st in L[c]:
            p = [(x + (px + (1 - py) * -sl) * size, y0 + dy + py * size) for px, py in st]; q = []
            for a, b in zip(p[:-1], p[1:]): k = max(2, int(math.dist(a, b) / 3)); q += [(a[0] + (b[0] - a[0]) * t / k + R.normal(0, .5), a[1] + (b[1] - a[1]) * t / k + R.normal(0, .5)) for t in range(k)]
            for j, (a, b) in enumerate(q): r = 13 + 3.5 * math.sin(j * .05 + i) - 4 * (j < 5); d.ellipse((a - r, b - r * .8, a + r, b + r * .8), fill=235)
        x += (wide[c] + .20) * size
g = blur(np.asarray(ink, float) / 255, 1.1) * np.clip(.92 + .16 * n2 + .05 * n1, 0, 1); out = paper * (1 - g[..., None]) + np.array([30, 27, 30]) * g[..., None]
for i in range(3): # a printed frame, worn edges, the eye for the string
    e = np.minimum.reduce([xx, W - 1 - xx, yy - i * h3, (i + 1) * h3 - 1 - yy]); on = (yy // h3).clip(0, 2) == i; ln = np.exp(-((e - 44) / 3) ** 2) * (.7 + .2 * n1.clip(-1, 1)); out[on] = (out * (1 - .55 * ln[..., None]) + np.array([96, 40, 30]) * .55 * ln[..., None])[on]; out[on] = (out * (1 - .30 * np.exp(-np.maximum(e, 0) / 9))[..., None])[on]; r = np.hypot(xx - W / 2, yy - i * h3 - 88); m = np.exp(-(np.maximum(r - 24, 0) / 8) ** 2) * (r > 20); out[on] = (out * (1 - .5 * m[..., None]))[on]; out[on & (r < 21)] = (14, 11, 9)
Image.fromarray(np.uint8(np.clip(out, 0, 255))).resize((768, 1024), Image.LANCZOS).save(HERE + '/out/labels.png')
