# Every surface of the televisions, the chair, the carton and the blanket in one sheet of 512 pixel tiles, 4 x 2: out/sheet.png (colour), out/sheet_h.png (how high it stands, grey). src/sets.js makes a texture array of it.
# 0 veneer, 1 damask, 2 board, 3 plaid, 4 cloth of the loudspeaker, 5 the print on the carton, 6 small things (lace, label, dial, signs), 7 scratches, dust, smears.   python art/sets/sheet.py
import numpy as np, math, os
from PIL import Image, ImageDraw
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); OUT = H + '/out/'; S = H + '/../../../assets-staging/house/sets/'; N = 512; os.makedirs(OUT, exist_ok=True); TAU = math.tau
C = np.zeros((8, N, N, 3), np.float32); B = np.full((8, N, N), .5, np.float32)
pic = lambda f, w=N, h=N: np.asarray(Image.open(S + f).convert('RGB').resize((w, h), Image.LANCZOS), np.float32) / 255
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gray = lambda a: a @ np.array([.3, .59, .11], np.float32); norm = lambda a: (a - a.mean()) / (a.std() + 1e-9); mix = lambda a, b, k: a * (1 - k[..., None]) + np.asarray(b) * k[..., None]; rgb = lambda h: np.array([h >> 16 & 255, h >> 8 & 255, h & 255], np.float32) / 255
def noise(scale, oct=4, seed=0, an=(1, 1), n=N):
    g = np.random.default_rng(seed); o = 0; a = 1
    for i in range(oct): s = scale / 2 ** i; o = o + a * norm(nd.gaussian_filter(g.standard_normal((n, n)), (s * an[0], s * an[1]), mode='wrap')); a *= .55
    return norm(o)
flat = lambda h, s: norm(h - nd.gaussian_filter(h, s, mode='wrap')) # only what is fine in it
level = lambda h, k=.16: np.clip(.5 + k * h, 0, 1)

# 0 veneer, 1 m wide: rosewood, browner, under old varnish
c = pic('rosewood_veneer1/rosewood_veneer1_diff_1k.jpg'); g = gray(c); c = (c * .62 + g[..., None] * .38) * np.array([.92, .80, .74]); c = c * (1 + .06 * noise(60, 4, 1)[..., None]); c = np.clip((c - .02) * 1.05, 0, 1); C[0] = c; B[0] = level(flat(g, 6), .12)

# 1 damask, .253 x .384 m: the ground moss, the flowers old gold. What is worn or dusty is the shader's business
d = pic('floral_jacquard/floral_jacquard_diff_1k.jpg', N, N); g = gray(d); low = nd.gaussian_filter(g, 1.6, mode='wrap'); wide = nd.gaussian_filter(g, 40, mode='wrap'); k = soft(-.55, .75, norm(low - wide)); fine = flat(g, 2.2); h = gray(pic('floral_jacquard/floral_jacquard_disp_1k.jpg'))
c = mix(np.broadcast_to(rgb(0x4d4a31), (N, N, 3)), rgb(0x8d7d50), k) * (1 + .13 * np.clip(fine, -2, 2)[..., None]); C[1] = np.clip(c, 0, 1); B[1] = np.clip(.38 + .20 * k + .10 * np.clip(fine, -2, 2) + .03 * norm(h), 0, 1)

# 2 board, .38 m: kraft paper over flutes that run up and down
c = pic('Cardboard004/Cardboard004_1K-JPG_Color.jpg'); g = gray(c); bad = nd.gaussian_filter((np.abs(c[..., 0] - c[..., 2] - .36) > .13).astype(np.float32), 3, mode='wrap'); fib = noise(1.1, 2, 21, (.45, 3)) * .5 + noise(.8, 2, 22, (2.4, .5)) * .35; fleck = soft(2.3, 3.2, noise(.9, 1, 23)); pale = soft(2.4, 3.3, noise(1.0, 1, 24)); flute = np.cos(np.arange(N) / N * TAU * 50)[None]
base = np.broadcast_to(rgb(0xa17a50), (N, N, 3)) * (1 + .045 * fib + .035 * noise(26, 5, 25) + .016 * flute)[..., None]; c = mix(base, c * np.array([.80, .86, 1.05]), np.clip(.35 * (1 - np.clip(bad * 4, 0, 1)), 0, 1)); c = mix(c, rgb(0x5d4430), fleck * .55); c = mix(c, rgb(0xc9a77c), pale * .5); C[2] = np.clip(c, 0, 1); B[2] = level(.55 * fib + .50 * flute + .25 * noise(5, 3, 26), .11)

