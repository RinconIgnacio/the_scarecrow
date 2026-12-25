# Paints every picture of the workshop's rooms from nothing but numbers: limewashed brick, scrubbed boards, sail cloth, cast iron, a field of maize.
# PY art/shop/paint.py [lime floor duck iron maize]; everything is seamless. Run by tools/build-shop.sh
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / 'assets/tex'; want = sys.argv[1:] or ['lime', 'floor', 'duck', 'iron', 'maize']
R = np.random.default_rng(1920); PI = np.pi

def soft(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(n, sx, sy, seed):  # seamless, as long as sx and as high as sy pixels, middle 0, spread 1
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((n, n))); kx = np.fft.rfftfreq(n)[None]; ky = np.fft.fftfreq(n)[:, None]
    f *= np.exp(-2 * PI ** 2 * ((kx * sx) ** 2 + (ky * sy) ** 2)); f[0, 0] = 0; a = np.fft.irfft2(f, (n, n)); return a / a.std()
def smear(a, sx, sy=None):
    n = len(a); sy = sx if sy is None else sy; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * PI ** 2 * ((np.fft.rfftfreq(n)[None] * sx) ** 2 + (np.fft.fftfreq(n)[:, None] * sy) ** 2)), (n, n))
def at(a, x, y): n = len(a); return a[np.round(y).astype(int) % n, np.round(x).astype(int) % n]
def bumps(h, mm):  # h and mm in millimetres. x to the right, y up
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * mm); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * mm); v = np.stack([-dx, dy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); return v * .5 + .5
def cave(h, s, k): return np.clip(1 - k * np.maximum(0, smear(h, s) - h), 0, 1)  # what lies lower than its neighbours
def save(name, a, q, size=None):
    i = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); i = i.resize((size, size), Image.LANCZOS) if size else i; f = OUT / f's-shop-{name}.webp'; i.save(f, quality=q, method=6); print(f.name, i.size, f.stat().st_size >> 10, 'KB')
def srgb(l): return np.where(l < .0031308, l * 12.92, 1.055 * np.maximum(l, 0) ** (1 / 2.4) - .055)

