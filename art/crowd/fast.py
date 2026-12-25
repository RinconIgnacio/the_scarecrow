"""fast.c for numpy. Built when it is missing or older than its source."""
import ctypes as C, os, subprocess
import numpy as np
ME = os.path.dirname(os.path.abspath(__file__)); OUT = ME + '/out/'; LIB = OUT + 'fast.dylib'; os.makedirs(OUT, exist_ok=True)
if not os.path.exists(LIB) or os.path.getmtime(LIB) < os.path.getmtime(ME + '/fast.c'): T_ = f'{LIB}.{os.getpid()}'; subprocess.run(['cc', '-O3', '-march=native', '-ffast-math', '-shared', '-o', T_, ME + '/fast.c'], check=True); os.replace(T_, LIB) # several may start at once
L = C.CDLL(LIB); F = lambda a: None if a is None else a.ctypes.data_as(C.POINTER(C.c_float)); I = lambda a: a.ctypes.data_as(C.POINTER(C.c_int)); f32 = lambda a: np.ascontiguousarray(a, 'f4'); i32 = lambda a: np.ascontiguousarray(a, 'i4'); R = C.c_float
def tris(F_): F_ = np.asarray(F_); return F_ if F_.shape[1] == 3 else np.concatenate([F_[:, [0, 1, 2]], F_[:, [0, 2, 3]]])
def near(v, F_, p, far=.2):
    """-> triangle (into tris(F_)), weights, distance (minus: inside)"""
    v, t, p = f32(v), i32(tris(F_)), f32(p); m = len(p); tri, w, d = np.empty(m, 'i4'), np.zeros((m, 3), 'f4'), np.empty(m, 'f4'); L.near_(len(v), F(v), len(t), I(t), m, F(p), R(far), I(tri), F(w), F(d)); return tri, w, d
def sky(v, F_, p, N, rays=64, far=.3, lift=.004, soft=True):
    v, t, p, N = f32(v), i32(tris(F_)), f32(p), f32(N); o = np.empty(len(p), 'f4'); L.sky(len(v), F(v), len(t), I(t), len(p), F(p), F(N), rays, R(far), R(lift), int(soft), F(o)); return o
def sim(x, w, e, r, c, body, bt, bo, steps=1800, dt=1 / 900, go=.55, g=(0, -9.8, 0), air=1., rub=.5, self=0., wind=None, pins=None, vel=None, every=0):
    """body: (K, m, 3) pictures of what the cloth lies on. pins: (which, (K, k, 3), how strong). -> where it is, how fast, the way there"""
    x, w, e, r, c, body, bt, bo, g = f32(x).copy(), f32(w), i32(e), f32(r), f32(c), f32(body), i32(tris(bt)), f32(bo), f32(g); K, m = body.shape[:2]; v = np.zeros_like(x) if vel is None else f32(vel).copy(); pi, pt, pk = (i32(pins[0]), f32(pins[1]), f32(pins[2])) if pins else (i32([]), f32(np.zeros((K, 0, 3))), f32([])); out = np.empty((steps // every, len(x), 3), 'f4') if every else None; wind = None if wind is None else f32(wind)
    k = L.sim(len(x), F(x), F(v), F(w), len(e), I(e), F(r), F(c), len(pi), I(pi), F(pt), F(pk), K, m, F(body), len(bt), I(bt), F(bo), int(steps), R(dt), R(go), F(g), R(air), R(rub), R(self), F(wind), every, F(out))
    if k < 0: raise RuntimeError('the cloth has blown up')
    return x, v, out
def raster(uv, attr, w, h, out=None, sure=None):
    """uv (m, 3, 2) in pixels, y down; attr (m, 3, a) -> picture (h, w, a), which pixels were hit"""
    uv, attr = f32(uv), f32(attr); a = attr.shape[2]; out = np.zeros((h, w, a), 'f4') if out is None else out; sure = np.zeros((h, w), 'f4') if sure is None else sure; L.raster(len(uv), F(uv), a, F(attr), w, h, F(out), F(sure)); return out, sure > 0
def look(v, t, N, col, eye, to, wide=30, size=(500, 800), lamp=(2., 3., 3.), power=14, warm=(1, .86, .66), sky_=(.10, .11, .14), up=(0, 1, 0)):
    """A picture (h, w, 3) uint8. N and col per corner (m, 3, 3) or per point. wide: how high the picture is, in degrees"""
    v, t = f32(v), i32(t); N, col = (f32(a if a.ndim == 3 else a[t]) for a in (np.asarray(N, 'f4'), np.asarray(col, 'f4'))); eye, to = np.array(eye, float), np.array(to, float); A = to - eye; A /= np.linalg.norm(A); X = np.cross(A, up); X /= np.linalg.norm(X); Y = np.cross(X, A); o = np.zeros((size[1], size[0], 3), 'f4'); o[:] = .02
    L.look(len(v), F(v), len(t), I(t), F(N), F(col), F(f32(np.r_[eye, X, Y, A])), R(.5 / np.tan(np.radians(wide / 2))), size[0], size[1], F(f32(lamp)), F(f32(np.array(warm) * power)), F(f32(np.array(sky_))), F(o)); o = o / (1 + .35 * o); return (np.where(o < .0031308, o * 12.92, 1.055 * np.clip(o, 0, 1) ** (1 / 2.4) - .055) * 255).clip(0, 255).astype('u1')
