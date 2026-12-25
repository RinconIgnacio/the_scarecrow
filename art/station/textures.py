# The surfaces of the filling station that the mill has not got: old tar, dry earth, a poured slab, and everything with letters on it. Run with the venv python, writes out/*.png
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
from scipy.spatial import cKDTree
H = os.path.dirname(os.path.abspath(__file__)); OUT = H + '/out/'; FONT = H + '/../../assets/fonts/'; STOCK = H + '/../../../prologue/assets/tex/'; N = 1024
os.makedirs(OUT, exist_ok=True)
norm = lambda a: (a - a.mean()) / (a.std() + 1e-9)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]
def noise(s, oct=4, seed=0, an=(1, 1)): # tiles, about -2..2
    g = np.random.default_rng(seed); o = 0; amp = 1
    for i in range(oct): k = s / 2 ** i; o = o + amp * norm(nd.gaussian_filter(g.standard_normal((N, N)), (k * an[0], k * an[1]), mode='wrap')); amp *= .55
    return norm(o)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def cells(n, seed, warp=0, ws=30): # how far each pixel is from the nearest gap between n plates, in pixels, and which plate it is on. Tiles
    g = np.random.default_rng(seed); p = g.uniform(0, N, (n, 2)); P = np.concatenate([p + (a * N, b * N) for a in (-1, 0, 1) for b in (-1, 0, 1)]); q = np.stack([yy + warp * noise(ws, 3, seed + 1), xx + warp * noise(ws, 3, seed + 2)], -1)
    d, i = cKDTree(P).query(q.reshape(-1, 2), k=2); a, b = P[i[:, 0]], P[i[:, 1]]; m = (a + b) / 2; v = b - a; v /= np.linalg.norm(v, axis=1, keepdims=True); return np.abs(((m - q.reshape(-1, 2)) * v).sum(1)).reshape(N, N), (i[:, 0] % n).reshape(N, N)
def normal(h, k): x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; return np.stack([x, y, np.ones_like(h)], -1) / np.sqrt(x * x + y * y + 1)[..., None] * .5 + .5
def save(n, a): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + n + '.png')

def tar(): # 4 m of road: bleached stones in black, plates where the lorries broke it, long cracks somebody once filled with pitch
    st = noise(1.5, 2, 1); big = noise(150, 3, 2); mid = noise(24, 4, 3); stone = sm(.3, 1.6, st)
    c = .118 + .10 * stone + .014 * mid + .020 * big; c = np.stack([c * 1.04, c, c * .93], -1); h = st * .30 + mid * .25
    e, i = cells(620, 5, 5, 14); broken = sm(.15, .95, noise(120, 3, 6)); w = 1.1 + .9 * sm(-1, 1.5, noise(9, 3, 7)); fine = sm(w + 1.2, w * .3, e) * broken; tone = np.random.default_rng(8).normal(1, .09, 620)[i]
    e2, _ = cells(11, 9, 20, 44); long = sm(2.4, .4, e2 + .8 * noise(3, 2, 10)); pitch = sm(6.4, 3.4, e2 + 1.9 * noise(9, 3, 11) + .9 * noise(2, 2, 14)) * sm(-.2, .5, noise(150, 3, 12))
    c = c * mix(np.ones((N, N, 1)), tone[..., None] * .92, broken); gap = np.maximum(fine, long * (1 - pitch)); dust = sm(.2, 1.5, noise(70, 4, 13))
    c = mix(c, np.array([.044, .038, .032]), gap * .86); c = mix(c, np.array([.056, .055, .055]) + .030 * stone[..., None], pitch * .88); c = mix(c, np.array([.20, .165, .12]) * (.8 + .25 * stone[..., None]), dust * .30 * (1 - pitch))
    h = h * (1 - pitch * .92) - 3.2 * nd.gaussian_filter(gap, .7) + 1.0 * nd.gaussian_filter(pitch, 2) + broken * (tone - 1) * 5
    save('s-tar', c ** (1 / 2.2)); save('s-tar_n', normal(h, .55)); save('s-tar_r', np.stack([1 - .75 * nd.gaussian_filter(gap, 1.2), .92 - .10 * stone - .20 * pitch + .06 * dust, np.zeros((N, N))], -1))

