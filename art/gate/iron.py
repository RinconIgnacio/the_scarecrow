# Rust without paint, and where the paint of the gate has held: python art/gate/iron.py. From the scan the mill's rust comes from (Rusty Metal 04, Poly Haven, CC0)
# out/iron.png: rust, seamless, the bare patches of the scan filled with rust from elsewhere in it. out/iron_r.png: red which part of the paint has gone when it goes there (1 = the last), green how high the rust stands, blue how much rust has run over the paint. All seamless, 1 tile
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as far
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out/'; T = HERE + '/../../../assets-staging/mill/place/textures/rusty_metal_04/rusty_metal_04_'
load = lambda k: np.asarray(Image.open(T + k + '_1k.jpg').convert('RGB')).astype(float) / 255; c, n, arm = load('diff'), load('nor_gl') * 2 - 1, load('arm'); N = c.shape[0]; soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); g = lambda a, s: blur(a, s, mode='wrap')
def noise(s, seed, sy=None): f = g(np.random.default_rng(seed).normal(size=(N, N)), (sy or s, s)); return f / f.std()
paint = soft(.46, .74, g(c[..., 2], .7) / np.maximum(g(c[..., 0], .7), .02)); rust = 1 - paint
# every hole gets rust from the place where there is most of it, soft at the edges
have = soft(.55, .98, rust) + 1e-4; whole = c * have[..., None]; sum_ = have.copy(); r = np.random.default_rng(3)
for _ in range(26): dy, dx = r.integers(0, N, 2); a, m = np.roll(c, (dy, dx), (0, 1)), np.roll(soft(.55, .98, rust), (dy, dx), (0, 1)); m = m * soft(.9, .15, sum_); whole += a * m[..., None]; sum_ += m
iron = whole / sum_[..., None]; lum = iron @ np.array([.3, .55, .15]); detail = lum - g(lum, 14); base = g(lum, 40); tone = noise(34, 5) * .55 + noise(11, 6) * .35 + noise(3.2, 7) * .22 # thirty years: mostly dark brown, here and there an orange bloom, black where it is thick
dark, mid, warm = np.array([.138, .100, .080]), np.array([.232, .156, .114]), np.array([.350, .224, .134]); k = tone + detail * 9; o = dark + (mid - dark) * soft(-1.5, .35, k)[..., None]; o = o + (warm - o) * (soft(.75, 2.3, k) * .85)[..., None]; o = o * (1 + detail * 3.4)[..., None]; pit = soft(1.35, 2.3, noise(1.7, 8) + .5 * noise(7, 9)); o = o * (1 - .55 * pit)[..., None]
high = np.clip(.5 + detail * 4.2 + .10 * noise(2.2, 10) + .11 * noise(9, 11) - .34 * pit, 0, 1)
# the paint goes where the scan has lost it and eats on from there: how far it is to the edge of its patch, broken up by weak spots of every size, longer along the bar than across. What runs out of the rust has stained it, as in the scan
P = np.tile(paint > .5, (3, 3)); d = (np.minimum(far(P), 90) - np.minimum(far(~P), 90))[N:2 * N, N:2 * N]; tone_ = g(c[..., 2], .8) / np.maximum(g(c[..., 0], .8), .02); hold = .5 + .24 * np.tanh(d / 30) + .30 * np.clip(tone_ - g(tone_, 7), -.4, .4) + .040 * noise(1.3, 12) + .050 * noise(3.2, 13) + .050 * noise(3, 17, 2.2) + .055 * noise(18, 14, 5) + .055 * noise(40, 18); hold -= .30 * soft(1.7, 2.7, noise(2.6, 15)); k = np.empty(N * N); k[np.argsort(hold, None)] = np.linspace(0, 1, N * N); hold = k.reshape(N, N) # so that .3 of it is gone at .3
run = np.clip(soft(.90, .52, g(tone_, 1.2)) * .85 + .10 + .07 * noise(9, 16), 0, 1)
half = lambda a: a.reshape(N // 2, 2, N // 2, 2, -1).mean((1, 3)); save = lambda a, f: Image.fromarray((np.clip(a, 0, 1).squeeze() * 255 + .5).astype('u1')).save(OUT + f)
save(half(o), 'iron.png'); save(half(np.stack([hold, high, run], -1)), 'iron_r.png')
