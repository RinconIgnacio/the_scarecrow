"""Paint and geometry of the bed: out/b-bunk_n.png (folds of sheet, shirt and pillow), out/b-bunk-foot.png, out/b-bunk-foot_n.png, out/b-bunk.glb.   python paint.py
Needs out/foot.npz from foot.py. Game axes: x across, y up from the mattress, z from the pillow to the feet, so (x, y, z) = (X, Z, -Y)."""
import os, sys; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../her']
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from kitpaint import *
game = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); tris = lambda f: np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
W, HT = 1024, 1024; sheet_n = np.zeros((HT, W, 3), 'u1'); sheet_n[:] = [128, 128, 255]; prims = []
g = np.random.default_rng(8)
def creases(h, w, m, lines, wide=1.4, high=.8):
    """Folds in cloth that lies: each a bent line (x, y, way, length, width, height, bend) in metres, steep on one side and long on the other, running out at both ends."""
    H = np.zeros((h, w)); 
    for x, y, way, l, r, a, bend in lines:
        r *= wide; a *= high
        t = np.linspace(0, 1, 26); ang = way + bend * (t - .5) + .25 * np.sin(t * 7 + x * 40) * min(1, .2 / l); px = x + np.cumsum(np.cos(ang)) * l / 26; py = y + np.cumsum(np.sin(ang)) * l / 26; R = r * 4; x0, x1 = int(max(0, (px.min() - R) / m)), int(min(w, (px.max() + R) / m + 1)); y0, y1 = int(max(0, (py.min() - R) / m)), int(min(h, (py.max() + R) / m + 1))
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) * m, np.arange(y0, y1) * m); d2 = np.full(X.shape, 9.); s = np.zeros_like(X); sd = np.zeros_like(X)
        for i in range(25):
            ex, ey = px[i + 1] - px[i], py[i + 1] - py[i]; q = np.clip(((X - px[i]) * ex + (Y - py[i]) * ey) / (ex * ex + ey * ey), 0, 1); dx, dy = X - px[i] - ex * q, Y - py[i] - ey * q; d = dx * dx + dy * dy; n = d < d2; d2 = np.where(n, d, d2); s = np.where(n, (i + q) / 25, s); sd = np.where(n, np.sign(ex * dy - ey * dx), sd)
        k = np.sin(np.clip(s, 0, 1) * np.pi) ** .8; d = np.sqrt(d2) / (r * np.where(sd > 0, .7, 1.5) * (.35 + .65 * k)); H[y0:y1, x0:x1] += a * k * (np.exp(-d * d) - .35 * np.exp(-(d - 2) ** 2))
    return H
def slopes(H, m, x0, y0, rim=6):
    """Into its corner of the picture, flat at the rim."""
    h, w = H.shape; sx, sy = bumps(gaussian_filter(H, .8), m); e = lambda n: np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / rim); f = e(h)[:, None] * e(w)[None]; sheet_n[y0:y0 + h, x0:x0 + w] = pack(np.stack([-sx * f, -sy * f, np.ones_like(sx)], -1)); print('slopes', np.abs(sx).mean().round(3), np.percentile(np.abs(sx), 98).round(2))
U = g.uniform
# The sheet, two metres along the picture: the feet are on its left. Pulled together under her back and her hips, and towards the corners
def restless():
    for x, y, n in ((1.62, .55, 26), (1.05, .55, 34), (.45, .52, 18)):
        for _ in range(n): a = U(0, 6.283); r = U(.10, .26); yield x + np.cos(a) * r, y + np.sin(a) * r * .8, a + U(-.5, .5), U(.10, .42), U(.004, .011), U(.0016, .0050), U(-.7, .7)
    for x, y in ((.02, .02), (1.98, .02), (.02, 1.08), (1.98, 1.08)):
        for _ in range(9): a = np.arctan2(.55 - y, 1 - x) + U(-.7, .7); yield x + np.cos(a) * .04, y + np.sin(a) * .04, a, U(.12, .5), U(.004, .010), U(.002, .005), U(-.3, .3)
    for _ in range(70): yield U(0, 2), U(0, 1.1), U(0, 6.283), U(.08, .5), U(.003, .012), U(.0008, .0032), U(-1, 1)
