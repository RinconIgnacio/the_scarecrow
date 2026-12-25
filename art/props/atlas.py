# Every surface of the props in one sheet of 512 pixel tiles, 8 x 4. props.js turns it into a texture array, so a whole room is one draw call.
# Three pictures: colour; bumps x, bumps y, roughness; tint mask, metal. Run with the venv python.
import numpy as np, json, os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); OUT = H + '/out/'; A = H + '/../../../assets-staging/'; T = A + 'mill/place/textures/'; N = 512
FONT = H + '/../../assets/fonts/'
rng = np.random.default_rng(5)
LAYERS = ['plank', 'planks', 'wood', 'paint', 'rust', 'iron', 'burlap', 'cord', 'cloth', 'paper', 'signs', 'signs2', 'jute', 'leather', 'belt', 'canvas',
          'form', 'truck', 'engine', 'rope', 'doll', 'free1', 'valve', 'free2', 'can', 'free3', 'cast', 'enamel', 'bucket', 'free4', 'free5', 'broom']
C = np.zeros((32, N, N, 3), np.float32); B = np.zeros((32, N, N, 3), np.float32); R = np.zeros((32, N, N, 3), np.float32); B[..., :2] = .5; B[..., 2] = .9; R[..., 0] = 1
L = {n: i for i, n in enumerate(LAYERS)}
def pic(f, size=N, box=None):
    i = Image.open(f).convert('RGB'); i = i.crop(box) if box else i; return np.asarray(i.resize((size, size), Image.LANCZOS), np.float32) / 255
def noise(scale, oct=4, seed=0, aniso=(1, 1)): # tiles
    g = np.random.default_rng(seed); out = 0; amp = 1; tot = 0
    for o in range(oct):
        s = scale / 2 ** o; out = out + amp * norm(nd.gaussian_filter(g.standard_normal((N, N)), (s * aniso[0], s * aniso[1]), mode='wrap')); tot += amp; amp *= .55
    return norm(out)
norm = lambda a: (a - a.mean()) / (a.std() + 1e-9)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
gray = lambda a: a @ np.array([.3, .59, .11], np.float32)
mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]
def bumps(h, k): # height to bumps
    x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(x * x + y * y + 1); return np.stack([x / l * .5 + .5, y / l * .5 + .5], -1)
def put(n, c, b=None, rough=None, mask=None, metal=None):
    i = L[n]; C[i] = np.clip(c, 0, 1)
    if b is not None: B[i, ..., :2] = b[..., :2]
    if rough is not None: B[i, ..., 2] = np.clip(rough, .05, 1)
    if mask is not None: R[i, ..., 0] = np.clip(mask, 0, 1)
    if metal is not None: R[i, ..., 1] = np.clip(metal, 0, 1)
def tile(a): # hide the seam of a cropped picture
    w = N // 6; k = sm(0, w, np.arange(N, dtype=np.float32)); r = np.roll(a, N // 2, 1); kk = np.minimum(k, k[::-1]); a = a * kk[None, :, None] + r * (1 - kk[None, :, None]); r = np.roll(a, N // 2, 0); return a * kk[:, None, None] + r * (1 - kk[:, None, None])
def set3(d, stem=None): d = T + d + '/' + (stem or d); return pic(d + '_diff_1k.jpg'), pic(d + '_nor_gl_1k.jpg'), pic(d + '_arm_1k.jpg')

