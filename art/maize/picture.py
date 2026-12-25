# The two pictures of the maize, painted with numbers: colour and bumps, 1024 x 1024, every part in its own field. Writes out/k-maize.png and out/k-maize_n.png. art/b.sh maize/picture.py
import os, struct, sys, time, zlib
import numpy as np

SIZE, PAD = 1024, 5  # PAD: pixels round every field that nothing points at, so that a small copy of the picture does not mix two of them
# x from, x to, y from, y to. y counts from the bottom
AREA = {'leaf0': (0, 176, 0, 1024), 'leaf1': (176, 352, 0, 1024), 'leaf2': (352, 528, 0, 1024), 'stalk': (528, 656, 0, 1024), 'sheath': (656, 784, 0, 1024), 'husk': (784, 944, 0, 1024),
        'tassel': (944, 1024, 0, 256), 'silk': (944, 1024, 256, 384), 'kernels': (944, 1024, 384, 704), 'root': (944, 1024, 704, 960), 'pith': (944, 1024, 960, 1024)}
def rib(t): return .135 * np.maximum(0, 1 - np.asarray(t, float) / .94) ** .95  # half the width of a leaf's rib, as a share of half the leaf

def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def soft(h, w, cy, cx, r, ring=False):  # one layer of smooth noise, 0..1, cy cells up and cx across. ring: left and right fit together
    cy, cx = max(1, int(cy)), max(1, int(cx)); g = r.random((cy + 2, cx + 2)); g[:, cx:] = g[:, :2] if ring else g[:, cx:]; y, x = np.arange(h) * cy / h, np.arange(w) * cx / w; i, j = y.astype(int), x.astype(int); a, b = (y - i)[:, None], (x - j)[None]; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); G = g[i]; H = g[i + 1]
    return (G[:, j] * (1 - b) + G[:, j + 1] * b) * (1 - a) + (H[:, j] * (1 - b) + H[:, j + 1] * b) * a
def cloud(h, w, cy, cx, r, n=4, ring=False):
    o, k, s = 0, 1, 0
    for i in range(n): o = o + k * soft(h, w, cy * 2 ** i, min(w, cx * 2 ** i), r, ring); s += k; k *= .55
    return np.clip((o / s - .5) * 1.7 + .5, 0, 1)