# 3 plaid, .562 x .474 m: rust, cream and a brown that is nearly black, washed too often
c = pic('curly_teddy_checkered/curly_teddy_checkered_diff_1k.jpg'); g = gray(c); teal = np.clip((c[..., 1] - c[..., 0]) * 4.2, 0, 1); lum = nd.gaussian_filter(g, 5, mode='wrap'); fine = flat(g, 5); fuzz = noise(1.0, 2, 31, (1, 1)) * .6 + noise(1.4, 2, 32, (3, .6)) * .4
teal = nd.gaussian_filter(teal, 2.0, mode='wrap'); t = soft(.18, .80, lum); c = mix(np.broadcast_to(rgb(0x2a211d), (N, N, 3)), rgb(0xb7a784), t); c = mix(c, mix(np.broadcast_to(rgb(0x5a2a1c), (N, N, 3)), rgb(0x96603f), soft(.42, .72, lum)), np.clip(teal * 1.15, 0, 1)); C[3] = np.clip(c * (1 + .12 * np.clip(fine, -2.4, 2.4) + .055 * fuzz)[..., None], 0, 1); B[3] = level(.7 * np.clip(fine, -2.4, 2.4) + .5 * fuzz, .15)

# 4 cloth of the loudspeaker, .128 m: thick yarn over and under, a thread of brass in it
y, x = np.mgrid[0:N, 0:N].astype(np.float32); m = 40; u, v = x / N * m, y / N * m; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu - .5, v - iv - .5; over = (iu + iv) % 2; r = np.random.default_rng(4); ya, yb = r.uniform(.72, 1.12, m), r.uniform(.72, 1.12, m); warp = np.cos(fu * math.pi) ** .7 * (.55 + .45 * np.cos(fv * math.pi)); weft = np.cos(fv * math.pi) ** .7 * (.55 + .45 * np.cos(fu * math.pi)); h = np.where(over == 1, warp, weft); tw = .5 + .5 * np.sin((np.where(over == 1, v * 3 + fu * 2.4, u * 3 + fv * 2.4)) * TAU)
A_ = [0xa98f5e, 0x8e764a, 0xb9a273, 0x6d5636]; ca = np.array([rgb(A_[i]) for i in r.integers(0, 4, m)]); cb = np.array([rgb(A_[i]) for i in r.integers(0, 4, m)]); c = np.where((over == 1)[..., None], ca[iu] * ya[iu][..., None], cb[iv] * yb[iv][..., None]); gold = ((iu % 8 == 3) & (over == 1)) | ((iv % 10 == 6) & (over == 0)); c = np.where(gold[..., None], rgb(0xd9b566), c); c = c * (.30 + .70 * h[..., None]) * (.86 + .14 * tw[..., None]) * (1 + .07 * noise(24, 4, 41)[..., None]); C[4] = np.clip(c, 0, 1); B[4] = np.clip(.15 + .7 * h + .08 * tw, 0, 1)

# 5 the print: a television in one dark ink, .46 m wide, the signs below it. White is ink
Z = 4; W = N * Z; im = Image.new('L', (W, W), 0); q = ImageDraw.Draw(im); K = W / 460. # millimetres
def line(p, w=2.2, close=False, fill=255):
    p = [(a * K, b * K) for a, b in p]; p = p + [p[0]] if close else p; q.line(p, fill=fill, width=max(1, int(w * K)), joint='curve'); e = w * K / 2
    for a, b in (p[0], p[-1]): q.ellipse((a - e, b - e, a + e, b + e), fill=fill)
def fat(x0, y0, x1, y1, r, n=40, e=2.6): # a picture tube is not a rectangle
    cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2; o = []
    for i in range(n * 4): t = i / (n * 4) * TAU; c, s = math.cos(t), math.sin(t); o.append((cx + a * np.sign(c) * abs(c) ** (2 / (e * 2.4)), cy + b * np.sign(s) * abs(s) ** (2 / (e * 2.4))))
    return o
