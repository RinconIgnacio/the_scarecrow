"""Step 2b. Which points are leg and which are coat. A leg is thick all the way through; the coat is a thin wall.   uv run --with numpy --with scipy skin2b_legs.py"""
import numpy as np, os
from scipy import ndimage as ni
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); F = np.fromfile(O + 'fine.pos', '<f4').reshape(-1, 3); P = np.fromfile(O + 'low.pos', '<f4').reshape(-1, 3)
c, z0, dz = .003, .08, .004; n = 302; N = (320, 170); lo = np.array([-.48, -.255]); V = np.zeros((n, *N), bool); F = F[(F[:, 2] < 1.29) & (F[:, 2] > .07) & (abs(F[:, 0]) < .47)]
disc = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + .3
for i in range(n):
    p = F[abs(F[:, 2] - z0 - i * dz) < .0014]; g = np.zeros(N, bool); ij = ((p[:, :2] - lo) / c).astype(int); g[ij[:, 0], ij[:, 1]] = 1
    solid = ni.binary_fill_holes(ni.binary_closing(g, np.ones((3, 3)))); core = ni.binary_opening(solid, disc(8)); leg = ni.binary_dilation(core, disc(2))
    low = min(1, max(0, (.42 - z0 - i * dz) / .06)) # trouser ends hang loose round the ankle
    if low > 0: leg |= ni.binary_dilation(core, disc(int(1 + 13 * low)))
    V[i] = leg
V = ni.binary_closing(V, np.ones((5, 1, 1))); i = np.clip(((P[:, 2] - z0) / dz).round().astype(int), 0, n - 1); ij = np.clip(((P[:, :2] - lo) / c).astype(int), 0, np.array(N) - 1); part = np.where(V[i, ij[:, 0], ij[:, 1]], 1, 2); part[P[:, 2] < .1] = 1; part[(P[:, 2] > 1.27) | ((abs(P[:, 0]) > .44) & (P[:, 2] > .8)) | ((P[:, 2] > 1.0) & (abs(P[:, 0]) > .36))] = 0
T = np.fromfile(O + 'low.tri', '<u4').reshape(-1, 3)
for _ in range(3): # a lone point among the others is a mistake
    s = np.zeros((len(P), 3)); [np.add.at(s, (T[:, a], part[T[:, b]]), 1) for a in range(3) for b in range(3) if a != b]; k = s[:, 1:].argmax(1) + 1; flip = (part > 0) & (s[:, 1:].max(1) > .8 * s.sum(1)); part = np.where(flip, k, part)
part.astype('B').tofile(O + 'low.part'); m = [len(set(part[t]) & {1, 2}) == 2 for t in T]; print(np.bincount(part), 'touching triangles', sum(m))
