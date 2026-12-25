"""The surfaces of the cab, all made here but for the weave of the cloth (Poly Haven's Rough Linen, CC0).   python paint.py name...   names: print paint skin cloth ply tar dirt   writes assets/tex/v-*.webp"""
import numpy as np, sys, os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)) + '/'; TEX = H + '../../assets/tex/'; STOCK = H + '../../../parts/source-art/PolyHaven/'; FONT = H + '../../assets/fonts/shoulders.ttf'
r = np.random.default_rng(5); clip = np.clip
def smooth(a, b, x): t = clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cloud(h, w, lo, hi, slope=1.0, sx=1, sy=1, seed=0):
    """Seamless noise with waves between lo and hi to the picture, sx sy stretch it. Mean 0, spread 1."""
    g = np.random.default_rng(seed); fy, fx = np.meshgrid(np.fft.fftfreq(h) * h * sy, np.fft.fftfreq(w) * w * sx, indexing='ij'); f = np.hypot(fx, fy); a = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-6) ** -slope, 0); n = np.fft.ifft2(a * np.exp(2j * np.pi * g.random((h, w)))).real; return (n - n.mean()) / n.std()
def even(a): s = np.argsort(np.argsort(a.ravel())); return (s / (a.size - 1)).reshape(a.shape)  # every value equally often
def normal(h, k): x = np.roll(h, -1, 1) - np.roll(h, 1, 1); y = np.roll(h, 1, 0) - np.roll(h, -1, 0); n = np.dstack([-x * k, -y * k, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)  # y up
def save(name, a, q=84): im = Image.fromarray((clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.convert('RGB'); im.save(TEX + name + '.webp', quality=q, method=6); im.save(H + 'out/' + name + '.png'); print(name, im.size, os.path.getsize(TEX + name + '.webp') >> 10, 'KB')
def cells(n, k, seed):
    """Distance to the nearest and the second nearest of k x k scattered points, seamless."""
    g = np.random.default_rng(seed); P = (np.stack(np.meshgrid(np.arange(k), np.arange(k)), 2).reshape(-1, 2) + .5 + (g.random((k * k, 2)) - .5) * .9) / k * n; Q = np.concatenate([P + [a * n, b * n] for a in (-1, 0, 1) for b in (-1, 0, 1)]); from scipy.spatial import cKDTree
    y, x = np.mgrid[:n, :n]; d, i = cKDTree(Q).query(np.stack([x.ravel(), y.ravel()], 1), k=2); return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), (i[:, 0] % (k * k)).reshape(n, n)

def lines(n, count, seed, long=(.05, .4), bend=.15, width=(.5, 1.3)):
    """Hair-thin scratches."""
    g = random.Random(seed); im = Image.new('L', (n * 2, n * 2), 0); d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y, a, l = g.random() * n * 2, g.random() * n * 2, g.gauss(0, .9), g.uniform(*long) * n * 2; p = []; c = g.gauss(0, bend)
        for i in range(12): p.append((x, y)); x += math.cos(a) * l / 12; y += math.sin(a) * l / 12; a += c / 12
        for ox in (-2 * n, 0, 2 * n):
            for oy in (-2 * n, 0, 2 * n): d.line([(u + ox, v + oy) for u, v in p], fill=g.randint(70, 255), width=max(1, round(g.uniform(*width) * 1.4)))
    return np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255

def paint():
    n = 1024; peel = cloud(n, n, 30, 95, .6, seed=1); wave = cloud(n, n, 2, 9, 1.6, seed=2); dust = cloud(n, n, 120, 420, .2, seed=3); s = lines(n, 260, 4); h = peel * .10 + wave * .9 + dust * .012 - s * .55; N = normal(h, 1.0)
    chip = even(cloud(n, n, 3, 380, 1.12, seed=6) + .30 * cloud(n, n, 14, 60, 1, seed=7) + s * 1.1)  # where the enamel goes first
    save('v-paint_n', np.dstack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, chip]), 88)
def skin():
    n = 512; a, b, i = cells(n, 58, 1); g = np.random.default_rng(2).random(58 * 58)[i]; h = smooth(0, 3.4, b - a) * (.8 + .4 * g) + .16 * cloud(n, n, 3, 14, 1, seed=3) + .05 * cloud(n, n, 90, 200, .3, seed=4); N = normal(nd.gaussian_filter(h, .55, mode='wrap'), .85)
    w = cloud(n, n, 3, 40, 1.35, seed=8) + .22 * cloud(n, n, 40, 130, .8, seed=9); w2 = cloud(n, n, 6, 60, 1.3, seed=18) + .2 * cloud(n, n, 40, 130, .8, seed=19); c = np.maximum(1 - smooth(0, .070, abs(w)), .75 * (1 - smooth(0, .055, abs(w2)))) * smooth(-.9, .5, cloud(n, n, 2, 5, 1, seed=10)); c = nd.gaussian_filter(c, .5, mode='wrap')  # splits, in patches
    save('v-skin_n', np.dstack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, c]), 86)