m = 2 / 1024; slopes(creases(560, 1024, m, restless(), 1.8, .8), m, 0, 0)
def lump(name, V, F, at, n=None): prims.append(dict(pos=game(V), nor=game(normals(V, F) if n is None else n), uv=at, tri=F, mat=0, name=name))
# The pillow: a bag with four ears, and the hollow of a head that has just been there
nx, ny, sx, sy = 34, 24, .72, .47; gx, gy = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, ny)); gx, gy = np.sin(gx * np.pi / 2) * .5 + gx * .5, np.sin(gy * np.pi / 2) * .5 + gy * .5
def bag(x, y): px = x * sx / 2 * (1 - .10 * (1 - y * y) * x * x); py = y * sy / 2 * (1 - .09 * (1 - x * x) * y * y); t = np.maximum(0, (1 - x ** 4) * (1 - y ** 4)) ** .55; return px, py, t
def crown(px, py, t): return .072 * t - .050 * np.exp(-((px / .115) ** 2 + ((py + .02) / .12) ** 2)) * t + .010 * np.exp(-((np.hypot(px / .19, (py + .02) / .17) - 1) / .25) ** 2) * t
px, py, t = bag(gx, gy); V, F, UV = [], [], []; X0, Y0, w, h = 0, 560, 464, 304
for s in (1, -1): V.append(np.stack([px, py, .062 + np.where(s > 0, crown(px, py, t), -.060 * np.minimum(1, t * 1.6))], -1).reshape(-1, 3)); I = np.arange(nx * ny).reshape(ny, nx) + (0 if s > 0 else nx * ny); a, b, c, d = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); F.append(np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])[:, ::s]); UV.append(np.stack([(X0 + 2 + (px / sx + .5) * (w - 4)) / W, 1 - (Y0 + 2 + (.5 - py / sy) * (h - 4)) / 960], -1).reshape(-1, 2))
def slept():
    cx, cy = sx / 2, sy / 2 + .02
    for _ in range(34): a = U(0, 6.283); yield cx + np.cos(a) * .11, cy + np.sin(a) * .10, a + U(-.35, .35), U(.06, .19), U(.004, .009), U(.0018, .0050), U(-.5, .5)
    for x, y in ((.02, .02), (sx - .02, .02), (.02, sy - .02), (sx - .02, sy - .02)):
        for _ in range(8): a = np.arctan2(cy - y, cx - x) + U(-.6, .6); yield x, y, a, U(.08, .20), U(.004, .008), U(.002, .005), U(-.4, .4)
    for _ in range(22): yield U(0, sx), U(0, sy), U(0, 6.28), U(.04, .16), U(.003, .007), U(.0008, .0026), U(-1, 1)
m = sx / w; slopes(creases(h, w, m, slept()), m, X0, Y0); lump('pillow', np.concatenate(V), np.concatenate(F), np.concatenate(UV))
# A T-shirt over her body: the skin's own shape, smoothed until it spans what lies between
from human import human
hu = human(); v = hu['v']; arm = np.zeros(len(v))
for k, l in hu['w'].items():
    if k.startswith(('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')):
        for i, x in l.items(): arm[i] += x
up, low = (np.array(hu['bone'][k][0]) for k in ('upperarm_l', 'lowerarm_l')); d = (low - up) / np.linalg.norm(low - up); q = v * 1; q[:, 0] = np.abs(q[:, 0]); neck = np.array(hu['bone']['neck_01'][0]); r = np.hypot(v[:, 0], (v[:, 2] - neck[2] - .012 + .55 * np.maximum(0, -v[:, 1] - .01)) * .9 ); keep = (v[:, 2] > 1.0) & (arm < .35) & ((q - up) @ d < .17) & (v[:, 2] < 1.50); print('neck', neck.round(3))
FS = [f[1] for f in hu['faces'] if f[0] == 'body' and all(keep[i] for i in f[1])]; used = np.unique([i for f in FS for i in f]); at = {i: k for k, i in enumerate(used)}; F = tris(np.array([[at[i] for i in f] for f in FS])); P = v[used]; N0 = normals(P, F); P0 = P + N0 * .006; P = P0.copy(); nb = [set() for _ in used]
for f in F:
    for i in f: nb[i] |= set(f) - {i}
