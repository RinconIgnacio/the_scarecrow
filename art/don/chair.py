"""The chair of lane sets (../sets/out/chair.npz), in Blender's axes, with the cushion pressed down as he presses it: v, F (triangles). top(x, y): how high its armrests are."""
import os
import numpy as np
SETS = os.path.dirname(os.path.abspath(__file__)) + '/../sets/out/chair.npz'
def chair():
    m = np.load(SETS); P, S = m['chair/P'], m['seat/P'].copy(); x, y, z = S.T; g = lambda a, b, c, d, e: a * np.exp(-((x - b) / c) ** 2 - ((z - d) / e) ** 2); t = np.clip((y - .345) / .08, 0, 1); S[:, 1] -= (g(.050, .068, .078, -.05, .095) + g(.050, -.068, .078, -.05, .095) + g(.026, .105, .075, .24, .15) + g(.026, -.105, .075, .24, .15) + g(.036, 0, .24, 0, .25)) * t * t * (3 - 2 * t)
    v = np.r_[P, S]; return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), np.r_[m['chair/F'], m['seat/F'] + len(P)]
_grid = {}
def top(x, y, side=1, step=.003):
    """The height of the left (1) or right (-1) armrest under a point; -1 where there is none."""
    if side not in _grid:
        v, F = chair(); T = v[F]; k = (T[..., 0] * side > .24).any(1) & (T[..., 1] < .02).any(1) & (T[..., 2] > .5).any(1) & (T[..., 1] > -.5).any(1); T = T[k]; gx, gy = np.arange(.25, .42, step) * side, np.arange(-.47, .02, step); H = np.full((len(gx), len(gy)), -1.)
        for a, b, c in T:
            d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-12: continue
            X, Y = np.meshgrid(gx, gy, indexing='ij'); l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1; m = (l0 > -1e-6) & (l1 > -1e-6) & (l2 > -1e-6); H = np.where(m, np.maximum(H, l0 * a[2] + l1 * b[2] + l2 * c[2]), H)
        _grid[side] = (gx * side, gy, H)
    gx, gy, H = _grid[side]; i = np.round((np.asarray(x) * side - gx[0]) / step).astype(int); j = np.round((np.asarray(y) - gy[0]) / step).astype(int); ok = (i >= 0) & (i < len(gx)) & (j >= 0) & (j < len(gy)); return np.where(ok, H[np.clip(i, 0, len(gx) - 1), np.clip(j, 0, len(gy) - 1)], -1)
