"""Step 5. Patch the cracks, darken the folds, make him wet, light his eyes.   python skin5_paint.py skin|cloth"""
import numpy as np, sys, os
from scipy import ndimage as ni
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); n = sys.argv[1]; L = lambda k: np.load(f'{O}bake-{n}-{k}.npy').astype('f4')
pos, hit, col, nor, ao = L('pos'), L('hit'), L('color'), L('normal'), L('ao')[..., 0]; S = len(pos); on = np.abs(pos).sum(-1) > 0; good = on & (np.linalg.norm(hit - pos, axis=-1) < .0036) & (nor[..., 2] > .53)
print(n, 'covered', round(on.mean(), 3), 'patched', round(1 - good.sum() / on.sum(), 4))
good = ni.binary_erosion(good, iterations=1) | (good & ~ni.binary_dilation(on & ~good, iterations=2)); near = ni.distance_transform_edt(~good, return_distances=False, return_indices=True); col = col[near[0], near[1]]; nor = nor[near[0], near[1]]
near = ni.distance_transform_edt(~on, return_distances=False, return_indices=True); ao = ni.gaussian_filter(ao[near[0], near[1]], 1.2); pos = pos[near[0], near[1]]; x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; a = abs(x)
def noise(p, f, seed):
    q = p * f + seed; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for c in np.ndindex(2, 2, 2):
        k = i + c; h = (k[..., 0] * 73856093 ^ k[..., 1] * 19349663 ^ k[..., 2] * 83492791) & 0xffff; r = r + (h * 40503 % 65536 / 65536) * np.prod(np.where(np.array(c), t, 1 - t), -1)
    return r
lum = col @ np.array([.2126, .7152, .0722]); st = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((v - lo) / (hi - lo), 0, 1)); mott = noise(pos, 38., 7.); fine = noise(pos, 160., 3.)
glow = np.zeros_like(x); wear = .72 + .56 * mott
if n == 'skin':
    rough = .52 + .14 * mott - .10 * fine
    for cx, cz, rx in ((-.0435, 2.070, .0225), (.0590, 2.0640, .0235)):
        e = ((x - cx) / rx) ** 2 + ((z - cz - .06 * (x - cx) * np.sign(cx) * -1) / .0098) ** 2; m = (y < -.10) * st(1.25 - e, 0, .4) * st(lum, .16, .34); glow = np.maximum(glow, m)
    rough = rough * (1 - glow) + .06 * glow; band = (y < -.122) * st(z, 1.9585, 1.962) * (1 - st(z, 1.9795, 1.982)) * st(.0425 - abs(x + .002), 0, .004); col = col * (1 - .78 * band[..., None] * np.array([.75, 1, 1])); rough = rough * (1 - band) + .22 * band
    lips = (y < -.125) * st(z, 1.948, 1.954) * (1 - st(z, 1.988, 1.994)) * st(.05 - a, 0, .01); rough -= .2 * lips * (1 - band)
    hands = (z < 1.25) & (a > .4); dip = np.where(hands, st(1.06 - z, 0, .16), 0) + np.where(z < .16, st(.05 - z, 0, .05) * .5, 0); col = col * (1 - .5 * dip[..., None] * np.array([.7, 1, 1])); rough -= .22 * dip
    col = col * (.86 + .26 * mott)[..., None]
else:
    wing = (y > .166) & (a > .1) & (z > 1.2) & ~((z > 2.0) & (a < .3)); rough = np.where(wing, .44 + .2 * mott, .60 + .22 * mott - .12 * st(lum, .02, .10)); col = np.where(wing[..., None], col * np.array([.50, .34, .28]) * (.62 + .7 * mott)[..., None], col * (wear * .98)[..., None])
    mud = st(.62 - z, 0, .5) * (~wing) * st(mott * .7 + fine * .3, .35, .6); col = col * (1 - .45 * mud[..., None]) + np.array([.020, .015, .010]) * .45 * mud[..., None]; rough += .12 * mud
fold = 1 - .62 * (1 - np.clip(ao * 1.25, 0, 1)); col = np.clip(col * fold[..., None], 0, 1); srgb = np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-7) ** (1 / 2.4) - .055)
nor = nor * 2 - 1; nor /= np.linalg.norm(nor, axis=-1, keepdims=True) + 1e-6; out = lambda v: (np.clip(v, 0, 1)[::-1] * 255 + .5).astype('u1')
Image.fromarray(out(srgb)).save(f'{O}{n}-color.png', compress_level=1); Image.fromarray(out(nor * .5 + .5)).save(f'{O}{n}-normal.png', compress_level=1); Image.fromarray(out(np.stack([ao, np.clip(rough, .05, 1), glow], -1))).save(f'{O}{n}-orm.png', compress_level=1); print('painted', n)