def slab(): # 3 m of poured floor: trowel, grit, hair cracks, corners gone
    st = noise(1.2, 2, 21); cloud = noise(110, 5, 22); mid = noise(14, 4, 23); trowel = noise(6, 3, 24, (.35, 5)); pit = sm(1.9, 2.6, noise(2.6, 2, 25)); show = sm(.5, 1.5, noise(46, 5, 26)); grit = sm(.4, 1.5, st) # show: the skin has worn off and the grit is out
    k = .300 + .030 * cloud + .016 * mid + .008 * trowel; c = np.stack([k * 1.03, k, k * .93], -1); c = mix(c, np.stack([.215 + .13 * grit] * 3, -1) * np.array([1.05, 1, .92]), show * .85); c = c * (1 - .55 * pit[..., None])
    e, _ = cells(12, 27, 20, 46); hair = sm(1.7, .5, e + .5 * noise(3, 2, 28)) * sm(-.6, .1, noise(150, 2, 29)); c = c * (1 - .62 * hair[..., None]) * (1 - .10 * sm(6, 0, e) * sm(-.6, .1, noise(150, 2, 29)))[..., None]
    h = trowel * .10 + mid * .12 - pit * 1.2 - hair * 1.6 + show * (st * .45 - .5); save('s-slab', c ** (1 / 2.2)); save('s-slab_n', normal(nd.gaussian_filter(h, .5), .55)); save('s-slab_r', np.stack([1 - .5 * hair - .3 * pit, .80 + .10 * show - .07 * cloud, np.zeros((N, N))], -1))