def rnd(x0, y0, x1, y1, r, n=8): return [(cx + math.cos(a) * r, cy + math.sin(a) * r) for cx, cy, a0 in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n))]
def full(p, fill=255): q.polygon([(a * K, b * K) for a, b in p], fill=fill)
front = rnd(52, 62, 372, 322, 16); side = [(372, 80), (418, 100), (418, 288), (372, 312)]; full(side); full([(376, 88), (413, 105), (413, 283), (376, 303)], 0)
for i in range(19): a = i / 18; line([(377 + a * 2, 92 + a * 208), (412, 107 + a * 174)], .9 + a * .9)
line(front, 4.2, True); line(rnd(60, 70, 364, 314, 11), 1.3, True); full(rnd(70, 80, 354, 262, 16)); scr = fat(82, 90, 342, 252, 26); full(scr, 0); line(scr, 1.6, True)
for i in range(46): # the shine on the glass, drawn with a pen
    a = i / 45; x0 = 96 + a * 226; l = 26 + 40 * math.sin(a * 9) ** 2 + 60 * (a < .35) * (1 - a / .35); y0 = 104 + 6 * math.sin(a * 21); line([(x0, y0 + l * .9), (x0 + l * .62, y0)], .8 + .7 * (a < .3))
line([(90, 262), (334, 262)], 1.2)
for i in range(16): line([(76 + i * 7.2, 276), (76 + i * 7.2, 303)], 3.0)
for i in range(7): full(rnd(206 + i * 15, 280, 217 + i * 15, 290, 2)); line([(206 + i * 15, 297), (217 + i * 15, 297)], 1.2)
q.ellipse([v * K for v in (322, 274, 350, 302)], outline=255, width=int(2.4 * K)); line([(336, 288), (344, 279)], 2.4); full([(84, 322), (112, 322), (108, 331), (88, 331)]); full([(312, 322), (340, 322), (336, 331), (316, 331)])
full([(196, 62), (228, 62), (222, 52), (202, 52)]); line([(207, 53), (118, 4)], 2.4); line([(217, 53), (330, 2)], 2.4); q.ellipse([v * K for v in (115, 1, 121, 7)], fill=255); q.ellipse([v * K for v in (327, -1, 333, 5)], fill=255)
line([(424, 312), (440, 304)], 1.6); line([(30, 335), (430, 335)], 1.4)
def sign_up(x): # this side up, keep dry, glass
    for d in (0, 34): full([(x + 14 + d, 358), (x + 28 + d, 380), (x + 19 + d, 380), (x + 19 + d, 420), (x + 9 + d, 420), (x + 9 + d, 380), (x + d, 380)])
    line([(x - 2, 430), (x + 64, 430)], 5)
sign_up(38); x = 178; q.pieslice([v * K for v in (x - 36, 366, x + 36, 434)], 180, 360, fill=255)
for i in range(-1, 2): q.pieslice([v * K for v in (x + i * 24 - 12, 393, x + i * 24 + 12, 408)], 180, 360, fill=0)
line([(x, 398), (x, 428), (x + 4, 434), (x + 10, 433), (x + 12, 427)], 3.6); line([(x, 360), (x, 368)], 3.6)
for a, b in ((-40, 352), (-24, 346), (26, 345), (42, 353)): line([(x + a, b), (x + a - 4, b + 13)], 3)
x = 296; full([(x - 22, 356), (x + 22, 356), (x + 19, 384), (x + 8, 398), (x + 3.5, 402), (x + 3.5, 424), (x + 18, 431), (x - 18, 431), (x - 3.5, 424), (x - 3.5, 402), (x - 8, 398), (x - 19, 384)]); line([(x + 4, 357), (x - 3, 368), (x + 6, 376), (x, 388)], 2.4, fill=0)
sx, sy = 366, 356; line(rnd(sx, sy, sx + 68, sy + 74, 7), 3, True) # how large: a two and a nought drawn as strokes
line([(sx + 13, sy + 24), (sx + 17, sy + 15), (sx + 25, sy + 14), (sx + 30, sy + 21), (sx + 27, sy + 31), (sx + 13, sy + 52), (sx + 31, sy + 52)], 5.4); line([(sx + 38 + 9.5 + 9.5 * math.cos(a), sy + 33 + 19 * math.sin(a)) for a in np.linspace(0, TAU, 40)], 5.4); line([(sx + 10, sy + 63), (sx + 58, sy + 63)], 2)
ink = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; edge = np.clip(ink - nd.gaussian_filter(ink, 2.2), 0, 1); mot = noise(1.6, 3, 51); wash = .5 + .5 * np.cos(np.arange(N) / N * TAU * .46 / .0076)[None] # it lies thinner between the flutes
cover = np.clip(ink * (.80 + .10 * mot - .13 * wash - .16 * soft(.9, 2.2, noise(9, 4, 52))) + edge * .5 * ink, 0, 1); C[5] = cover[..., None]; B[5] = .5