# --- wood. The grain always runs along u.
c, b, r = set3('dark_wooden_planks'); put('plank', c * r[..., :1] * 1.25, b, r[..., 1])
c, b, r = set3('worn_planks'); c, r = np.rot90(c), np.rot90(r); b = np.rot90(b); b = np.stack([1 - b[..., 1], b[..., 0], b[..., 2]], -1); put('planks', c * r[..., :1] * .8, b, r[..., 1])
g = noise(3, 4, 1, (.5, 9)); g2 = noise(14, 3, 2, (.35, 8)); ring = np.sin((noise(60, 2, 3, (.5, 3)) * 2.2 + np.linspace(0, 1, N, endpoint=False)[:, None] * math.tau * 5) * 2); h = g * .5 + g2 * .35 + ring * .35
crack = sm(1.7, 2.3, noise(5, 3, 4, (.16, 9))); k = .62 + .10 * h; c = np.stack([k, k * .84, k * .66], -1) * (1 - .65 * crack[..., None]); stain = sm(.3, 1.8, noise(40, 4, 5)); put('wood', mix(c, c * .72, stain), bumps(h * .3 - crack * 1.6, .9), .72 + .08 * h + .1 * stain)
# --- metal
d, b, r = set3('rusty_metal_04'); sat = d.max(-1) - d.min(-1); paint = sm(.20, .10, nd.gaussian_filter(sat, .6)) * sm(.18, .36, gray(d))
keep = np.clip(paint + sm(-.9, .5, noise(30, 5, 7)) * .9 * sm(.02, .3, paint + .16), 0, 1); keep = np.maximum(paint, keep); ru = np.stack([.30 + .10 * noise(4, 4, 8), .17 + .05 * noise(4, 4, 9), .09 + .02 * noise(5, 4, 10)], -1)
ru = mix(ru, d * .9, np.full((N, N), .55, np.float32)); tone = .74 + .05 * noise(50, 4, 11) + .03 * noise(1.5, 2, 12); drip = sm(.6, 2.2, noise(10, 3, 13, (6, .5))); pc = np.stack([tone] * 3, -1) * (1 - .45 * drip[..., None] * np.array([.5, .8, 1]))
put('paint', mix(ru, pc, keep), bumps(nd.gaussian_filter(keep, .8) * 1.6 + noise(2, 2, 14) * .05, 1.1), .86 - .42 * keep + .1 * drip, keep, .55 * (1 - keep))
rk = sm(-.2, 1.4, noise(26, 5, 15)); pit = noise(2.2, 3, 16); rc = np.stack([.22 + .05 * pit, .135 + .035 * pit, .09 + .02 * pit], -1); dk = np.stack([.13 + .02 * pit] * 3, -1) * np.array([1, .93, .86]); put('rust', mix(rc, dk, rk) * (1 - .35 * sm(.8, 2.4, noise(9, 3, 17, (5, .5)))[..., None]) + .04 * d, bumps(pit * .35 + noise(9, 3, 18) * .25, .8), .9 - .3 * rk, None, .35 + .4 * rk)
scr = np.zeros((N, N), np.float32); im = Image.new('L', (N, N)); dr = ImageDraw.Draw(im)
for _ in range(260): x, y = rng.uniform(0, N, 2); a = rng.normal(0, .35) + (math.pi / 2 if rng.random() < .15 else 0); l = rng.exponential(45); dr.line((x, y, x + math.cos(a) * l, y + math.sin(a) * l), fill=int(rng.uniform(40, 200)))
scr = np.asarray(im, np.float32) / 255; cl = noise(22, 5, 19); spot = sm(1.5, 2.6, noise(7, 4, 20)); k = .60 + .05 * cl + .22 * scr; ic = mix(np.stack([k] * 3, -1), np.stack([k * .52, k * .34, k * .22], -1), spot * .75)
put('iron', ic, bumps(noise(1.6, 3, 21) * .14 + cl * .1 - scr * .7, .7), .44 + .10 * cl + .35 * spot - .1 * scr, 1 - .5 * spot, .92 - .55 * spot)
ck = .56 + .05 * cl + .03 * noise(1.4, 3, 47); dust = sm(.4, 2.2, noise(28, 5, 48)); put('cast', mix(np.stack([ck] * 3, -1), np.stack([ck * .95, ck * .74, ck * .56], -1), dust * .8), bumps(noise(1.5, 3, 49) * .22 + cl * .1, .8), .55 + .1 * cl + .25 * dust, None, .55 - .3 * dust)
im = Image.new('L', (N, N)); dr = ImageDraw.Draw(im) # black enamel, gold lines
for y0 in (128, 384):
    dr.line((0, y0 - 40, N, y0 - 40), fill=255, width=3); dr.line((0, y0 + 40, N, y0 + 40), fill=255, width=3)
    for i in range(8):
        x0 = i * 64 + 32
        for sg in (-1, 1): dr.arc((x0 - 30, y0 - 26, x0 + 2, y0 + 6), 0, 270, fill=230, width=3); dr.arc((x0 - 2, y0 - 6, x0 + 30, y0 + 26), 180, 450, fill=230, width=3)
        dr.ellipse((x0 - 5, y0 - 5, x0 + 5, y0 + 5), fill=255)