def cloth():
    d = Image.open(STOCK + 'rough_linen/Diffuse.jpg').convert('L').crop((0, 0, 1024, 1024)); N = Image.open(STOCK + 'rough_linen/nor_gl.jpg').convert('RGB').crop((0, 0, 1024, 1024)); d = np.asarray(d.resize((512, 512), Image.LANCZOS), float) / 255; N = np.asarray(N.resize((512, 512), Image.LANCZOS), float) / 255; d = (d - d.mean()) / d.std() * .16 + .5
    def seam(a):  # a quarter of the picture does not tile by itself: fold its edges over
        k = 40; t = smooth(0, 1, np.linspace(0, 1, k)); t = t.reshape(1, -1, *([1] * (a.ndim - 2))); b = a[:, :-k].copy(); b[:, :k] = a[:, :k] * t + a[:, -k:] * (1 - t); b = np.moveaxis(b, 0, 1); t2 = t; c = b[:, :-k].copy(); c[:, :k] = b[:, :k] * t2 + b[:, -k:] * (1 - t2); return np.moveaxis(c, 0, 1)
    a = seam(np.dstack([N[..., :2], d])); im = Image.fromarray((clip(a, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS); save('v-cloth_n', np.asarray(im, float) / 255, 84)
def ply():
    h, w = 512, 1024; f = cloud(h, w, 1, 7, 1.7, sx=5.5, seed=3) * 1.15 + .11 * cloud(h, w, 8, 60, 1.2, sx=7, seed=4); g = (f * 5.2) % 1; late = smooth(.05, .72, g) * (1 - smooth(.90, 1, g)); fib = cloud(h, w, 60, 400, .15, sx=14, seed=5); pore = smooth(1.55, 2.3, cloud(h, w, 60, 330, 0, sx=9, seed=6)); tone = cloud(h, w, 1, 5, 1, seed=7)
    base = np.array([.545, .375, .215]) * (1 + .06 * tone[..., None]); c = base * (1 - .30 * late[..., None] * np.array([.75, 1, 1.18])) * (1 + .055 * fib[..., None]) * (1 - .42 * pore[..., None]); st = smooth(.8, 2.6, cloud(h, w, 2, 22, 1.5, seed=9)); c *= 1 - .45 * st[..., None]; c = c * (1 - .5 * lines(w, 60, 9)[:h, :, None] * .5); save('v-ply', c, 80)

def tar():  # Worn Asphalt (Poly Haven, CC0): slopes in R G, how light the stones are in B
    D = np.asarray(Image.open(STOCK + 'worn_asphalt/Diffuse.jpg').convert('L').resize((1024, 1024), Image.LANCZOS), float) / 255; N = np.asarray(Image.open(STOCK + 'worn_asphalt/nor_gl.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS), float) / 255; D = D - nd.gaussian_filter(D, 60, mode='wrap') * .8; D = (D - D.mean()) / D.std() * .15 + .42; save('v-tar_n', np.dstack([N[..., 0], N[..., 1], D]), 66)

def f(s): return ImageFont.truetype(FONT, s)
def text(d, xy, s, size, fill, anchor='mm', bold=False): d.text(xy, s, font=f(size), fill=fill, anchor=anchor, stroke_width=1 if bold else 0, stroke_fill=fill)
def scribble(d, x, y, w, h, g, fill, width=2):
    p = []; u = x
    while u < x + w: p.append((u, y + h * (g.random() - .5) * (1.6 if g.random() < .18 else .8))); u += h * g.uniform(.18, .42); 
    if len(p) > 2: d.line(p, fill=fill, width=width, joint='curve')
def print_():
    K = 2; W, Hh = 1024 * K, 512 * K; im = Image.new('RGB', (W, Hh), (14, 13, 12)); d = ImageDraw.Draw(im); IV = (255, 226, 170); g = random.Random(12)
    def dial(cx, cy, R):
        d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(23, 21, 19)); 
    def tick(cx, cy, a, r0, r1, w, fill=IV): a = math.radians(a - 90); d.line([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)), (cx + r1 * math.cos(a), cy + r1 * math.sin(a))], fill=fill, width=w)
    def on(cx, cy, a, rr): a = math.radians(a - 90); return cx + rr * math.cos(a), cy + rr * math.sin(a)
    # speed, 0 to 120, 240 degrees
    R = 158 * K; cx = cy = 160 * K; dial(cx, cy, R)
    for v in range(0, 121, 5): a = -120 + v * 2; big = v % 20 == 0; tick(cx, cy, a, R * (.80 if big else .86 if v % 10 == 0 else .885), R * .945, (6 if big else 4 if v % 10 == 0 else 2) * K // 2 * 1)
    for v in range(0, 121, 20): text(d, on(cx, cy, -120 + v * 2, R * .635), str(v), 40 * K, IV, bold=True)
    text(d, (cx, cy + R * .34), 'km/h', 22 * K, IV); d.rounded_rectangle([cx - 50 * K, cy + R * .52, cx + 50 * K, cy + R * .52 + 25 * K], 3 * K, fill=(5, 5, 5), outline=(70, 62, 48), width=K)
    for i, c in enumerate('81604'): text(d, (cx - 40 * K + i * 20 * K, cy + R * .52 + 12.5 * K), c, 23 * K, (225, 205, 165) if i < 4 else (240, 120, 70), bold=True); d.line([(cx - 30 * K + i * 20 * K, cy + R * .52 + K), (cx - 30 * K + i * 20 * K, cy + R * .52 + 24 * K)], fill=(60, 54, 42), width=K) if i < 4 else 0
    # fuel above, warmth below
    cx = 480 * K; dial(cx, cy, R); 
    for i in range(9): a = -60 + i * 15; big = i % 4 == 0; tick(cx, cy, a, R * (.78 if big else .86), R * .945, (6 if big else 3) * K // 2, (255, 96, 48) if i == 0 else IV)
    for a, t in ((-60, 'V'), (0, '1/2'), (60, 'LL')): text(d, on(cx, cy, a, R * .62), t, (38 if t != '1/2' else 27) * K, (255, 110, 60) if t == 'V' else IV, bold=True)
    text(d, (cx, cy - R * .30), 'GASOLINA', 19 * K, IV)
    for i in range(9): a = 240 - i * 15; big = i % 4 == 0; tick(cx, cy, a, R * (.78 if big else .86), R * .945, (6 if big else 3) * K // 2, (255, 96, 48) if i == 8 else IV)
    for a, t in ((240, '40'), (180, '80'), (120, '120')): text(d, on(cx, cy, a, R * .62), t, 27 * K, IV, bold=True)
    text(d, (cx, cy + R * .32), 'AGUA', 19 * K, IV)
    # the scale of the radio: lit glass, dark print
    x0, y0, x1, y1 = 644 * K, 4 * K, 1020 * K, 100 * K; yy, xx = np.mgrid[y0:y1, x0:x1]; u, v = (xx - x0) / (x1 - x0), (yy - y0) / (y1 - y0); L = (.62 + .38 * np.exp(-((u - .16) / .16) ** 2) + .34 * np.exp(-((u - .84) / .17) ** 2)) * (.80 + .2 * np.sin(np.pi * v)); A = np.asarray(im).astype(float).copy(); A[y0:y1, x0:x1] = clip(np.dstack([L * 250, L * 176, L * 78]), 0, 255); im = Image.fromarray(A.astype(np.uint8)); d = ImageDraw.Draw(im); DK = (38, 14, 4)
    X = lambda t: x0 + (.07 + .86 * t) * (x1 - x0); d.line([(X(0), y0 + 46 * K), (X(1), y0 + 46 * K)], fill=DK, width=2 * K)
    for i, t in enumerate(('55', '60', '70', '80', '100', '130', '160')): x = X(i / 6); d.line([(x, y0 + 36 * K), (x, y0 + 56 * K)], fill=DK, width=3 * K); text(d, (x, y0 + 21 * K), t, 30 * K, DK, bold=True); [d.line([(X((i + j / 5) / 6), y0 + 41 * K), (X((i + j / 5) / 6), y0 + 51 * K)], fill=DK, width=K) for j in range(1, 5) if i < 6]
    text(d, ((x0 + x1) / 2, y0 + 74 * K), 'KILOCICLOS x 10', 20 * K, DK)
    # four delivery slips
    for s in range(4):
        x, y, w, h = (644 + s * 95) * K, 104 * K, 92 * K, 214 * K; P = [(222, 208, 176), (226, 196, 176), (214, 208, 186), (228, 216, 184)][s]; d.rectangle([x, y, x + w, y + h], fill=P); ink = (52, 48, 60); d.rectangle([x + 5 * K, y + 6 * K, x + w - 5 * K, y + 26 * K], fill=ink if s != 1 else (120, 40, 34)); text(d, (x + w / 2, y + 16 * K), 'ENTREGA', 18 * K, P, bold=True); text(d, (x + w - 8 * K, y + 36 * K), 'No ' + ['4471', '4468', '4459', '4463'][s], 13 * K, (150, 40, 30), 'rm', True)
        for i in range(9): d.line([(x + 6 * K, y + (58 + i * 15) * K), (x + w - 6 * K, y + (58 + i * 15) * K)], fill=tuple(int(c * .66) for c in P), width=K)
        d.line([(x + 30 * K, y + 44 * K), (x + 30 * K, y + 180 * K)], fill=tuple(int(c * .66) for c in P), width=K)
        for i in range(6 if s else 3): scribble(d, x + 34 * K, y + (52 + i * 15) * K, g.uniform(.3, .56) * w, 8 * K, g, (34, 44, 110) if s != 2 else (40, 38, 40), K)
        for i in range(6 if s else 3): scribble(d, x + 9 * K, y + (52 + i * 15) * K, 14 * K, 7 * K, g, (34, 44, 110), K)
        if s == 0: text(d, (x + w / 2, y + 122 * K), 'LA ÚLTIMA', 22 * K, (28, 36, 104), bold=True); d.line([(x + 10 * K, y + 137 * K), (x + w - 8 * K, y + 134 * K)], fill=(28, 36, 104), width=2 * K)
        scribble(d, x + 30 * K, y + 192 * K, 50 * K, 15 * K, g, (24, 32, 96), 2 * K)
        if s in (1, 3): st = Image.new('RGBA', (92 * K, 50 * K)); sd = ImageDraw.Draw(st); sd.rounded_rectangle([3 * K, 3 * K, 88 * K, 34 * K], 4 * K, outline=(130, 40, 90, 190), width=3 * K); text(sd, (46 * K, 18 * K), 'PAGADO', 22 * K, (130, 40, 90, 190), bold=True); st = st.rotate(14, resample=Image.BICUBIC, expand=True); im.paste(st, (x - 2 * K, y + 128 * K), st); d = ImageDraw.Draw(im)
    # a road map, folded
    x, y, w, h = 4 * K, 324 * K, 480 * K, 184 * K; d.rectangle([x, y, x + w, y + h], fill=(206, 196, 160)); m = Image.new('RGB', (w, h), (206, 196, 160)); md = ImageDraw.Draw(m)
    for i in range(26): p = []; px, py, a = g.random() * w, g.random() * h, g.random() * 6.3; [p.append((px := px + 16 * K * math.cos(a := a + g.gauss(0, .3)), py := py + 16 * K * math.sin(a))) for _ in range(26)]; c, ww = [((120, 150, 160), 2), ((168, 70, 48), 3), ((150, 130, 90), 1), ((150, 130, 90), 1)][i % 4]; md.line(p, fill=c, width=ww * K)
    for i in range(30): px, py = g.random() * w, g.random() * h; md.ellipse([px - 2 * K, py - 2 * K, px + 2 * K, py + 2 * K], fill=(60, 50, 40)); scribble(md, px + 5 * K, py, 24 * K, 5 * K, g, (70, 60, 50), 1)
    im.paste(m, (x, y)); d = ImageDraw.Draw(im); [d.line([(x + w * i // 4, y), (x + w * i // 4, y + h)], fill=(150, 138, 108), width=2 * K) for i in range(1, 4)]; d.line([(x, y + h // 2), (x + w, y + h // 2)], fill=(150, 138, 108), width=2 * K)
    # a small enamel plate, a sticker for the glove box
    x, y = 492 * K, 324 * K; d.rounded_rectangle([x, y, x + 150 * K, y + 68 * K], 5 * K, fill=(26, 24, 22)); d.rounded_rectangle([x + 4 * K, y + 4 * K, x + 146 * K, y + 64 * K], 4 * K, outline=(190, 176, 140), width=2 * K); text(d, (x + 75 * K, y + 24 * K), 'CARGA MÁX. 900 kg', 19 * K, (205, 190, 150), bold=True); text(d, (x + 75 * K, y + 46 * K), 'NEUMÁTICOS 2,4 bar', 16 * K, (205, 190, 150))
    A = np.asarray(im.resize((1024, 512), Image.LANCZOS), float) / 255; n = cloud(1024, 1024, 2, 60, 1.1, seed=21)[:512]; dirt = 1 - .10 * smooth(.2, 2, n); A[:, 640:] *= dirt[:, 640:, None]; A[320:] *= dirt[320:, :, None]; save('v-print', A, 90)
if __name__ == '__main__':
    for n in sys.argv[1:]: {'print': print_, 'paint': paint, 'skin': skin, 'cloth': cloth, 'ply': ply, 'tar': tar, 'dirt': lambda: __import__('glass').dirt()}[n]()
