# The part of grid.py that needs no Blender.
import numpy as np
SIZE = 2048
def normals(S, closed=False, flip=False):
    a = np.gradient(S, axis=1); b = np.gradient(S, axis=0)
    if closed: a[:, 0] = a[:, -1] = (S[:, 1] - S[:, -2]) / 2
    n = np.cross(a, b); l = np.linalg.norm(n, axis=2, keepdims=True); n = n / np.maximum(l, 1e-9); return -n if flip else n