gold = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255 * sm(-1.2, .4, noise(9, 4, 50)); chip = sm(1.5, 2.1, noise(8, 5, 51)); ec = mix(np.stack([.055 + .012 * cl] * 3, -1), np.broadcast_to(np.array([.62, .44, .16]), (N, N, 3)), gold); put('enamel', mix(ec, np.broadcast_to(np.array([.30, .24, .2]), (N, N, 3)), chip), bumps(-chip * 1.2 + noise(20, 3, 52) * .05, .7), .24 + .05 * cl + .4 * chip + .2 * dust, None, .1 + .7 * gold)
# --- cloth and rope
c = pic(H + '/in/burlap_hessian.webp'); b = pic(H + '/in/burlap_hessian_n.webp'); s = noise(45, 5, 22); put('burlap', c / c.mean((0, 1)) * np.array([.50, .41, .28]) * (1 - .22 * sm(0, 2, s)[..., None]), b, np.full((N, N), .97))
cx = Image.open(T + 'Rope001/Rope001_1K-JPG_Color.jpg'); w, hh = cx.size; put('cord', pic(T + 'Rope001/Rope001_1K-JPG_Color.jpg') * .8, pic(T + 'Rope001/Rope001_1K-JPG_NormalGL.jpg'), np.full((N, N), .95))
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); tw = np.sin((xx + yy) * math.tau / 5.33) * .5 + np.sin((xx - yy) * math.tau / 128 * 3) * .06; fz = noise(1.2, 2, 23); wear = noise(38, 5, 24); k = .56 + .07 * tw + .06 * fz + .07 * wear
put('cloth', np.stack([k] * 3, -1) * (1 - .3 * sm(.6, 2, noise(18, 4, 25))[..., None]), bumps(tw * .5 + fz * .35 + noise(34, 3, 26) * .5, .7), .93 + .03 * fz)
cv = (np.sin(xx * math.tau / 4) * np.sin(yy * math.tau / 4)); k = .66 + .06 * cv + .05 * noise(1.5, 2, 27) + .05 * noise(40, 4, 28); st = sm(.5, 2, noise(30, 5, 29)); put('canvas', mix(np.stack([k, k * .94, k * .82], -1), np.stack([k * .74, k * .64, k * .5], -1), st), bumps(cv * .4 + noise(30, 4, 30) * .8, .6), np.full((N, N), .95))
fib = np.zeros((N, N), np.float32)
def strands(n, spread, lw, seed):
    g = np.random.default_rng(seed); big = Image.new('L', (N, N), 0); z = np.zeros((N, N), np.float32)
    for layer in range(5):
        im = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(im)
        for _ in range(n // 5):
            x, y = g.uniform(0, N, 2); a = g.normal(0, spread); l = g.uniform(40, 170); bend = g.normal(0, .8); v = int(g.uniform(70, 255)); p = [(x + N + math.cos(a + bend * t) * l * t, y + N + math.sin(a + bend * t) * l * t) for t in np.linspace(0, 1, 7)]
            for ox in (-N, 0, N):
                for oy in (-N, 0, N): d.line([(q[0] + ox, q[1] + oy) for q in p], fill=v, width=lw)
        a = np.asarray(im.crop((N, N, 2 * N, 2 * N)), np.float32) / 255; z = np.where(a > 0, a * (.45 + .14 * layer), z * .8)
    return z
f = strands(5200, .55, 1, 31); put('jute', np.stack([.18 + .62 * f, .135 + .50 * f, .075 + .31 * f], -1) * (1 + .1 * noise(40, 3, 32)[..., None]), bumps(f * 2.2, .9), np.full((N, N), .97))
lt = noise(2.4, 3, 33); fold = noise(16, 4, 34); k = .50 + .05 * lt + .08 * fold; cr = sm(1.4, 2.2, noise(3.4, 3, 35)); put('leather', np.stack([k, k * .86, k * .72], -1) * (1 - .4 * cr[..., None]), bumps(lt * .3 - cr * .6, .8), .60 + .1 * fold + .2 * cr)
# The belt runs along v: worn shiny in the middle, laced where it is joined.
u = xx / N; bc = np.array([.21, .14, .09]) * (1 + .16 * noise(20, 3, 36, (4, .5)))[..., None]; bc *= (1 + .6 * np.exp(-((u - .5) / .22) ** 2))[..., None]; bh = -np.exp(-((u - .06) / .02) ** 2) - np.exp(-((u - .94) / .02) ** 2)
for y0 in (90, 330):
    j = np.abs(yy - y0) < 4; bc[j] *= .3; bh = bh - 2 * j
    for x0 in range(40, 480, 48): q = (np.abs(xx - x0 - (yy - y0) * .35) < 7) & (np.abs(yy - y0) < 26); bc[q] = [.46, .36, .22]; bh = bh + 2 * q
put('belt', bc, bumps(nd.gaussian_filter(bh, 1), .7), .55 - .15 * np.exp(-((u - .5) / .2) ** 2))
cre = 0
for i in range(26): a = rng.uniform(0, math.pi); q = (xx * math.cos(a) + yy * math.sin(a)) - rng.uniform(-200, 700); cre = cre + np.exp(-(q / 2.0) ** 2) * sm(-.2, 1, noise(40, 2, 60 + i)) * rng.choice([-1, 1])
k = .72 + .025 * noise(1.3, 2, 39) + .04 * noise(50, 4, 40); st = sm(.7, 1.9, noise(34, 5, 41)); edge = np.exp(-(np.abs(noise(34, 5, 41) - 1) / .12) ** 2); pc = np.stack([k, k * .83, k * .62], -1) + .06 * np.asarray(cre)[..., None]; put('paper', mix(pc, pc * np.array([.62, .55, .46]), np.clip(st * .6 + edge * .3, 0, 1)), bumps(np.asarray(cre) * 1.4 + noise(24, 4, 42) * .5, .8), np.full((N, N), .88))

# --- printed things: signs is one sheet of 1024 cut down, places in SIGN (x0, y0, x1, y1 of 512)
def sheet(draw):
    im = Image.new('RGB', (1024, 1024), (60, 50, 40)); draw(im, ImageDraw.Draw(im)); return im
f1 = lambda s: ImageFont.truetype(FONT + 'barlow.ttf', s); f2 = lambda s: ImageFont.truetype(FONT + 'sixcaps.ttf', s)
def mid(d, xy, t, f, fill): d.text(xy, t, font=f, fill=fill, anchor='mm')
def s1(im, d): # clock, two gauges, label, danger plate, breaker card
    cx = cy = 256; d.rectangle((0, 0, 512, 512), fill=(214, 200, 164)); d.ellipse((14, 14, 498, 498), outline=(40, 34, 28), width=6)
    for i in range(60): a = i * math.tau / 60; r = 232; l = 26 if i % 5 == 0 else 12; d.line((cx + math.sin(a) * r, cy - math.cos(a) * r, cx + math.sin(a) * (r - l), cy - math.cos(a) * (r - l)), fill=(30, 25, 22), width=9 if i % 5 == 0 else 3)
    for i, t in enumerate('12 1 2 3 4 5 6 7 8 9 10 11'.split()): a = i * math.tau / 12; mid(d, (cx + math.sin(a) * 176, cy - math.cos(a) * 176), t, f1(64), (30, 25, 22))
    for ox, lab in ((512, 'STEAM'), (768, 'VOLTS')):
        d.rectangle((ox, 0, ox + 256, 256), fill=(206, 196, 168)); c = (ox + 128, 128); d.ellipse((ox + 8, 8, ox + 248, 248), outline=(30, 26, 22), width=5)
        for i in range(31): a = math.radians(-135 + i * 9); l = 24 if i % 5 == 0 else 12; d.line((c[0] + math.sin(a) * 104, c[1] - math.cos(a) * 104, c[0] + math.sin(a) * (104 - l), c[1] - math.cos(a) * (104 - l)), fill=(150, 20, 14) if i > 24 else (30, 26, 22), width=5 if i % 5 == 0 else 3)
        mid(d, (c[0], 176), lab, f1(28), (30, 26, 22)); a = math.radians(-135); d.line((*c, c[0] + math.sin(a) * 92, c[1] - math.cos(a) * 92), fill=(20, 16, 14), width=7); d.ellipse((c[0] - 12, 116, c[0] + 12, 140), fill=(20, 16, 14))
    d.rectangle((512, 256, 1024, 512), fill=(226, 214, 180)); d.rectangle((526, 270, 1010, 498), outline=(60, 30, 24), width=5) # the label on every parcel
    d.text((548, 280), 'DELIVER TO', font=f1(34), fill=(96, 40, 30)); d.text((548, 316), 'THE BURLAP MILL', font=f1(58), fill=(30, 26, 24)); d.text((548, 380), 'MILL ROAD', font=f1(48), fill=(30, 26, 24)); d.text((548, 440), 'AFTER DARK', font=f1(38), fill=(96, 40, 30))
    for i in range(26): x = 830 + i * 6.4; d.line((x, 446, x, 488), fill=(30, 26, 24), width=int(1 + (i * 7) % 4))
    d.rectangle((0, 512, 512, 768), fill=(186, 170, 130)); mid(d, (256, 590), 'RAIL', f1(110), (34, 26, 20)); mid(d, (256, 700), 'AND LAMPS', f1(76), (34, 26, 20)); d.rectangle((12, 524, 500, 756), outline=(34, 26, 20), width=6)
    d.rectangle((512, 512, 1024, 768), fill=(190, 150, 40)); mid(d, (768, 600), 'DOOR', f1(120), (24, 20, 16)); mid(d, (768, 704), 'PRESS TO OPEN', f1(58), (24, 20, 16)); d.rectangle((524, 524, 1012, 756), outline=(24, 20, 16), width=8)
    d.rectangle((0, 768, 1024, 1024), fill=(214, 204, 178)) # the delivery book, two pages of ruled lines and one name after another crossed out
    for y in range(792, 1020, 24): d.line((10, y, 1014, y), fill=(120, 130, 150), width=2)
    d.line((512, 768, 512, 1024), fill=(90, 74, 56), width=12)
    g = np.random.default_rng(3)
    for y in range(796, 1010, 24):
        for x0, n in ((26, 7), (300, 4), (540, 7 if y < 960 else 0), (820, 4 if y < 960 else 0)):
            x = x0
            for _ in range(n):
                w = g.uniform(12, 34); p = [(x + t * w, y + 13 + math.sin(t * g.uniform(9, 16)) * 5 + g.normal(0, 1.5)) for t in np.linspace(0, 1, 9)]; d.line(p, fill=(34, 34, 60), width=2); x += w + 5
        if y < 930: d.line((22, y + 13, 480, y + 11), fill=(20, 16, 16), width=3)
SIGN = {'clock': (0, 0, 256, 256), 'steam': (256, 0, 384, 128), 'volts': (384, 0, 512, 128), 'label': (256, 128, 512, 256), 'rail': (0, 256, 256, 384), 'door': (256, 256, 512, 384), 'book': (0, 384, 512, 512)}
def grime(im, seed, k=.6):
    a = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; s = sm(-.2, 2, noise(24, 5, seed)); return a * (1 - k * s[..., None] * np.array([.7, .85, 1])) * (.93 + .05 * noise(1.4, 2, seed + 1)[..., None])
put('signs', grime(sheet(s1), 43), bumps(noise(16, 3, 44) * .3, .5), np.full((N, N), .8))
def s2(im, d): # paper patterns for coats, a cloth tag, stencil for bales, a jacket drawing
    d.rectangle((0, 0, 512, 1024), fill=(196, 176, 130)); ink = (52, 40, 34) # the pattern of a jacket with a long-armed man drawn round it
    for p in ([(120, 90), (230, 70), (250, 130), (250, 420), (90, 420), (70, 180)], [(290, 70), (400, 90), (450, 180), (430, 420), (270, 420), (270, 130)], [(80, 500), (190, 470), (220, 900), (60, 900)], [(290, 470), (400, 500), (440, 900), (280, 900)]):
        d.line(p + [p[0]], fill=ink, width=6)
        for i in range(len(p)): a, b = np.array(p[i], float), np.array(p[(i + 1) % len(p)], float); c = np.mean(p, 0); a, b = c + (a - c) * .88, c + (b - c) * .88; n = int(np.linalg.norm(b - a) / 16); [d.line((*(a + (b - a) * t / n), *(a + (b - a) * (t + .5) / n)), fill=(130, 40, 30), width=3) for t in range(n)]
    d.rectangle((512, 0, 1024, 512), fill=(150, 124, 80)); mid(d, (768, 200), 'BURLAP', f2(210), (40, 30, 24)); mid(d, (768, 400), 'MILL', f2(210), (40, 30, 24))
    d.rectangle((512, 512, 1024, 1024), fill=(202, 190, 160)); g = np.random.default_rng(12) # charcoal: a coat on a crossbar, a hat, somebody in it
    def rub(p, w, n, k): # many loose strokes along a line
        for _ in range(n): q = [(x + g.normal(0, k), y + g.normal(0, k)) for x, y in p]; d.line(q, fill=tuple(int(v + g.uniform(-8, 30)) for v in ink), width=w)
    rub([(540, 552), (1000, 546)], 5, 5, 3); rub([(768, 550), (768, 640)], 4, 4, 2); rub([(566, 716), (972, 712)], 6, 7, 4)
    for i in range(26): t = i / 25; rub([(700 + 136 * t, 716), (676 + 184 * t + g.normal(0, 6), 940 + g.uniform(-30, 26))], 4, 2, 3)
    for sg in (-1, 1): rub([(768 + sg * 60, 722), (768 + sg * 190, 726), (768 + sg * 192, 752), (768 + sg * 70, 770)], 5, 6, 4)
    rub([(690, 640), (846, 640)], 8, 6, 3); rub([(728, 636), (738, 590), (798, 590), (808, 636)], 7, 6, 3); d.ellipse((730, 644, 806, 716), fill=(168, 150, 116), outline=ink, width=4)
    for sg in (-1, 1): d.ellipse((768 + sg * 17 - 8, 668, 768 + sg * 17 + 8, 684), fill=ink)
    d.line((748, 700, 788, 700), fill=ink, width=3); [d.line((750 + i * 9, 694, 751 + i * 9, 707), fill=ink, width=3) for i in range(5)]
SIGN |= {'pattern': (512, 0, 768, 512), 'stencil': (768, 0, 1024, 256), 'still': (768, 256, 1024, 512)} # x over 512 means the second sheet
put('signs2', grime(sheet(s2), 45, .5), bumps(noise(16, 3, 46) * .6, .7), np.full((N, N), .9))

# --- the stock, each made older and darker so it belongs in here
LOOK = {'form': ((.60, .52, .40), .5, .95), 'truck': ((.55, .62, .62), .75, 1), 'engine': ((.46, .48, .42), .5, 1), 'rope': ((.62, .56, .46), .2, 1), 'doll': ((.50, .45, .38), .72, .95), 'valve': ((.42, .42, .40), .6, .9), 'can': ((.62, .60, .55), .55, .9), 'bucket': ((.7, .62, .54), .25, 1), 'broom': ((.55, .5, .44), .4, 1)}
for i, (n, (tint, des, rk)) in enumerate(LOOK.items()):
    c, b, r = (pic(OUT + f'{n}-{k}.png') for k in 'cnr'); g = gray(c)[..., None]; s = sm(-.1, 2, noise(22, 5, 70 + i))[..., None]; c = (c * (1 - des) + g * des) * np.array(tint) * (1 - .45 * s * np.array([.8, .9, 1])); put(n, c, b, np.maximum(r[..., 1] * rk + .12 * s[..., 0], .32), None, r[..., 2] * (1 - .4 * s[..., 0]))
grid = lambda a: np.concatenate([np.concatenate(list(a[y * 8:y * 8 + 8]), 1) for y in range(4)], 0)
for n, a in (('p-all', C), ('p-all_n', B), ('p-all_r', R)): Image.fromarray((grid(a) * 255 + .5).astype(np.uint8)).save(OUT + n + '.png')
json.dump({'layers': L, 'sign': SIGN}, open(OUT + 'atlas.json', 'w')); print('atlas', len(LAYERS))

# --- his breath and his hand on the glass: red = the breath, green = the print (right half), blue = old dirt
W2 = 1024; big = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(big); K = N * 3; c = (K * .50, K * .72)
def limb(p, w): # a finger: soft pads, thin between
    for (x0, y0, r0), (x1, y1, r1) in zip(p[:-1], p[1:]):
        for t in np.linspace(0, 1, 60): x, y, q = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (r0 + (r1 - r0) * t) * w * 1.3; d.ellipse((x - q, y - q, x + q, y + q), fill=255)
S = K / 100
d.polygon([(c[0] + x * S, c[1] + y * S) for x, y in ((-10, -9), (-3, -12), (5, -12), (11, -8), (11, 3), (6, 12), (-5, 13), (-11, 5))], fill=255); d.ellipse((c[0] - 12 * S, c[1] - 6 * S, c[0] + 0 * S, c[1] + 14 * S), fill=255)
for bx, a, l, w in ((-9, -.40, 40, 1.0), (-3, -.13, 50, 1.05), (4, .10, 47, 1.0), (10, .34, 37, .9)): # long, with a joint too many, and the scratch of the claw
    x0, y0 = c[0] + bx * S, c[1] - 9 * S; p = []
    for t, r_ in ((0, 2.3), (.16, 1.8), (.30, 2.5), (.44, 1.6), (.58, 2.3), (.72, 1.5), (.86, 2.2), (.95, 1.9)): g = a + .10 * math.sin(t * 5 + bx); p.append((x0 + math.sin(g) * l * t * S, y0 - math.cos(g) * l * t * S, r_ * S))
    limb(p, w); e = p[-1]; d.line((e[0], e[1], e[0] + math.sin(a) * 6 * S, e[1] - math.cos(a) * 6 * S), fill=255, width=int(.9 * S)); 
limb([(c[0] - 10 * S, c[1] + 6 * S, 3 * S), (c[0] - 21 * S, c[1] - 4 * S, 2.1 * S), (c[0] - 27 * S, c[1] - 15 * S, 2.4 * S), (c[0] - 30 * S, c[1] - 22 * S, 1.6 * S)], 1); d.line((c[0] - 30 * S, c[1] - 22 * S, c[0] - 33 * S, c[1] - 29 * S), fill=255, width=int(.9 * S))
hand = np.asarray(big.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255; run = np.zeros((N, N), np.float32); g = np.random.default_rng(9)
for _ in range(16):
    ys, xs = np.nonzero(hand > .8); i = g.integers(len(ys)); y, x, l = ys[i], xs[i], int(g.exponential(60)) + 20
    for t in range(l): run[min(N - 1, y + t), max(0, min(N - 1, int(x + 1.2 * math.sin(t / 11))))] = 1 - t / l * .5
run = np.clip(nd.gaussian_filter(run, 1.1) * 3.2, 0, 1); patchy = np.clip(.80 + .22 * noise(5, 4, 80), .2, 1); G_ = np.clip(np.maximum(hand * patchy, run * .8), 0, 1); G_[:4] = G_[-4:] = 0; G_[:, :4] = G_[:, -4:] = 0
gl = np.zeros((N, W2, 3), np.float32); wide = lambda *a: np.concatenate([noise(*a), noise(*a)], 1); gl[..., 0] = np.clip(.75 + .16 * wide(26, 5, 81) + .05 * wide(1.5, 2, 82), 0, 1); gl[:, N:, 1] = G_; gl[..., 2] = np.clip(.35 + .22 * wide(30, 5, 83) + .16 * np.concatenate([noise(9, 3, 84, (6, .5))] * 2, 1), 0, 1); Image.fromarray((gl * 255).astype(np.uint8)).save(OUT + 'p-glass_r.png')