def lime(n=2048, M=2025.):
    mm = M / n; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * mm; wx = 2.2 * noise(n, 60, 60, 1) + .7 * noise(n, 9, 9, 2); wy = 1.8 * noise(n, 90, 40, 3) + .6 * noise(n, 9, 9, 4); X = x + wx; Y = y + wy
    H = M / 28; row = np.floor(Y / H).astype(int); odd = row % 2; L = np.where(odd, M / 18, M / 9); shift = np.where(odd, M / 36, 0); col = np.floor((X + shift) / L).astype(int); fx = X + shift - col * L; fy = Y - row * H
    k = (row % 28) * 40 + col % np.where(odd, 18, 9); tone, out, tx, ty = (np.random.default_rng(s).standard_normal(28 * 40) for s in (5, 6, 7, 8)); d = np.minimum(np.minimum(fx, L - fx), np.minimum(fy, H - fy)) - 3.6 + .8 * noise(n, 5, 5, 9) + 1.4 * noise(n, 40, 40, 90)
    brick = soft(-1.5, 4.5, d); h = brick * (2.5 + .75 * out[k] + (fx / L - .5) * tx[k] * .9 + (fy / H - .5) * ty[k] * .9 + .35 * noise(n, 12, 12, 10) + .16 * noise(n, 3, 3, 11)) + (1 - brick) * (.5 * noise(n, 7, 7, 12)); h = np.where(np.isfinite(h), h, 0)
    # thirty springs of limewash: it fills the joints, rounds the edges, and the brush leaves its lines
    h = .22 * h + .40 * smear(h, 2.6) + .38 * smear(h, 6); a = .32 * noise(n, 260, 200, 13); u = x * np.cos(.12) ; stroke = np.zeros_like(h)
    for s, (sx, sy, sd, k2) in enumerate([(70, 1.1, 14, .10), (1.1, 60, 15, .075), (34, .8, 16, .06)]): m = soft(-.3, .8, noise(n, 90, 60, 20 + s)); f = noise(n, sx, sy, sd); f = at(f, x / mm + 14 * a, y / mm + 14 * a); stroke += k2 * m * f
    curd = soft(1.9, 3.2, noise(n, 1.6, 1.6, 17)) * .32 * soft(-.2, 1., noise(n, 70, 70, 18)); h += stroke + curd + .05 * noise(n, 1, 1, 19)
    old = noise(n, 26, 26, 30) * .6 + noise(n, 8, 8, 31) * .42 + .25 * noise(n, 2.5, 2.5, 32) + .5 * (brick < .5); off = soft(2.02, 2.10, old); h -= off * .55; rim = np.clip(smear(off, 1.6) - off * .9, 0, 1)
    v = np.abs(noise(n, 50, 50, 33) + .25 * noise(n, 7, 7, 34)); crack = soft(.012, .004, v) * soft(.5, 1.3, noise(n, 120, 120, 35)); h -= crack * .5
    # colour: white with a little blue in the thick coats, clay shining through where it is thin, grey in the joints
    c = np.array([.60, .585, .545]) * np.ones((n, n, 1)); thick = noise(n, 130, 110, 40); c *= (1 + .045 * thick + .03 * tone[k] * brick + .035 * noise(n, 14, 10, 41) + .06 * stroke / stroke.std() * .5)[..., None]; c = c * (1 + (np.array([-.03, 0, .035]) * soft(-.5, 1.5, noise(n, 200, 200, 42))[..., None]))
    thin = (soft(.2, 1.6, h - smear(h, 9)) * soft(0, 1.4, noise(n, 60, 60, 43)))[..., None]; c = c * (1 - .16 * thin) + np.array([.42, .25, .17]) * .16 * thin; c = c * (1 - .20 * off[..., None]) + np.array([.52, .44, .33]) * .20 * off[..., None]; c *= (1 - .32 * crack - .10 * rim)[..., None]; c *= (.72 + .28 * cave(h, 5, .42))[..., None]
    save('lime', srgb(c), 74); save('lime_n', bumps(h, mm), 76); rough = np.clip(.93 - .05 * thick * .5 - .06 * stroke / stroke.std() * .4, .7, 1); save('lime_r', np.stack([cave(h, 8, .30), rough, 0 * h], -1), 70, 512)