def dirt(): # dry_ground_rocks, a little greyer, so that warm light has something left to do
    c = np.asarray(Image.open(STOCK + 'dry_ground_rocks.webp').convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 255; g = (c @ np.array([.3, .59, .11], np.float32))[..., None]; save('s-dirt', c * .72 + g * .28 * np.array([1.0, .97, .90]))
    b = np.asarray(Image.open(STOCK + 'dry_ground_rocks_n.webp').convert('RGB').resize((N, N), Image.LANCZOS), np.float32); save('s-dirt_n', nd.gaussian_filter(b, (.55, .55, 0), mode='wrap') / 255)

F = lambda f, s: ImageFont.truetype(FONT + f + '.ttf', s)
def mid(d, xy, t, f, fill, **k): d.text(xy, t, font=f, fill=fill, anchor='mm', **k)
def fit(d, box, t, f, fill, wide=1): # letters as big as the box allows
    x0, y0, x1, y1 = box; s = 400; b = d.textbbox((0, 0), t, font=F(f, s)); k = min((y1 - y0) / (b[3] - b[1]), (x1 - x0) / (b[2] - b[0])); ft = F(f, int(s * k)); b = d.textbbox((0, 0), t, font=ft); d.text(((x0 + x1 - b[0] - b[2]) / 2, (y0 + y1 - b[1] - b[3]) / 2), t, font=ft, fill=fill)
def signs(): # four sheets of 512 in one of 1024: numerals and plates of the pump, papers by the window, plates for walls, labels
    K = 2; im = Image.new('RGB', (N * K, N * K), (128, 120, 104)); d = ImageDraw.Draw(im); R = lambda x0, y0, x1, y1, **k: d.rectangle([v * K for v in (x0, y0, x1, y1)], **{q: (v * K if q == 'width' else v) for q, v in k.items()}); T = lambda box, t, f, c: fit(d, [v * K for v in box], t, f, c)
    cream, ink, black, white, blue, ox = (212, 203, 178), (34, 30, 27), (17, 17, 18), (224, 220, 206), (38, 62, 84), (112, 44, 32)
    for j, (bg, fg) in enumerate(((black, white), (cream, ink))): # numerals 0..9 and 0 again, 46 high, 64 wide, for drums that turn
        R(j * 64, 0, j * 64 + 64, 512, fill=bg)
        for i in range(11): T((j * 64 + 14, i * 46 + 5, j * 64 + 50, i * 46 + 41), str(i % 10), 'shoulders', fg)
    for y, t, c, f in ((0, 'IMPORTE', cream, ink), (64, 'LITROS', cream, ink), (128, 'PRECIO POR LITRO', cream, ink), (192, 'GASOLINA', blue, white)): R(136, y, 392, y + 62, fill=c); T((150, y + 13, 378, y + 49), t, 'shoulders', f)
    R(400, 0, 512, 112, fill=cream); d.ellipse([v * K for v in (404, 4, 508, 108)], fill=blue); T((430, 24, 482, 88), '1', 'shoulders', white)
    R(136, 260, 392, 384, fill=cream); R(142, 266, 386, 378, outline=ox, width=5); T((156, 278, 372, 326), 'NO FUMAR', 'shoulders', ox); T((156, 336, 372, 366), 'APAGUE EL MOTOR', 'shoulders', ink)
    R(400, 120, 512, 250, fill=(190, 176, 120)); T((410, 130, 502, 156), 'VERIFICADA', 'shoulders', ink); T((420, 164, 492, 216), '07', 'shoulders', ink); T((410, 224, 502, 242), 'PESAS Y MEDIDAS', 'shoulders', ink)
    R(136, 392, 392, 508, fill=black); T((150, 402, 378, 500), 'PAGUE EN LA VENTANILLA', 'shoulders', white); R(400, 260, 512, 512, fill=(27, 28, 30)); g = np.random.default_rng(8); [d.line([v * K for v in (x, y, x + a, y + b)], fill=(58, 56, 52), width=1) for x, y, a, b in zip(g.uniform(400, 508, 26), g.uniform(262, 505, 26), g.normal(0, 7, 26), g.normal(0, 7, 26))] # the last one is the dial of the pump: black, wiped too often
    # by the window
    o = 512; R(o, 0, o + 250, 190, fill=cream); R(o + 6, 6, o + 244, 184, outline=blue, width=6); T((o + 22, 22, o + 228, 96), 'ABIERTO', 'shoulders', blue); T((o + 40, 110, o + 210, 168), 'TODA LA NOCHE', 'shoulders', ox)
    R(o + 262, 0, o + 512, 190, fill=(222, 214, 190)); T((o + 276, 14, o + 498, 74), 'DE NOCHE', 'shoulders', ink); T((o + 276, 92, o + 498, 128), 'SE ATIENDE POR', 'shoulders', ink); T((o + 276, 140, o + 498, 178), 'LA VENTANILLA', 'shoulders', ink)
    R(o, 200, o + 250, 330, fill=(86, 110, 124)); T((o + 26, 216, o + 224, 314), 'HIELO', 'shoulders', white); R(o + 262, 200, o + 512, 330, fill=(176, 142, 62)); T((o + 280, 216, o + 494, 314), 'ACEITE', 'shoulders', black)
    R(o, 340, o + 250, 512, fill=(228, 220, 198)); T((o + 14, 350, o + 236, 384), 'DICIEMBRE', 'shoulders', ox)
    for i in range(31): x, y = o + 24 + (i + 1) % 7 * 34, 402 + (i + 1) // 7 * 23; mid(d, (x * K, y * K), str(i + 1), F('shoulders', 17 * K), ink); (i < 23) and d.line([v * K for v in (x - 9, y + 7, x + 9, y - 7)], fill=ox, width=3)
    R(o + 262, 340, o + 512, 512, fill=(196, 182, 146)); T((o + 280, 354, o + 494, 400), 'TOQUE', 'shoulders', ink); T((o + 280, 420, o + 494, 494), 'UNA VEZ', 'shoulders', ox)
    # walls
    R(0, 512, 512, 640, fill=(196, 186, 156)); T((20, 530, 492, 622), 'ÚLTIMA GASOLINA', 'shoulders', ox); R(0, 650, 512, 760, fill=cream); T((24, 668, 488, 742), 'ABARROTES', 'shoulders', blue); R(0, 770, 512, 880, fill=(74, 86, 78)); T((24, 788, 488, 862), 'AGUA   AIRE', 'shoulders', white); R(0, 890, 512, 1024, fill=black); T((30, 910, 482, 1004), 'CERRADO', 'shoulders', white)
    R(512, 512, 1024, 1024, fill=(120, 112, 96)); g = np.random.default_rng(4)
    for i in range(16): # tins and packets for the shelf behind her
        x, y = 512 + i % 4 * 128, 512 + i // 4 * 128; c = [(142, 60, 44), (196, 172, 110), (70, 92, 84), (62, 76, 104), (186, 176, 150), (120, 90, 56)][i * 5 % 6]; R(x, y, x + 128, y + 128, fill=c); l = tuple(int(v * .45 + 128) for v in c); R(x, y + 34, x + 128, y + 92, fill=l); T((x + 16, y + 46, x + 112, y + 80), ['CAFÉ', 'SAL', 'ARROZ', 'MAÍZ', 'LECHE', 'SOPA', 'PAN', 'MIEL', 'CAL', 'JABÓN', 'TÉ', 'AZÚCAR', 'ACEITE', 'HARINA', 'FRIJOL', 'VELAS'][i], 'shoulders', ink if sum(l) > 380 else white); R(x, y, x + 128, y + 10, fill=l)
    a = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; s = sm(-.1, 2, noise(40, 5, 41)); f = noise(1.4, 2, 42)[..., None]; dr = sm(.8, 2.2, noise(16, 3, 43, (5, .5))); save('s-signs', a * (1 - .5 * s[..., None] * np.array([.7, .85, 1])) * (1 - .35 * dr[..., None]) * (.95 + .04 * f))
def words(): # what was painted on the plaster, as a mask: white is paint that is still there
    im = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(im); fit(d, (20, 20, 2028, 700), 'LA ÚLTIMA', 'shoulders', 255); y = 760 # two lines, upper 720 of 1024 pixels the name
    for t, x0, x1 in (('ABARROTES', 20, 900), ('ACEITE', 940, 1500), ('HIELO', 1560, 2028)): fit(d, (x0, y, x1, y + 210), t, 'shoulders', 255)
    a = np.asarray(im.crop((0, 0, 2048, 1024)).resize((N, N // 2), Image.LANCZOS), np.float32) / 255; w = noise(5, 5, 51)[:N // 2]; b = noise(44, 4, 53)[:N // 2]; save('s-words', a * sm(1.0, .4, w * .6 + b * .5))
if __name__ == '__main__':
    import sys; [globals()[n]() for n in sys.argv[1:] or ('tar', 'slab', 'dirt', 'signs', 'words')]
