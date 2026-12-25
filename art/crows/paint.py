"""Step 5. Puts the baked parts into three pictures.   python paint.py coat"""
import numpy as np, os, sys, glob
from scipy import ndimage as ni
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); kind = sys.argv[1]; N = 2048; I = {k: np.zeros((N, N, 3), np.float32) for k in ('EMIT', 'DIFFUSE', 'ROUGHNESS', 'NORMAL', 'AO')}; full = np.zeros((N, N), bool)
for f in sorted(glob.glob(f'{W}bake-{kind}-*.npz')):
    d = np.load(f); p = f.split('-')[-1][:-4]; x, y = d['at']
    for k in I: a = np.nan_to_num(d[k].astype(np.float32)); I[k][y:y + a.shape[0], x:x + a.shape[1]] = a
    e = np.pad(d['EMIT'], ((4, 4), (4, 4), (0, 0)), 'edge'); Y, X = max(0, y - 4), max(0, x - 4); e = e[Y - y + 4:N - y + 4, X - x + 4:N - x + 4]; t = I['EMIT'][Y:Y + e.shape[0], X:X + e.shape[1]]; t[:] = np.maximum(t, e) # so that no seam opens in the small pictures
    for k in I: a = d[k]
    if p == 'collar': c = I['DIFFUSE'][y:y + a.shape[0], x:x + a.shape[1]]; c[:] = np.where((c[..., :1] > c[..., 2:] * 1.75), c.mean(2, keepdims=True) * np.array((1.1, .95, .85)) * .8, c) # no skin of his wings
    h, w = a.shape[:2]
    if p.startswith(('head', 'torso', 'bar', 'strap', 'hat', 'peak') + (('collar', 'body', 'sleeve') if kind == 'driver' else ())): full[max(0, y - 4):y + h + 4, max(0, x - 4):x + w + 4] = 1
al = np.clip(I['EMIT'][..., 0], 0, 1); hit = (al > .5) & (I['NORMAL'].sum(2) > .1); near = ni.distance_transform_edt(~hit, return_distances=False, return_indices=True); fill = lambda a: a[near[0], near[1]]
C = fill(np.clip(I['DIFFUSE'], 0, 1)); srgb = np.where(C <= .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-6) ** (1 / 2.4) - .055); nrm = fill(I['NORMAL']) * 2 - 1; nrm *= np.where(nrm[..., 2:] < 0, -1, 1); nrm /= np.maximum(np.linalg.norm(nrm, axis=2, keepdims=True), 1e-6); ao = ni.gaussian_filter(fill(np.clip(I['AO'], 0, 1))[..., 0], 1.2); al = np.where(full, 1, al)
sat = np.clip((srgb[..., 0] / np.maximum(srgb[..., 2], .02) - 1.35) / .5, 0, 1)[..., None]; g = srgb.mean(2, keepdims=True); srgb = srgb + (g * np.array((1.06, .98, .88)) - srgb) * sat * .55 # old sacking is grey more than yellow
if kind == 'coat': b = srgb[:1056, :1196]; b *= 1 - .42 * sat[:1056, :1196]; b = srgb[608:1564, 1892:1964]; q_ = np.random.default_rng(5); g = sum(k * (lambda a: a / a.std())(ni.gaussian_filter(q_.normal(size=b.shape[:2]), s_)) for k, s_ in ((.16, (70, .8)), (.13, (160, 3)), (.10, (30, 9)))); g = np.clip(.55 + g, 0, 1)[..., None]; b[:] = np.array((.46, .38, .29)) + g * np.array((.36, .34, .29)) # and the patch is as old as the coat, the bar is bare pale wood
def soaked(r, dark, seed, top): # something ran down here once and dried
    b = srgb[r[1]:r[3], r[0]:r[2]]; h, w = b.shape[:2]; g = np.random.default_rng(seed); n = lambda a, c: (lambda q: q / q.std())(ni.gaussian_filter(g.normal(size=(h, w)), (a, c))); y = np.linspace(0, 1, h)[:, None]; run = np.clip((n(110, 7) * .5 + n(60, 22) * .7 + (top - y) * 2.6), 0, 1); run = ni.gaussian_filter(run, 1.5); cloud = np.clip(n(26, 26) * .3 + .45, 0, 1); b *= (dark * (1 - .30 * cloud) * (1 - .62 * run))[..., None] * (1 - run[..., None] * np.array((.0, .12, .2)))
if kind == 'coat': soaked((1564, 1052, 1892, 1564), .62, 4, .34)
if kind == 'driver': soaked((4, 4, 1196, 704), .95, 7, .12); soaked((1196, 4, 1660, 704), .95, 8, -.2); soaked((1196, 708, 1884, 1050), .95, 9, 0)
for i, x in enumerate((4, 516, 1028, 1540)): soaked((x, 1196 if i < 2 else 1652, x + 504, 1644 if i < 2 else 2044), .92, 20 + i, .02)
rgba = np.dstack([srgb, np.where(full, 1, ni.gaussian_filter(al, .9))]); glow = ni.gaussian_filter(I['EMIT'][..., 2], .7) if kind == 'driver' else 0 * al # the bands that throw light back
orm = np.dstack([ao, fill(I['ROUGHNESS'])[..., 0], glow]); print(kind, 'mean colour', srgb[hit].mean(0).round(3), 'ao', ao[hit].mean().round(2))
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('B')).save(f'{W}{kind}{n}.png'); save(rgba, ''); save(nrm * .5 + .5, '_n'); save(orm, '_r')
Image.fromarray((np.clip(np.where(al[..., None] > .5, srgb, .5), 0, 1) * 255).astype('B')).resize((1024, 1024)).save(f'{W}see-{kind}-atlas.jpg')