nb = [np.array(sorted(s)) for s in nb]
for _ in range(14): P = P * .4 + .6 * np.stack([P[b].mean(0) for b in nb]); d = ((P - P0) * N0).sum(1); P += N0 * np.maximum(0, -d)[:, None]
P = np.stack([P[:, 0], P[:, 2] - 1.59 - .28, -P[:, 1]], 1); P[:, 2] += .062; F = F if normals(P, F)[P[:, 2].argmax(), 2] > 0 else F[:, ::-1]; N = normals(P, F); f = N[F][:, :, 2].max(1) > -.35; use, inv = np.unique(F[f], return_inverse=True); P, N, F = P[use], N[use], inv.reshape(-1, 3)
E = {(a, b) for f in F for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; rim = [e for e in E if e[::-1] not in E and P[list(e), 1].min() > -.41 and abs(P[e[0], 0]) < .09]; c = np.array([P[a] for a, b in rim]).mean(0) + (0, .012, .012); F = np.concatenate([F, [(b, a, len(P)) for a, b in rim]]); P = np.concatenate([P, [c]]); N = normals(P, F) # the throat is closed: she can look down at herself
print('shirt', P.min(0).round(3), P.max(0).round(3), len(F))
X0, Y0, w, h = 468, 560, 400, 400; S_ = .62; top = P[:, 1].max(); UV = np.stack([(X0 + w / 2 + np.clip(P[:, 0] / S_, -.49, .49) * w) / W, 1 - (Y0 + np.clip((top - P[:, 1]) / S_, .01, .99) * h) / 960], -1)
def worn():
    for s in (-1, 1):
        for _ in range(16): a = np.pi / 2 - s * U(.2, 1.3) if s < 0 else np.pi / 2 + U(.2, 1.3); yield .31 + s * U(.14, .20), U(.08, .20), a, U(.08, .24), U(.004, .009), U(.002, .0055), U(-.5, .5) # from the armpits down to the middle
    for _ in range(22): yield .31 + U(-.17, .17), U(.18, .42), U(-.35, .35) + (0 if U(0, 1) > .4 else 1.4), U(.07, .24), U(.004, .010), U(.0015, .0045), U(-.6, .6)
    for _ in range(12): a = U(.4, 2.7); yield .31 + np.cos(a) * .10, .03 + np.sin(a) * .09, a, U(.05, .13), U(.003, .006), U(.0012, .003), U(-.4, .4)
m = S_ / w; H = creases(h, w, m, worn()); slopes(H, m, X0, Y0); lump('shirt', P, F, UV, N)
Image.fromarray(sheet_n[:960]).save(H_ + '/out/b-bunk_n.png'); 
# ---- The foot. x to her left, y towards her head (so the sole looks to -y), z up to the toes
z = np.load(H_ + '/out/foot.npz'); L, T = z['l'], z['t']; V, N = (np.stack([z[k][:, 0], z[k][:, 2], -z[k][:, 1]], 1) for k in 'vn'); S = 768; key, inv = np.unique(np.round(np.c_[L, z['uv1'] * 1e5]).astype('i8'), axis=0, return_inverse=True); inv = inv.reshape(-1); first = np.zeros(len(key), int); first[inv] = np.arange(len(inv)); pos, nor, uv, uv0 = V[L[first]], N[L[first]], z['uv1'][first], z['uv0'][first]; tri = inv[T]
m, hit = raster(uv, tri, np.concatenate([pos, nor, uv0], 1), S, S); m = bleed(m, hit); P, Nn, U0 = m[..., :3], unit(m[..., 3:6]), m[..., 6:]; mpp = np.median([np.linalg.norm(pos[t[1]] - pos[t[0]]) / max(1e-9, np.linalg.norm(uv[t[1]] - uv[t[0]]) * S) for t in tri]); print('foot', len(tri), 'triangles', round(mpp * 1e3, 2), 'mm a pixel, used', hit.mean().round(2))
import os.path; D = os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/user_default/mpfb/data/textures/mpfb_toenails.jpg'); look = lambda f, mode: [np.asarray(Image.open(f).convert(mode), 'f4')][0]
fl = look(H_ + '/../her/out/flesh.jpg', 'RGB'); s = fl.shape[0]; col = lin(np.stack([map_coordinates(fl[..., k], [(1 - U0[..., 1]) * (s - 1), U0[..., 0] * (s - 1)], order=1, mode='nearest') for k in range(3)], -1)); na = look(D, 'L') / 255; s = na.shape[0]; nail = map_coordinates(na, [(1 - U0[..., 1]) * (s - 1), U0[..., 0] * (s - 1)], order=1); nail = step(.35, .65, nail); print('nails', nail[hit].mean().round(4))
X, Y, Z = P[..., 0], P[..., 1], P[..., 2] + .068; back = Nn[..., 1] * .92 + Nn[..., 2] * .38 * step(.03, .0, Y); n1, n2, n3 = noise(P, 22, 1, 3), noise(P, 70, 2, 3), noise(P, 420, 3, 2)
print('axes', P[hit].min(0).round(3), P[hit].max(0).round(3)); np.savez_compressed(H_ + '/out/foot-map.npz', P=P, N=Nn, hit=hit, nail=nail, col=col)
lum = col.mean(-1); wide = gaussian_filter(lum * hit, 22) / np.maximum(gaussian_filter(hit * 1., 22), .02); col = np.array([.255, .150, .110]) * np.clip(lum / wide, .55, 1.5)[..., None] ** 1.2; up = step(.1, .6, back); low = step(.1, .6, -back); toe = step(.165, .185, Z)
H = np.zeros((S, S)); red = .35 * step(.0, .5, n1); red = np.maximum(red, low * step(.03, -.0, Z) * .8); red = np.maximum(red, low * np.exp(-((Z - .115) / .028) ** 2) * .75); red = np.maximum(red, toe * (.45 + .4 * n2)); red = np.maximum(red, np.exp(-(((np.abs(X) - .034) / .012) ** 2 + ((Z - .012) / .016) ** 2)) * .6)
# Sinews from the ankle to every toe, and veins across them
for i in range(5):
    x1 = -.036 + i * .0185; t = np.clip((Z - .035) / .115, 0, 1); d = X - (-.012 * (1 - t) + x1 * t); H += .0011 * np.exp(-(d / .0036) ** 2) * up * step(.05, .4, t) * step(1.0, .78, t)
for a, b, w in ((.010, .020, 1), (-.020, .004, 2), (.026, -.006, 3)):
    t = np.clip((Z - .02) / .11, 0, 1); d = X - (a * (1 - t) + b * t + .007 * np.sin(t * 9 + w * 2) + .0012 * n2); v = np.exp(-(d / .0016) ** 2) * up * step(0, .15, t) * step(1, .8, t); H += .0007 * v; col = mix(col, col * [.72, .86, 1.0], .5 * np.exp(-(d / .0026) ** 2) * up * step(0, .15, t) * step(1, .8, t))
cr = lambda q, w: np.exp(-(q / w) ** 2); lines = sum(cr(Z - z0 + .003 * np.sin(X * 90 + k) + .0016 * n2, .0006) * a for k, (z0, a) in enumerate(((.040, .5), (.052, .8), (.061, .6), (.074, .9), (.086, .5), (.098, .7), (.146, 1), (.152, .8)))); H -= .0006 * lines * low; joint = sum(cr(Z - z0 + .0012 * n2 + .002 * np.sin(X * 260), .0005) * a for z0, a in ((.176, .7), (.1785, 1), (.181, .7), (.150, .5), (.1525, .6))); H -= .0003 * joint * up; ink = lines * low * .5 + joint * up * .4
cell = np.abs(noise(P, 480, 31)) + np.abs(noise(P, 760, 32)); H += .00012 * np.minimum(cell, .5) * (1 - nail) + .00006 * n3; H += .0011 * nail
col = mix(col, col * [1.10, .70, .64], np.clip(red, 0, 1) * .6); col = mix(col, col * [.88, .95, 1.04], .5 * step(0, .5, -n1)); col *= (1 + .09 * n3 + .10 * n2)[..., None]; col = mix(col, col * .55, np.clip(ink, 0, 1) * .8)
rim = np.clip(gaussian_filter(nail, 3) * (1 - nail) * 3, 0, 1); col = mix(col, np.array([.30, .20, .165]) * (1 + .06 * n3)[..., None], nail * .85); col *= (1 - .5 * rim)[..., None]; H -= .0004 * rim
sx, sy = bumps(H, mpp); Image.fromarray(pack(np.stack([-sx, -sy, np.ones_like(sx)], -1))).save(H_ + '/out/b-bunk-foot_n.png'); Image.fromarray((srgb(col) * 255 + .5).astype('u1')).save(H_ + '/out/b-bunk-foot.png')
# The calf goes on to where the wool begins, with the colour of its last ring
q = [tuple(v) for v in np.round(pos * 1e5).astype(int)]; E = {(q[a], q[b]): (a, b) for t in tri for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; rim = [e for k, e in E.items() if k[::-1] not in E and pos[list(e), 1].min() > .09]; c = np.mean([pos[a] for a, _ in rim], 0); print('rim', len(rim), 'at', c.round(3)); at = sorted({i for e in rim for i in e}); no = {i: k for k, i in enumerate(at)}; last = at; base = pos[at]; bn = nor[at]
for y, s in ((.03, 1.02), (.07, 1.06), (.11, 1.08), (.15, 1.04)):
    r = (base - c) * [s, 1, s] + c + [0, y, 0]; n = len(pos); pos, uv, nor = np.concatenate([pos, r]), np.concatenate([uv, uv[at]]), np.concatenate([nor, unit(bn * [1, .15, 1])]); new = [n + k for k in range(len(at))]; tri = np.concatenate([tri, [t for a, b in rim for t in ((last[no[b]], last[no[a]], new[no[a]]), (last[no[b]], new[no[a]], new[no[b]]))]]); last = new
prims.append(dict(pos=game(pos), nor=game(nor), uv=uv, tri=tri, mat=0, name='foot'))
glb(H_ + '/out/b-bunk.glb', [], prims, {}, [dict(name='plain')]); print({p['name']: len(p['tri']) for p in prims})