# 6 small things: 0 0 lace (one of 20 pieces, out from the middle upwards), 256 0 the label, 256 256 the ring of numbers, 0 256 a square of tape
im = Image.new('L', (W, W), 0); q = ImageDraw.Draw(im); K = W / 512.
def th(p, w=5, close=False): line(p, w, close)
def arc(cx, cy, r, a0, a1, w=5, n=24, sy=1): th([(cx + r * math.cos(math.radians(a)), cy - r * sy * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)], w)
E = 256 # one repeat is 256 wide, 256 high, v = 0 the middle of the doily at the bottom
Y = lambda v: 256 - v * 256
q.rectangle((0, Y(.17) * K, E * K, 256 * K), fill=255)
for k in range(4): x = 32 + k * 64; q.ellipse([v * K for v in (x - 16, Y(.13), x + 16, Y(.04))], fill=0)
for v, w in ((.20, 9), (.40, 8), (.60, 8), (.80, 9)): th([(0, Y(v)), (E, Y(v))], w)
for k in range(5): x = k * 64; th([(x, Y(.20)), (x, Y(.40))], 7)
for k in range(4): x = 32 + k * 64; arc(x, Y(.29), 17, 0, 360, 6)
for k in range(3): x = k * 128; [th([(x + d * .25, Y(.40)), (x + d, Y(.60))], 7) for d in (-58, -36, -14, 14, 36, 58)]
for k in range(2): x = 64 + k * 128; arc(x, Y(.505), 15, 0, 360, 7)
for k in range(9): x = k * 32; th([(x, Y(.60)), (x + 16, Y(.70)), (x + 32, Y(.60))], 6); th([(x - 16, Y(.70)), (x, Y(.80)), (x + 16, Y(.70))], 6)
for k in range(2): x = 64 + k * 128; arc(x, Y(.80), 60, 0, 180, 9, 30, .72); [th([(x, Y(.80)), (x + 56 * math.cos(math.radians(a)), Y(.80) - 40 * math.sin(math.radians(a)))], 6) for a in range(20, 170, 28)]; [arc(x + 64 * math.cos(math.radians(a)), Y(.80) - 47 * math.sin(math.radians(a)), 6, 0, 360, 4, 10) for a in range(18, 170, 24)]
lace = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; small = np.zeros((N, N, 3), np.float32); small[:256, :256] = np.clip(lace[:256, :256, None] * 1.1, 0, 1)
im = Image.new('RGB', (1024, 1024), (214, 204, 178)); q = ImageDraw.Draw(im); K = 4; ink_ = (52, 46, 44); q.rectangle((22, 22, 1001, 640), outline=ink_, width=5); q.rectangle((22, 22, 1001, 132), fill=(92, 40, 34)); q.rectangle((40, 40, 240, 114), fill=(214, 204, 178)) # 256 x 164: a form, filled in by hand, no word of it to be read
for yy in (232, 332, 432, 532): q.line((50, yy, 974, yy), fill=(120, 104, 90), width=3)
q.line((640, 432, 640, 640), fill=ink_, width=4); r = np.random.default_rng(66)
for x0 in (262, 520, 760): q.rectangle((x0, 66, x0 + r.integers(120, 210), 88), fill=(214, 204, 178))
def hand(x, y, n, s, col=(38, 44, 92), slant=.42): # letters without a meaning
    pts = []; a = 0; up = r.uniform(.7, 1.1, n + 1); lp = r.integers(0, 6, n + 1)
    for i in range(n * 26):
        k = i // 26; t = i / 26 * TAU; tall = 2.1 if lp[k] == 0 else 1.0; low = 1.7 if lp[k] == 1 else 1.0; yy = math.sin(t) * (tall if math.sin(t) > 0 else low) * up[k] * s * .5; xx = i * s * .034 + math.cos(t) * s * (.24 + .10 * (lp[k] == 2)); pts.append((x + xx + yy * slant, y - yy))
    for a, b in zip(pts[:-1], pts[1:]): q.line((*a, *b), fill=col, width=int(5 + 2.4 * math.sin(b[1] * .05) + 1.5 * (b[1] > a[1])))
    return x + n * 26 * s * .034