def mix(a, b, k): return a + (np.asarray(b, float) - a) * (k[..., None] if np.ndim(k) == 2 else k)
def pepper(h, w, r, long_=3, ring=False):  # mould: dust that sits in rows between the fibres. Bigger is rarer
    g = r.random((h // long_ + 2, w)); j = r.integers(0, long_, w); y = (np.arange(h)[:, None] + j) // long_; return g[y, np.arange(w)[None]]

def crumple(h, w, r, tall, slant):  # creases that run from the rib up to the edge: noise, pushed up the further out it is. tall: how many of them. Sharp ridges, soft valleys
    q = np.abs((np.arange(w) + .5) / w * 2 - 1); i = (np.arange(h)[:, None] - slant * q[None] ** 1.3).astype(int) % h; f = lambda k, a: np.take_along_axis(cloud(h, w, tall * k, a, r, 2), i, 0); return 1 - np.abs(f(1, 3) * 2 - 1) ** .8 + .5 * (1 - np.abs(f(2.3, 5) * 2 - 1) ** .8)
def blade(r, base, dark, pale, rust, old):
    """One leaf: dead paper, mottled and full of dust, not striped. Only beside its rib do the fibres show. old: how much of it is bleached"""
    h, w = 1024, 176 - 2 * PAD; v = ((np.arange(h) + .5) / h)[:, None]; x = ((np.arange(w) + .5) / w * 2 - 1)[None]; q = np.abs(x); mm = x * 37; rb = rib(v); side = np.maximum(q - rb, 0); inside = 1 - step(rb * .84 - .006, rb * 1.08 + .008, q + .010 * (soft(h, w, 30, 3, r) - .5))
    broad = cloud(h, w, 8, 2, r, 5); worn = cloud(h, w, 10, 3, r, 5); blot = cloud(h, w, 24, 9, r, 4); fleck = cloud(h, w, 70, 44, r, 3); grain = soft(h, w, 300, w, r); hair = soft(h, w, 44, w, r); by = np.exp(-side / .13) * step(0, .04, rb)  # by: beside the rib
    c = np.ones((h, w, 3)) * base; c = mix(c, dark, .72 * step(.40, .86, broad * .72 + blot * .28)); c = mix(c, pale, old * step(.44, .78, worn * .74 + blot * .26)); c = mix(c, rust, .42 * step(.60, .90, cloud(h, w, 14, 4, r, 4)))
    c *= (1 + .22 * (blot - .5) + .20 * (fleck - .5) + .20 * (grain - .5) + .24 * (hair - .5))[..., None]
    # the fibres: a line every 1.4 mm, pale and clear beside the rib, faint further out
    vein = mm / 1.4 + .5 * (cloud(h, w, 9, 3, r, 2) - .5); lines = (.5 + .5 * np.cos(2 * np.pi * vein)) ** 2 * (.6 + .4 * np.sin(np.floor(vein) * 5.7)); c = mix(c, pale, (.42 * by + .14) * lines); c *= (1 - (.14 * by + .09) * (1 - lines))[..., None]
    # Mould: soot that lies in clouds, and in it black dust. Then the long spots a sick leaf has, brown at their ends
    soot = step(.40, .84, cloud(h, w, 13, 5, r, 5)); c *= (1 - .24 * soot)[..., None]; d = .10 + .42 * soot + .20 * step(.75, 1, v); dust = np.clip(((pepper(h, w, r, 1) < d * .9) * (.10 + .34 * soft(h, w, 260, w, r)) + (pepper(h, w, r, 2) < d * .13) * .5) * (1 - .6 * lines), 0, .7); c = mix(c, (52, 41, 33), dust); pit = np.zeros((h, w))
    for _ in range(14):
        a, b, sx, sy = r.uniform(-.92, .92), r.uniform(.06, .97), r.uniform(.02, .06), r.uniform(.004, .016); e = np.maximum(np.abs(x - a) / sx, np.abs(v - b) / sy) + 1.1 * (soft(h, w, 90, 26, r) - .5); on = step(1.15, .7, e); c = mix(c, (92, 62, 44), .55 * on * step(.35, 1., e)); pit += on
    # The end died first. The edges are brown, and torn into light fibres here and there
    end = step(.76, .99, v + .14 * (blot - .5) + .06 * q); c = mix(c, (96, 82, 68), .5 * end); rag = soft(h, w, 34, 2, r) * .6 + soft(h, w, 130, 2, r) * .4; fr = q + .05 * (rag - .5) + .03 * (grain - .5); c = mix(c, (98, 72, 50), .55 * step(.78, .965, fr) * step(.25, .7, cloud(h, w, 16, 2, r, 3))); c = mix(c, (216, 202, 174), .66 * step(.970, .994, fr) * step(.3, .6, rag))
    # The rib: a smooth hard cord, the brightest thing on the leaf, with a dark line on both sides
    across = np.clip(q / np.maximum(rb, 1e-4), 0, 1.2); gold = np.ones((h, w, 3)) * (194, 169, 124); gold = mix(gold, (150, 118, 84), .8 * step(.42, .85, cloud(h, w, 9, 2, r, 4))); gold = mix(gold, (212, 198, 168), .55 * step(.5, .85, cloud(h, w, 7, 3, r, 3))); gold = mix(gold, (132, 74, 48), .30 * step(.62, .9, cloud(h, w, 5, 2, r, 2)))
    gold *= (.84 + .10 * (hair - .5) + .10 * (grain - .5) + .20 * (1 - across.clip(0, 1) ** 2))[..., None]; gold = mix(gold, (58, 44, 32), (pepper(h, w, r, 2) < .03 + .08 * soot) * .45); c = mix(c, gold, .95 * inside * step(0, .03, rb)); c *= (1 - .36 * np.exp(-((q - rb * 1.06 - .012) / .014) ** 2) * step(0, .05, rb))[..., None]
    # Bumps in millimetres
    cr = crumple(h, w, r, 34, 30); out_ = np.clip(q * 1.4 - .1, 0, 1) * (1 - inside); up = .10 * lines * (.4 + by) + .10 * grain + .30 * fleck + 1.25 * cr * out_ * (.35 + .65 * step(.3, .7, cloud(h, w, 9, 3, r, 3))) + 1.3 * blot - .20 * np.minimum(pit, 1) - .05 * dust; dome = np.sqrt(np.clip(1 - across ** 2, 0, 1)); up = up * (1 - inside) + inside * (1.5 * step(0, .08, rb) * dome + .05 * grain + .7)
    c *= (1 + .16 * (cr - .8) * out_)[..., None]; return c, up, (74 / w, 780 / h)

def stalk(r, k):  # one length between two knots. The knot is at both ends, so the pieces fit in any order
    h, w = 256, 128 - 2 * PAD; v = ((np.arange(h) + .5) / h)[:, None]; g = lambda cy, cx, n=1: cloud(h, w, cy, cx, r, n, True); x = ((np.arange(w) + .5) / w)[None]; grain = soft(h, w, 14, w, r, True); lines = .5 + .5 * np.cos(2 * np.pi * x * 46); broad = g(3, 4, 4); wax = step(.10, .03, v) * step(.012, .03, v)
    c = np.ones((h, w, 3)) * [(198, 164, 106), (188, 150, 96), (170, 138, 94), (192, 160, 108)][k]; c = mix(c, (150, 112, 68), .75 * step(.40, .85, broad)); c = mix(c, (190, 176, 148), .55 * step(.55, .85, g(5, 6, 3))); c *= (1 + .20 * (grain - .5) + .07 * (lines - .5))[..., None]
    soot = step(.42, .9, g(3, 11, 4)); c *= (1 - .22 * soot)[..., None]; dust = (pepper(h, w, r, 1) < .08 + .36 * soot + .30 * step(.74, .97, v)) * (.12 + .42 * g(60, w)); c = mix(c, (62, 48, 36), dust); c = mix(c, (224, 208, 172), .55 * wax * (.4 + .8 * g(3, 12, 2))); c = mix(c, (120, 60, 40), .45 * step(.62, .9, g(2, 5, 3)) * step(.45, .95, v))
    ring = step(.030, .012, v) + step(.972, .988, v); c = mix(c, (112, 80, 48), .8 * ring); c = mix(c, (70, 50, 34), .75 * step(.012, .0, np.abs(v - .034)) + .6 * step(.010, .0, np.abs(v - .966)))
    up = .10 * lines + .22 * grain + .5 * g(5, 7, 3) + .9 * ring - 1.0 * step(.012, 0, np.abs(v - .034)) - .7 * step(.012, 0, np.abs(v - .966)) - .8 * step(.09, .0, np.abs(((x - .5 + .06 * (g(2, 2) - .5)) + .5) % 1 - .5)); return c, up, (70 / w, 175 / h)
def sheath(r, k):
    h, w = [341, 341, 342][k], 128 - 2 * PAD; v = ((np.arange(h) + .5) / h)[:, None]; x = ((np.arange(w) + .5) / w * 2 - 1)[None]; q = np.abs(x); vein = x * 34 + 1.2 * cloud(h, w, 3, 3, r, 2); big = (.5 + .5 * np.cos(2 * np.pi * vein / 2.4)) ** 3; grain = soft(h, w, 18, w, r); broad = cloud(h, w, 4, 3, r, 4); worn = cloud(h, w, 6, 5, r, 4)
    c = np.ones((h, w, 3)) * [(166, 144, 112), (174, 146, 106), (152, 128, 98)][k]; c = mix(c, (116, 94, 72), .5 * step(.42, .85, broad)); c = mix(c, (198, 184, 156), .6 * step(.5, .8, worn)); c = mix(c, (112, 70, 54), .36 * step(.6, .9, cloud(h, w, 3, 4, r, 3))); c *= (1 + .20 * (big - .35) + .22 * (grain - .5))[..., None]
    soot = step(.45, .9, cloud(h, w, 4, 9, r, 4)); c *= (1 - .24 * soot)[..., None]; dust = (pepper(h, w, r, 1) < .10 + .40 * soot) * (.12 + .36 * soft(h, w, 90, w, r)); c = mix(c, (54, 42, 32), dust); c = mix(c, (214, 196, 160), .65 * step(.93, .985, q + .05 * (grain - .5))); c = mix(c, (92, 66, 44), .55 * step(.93, 1, v + .03 * (grain - .5)))
    c *= (.72 + .28 * step(0, .12, v))[..., None]; return c, .34 * big + .14 * grain + .9 * cloud(h, w, 12, 5, r, 3), (72 / w, 160 / h)
def husk(r, k):
    h, w = 512, 160 - 2 * PAD; v = ((np.arange(h) + .5) / h)[:, None]; x = ((np.arange(w) + .5) / w * 2 - 1)[None]; q = np.abs(x); vein = x * 46 + 1.6 * (cloud(h, w, 4, 3, r, 2) - .5); big = (.5 + .5 * np.cos(2 * np.pi * vein / 2.3 + np.sin(np.floor(vein / 2.3) * 7.1))) ** 3; grain = soft(h, w, 26, w, r); broad = cloud(h, w, 4, 3, r, 4); worn = cloud(h, w, 9, 5, r, 4)
    c = np.ones((h, w, 3)) * [(204, 184, 144), (194, 168, 122)][k]; c = mix(c, (150, 124, 88), .65 * step(.42, .85, broad)); c = mix(c, (206, 196, 172), .45 * step(.5, .85, worn)); c = mix(c, (142, 82, 58), .42 * step(.62, .92, cloud(h, w, 3, 5, r, 3)) * step(.1, .5, v)); c *= (1 + .17 * (big - .3) + .16 * (grain - .5))[..., None]
    soot = step(.42, .86, cloud(h, w, 6, 6, r, 4)); c *= (1 - .30 * soot)[..., None]; dust = (pepper(h, w, r, 1) < .06 + .40 * soot + .24 * step(.7, 1, v)) * (.14 + .44 * soft(h, w, 130, w, r)); c = mix(c, (70, 54, 40), dust); c = mix(c, (120, 94, 66), .5 * step(.86, 1, v + .05 * (grain - .5))); c = mix(c, (236, 220, 184), .5 * step(.95, .99, q))
    return c, .30 * big + .10 * grain + .8 * cloud(h, w, 9, 4, r, 3), (95 / w, 210 / h)
def tassel(r):
    h, w = 256, 80 - 2 * PAD; g = soft(h, w, 40, w, r); c = np.ones((h, w, 3)) * (148, 128, 100); c = mix(c, (88, 70, 56), .75 * step(.35, .8, cloud(h, w, 14, 5, r, 3))); c = mix(c, (198, 182, 152), .6 * step(.6, .9, cloud(h, w, 20, 8, r, 3))); return c * (1 + .4 * (g - .5))[..., None], .5 * g, (4 / w * 4, 200 / h)
def silk(r):
    h, w = 128, 80 - 2 * PAD; g = soft(h, w, 5, w, r); c = mix(np.ones((h, w, 3)) * (64, 40, 28), (128, 82, 48), step(.5, .95, g)); return c, .5 * g, (.2, .4)
def kernels(r):
    h, w = 320, 80 - 2 * PAD; y = (np.arange(h) + .5)[:, None] / h * 26; x = (np.arange(w) + .5)[None] / w * 7; i = np.floor(x); y = y + .12 * np.sin(i * 5.3); j = np.floor(y); fx, fy = np.broadcast_arrays((x - i - .5) * 2, (y - j - .5) * 2); d = (np.abs(fx) ** 3 + np.abs(fy) ** 3) ** (1 / 3); no = r.random((40, 9)); t = no[(j + 2).astype(int), i.astype(int) + np.zeros_like(j, int)]; dome = np.clip(1 - d ** 2.4, 0, 1) ** .5; gone = t < .07
    c = mix(np.ones((h, w, 3)) * (196, 124, 44), (222, 168, 84), t); c = mix(c, (238, 210, 150), .6 * step(.55, .2, np.hypot(fx * 1.2, fy * 1.6))); c *= (.25 + .75 * dome)[..., None]; c = mix(c, (48, 32, 22), gone * .85); c = mix(c, (84, 62, 44), .5 * step(.6, .9, cloud(h, w, 6, 2, r, 3))); return c, np.where(gone, .2, 1.9 * dome - .5 * step(.5, .1, np.hypot(fx, fy * 1.4))), (62 / w, 150 / h)
def root(r):
    h, w = 256, 80 - 2 * PAD; v = ((np.arange(h) + .5) / h)[:, None]; g = cloud(h, w, 20, 6, r, 4); c = mix(np.ones((h, w, 3)) * (142, 110, 76), (74, 58, 44), step(.3, .8, g) * .8); c = mix(c, (58, 47, 38), .85 * step(.35, .95, v + .4 * (g - .5))); return c, 1.2 * g, (12 / w, 80 / h)
def pith(r):
    h, w = 64, 80 - 2 * PAD; y, x = np.mgrid[0:h, 0:w]; d = np.hypot(x / w - .5, y / h - .5) * 2; g = cloud(h, w, 12, 14, r, 3); c = mix(np.ones((h, w, 3)) * (206, 188, 152), (120, 96, 68), step(.35, .8, g)); c = mix(c, (150, 108, 62), step(.70, .86, d)); return c, .8 * g + .6 * step(.7, .9, d), (24 / w, 24 / h)

def png(name, a):
    chunk = lambda k, d: struct.pack('!I', len(d)) + k + d + struct.pack('!I', zlib.crc32(k + d)); h, w = a.shape[:2]; raw = np.concatenate([np.zeros((h, 1), 'u1'), a.reshape(h, -1)], 1).tobytes(); open(name, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 4)) + chunk(b'IEND', b''))