def floor(n=2048, M=2000., boards=12):
    mm = M / n; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * mm; B = M / boards; j = np.minimum((y / B).astype(int), boards - 1); fy = y - j * B; h = np.zeros((n, n)); c = np.zeros((n, n, 3)); ph = np.zeros((n, n)); knot = np.zeros((n, n)); r = np.random.default_rng(77)
    X = 2 * PI * x / M; w1 = noise(n, 90, 12, 50); w2 = noise(n, 26, 5, 51); fibre = .6 * noise(n, 60, .75, 52) + .4 * noise(n, 18, .6, 53); pore = noise(n, 7, .55, 54)
    for b in range(boards):
        m = j == b; yc = r.uniform(-.1, 1.1) * B; d0 = r.uniform(12, 60); p = r.uniform(0, 7, 4); wob = r.uniform(3, 11) * np.sin(X[m] + p[0]) + r.uniform(1, 5) * np.sin(2 * X[m] + p[1]); deep = d0 + r.uniform(8, 30) * (1 + np.sin(X[m] + p[2])) + r.uniform(2, 9) * np.sin(3 * X[m] + p[3])
        q = np.hypot(fy[m] - yc - wob, deep) / r.uniform(3.6, 6.2)
        for _ in range(r.integers(0, 3)): kx, ky, s = r.uniform(0, M), r.uniform(.2, .8) * B, r.uniform(7, 15); dx = (x[m] - kx + M / 2) % M - M / 2; e = np.hypot(dx * .62, fy[m] - ky) / s; q += r.choice([-1, 1]) * 3.4 * np.exp(-e * e * .42); knot[m] = np.maximum(knot[m], soft(1.05, .72, e + .06 * w2[m]))
        ph[m] = q + r.uniform(0, 9)
    ph += .16 * w1 + .07 * w2; f = ph % 1; late = soft(.35, .93, f) * soft(1., .95, f); tone = r.normal(0, 1, boards)[j]; warm = r.normal(0, 1, boards)[j]
    early = np.array([.40, .295, .185]); dark = np.array([.215, .125, .062]); t = (late * (.62 + .1 * w1))[..., None]; c = early * (1 - t) + dark * t; c *= (1 + .13 * tone + .10 * fibre + .05 * w1)[..., None]; c *= 1 + np.array([.05, 0, -.06]) * warm[..., None] * .8; c = c * (1 - knot[..., None] * .8) + np.array([.085, .042, .020]) * knot[..., None] * (.8 + .3 * late[..., None])
    c *= (1 - .32 * soft(1.7, 3., pore))[..., None]
    # scrubbed every Saturday: soft wood goes, hard wood stays, and the brush leaves pale lines along the boards
    lines = soft(1.35, 2.6, noise(n, 150, .7, 60)) * soft(-.6, .9, noise(n, 160, 50, 61)) + .7 * soft(1.6, 2.7, at(noise(n, 80, .8, 62), x / mm + 0, y / mm + 9 * np.sin(X * 2 + 1))); grey = np.array([.47, .405, .315]); k = np.clip(.20 + .13 * noise(n, 120, 60, 63) + .50 * lines, 0, .8)[..., None] * (1 - knot[..., None] * .7); c = c * (1 - k) + grey * k * (.72 + .28 * (1 - t))
    h = .34 * late + .10 * fibre + .5 * knot + .16 * w1 - .22 * lines - .12 * soft(1.7, 3., pore)
    e = np.minimum(fy, B - fy) + .35 * noise(n, 40, 3, 64); worn = 2.2 + .8 * noise(n, 120, 30, 65); cup = ((fy / B - .5) * 2) ** 2; h += .5 * cup * np.sign(tone) + r.normal(0, .22, boards)[j]; edge = soft(1.1, 1.1 + np.maximum(1.2, worn * 1.7), e); h = h * edge - (1 - edge) * 2.4; gap = soft(1.7, .9, e); c *= (1 - .93 * gap - .28 * (1 - edge) * (1 - gap))[..., None]
    dent = soft(2.6, 3.4, noise(n, 3.2, 2.2, 66)); h -= dent * .4; c *= (1 - .16 * dent)[..., None]; metal = np.zeros((n, n)); rr = np.random.default_rng(8)
    for b in range(boards):
        for q in range(4):
            for v in (.17, .83):
                nx, ny = (q + .5) * M / 4 + rr.uniform(-7, 7), (b + v) * B + rr.uniform(-5, 5); d = np.hypot((x - nx + M / 2) % M - M / 2, y - ny); head = soft(4.3, 3.7, d); ring = soft(9, 4, d) * (1 - head); c = c * (1 - .8 * head[..., None]) + np.array([.055, .048, .043]) * .8 * head[..., None]; c *= (1 - .42 * ring)[..., None]; h = h - 1.1 * soft(5.6, 3.9, d) + .10 * head * np.cos(d); metal = np.maximum(metal, head)
    save('floor', srgb(c), 76); save('floor_n', bumps(h * .9, mm), 78); save('floor_r', np.stack([cave(h, 5, .30) * (1 - .6 * gap), np.clip(.80 + .10 * (1 - late) - .10 * lines - .3 * metal - .05 * fibre, .3, 1), metal * .6], -1), 72, 1024)

def duck(n=512, M=160.):
    mm = M / n; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * mm; N = 104; p = M / N; X = x + .12 * noise(n, 6, 30, 70); Y = y + .12 * noise(n, 30, 6, 71); i = np.floor(X / p).astype(int); j = np.floor(Y / p).astype(int); u = X / p - i - .5; v = Y / p - j - .5; over = (i + j) % 2 == 0
    a, b = (1 + .14 * np.random.default_rng(s).standard_normal(N) for s in (72, 73)); warp = np.sqrt(np.maximum(0, 1 - (u * 2 / a[i % N]) ** 2)) * (.55 + .45 * np.cos(v * PI)); weft = np.sqrt(np.maximum(0, 1 - (v * 2 / b[j % N]) ** 2)) * (.55 + .45 * np.cos(u * PI)); t = np.where(over, np.maximum(warp, weft * .55), np.maximum(weft, warp * .55)); slub = soft(1.4, 3, noise(n, 14, .9, 74)) + soft(1.4, 3, noise(n, .9, 14, 75)); h = t * .42 + slub * .16
    g = (.50 + .32 * t) * (1 + .05 * noise(n, 40, 2, 76) + .05 * noise(n, 2, 40, 77) + .10 * slub); c = np.stack([g * .86, g * .78, g * .62], -1); save('duck', srgb(c * .74), 80); save('duck_n', bumps(h, mm), 80)

