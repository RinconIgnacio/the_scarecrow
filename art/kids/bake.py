"""From fine to coarse: every little face of a fine mesh is laid into a picture, and its normals are written in the frame that three.js makes out of the derivatives of uv. For skin.py and sew.py. Pixels count from the top left, uv from the bottom left."""
import subprocess, os, sys
ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/../her']
import numpy as np
from kitpaint import raster, bleed, noise, lin, srgb
from scipy.ndimage import gaussian_filter as blur
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
class Maps:
    """Averages what lies on fine quads into pictures: w wide, h high, n numbers a pixel"""
    def __init__(s, w, h, n): s.wh = w, h; s.a = np.zeros((w * h, n)); s.w = np.zeros(w * h)
    def lay(s, px, F, A, M=2):
        """px (m,4,2): where the corners lie, F (m,4): which points they are, A: what the points know"""
        g = (np.arange(M) + .5) / M; a, b = [q.ravel() for q in np.meshgrid(g, g)]; W, H = s.wh
        for w in np.stack([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b], 1):
            p = (px * w[None, :, None]).sum(1) - .5; v = (A[F] * w[None, :, None]).sum(1); i, j = np.floor(p).astype(int).T; fx, fy = (p - np.floor(p)).T
            for di, dj in ((0, 0), (1, 0), (0, 1), (1, 1)): x, y, k = i + di, j + dj, (fx if di else 1 - fx) * (fy if dj else 1 - fy); ok = (x >= 0) & (x < W) & (y >= 0) & (y < H) & (k > 1e-3); q = y[ok] * W + x[ok]; s.w += np.bincount(q, k[ok], W * H); [s.a.__setitem__((slice(None), c), s.a[:, c] + np.bincount(q, k[ok] * v[ok, c], W * H)) for c in range(v.shape[1])]
    def done(s): W, H = s.wh; hit = (s.w > .05).reshape(H, W); return bleed((s.a / np.maximum(s.w, 1e-9)[:, None]).reshape(H, W, -1), hit), hit
def frame(pos, nor, uv, tri, W, H):
    """The frame of three.js at every pixel: cross(e2, N) du1 + cross(N, e1) du2 and the same for v, both over the longer of the two -> dict"""
    e1, e2, d1, d2 = (q[tri[:, k]] - q[tri[:, 0]] for q in (pos, uv) for k in (1, 2)); per = lambda x: np.repeat(x, 3, 0); ar = np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1, keepdims=True), 1e-12)
    at, on = raster(uv[tri.ravel()], np.arange(3 * len(tri)).reshape(-1, 3), np.c_[nor[tri.ravel()], per(e1), per(e2), per(d1), per(d2), per(ar)].astype('f4'), W, H); at = bleed(at, on).astype(float); N = unit(at[..., :3]); E1, E2, D1, D2 = at[..., 3:6], at[..., 6:9], at[..., 9:11], at[..., 11:13]
    T, B = (np.cross(E2, N) * D1[..., k:k + 1] + np.cross(N, E1) * D2[..., k:k + 1] for k in (0, 1)); big = np.maximum(np.sqrt(np.maximum((T ** 2).sum(-1), (B ** 2).sum(-1))), 1e-12)[..., None]; return dict(N=N, T=T / big, B=B / big, on=on, per=(big / at[..., 13:])[..., 0]) # per: uv in a metre
def slopes(f, n, h=None, most=.86):
    """The normals n as (x, y) in the frame f; h: heights in metres pressed in on top"""
    T, B, N = f['T'], f['B'], f['N']; tt, bb, tb, nt, nb = ((a * b).sum(-1) for a, b in ((T, T), (B, B), (T, B), (n, T), (n, B))); det = np.maximum(tt * bb - tb * tb, 1e-4); a, b = (nt * bb - nb * tb) / det, (nb * tt - nt * tb) / det
    if h is not None: gy, gx = np.gradient(h); a, b = a - gx * h.shape[1] * f['per'], b + gy * h.shape[0] * f['per']
    v = unit(np.stack([a, b, np.maximum((n * N).sum(-1), .25)], -1)); l = np.hypot(v[..., 0], v[..., 1]); return v[..., :2] * np.where(l > most, most / np.maximum(l, 1e-6), 1)[..., None]
def fewer(pos, uv, tri, target, name, *flags):
    """The same corners, fewer triangles"""
    if target >= len(tri): return tri
    d = ME + '/out/simp/' + name; os.makedirs(d, exist_ok=True); u, i = np.unique(tri, return_inverse=True); pos[u].astype('f4').tofile(d + '/pos.f32'); uv[u].astype('f4').tofile(d + '/uv.f32'); i.reshape(-1).astype('u4').tofile(d + '/tri.u32'); print(name, subprocess.run(['node', ME + '/simp.mjs', d, str(target), *flags], capture_output=True, text=True, check=True).stdout.strip()); return u[np.fromfile(d + '/out.u32', 'u4').reshape(-1, 3)]
def corners(P, F, U, tag=None):
    """Quads F over points P with a place in the picture for every corner U (m,4,2) in 0..1 -> dict: src (which point), uv, tri, tag. Cut across the shorter way"""
    a, b, c, d = P[F].transpose(1, 0, 2); one = np.linalg.norm(a - c, axis=1) <= np.linalg.norm(b - d, axis=1); T = np.where(one[:, None, None], np.array([[0, 1, 2], [0, 2, 3]]), np.array([[0, 1, 3], [1, 2, 3]])); r = np.arange(len(F))[:, None, None]; tp, tu = F[r, T].reshape(-1), U[r, T].reshape(-1, 2); tg = np.repeat(tag if tag is not None else np.zeros(len(F), int), 6)
    q, first, inv = np.unique(np.c_[tp, np.round(tu * 32768), tg], axis=0, return_index=True, return_inverse=True); tri = inv.reshape(-1, 3); g = P[tp[first]][tri]; ok = np.linalg.norm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]), axis=1) > 1e-12; return dict(src=tp[first], uv=tu[first], tri=tri[ok], tag=tg[first])