x = hand(66, 206, 6, 46); hand(x + 50, 208, 9, 44); x = hand(70, 308, 4, 44); hand(x + 40, 306, 7, 46); x = hand(64, 408, 8, 44); hand(66, 508, 5, 44); hand(690, 590, 4, 56, (120, 34, 30), .5); q.ellipse((720, 150, 960, 390), outline=(116, 52, 58), width=9); q.ellipse((752, 182, 928, 358), outline=(116, 52, 58), width=4); q.line((700, 300, 990, 214), fill=(116, 52, 58), width=10); q.line((704, 330, 994, 244), fill=(116, 52, 58), width=6)
lab = np.asarray(im.crop((0, 0, 1024, 656)).resize((256, 164), Image.LANCZOS), np.float32) / 255; f = noise(18, 4, 61, n=256)[:164]; ring_ = np.hypot(*(np.mgrid[0:164, 0:256] - np.array([118, 60])[:, None, None])); lab = lab * (1 + .035 * f)[..., None]; lab = mix(lab, lab * np.array([.72, .58, .40]), np.exp(-((ring_ - 34) / 1.8) ** 2) * soft(-.8, .6, f) * .8 + .20 * soft(.4, 1.8, f)); small[:164, 256:] = lab
im = Image.new('L', (1024, 1024), 0); q = ImageDraw.Draw(im); K = 4 # the numbers round the knob: strokes at every number, longer at every third
for i in range(13): a = math.radians(-128 + i * 256 / 12 - 90); c, s = math.cos(a), math.sin(a); r0, r1 = (.74, .96) if i % 3 == 0 else (.80, .93); q.line((512 + c * 512 * r0, 512 + s * 512 * r0, 512 + c * 512 * r1, 512 + s * 512 * r1), fill=255, width=34 if i % 3 == 0 else 20)
small[256:, 256:] = (np.asarray(im.resize((256, 256), Image.LANCZOS), np.float32) / 255)[..., None]; C[6] = small; B[6] = np.where(np.arange(N)[None] < 256, gray(small), .5)

# 7 red: scratches, green: dust, blue: smears of hands and of a cloth. Drawn nine times over, so that it goes on past every edge
ROUND = [(i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]
im = Image.new('L', (W, W), 0); q = ImageDraw.Draw(im); r = np.random.default_rng(7)
for i in range(420):
    x, y = r.uniform(0, W, 2); a = r.uniform(0, TAU); l = r.exponential(150) + 14; b = r.normal(0, .0016); p = []
    for k in range(12): p.append((x, y)); x += math.cos(a) * l / 11; y += math.sin(a) * l / 11; a += b * l / 11
    f, w = int(r.uniform(50, 255)), int(r.choice([2, 2, 3, 5])); [q.line([(c + i * W, d + j * W) for c, d in p], fill=f, width=w) for i, j in ROUND]
C[7, ..., 0] = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; dots = nd.gaussian_filter((r.random((N, N)) > .9968).astype(np.float32), .75, mode='wrap') * 5; fluff = Image.new('L', (W, W), 0); q = ImageDraw.Draw(fluff)
for i in range(46):
    x, y = r.uniform(0, W, 2); a = r.uniform(0, TAU); p = []
    for k in range(14): p.append((x, y)); x += math.cos(a) * 9; y += math.sin(a) * 9; a += r.normal(0, .45)
    f = int(r.uniform(90, 220)); [q.line([(c + i * W, d + j * W) for c, d in p], fill=f, width=3) for i, j in ROUND]
C[7, ..., 1] = np.clip(dots * r.uniform(.3, 1, (N, N)) + np.asarray(fluff.resize((N, N), Image.LANCZOS), np.float32) / 255 * .8 + .10 * soft(-.5, 2, noise(1.2, 3, 71)), 0, 1)
sm = Image.new('L', (N * 2, N * 2), 0); q = ImageDraw.Draw(sm)
for i in range(5): # somebody has wiped it, long ago
    cx, cy, R = r.uniform(0, 1024), r.uniform(0, 1024), r.uniform(300, 760); f = r.uniform(20, 120, 12); lean = (-48, 34, -14, 62, 8)[i]; [q.arc((cx + a * 1024 - R - k * 7, cy + b * 1024 - R - k * 7, cx + a * 1024 + R + k * 7, cy + b * 1024 + R + k * 7), 42 + lean, 138 + lean, fill=int(f[k]), width=5) for k in range(12) for a, b in ROUND]
C[7, ..., 2] = np.clip(np.asarray(sm.resize((N, N), Image.LANCZOS), np.float32) / 255 * .7 + .5 * soft(-.4, 1.9, noise(34, 5, 75)), 0, 1); B[7] = C[7, ..., 0]

put = lambda a: np.concatenate([np.concatenate(list(a[i * 4:i * 4 + 4]), 1) for i in range(2)], 0); Image.fromarray((np.clip(put(C), 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + 'sheet.png'); Image.fromarray((np.clip(put(B), 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + 'sheet_h.png'); print('sheet', put(C).shape)