def iron(n=512, M=300.):
    mm = M / n; h = .10 * noise(n, 1.6, 1.6, 80) + .16 * noise(n, 5, 5, 81) + .22 * noise(n, 24, 24, 82) - .35 * soft(2.3, 3.2, noise(n, 1.6, 1.6, 83)); save('iron_n', bumps(h, mm), 80)
    o = np.clip(.52 + .10 * noise(n, 40, 40, 84) + .07 * noise(n, 4, 4, 85), .25, .9); save('iron_r', np.stack([np.ones((n, n)), o, .8 + .2 * (o < .5)], -1), 75)

def maize(w=1280, h=480):  # 2.5 m high, 6.67 m wide. Grey: how much light a leaf takes
    S = 3; r = np.random.default_rng(5); im = Image.new('RGBA', (w * S, h * S), (24, 24, 24, 0)); W, Ht = w * S, h * S; px = Ht / 2.5; d = ImageDraw.Draw(im)
    def poly(pts, g): [d.polygon([(x + o, y) for x, y in pts], fill=(g, g, g, 255)) for o in (-W, 0, W)]
    for i in range(74):
        lit = .25 + .75 * i / 74; x = r.uniform(0, W); tall = r.uniform(1.8, 2.2); lean = r.normal(0, .05); X = lambda t: x + lean * tall * px * t * t; Y = lambda t: Ht - t * tall * px; base = 40 + 110 * lit; sw = .012 * px
        poly([(X(0) - sw, Y(0)), (X(.95) - sw * .4, Y(.95)), (X(.95) + sw * .4, Y(.95)), (X(0) + sw, Y(0))], int(base * .8))
        for k in range(12):
            t = .10 + .80 * (k + r.uniform(0, .5)) / 12; side = 1 if k % 2 else -1; L = r.uniform(.42, .75) * px * (1.05 - .4 * t); up = r.uniform(.45, 1.15); droop = r.uniform(.8, 1.75); reach = r.uniform(.35, .95); wide = r.uniform(.045, .085) * px * r.uniform(.45, 1); a, b, m = [], [], []
            for q in np.linspace(0, 1, 14): cx, cy = X(t) + side * L * reach * q, Y(t) - L * (up * q - droop * q * q * .85); wd = wide * (np.sin(PI * min(1, .18 + q * .82)) ** .7) * (1 - q ** 4) * (1 + .12 * np.sin(q * 19 + k)); a.append((cx + side * wd * .25, cy - wd * .5)); b.append((cx - side * wd * .25, cy + wd * .5)); m.append((cx, cy))
            g = int(base * r.uniform(.65, 1.15)); poly(a + m[::-1], min(255, int(g * 1.18))); poly(m + b[::-1], int(g * .82))
        for k in range(9): a = (k - 4) * .14 + r.normal(0, .05); l = r.uniform(.14, .26) * px; [d.line([(X(.95) + o, Y(.95)), (X(.95) + o + np.sin(a) * l * .5, Y(.95) - np.cos(a) * l * .6), (X(.95) + o + np.sin(a * 1.6) * l, Y(.95) - np.cos(a * 1.3) * l)], fill=(int(base * 1.15),) * 3 + (255,), width=9) for o in (-W, 0, W)]
    im = im.resize((w, h), Image.LANCZOS); f = OUT / 's-shop-maize.webp'; im.save(f, quality=60, alpha_quality=60, method=6); print(f.name, im.size, f.stat().st_size >> 10, 'KB', 'covered', (np.asarray(im)[..., 3] > 127).mean().round(2))
for f in want: globals()[f]()