def paint(out):
    r = np.random.default_rng(11); C = np.zeros((SIZE, SIZE, 3)); B = np.zeros((SIZE, SIZE, 3)); B[..., 2] = 1
    def lay(area, parts, ring=False):  # rows run upwards here, the picture is turned over at the end
        x0, x1, y0, y1 = AREA[area]; y = y0
        for i, (c, up, (px, py)) in enumerate(parts):
            h = c.shape[0]; pad = ((0, 0), (PAD, PAD)); c = np.stack([np.pad(c[..., k], pad, 'wrap' if ring else 'edge') for k in range(3)], -1); up = np.pad(up, pad, 'wrap' if ring else 'edge'); gy, gx = np.gradient(up); n = np.stack([-gx / px, -gy / py, np.ones_like(up)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); C[y:y + h, x0:x1] = c; B[y:y + h, x0:x1] = n; y += h
        assert y == y1, (area, y, y1)
    lay('leaf0', [blade(r, (184, 166, 138), (128, 108, 88), (212, 200, 178), (146, 104, 74), .72)]); lay('leaf1', [blade(r, (182, 154, 116), (128, 100, 72), (208, 188, 154), (150, 96, 60), .5)]); lay('leaf2', [blade(r, (160, 138, 112), (104, 86, 70), (196, 180, 156), (136, 88, 60), .5)])
    lay('stalk', [stalk(r, k) for k in range(4)], True); lay('sheath', [sheath(r, k) for k in range(3)]); lay('husk', [husk(r, k) for k in range(2)]); lay('tassel', [tassel(r)]); lay('silk', [silk(r)]); lay('kernels', [kernels(r)], True); lay('root', [root(r)], True); lay('pith', [pith(r)])
    png(out + 'k-maize.png', np.clip(np.round(C), 0, 255).astype('u1')[::-1]); png(out + 'k-maize_n.png', np.round(B * 127.5 + 127.5).astype('u1')[::-1])
if __name__ == '__main__': t = time.time(); d = os.path.dirname(os.path.abspath(__file__)) + '/out/'; os.makedirs(d, exist_ok=True); paint(d); print('two pictures', round(time.time() - t, 1), 's')
