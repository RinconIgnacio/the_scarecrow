"""A coarse woollen weave, seamless: out/b-wool_r.png height (dark: a gap where light comes through); the slopes are taken from it in the shader.   python wool.py
One tile is .30 m with 112 threads each way. Nothing here comes from outside."""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); N, S, OUT, SIZE = 112, 2048, 1024, .30; P = S / N; rng = np.random.default_rng(5); TAU = 2 * np.pi
def ring(n, cells, amp, rows): # smooth wandering along each thread, closed
    out = np.zeros((rows, n))
    for c, a in zip(cells, amp): g = rng.normal(size=(rows, c)); g = np.concatenate([g, g[:, :1]], 1); t = np.arange(n) / n * c; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); out += a * (g[:, i] * (1 - f) + g[:, i + 1] * f)
    return out
def yarns():
    """Height of one set of threads, lying along the second axis, and how far along and across each pixel is."""
    wob = ring(S, (9, 40, 160), (.10, .07, .04), N) * P; fat = .47 + ring(S, (14, 70, 220), (.035, .045, .035), N) + rng.normal(size=(N, 1)) * .035; slub = np.maximum(0, ring(S, (24,), (1,), N) - 2.1) * .10; fat = np.clip(fat + slub, .34, .72) * P; tone = rng.normal(size=N)
    y = np.arange(S); best = np.full((S, S), -9.); X = np.arange(S); under = (-1.) ** np.arange(N)
    h = np.zeros((S, S)); base = (y // P).astype(int)
    for o in (-1, 0, 1):
        i = (base + o) % N; c = (base + o + .5) * P; d = y[:, None] - c[:, None] - wob[i]; w = fat[i]; q = np.clip(1 - (d / w) ** 2, 0, 1); body = np.sqrt(q); z = np.cos(X / P * np.pi)[None] * under[i][:, None] * .55
        # twisted wool: strands run slantwise round every thread
        tw = np.sin((X[None] / 5.2 + d / 2.4 + 9 * tone[i][:, None] + wob[i] * 1.4)) * .07 + np.sin((X[None] / 2.3 + d / 1.3 + 23 * tone[i][:, None])) * .035
        v = np.where(q > 0, z + body * (1 + tw), -9); best = np.maximum(best, v); h += (q > .06) * np.minimum(body * 1.5, 1)
    return best, h
a, ca = yarns(); b, cb = yarns(); b, cb = -0 + b.T, cb.T
# The other set goes over where the first goes under
top = np.maximum(a, np.roll(b, 0)); thick = ca + cb; H = np.where(top < -5, -1.0, top); H = gaussian_filter(H, .9, mode='wrap')
# Hairs: thousands of thin bent fibres on top, some of them across the gaps
hair = np.zeros((S, S), 'f4')
def draw(n, l0, l1, k, thickness):
    for _ in range(n):
        l = rng.uniform(l0, l1); m = int(l * 1.6); t = np.arange(m) / m; g = rng.uniform(0, TAU) + np.cumsum(rng.normal(size=m) * .035 + rng.normal() * .005); x = rng.uniform(0, S) + np.cumsum(np.cos(g)) / 1.6; y = rng.uniform(0, S) + np.cumsum(np.sin(g)) / 1.6; f = k * np.minimum(1, 4 * t * (1 - t) + .25)
        for ox, oy in ((0, 0), (1, 0), (0, 1), (1, 1))[:thickness]: np.maximum.at(hair, ((y + oy).astype(int) % S, (x + ox).astype(int) % S), f.astype('f4'))
draw(26000, 20, 90, .55, 2); draw(5000, 60, 200, .9, 3); draw(260, 120, 420, 1.5, 4); hair = gaussian_filter(hair, .7, mode='wrap')
# Little balls where it has been slept on
pill = np.zeros((S, S)); yy, xx = np.mgrid[-14:15, -14:15]
for _ in range(330): x, y, r = rng.integers(0, S), rng.integers(0, S), rng.uniform(4, 11); k = np.exp(-(xx ** 2 + yy ** 2 * rng.uniform(.6, 1.5)) / r ** 2) * rng.uniform(.4, 1); pill[np.ix_((y + np.arange(-14, 15)) % S, (x + np.arange(-14, 15)) % S)] = np.maximum(pill[np.ix_((y + np.arange(-14, 15)) % S, (x + np.arange(-14, 15)) % S)], k)
felt = gaussian_filter(rng.normal(size=(S, S)), 2.2, mode='wrap'); felt /= felt.std()
H = H + hair * .75 + pill * (.7 + .3 * felt) + .10 * felt; lo, hi = np.percentile(H, [.3, 99.7]); H = np.clip((H - lo) / (hi - lo), 0, 1)
small = lambda A: np.asarray(Image.fromarray(A.astype('f4')).resize((OUT, OUT), Image.BOX)); h = small(H)
Image.fromarray((h * 255).astype('u1')).save(HERE + '/out/b-wool_r.png'); print('height', np.percentile(h, [5, 25, 50, 75, 95]).round(2))
