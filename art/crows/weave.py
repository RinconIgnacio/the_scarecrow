"""Step 0. Sacking, spun and woven here: colour and bumps, 1024 square, without a seam.   python weave.py"""
import numpy as np, os
from scipy import ndimage as ni
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); N, T = 1024, 64; r = np.random.default_rng(3); y, x = np.mgrid[0:N, 0:N] / N
def cloud(s, seed): g = np.random.default_rng(seed).normal(size=(N, N)); g = ni.gaussian_filter(g, s, mode='wrap'); return g / g.std()
def yarns(u, v, seed): # threads running along v, one every 1/T of u
    q = np.random.default_rng(seed); wob = ni.gaussian_filter1d(q.normal(size=(T, N)), 40, axis=1, mode='wrap'); wob /= wob.std(); fat = ni.gaussian_filter1d(q.normal(size=(T, N)), 14, axis=1, mode='wrap'); fat /= fat.std(); tone = q.normal(size=T); base = q.normal(size=T) * .12
    uu = u * T; best = np.full(u.shape, -1.); idx = np.zeros(u.shape, int); vi = (v * N).astype(int) % N
    for d in (-1, 0, 1):
        k = (np.floor(uu).astype(int) + d); kk = k % T; c = k + .5 + wob[kk, vi] * .10 + base[kk]; w = (.40 + .055 * fat[kk, vi]) * (1 + .12 * tone[kk]); h = 1 - ((uu - c) / w) ** 2; m = h > best; best = np.where(m, h, best); idx = np.where(m, kk, idx)
    return np.sqrt(np.clip(best, 0, 1)), idx, tone[idx], best > 0
hx, ix, tx, ox = yarns(x, y, 1); hy, iy, ty, oy = yarns(y, x, 2); wave = np.cos(np.pi * (x * T - .5)) * np.cos(np.pi * (y * T - .5)) # over and under
H1 = np.where(ox, hx * .7 + .42 * wave * np.sign(np.cos(0)), -1); H2 = np.where(oy, hy * .7 - .42 * wave, -1); up = H1 > H2; H = np.maximum(np.maximum(H1, H2), -.55); hole = ~(ox | oy)
fib = np.where(up, np.sin((y * T * 7 + x * T * 2.2) * 2 * np.pi * 1), np.sin((x * T * 7 + y * T * 2.2) * 2 * np.pi * 1)); fib = fib * .5 + ni.gaussian_filter(r.normal(size=(N, N)), .7, mode='wrap') * .9; H = H + fib * .06 * ~hole; H = ni.gaussian_filter(H, .8, mode='wrap')
tone = np.where(up, tx, ty) * .055 + cloud(50, 5) * .045 + cloud(9, 6) * .03; L = (.66 + .22 * np.clip(H, -.5, 1) + tone + fib * .035) * np.where(hole, .22, 1); L = ni.gaussian_filter(L, .6, mode='wrap'); C = np.stack([L * .80, L * .69, L * .52], 2); C *= (1 + cloud(24, 8)[..., None] * np.array((.02, .0, -.03)))
Image.fromarray((np.clip(C, 0, 1) * 255).astype('B')).save(W + 'burlap.png'); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * 2.6; gy = (np.roll(H, 1, 0) - np.roll(H, -1, 0)) * 2.6; n = np.stack([-gx, -gy, np.ones_like(H)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype('B')).save(W + 'burlap_n.png')
a = Image.open(W + 'burlap.png').crop((0, 0, 400, 400)); b = Image.open(W + 'burlap_n.png').crop((0, 0, 400, 400)); o = Image.new('RGB', (1210, 400)); o.paste(a, (0, 0)); o.paste(b, (405, 0)); o.paste(Image.open(W + 'burlap.png').resize((400, 400)), (810, 0)); o.save(W + 'see-weave.jpg')
