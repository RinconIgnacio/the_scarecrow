"""Cleans the baked light and lays the sheets into one grey picture. Values are the root of value / TOP.   python light.py cab|cargo [tile]   cab: 3 x 2, dash radio sky / road shade edge. cargo: 2 x 1, bulb and back windows"""
import numpy as np, sys, os, time
from PIL import Image
W = os.path.dirname(os.path.abspath(__file__)) + '/out/'; CAB = sys.argv[1] == 'cab'; T = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; TOP = dict(dash=1.6, radio=.7, sky=1.2, road=.7, shade=1, edge=1) if CAB else dict(bulb=1.2, pane=.5); PRE, COLS, NAME = ('l-', 3, 'v-light_r') if CAB else ('c-', 2, 'v-cargo_r'); t0 = time.time()
G = np.load(W + PRE + 'place.npy').astype(np.float32); P, N = G[..., :3], G[..., 3:]; M = (N > -.99).any(2).astype(np.float32); N = N / np.maximum(np.linalg.norm(N, axis=2), 1e-6)[..., None]
L = np.stack([np.load(f'{W}{PRE}{n}.npy') for n in TOP], 2).astype(np.float32); L[..., 5:] = np.clip((1 - L[..., 5:]) * 3.2, 0, 1); Q = min(4, L.shape[2]); L = np.minimum(L, [v * 3 for v in TOP.values()]) * M[..., None]; ker = {0: .375, 1: .25, 2: .0625}
def shift(a, y, x):
    b = np.zeros_like(a); h, w = a.shape[:2]; ys, yd = (slice(max(0, y), h + min(0, y)), slice(max(0, -y), h + min(0, -y))); xs, xd = (slice(max(0, x), w + min(0, x)), slice(max(0, -x), w + min(0, -x))); b[yd, xd] = a[ys, xs]; return b
for i in range(Q):  # single stray sparks of the bake
    L[..., i] = np.minimum(L[..., i], 1.6 * np.partition(np.stack([shift(L[..., i], y, x) for y in (-1, 0, 1) for x in (-1, 0, 1) if x or y]), -3, axis=0)[-3] + .004)
for lv, step in enumerate((1, 2, 4)):
    A = np.zeros((*M.shape, Q), np.float32); C = np.zeros((*M.shape, Q), np.float32); R = np.sqrt(L[..., :4]); sig = np.array([.10, .10, .16, .14], np.float32)[:Q] / 2 ** lv
    for y in (-2, -1, 0, 1, 2):
        for x in (-2, -1, 0, 1, 2):
            k = ker[abs(y)] * ker[abs(x)]; m = shift(M, y * step, x * step); d = shift(P, y * step, x * step) - P; n = np.clip((shift(N, y * step, x * step) * N).sum(2), 0, 1); w = k * m * n ** 24 * np.exp(-np.abs((d * N).sum(2)) / .004 - (d * d).sum(2) / (.012 * step) ** 2); q = shift(L[..., :4], y * step, x * step); c = w[..., None] * np.exp(-((np.sqrt(q) - R) / sig) ** 2); A += c * q; C += c
    L[..., :4] = np.where(C > 1e-6, A / np.maximum(C, 1e-6), L[..., :4])
f = L.shape[0] // T; dn = lambda a: a.reshape(T, f, T, f, -1).mean((1, 3)); m = dn(M[..., None]); L = dn(L) / np.maximum(m, 1e-6); m = (m[..., 0] > 0).astype(np.float32)
def fill(a, m):  # empty places take the mean of what lies near: no hard edges, no light leaking in from the side
    if a.shape[0] <= 4: return np.where(m[..., None] > 0, a, (a * m[..., None]).sum((0, 1)) / max(m.sum(), 1))
    h = a.shape[0] // 2; q = m.reshape(h, 2, h, 2).sum((1, 3)); b = (a * m[..., None]).reshape(h, 2, h, 2, -1).sum((1, 3)) / np.maximum(q, 1e-6)[..., None]; b = fill(b, (q > 0).astype(np.float32)); return np.where(m[..., None] > 0, a, b.repeat(2, 0).repeat(2, 1))
L = fill(L, m); out = np.zeros((-(-len(TOP) // COLS) * T, COLS * T), np.uint8)
for i, (n, top) in enumerate(TOP.items()): r = i // COLS; out[r * T:(r + 1) * T, i % COLS * T:(i % COLS + 1) * T] = (np.sqrt(np.clip(L[::-1, :, i] / top, 0, 1)) * 255 + .5).astype(np.uint8)  # row 0 of a bake is its bottom
Image.fromarray(out).save(W + NAME + '.png'); d = W + '../../../assets/tex/' + NAME + '.webp'; Image.fromarray(out).convert('RGB').save(d, quality=80, method=6); print(out.shape, os.path.getsize(d) // 1024, 'KB', round(time.time() - t0, 1), 's')
