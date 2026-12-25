# Everything in the house that is printed, woven or painted, on one sheet: python art/farm/atlas.py. out/atlas.png, 1024 x 1024 in sRGB, and out/atlas.json: where each thing is, in pixels (x, y, w, h)
import numpy as np, os, math, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as blur
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; TAU = math.tau; soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); S = 3
def noise(h, w, sy, sx, seed): f = blur(np.random.default_rng(seed).normal(size=(h, w)), (sy, sx), mode='reflect'); return f / f.std()
AT = dict(rug=(0, 0, 416, 672), bride=(424, 0, 144, 184), wife=(572, 0, 144, 184), girl=(720, 0, 144, 184), field=(868, 0, 156, 112), dog=(868, 116, 156, 112), clock=(424, 232, 184, 184), dial=(612, 232, 144, 144), peach=(760, 232, 264, 88), soup=(760, 324, 264, 88), beans=(760, 416, 264, 88), news=(424, 424, 184, 248), page=(612, 380, 144, 184), runner=(0, 680, 416, 160), leaf=(612, 572, 72, 96), leaf2=(688, 572, 72, 96), book=(764, 508, 128, 168), blind=(896, 508, 128, 168), motto=(424, 680, 280, 200), sea=(708, 680, 316, 232), calico=(0, 844, 256, 180), coir=(262, 888, 440, 134))
sheet = np.zeros((1024, 1024, 3)); lin = lambda h: np.array([(h >> 16 & 255), (h >> 8 & 255), (h & 255)]) / 255.
def put(n, a): x, y, w, h = AT[n]; a = np.asarray(a, float); a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).resize((w, h), Image.LANCZOS), float) / 255 if a.shape[:2] != (h, w) else a; sheet[y:y + h, x:x + w] = np.clip(a, 0, 1)
def canvas(n, col): x, y, w, h = AT[n]; im = Image.new('RGB', (w * S, h * S), col); return im, ImageDraw.Draw(im), w * S, h * S
arr = lambda im: np.asarray(im, float) / 255
def petals(d, x, y, r, n, col, g=0, wide=.42):
    for i in range(n): a = g + i / n * TAU; t = np.linspace(0, 1, 9); s = np.sin(t * math.pi) ** .6 * wide * r; c, q = math.cos(a), math.sin(a); d.polygon([(x + b * r * c - e * q, y + b * r * q + e * c) for b, e in [*zip(t, s), *zip(t[::-1], -s[::-1])]], fill=col)

def rug(): # a quarter of it, 1.30 x 2.10 m: the middle is at the bottom right, the fringe at the top
    im, d, w, h = canvas('rug', (92, 30, 24)); u = w / 130.; ink, sand, moss, rose, cream, night = (26, 28, 40), (150, 112, 66), (70, 74, 50), (150, 72, 56), (186, 164, 126), (34, 38, 56); r = np.random.default_rng(3)
    X = lambda cm: cm * u
    # field: flowers strewn on dark red
    for j in range(16):
        for i in range(10): x, y = X(34 + i * 11 + (j % 2) * 5.5), X(34 + j * 12); petals(d, x, y, X(2.6), 6, (rose, sand, cream)[(i + j) % 3], .3); petals(d, x, y, X(1.1), 5, ink); [petals(d, x + s * X(3.6), y + X(3.6), X(2.0), 2, moss, s * .7, .34) for s in (-1, 1)]; d.line([(x, y), (x + X(5.5), y + X(6))], fill=moss, width=int(X(.35)))
    # the medallion
    cx, cy = w, h
    for R, col, k in ((62, ink, .055), (58, sand, .055), (55.5, night, .055), (44, cream, .05), (42, (112, 40, 32), .05), (26, night, .07), (24, sand, .07), (22, (120, 46, 36), .07)): d.polygon([(cx - X(R) * (1 + k * abs(math.cos(a * 8))) * math.cos(a) * .92, cy - X(R) * 1.25 * (1 + k * abs(math.cos(a * 8))) * math.sin(a)) for a in np.linspace(0, math.pi / 2, 90)] + [(cx, cy)], fill=col)
    for R, n, q in ((49.5, 7, 3.6), (34, 5, 4.2), (12, 2, 5)):
        for i in range(n): a = (i + .5) / n * math.pi / 2; petals(d, cx - X(R) * .95 * math.cos(a), cy - X(R) * 1.28 * math.sin(a), X(q), 8, (cream, rose, sand)[i % 3], a); petals(d, cx - X(R) * .95 * math.cos(a), cy - X(R) * 1.28 * math.sin(a), X(q * .45), 6, ink)
    # borders
    def frame(a, b, col): d.rectangle((X(a), X(a), w, X(b)), fill=col); d.rectangle((X(a), X(a), X(b), h), fill=col)
    frame(0, 30, ink); frame(1.6, 2.4, sand); frame(3.6, 6.8, (112, 44, 34)); frame(8, 8.7, cream); frame(24.6, 25.3, cream); frame(26.2, 29, (112, 44, 34)); frame(29.6, 30.4, sand)
    for i in range(80): p = X(4.2 + i * 2.6); [d.polygon([(a, b) if k else (b, a) for a, b in ((p, X(5.2)), (p + X(.9), X(4.1)), (p + X(1.8), X(5.2)), (p + X(.9), X(6.3)))], fill=cream) for k in (0, 1)]; [d.ellipse(((p, X(27.0), p + X(1.1), X(28.1)) if k else (X(27.0), p, X(28.1), p + X(1.1))), fill=sand) for k in (0, 1)]
    for i in range(14):
        p = X(16.6 + i * 15.2)
        for k in (0, 1):
            Q = lambda a, b: (a, b) if k else (b, a); petals(d, *Q(p, X(16.6)), X(5.4), 8, (rose, sand)[i % 2], .2); petals(d, *Q(p, X(16.6)), X(3.4), 8, cream, .55); petals(d, *Q(p, X(16.6)), X(1.7), 6, night)
            for s in (-1, 1): e = Q(p + X(7.6), X(16.6 + s * 3.0)); petals(d, *e, X(3.4), 3, moss, .8 * s + k); d.line([Q(p + X(3), X(16.6 + s * 2)), Q(p + X(7.6), X(16.6 + s * 4.6)), Q(p + X(12.2), X(16.6 + s * 2))], fill=sand, width=int(X(.5)), joint='curve')
    a = blur(arr(im), (1.2, 1.2, 0)); knots = .86 + .10 * noise(h, w, .9, 1.4, 4) * .5 + .06 * np.sin(np.arange(h) / h * TAU * 330)[:, None]; worn = soft(.3, 1.9, noise(h, w, 80, 60, 5) + .5 * noise(h, w, 9, 14, 6) + .5 * noise(h, w, 2, 3, 7)); g = a.mean(-1, keepdims=True); a = a + (g * .55 + .30 * np.array([.62, .54, .42]) - a) * (.58 * worn + .16)[..., None]; a = a * knots[..., None] * (1 - .22 * soft(.2, 1.8, noise(h, w, 50, 70, 8)))[..., None]; put('rug', a)

def aged(a, seed, k=1.): # a photograph after forty years: brown, paler to the corners, spots, a crease
    h, w = a.shape[:2]; g = a if a.ndim == 2 else a.mean(-1); g = blur(g, 1.0); y, x = np.mgrid[0:h, 0:w]; r = np.hypot((x / w - .5) * 1.1, (y / h - .5)); g = .10 + .78 * g; g = g + (.74 - g) * soft(.42, .74, r + .04 * noise(h, w, 30, 30, seed)) * .75 * k; g = g + .012 * noise(h, w, .8, .8, seed + 1); c = np.stack([g ** .92, g ** 1.06 * .93, g ** 1.28 * .82], -1); spots = soft(2.3, 3.0, noise(h, w, 4, 4, seed + 2)); return c * (1 - .25 * spots)[..., None]
def body(h, w): # a grey picture that is lit from the upper left, thing by thing, as a lens sees it: nothing in it has an outline
    y, x = np.mgrid[0:h, 0:w].astype(float); return x, y, np.zeros((h, w))
def ball(x, y, g, cx, cy, rx, ry, tone, soft_=.10, flat=.45): # one rounded thing in front of what is there
    u, v = (x - cx) / rx, (y - cy) / ry; q = np.sqrt(u * u + v * v); z = np.sqrt(np.clip(1 - q * q, 0, 1)); l = np.clip(.62 * z - .42 * u - .40 * v, 0, 1); k = soft(1 + soft_, 1 - soft_, q); return g + (tone * (flat + (1 - flat) * 1.35 * l) - g) * k
def cloth_(x, y, g, pts, tone, seed, k=.10): # shoulders, a dress: a shape with folds in it
    h, w = g.shape; im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255); m = blur(arr(im), 1.6); xs = [p[0] for p in pts]; c, r = (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2; l = .80 - .34 * (x - c) / r + k * np.sin((x - c) / r * 11 + 2.2 * noise(h, w, 60, 20, seed)) + .05 * noise(h, w, 8, 8, seed + 1); return g + (tone * l - g) * m
def person(x, y, g, cx, cy, k, hair, dress, skin=.72, woman=True, veil=False, long=0, turn=.10, seed=0):
    """cx, cy: the chin, k: how high the head is, in pixels. long: how many heads of body are to be seen."""
    X = lambda *l: [(cx + a * k, cy + b * k) for a, b in l]; n = max(3, long)
    if woman: g = ball(x, y, g, cx, cy - .50 * k, .47 * k, .60 * k, hair, .08); g = ball(x, y, g, cx - .27 * k, cy - .12 * k, .20 * k, .30 * k, hair, .2); g = ball(x, y, g, cx + .29 * k, cy - .12 * k, .20 * k, .30 * k, hair * .8, .2)
    if veil: g = cloth_(x, y, g, X((-.46, -.95), (.46, -.95), (.95, 2.2), (1.2, n), (-1.2, n), (-.95, 2.2)), .80, seed + 5, .06); g = ball(x, y, g, cx, cy - .60 * k, .42 * k, .52 * k, hair, .08)
    g = cloth_(x, y, g, X((-.15, -.3), (.15, -.3), (.19, .4), (-.19, .4)), skin * .66, seed + 1, 0)
    side = [(-.24, .16), (-.60, .33), (-.84, .58), (-.92, 1.1), (-.86 if woman else -.95, 2.2), (-.72 if woman else -.9, 2.8), (-.95 if woman else -.82, n)]; g = cloth_(x, y, g, X(*side, *[(-a, b) for a, b in side[::-1]]), dress, seed + 2)
    g = cloth_(x, y, g, X((-.21, .10), (.21, .10), (.03, .52 if woman else .95)), skin * .80 if woman else .86, seed + 3, 0)
    if not woman: g = cloth_(x, y, g, X((-.055, .20), (.055, .20), (.05, .95), (-.03, .95)), .12, seed, 0)
    t = turn; g = ball(x, y, g, cx, cy - .50 * k, .335 * k, .50 * k, skin, .07, .38); g = ball(x, y, g, cx + t * .2 * k, cy - .20 * k, .22 * k, .20 * k, skin * .98, .30, .45) # the head, the jaw
    e = lambda a, b, p, q, v: g + (v - g) * np.exp(-(((x - cx) / k - a - t * .35) / p) ** 2 - (((y - cy) / k - b) / q) ** 2)
    for s in (-1, 1): g = e(s * .135, -.540, .085, .048, skin * .52); g = e(s * .135, -.535, .036, .024, .10); g = e(s * .14, -.625, .085, .017, hair * .9 + .06); g = e(s * .19, -.36, .10, .09, skin * 1.02)
    g = e(.035, -.40, .030, .10, skin * .70); g = e(-.012, -.42, .022, .11, skin * 1.12); g = e(.0, -.335, .055, .018, skin * .50); g = e(0, -.215, .085, .017, skin * (.34 if woman else .46)); g = e(0, -.180, .055, .012, skin * .95); g = e(0, -.150, .06, .012, skin * .66); g = e(0, -.70, .16, .07, skin * 1.10)
    top = np.exp(-np.maximum(0, ((y - cy) / k + .80 - .10 * np.abs((x - cx) / k / .33) ** 2 * (-1 if woman else 1.6)) / .05) ** 2) * (np.hypot((x - cx) / (.38 * k), (y - cy + .52 * k) / (.54 * k)) < 1.0); g = g + (hair * (.8 + .5 * np.exp(-(((x - cx) / k + .12) / .10) ** 2)) - g) * blur(top.astype(float), .03 * k)
    return g
def photos():
    size = lambda n: (AT[n][3] * S, AT[n][2] * S); back = lambda n, a, b, seed: (lambda h, w: (*body(h, w)[:2], np.clip(a + (b - a) * np.mgrid[0:h, 0:w][0] / h + .05 * noise(h, w, 70, 70, seed), 0, 1), h, w))(*size(n))
    lens = lambda g, k=2.2: blur(g, k)
    x, y, g, h, w = back('bride', .42, .22, 1); g = person(x, y, g, w * .63, h * .33, h * .150, .10, .13, .70, False, long=6, turn=-.12, seed=1); g = person(x, y, g, w * .36, h * .385, h * .143, .16, .92, .80, True, True, 6, .12, 2); [None for _ in ()]
    for i in range(16): a = i * 2.4; g = ball(x, y, g, w * .37 + math.cos(a) * i ** .5 * 7, h * .72 + math.sin(a) * i ** .5 * 7, 11, 10, .95 if i % 3 else .72, .3)
    put('bride', aged(lens(g), 11))
    x, y, g, h, w = back('wife', .60, .34, 3); g = person(x, y, g, w * .5, h * .53, h * .36, .16, .44, .84, True, turn=.13, seed=4); 
    for a in np.linspace(.18, math.pi - .18, 15): g = ball(x, y, g, w * .5 + math.cos(a) * h * .115, h * .575 + math.sin(a) * h * .085, 6.5, 6.5, 1.0, .3, .3)
    put('wife', aged(lens(g, 2.6), 12))
    x, y, g, h, w = back('girl', .52, .60, 5); g = person(x, y, g, w * .5, h * .40, h * .19, .30, .86, .86, True, long=5, turn=-.1, seed=6); g = ball(x, y, g, w * .5, h * .165, 26, 15, .97, .25); put('girl', aged(lens(g), 13))
    x, y, g, h, w = back('field', .86, .74, 7); im = Image.fromarray((np.clip(g, 0, 1) * 255).astype('u1')); d = ImageDraw.Draw(im); d.rectangle((0, h * .60, w, h), fill=92); d.polygon([(w * .27, h * .33), (w * .46, h * .10), (w * .65, h * .33)], fill=66); d.rectangle((w * .30, h * .33, w * .62, h * .62), fill=214); d.polygon([(w * .33, h * .33), (w * .46, h * .17), (w * .59, h * .33)], fill=206); [d.rectangle((w * a, h * b, w * (a + .045), h * (b + .11)), fill=52) for a, b in ((.375, .30), (.505, .30), (.35, .50), (.55, .50))]; d.rectangle((w * .44, h * .49, w * .485, h * .62), fill=228); d.rectangle((w * .24, h * .445, w * .68, h * .47), fill=78); [d.rectangle((w * a, h * .47, w * (a + .010), h * .63), fill=226) for a in (.25, .35, .45, .55, .67)]
    g = arr(im); g = g * (1 - .30 * soft(.60, .72, y / h) * (.5 + .5 * noise(h, w, 2, 1.2, 8)).clip(0, 1)); g = person(x, y, g, w * .77, h * .50, h * .075, .15, .20, .66, False, long=7, seed=9); put('field', aged(lens(g, 1.7), 14, .7)) # this house, when it was white
    x, y, g, h, w = back('dog', .82, .55, 10); g = g + (.42 - g) * soft(.64, .70, y / h); g = person(x, y, g, w * .42, h * .33, h * .125, .14, .30, .68, False, long=7, turn=.1, seed=11); g = person(x, y, g, w * .57, h * .37, h * .120, .22, .84, .78, True, long=6.6, turn=-.1, seed=12); put('dog', aged(lens(g, 1.8), 15, .8))

font = lambda n, s: ImageFont.truetype(os.path.dirname(os.path.abspath(__file__)) + '/../../assets/fonts/' + n, s) # SIL Open Font License 1.1
def rounds():
    im, d, w, h = canvas('clock', (206, 194, 162)); c = w / 2
    d.ellipse((2, 2, w - 2, h - 2), outline=(60, 46, 30), width=int(w * .012)); d.ellipse((w * .055, w * .055, w * .945, w * .945), outline=(60, 46, 30), width=3)
    for i in range(60): a = i / 60 * TAU; r0 = .415 if i % 5 else .400; d.line([(c + math.sin(a) * w * r0, c - math.cos(a) * w * r0), (c + math.sin(a) * w * .443, c - math.cos(a) * w * .443)], fill=(36, 28, 20), width=6 if i % 5 == 0 else 2)
    def roman(t, a): # strokes: thick ones and thin ones, their feet to the middle
        k = w * .046; wide = {'I': .55, 'V': 1.15, 'X': 1.15}; run = -sum(wide[q] for q in t) / 2
        def bar(x0, y0, x1, y1, b): L = [(x0 - b, y0), (x0 + b, y0), (x1 + b, y1), (x1 - b, y1)]; d.polygon([(c + math.sin(a) * (w * .325 + v * k) + math.cos(a) * u * k, c - math.cos(a) * (w * .325 + v * k) + math.sin(a) * u * k) for u, v in L], fill=(30, 24, 18))
        for q in t:
            m = run + wide[q] / 2; run += wide[q]
            if q == 'I': bar(m, -1, m, 1, .13)
            if q == 'V': bar(m - .42, 1, m, -1, .15); bar(m + .42, 1, m, -1, .06)
            if q == 'X': bar(m - .42, 1, m + .42, -1, .15); bar(m + .42, 1, m - .42, -1, .06)
            for y in ((-1, 1) if q != 'V' else (1,)): bar(m - wide[q] * .46, y - .05, m + wide[q] * .46, y - .05, 0); d.polygon([(c + math.sin(a) * (w * .325 + v * k) + math.cos(a) * u * k, c - math.cos(a) * (w * .325 + v * k) + math.sin(a) * u * k) for u, v in ((m - wide[q] * .48, y - .06), (m + wide[q] * .48, y - .06), (m + wide[q] * .48, y + .06), (m - wide[q] * .48, y + .06))], fill=(30, 24, 18))
    for i, t in enumerate(('XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI')): roman(t, i / 12 * TAU)
    a = arr(im); a = a * (1 - .20 * soft(0, 2, noise(h, w, 24, 24, 21)))[..., None] * np.array([1, .97, .90]); y, x = np.mgrid[0:h, 0:w]; a *= (1 - .35 * soft(.36, .5, np.hypot(x / w - .5, y / h - .5)))[..., None]; put('clock', a)
    im, d, w, h = canvas('dial', (196, 188, 166)); c = w / 2; f = font('shoulders.ttf', int(w * .115)) # what stands under the finger holes, 1 at the top right
    d.ellipse((w * .33, w * .33, w * .67, w * .67), fill=(150, 142, 122)); [d.text((c + math.cos(a) * w * .375, c - math.sin(a) * w * .375), t, font=f, fill=(24, 22, 20), anchor='mm') for t, a in zip('1234567890', np.radians(np.linspace(62, 62 + 30 * 9, 10)))]; put('dial', arr(im) * (1 - .15 * soft(0, 2, noise(h, w, 20, 20, 23)))[..., None])

def tins():
    def label(n, base, band, word, draw):
        im, d, w, h = canvas(n, base); d.rectangle((0, h * .04, w, h * .10), fill=band); d.rectangle((0, h * .90, w, h * .96), fill=band); f = font('shoulders.ttf', int(h * .30))
        for k in (0, 1): x = w * (.27 + .5 * k); draw(d, x, h * .62, h); d.text((x, h * .27), word, font=f, fill=band, anchor='mm')
        a = arr(im); a = a * (1 - .30 * soft(.2, 1.8, noise(h, w, 20, 40, len(word) + w)))[..., None]; scr = soft(1.7, 2.3, noise(h, w, 1.2, 14, len(word) + 40)); put(n, a + (np.array([.62, .60, .56]) - a) * (scr * .8)[..., None])
    label('peach', (196, 178, 132), (112, 44, 30), 'DURAZNOS', lambda d, x, y, h: [d.ellipse((x + a - h * .17, y - h * .15, x + a + h * .17, y + h * .17), fill=c) for a, c in ((-h * .19, (188, 104, 50)), (h * .19, (196, 120, 56)), (0, (206, 128, 62)))])
    label('soup', (132, 34, 26), (214, 200, 160), 'SOPA', lambda d, x, y, h: (d.pieslice((x - h * .30, y - h * .28, x + h * .30, y + h * .26), 0, 180, fill=(214, 200, 160)), d.ellipse((x - h * .30, y - h * .08, x + h * .30, y + h * .06), fill=(170, 96, 44))))
    label('beans', (54, 74, 62), (206, 190, 146), 'FRIJOL', lambda d, x, y, h: [d.ellipse((x + a * h - h * .09, y + b * h - h * .055, x + a * h + h * .09, y + b * h + h * .055), fill=(110, 48, 34)) for a, b in ((-.24, 0), (0, -.06), (.23, .02), (-.12, .12), (.12, .13))])
def papers():
    r = np.random.default_rng(8)
    def columns(d, x0, x1, y0, y1, n, lead, ink=(58, 54, 48)):
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n + 5, x0 + (x1 - x0) * (i + 1) / n - 5; y = y0
            while y < y1:
                q = a
                while q < b - 4: l = r.uniform(5, 22); d.rectangle((q, y, min(b, q + l), y + lead * .42), fill=ink); q += l + 4
                y += lead
    im, d, w, h = canvas('news', (176, 164, 134)); f = font('shoulders.ttf', 74); d.rectangle((14, 82, w - 14, 86), fill=(50, 46, 40)); d.text((w / 2, 46), 'LA COSECHA', font=f, fill=(44, 40, 36), anchor='mm'); columns(d, 14, w - 14, 330, h - 14, 4, 13); d.rectangle((20, 104, w * .58, 316), fill=(96, 88, 74)); d.polygon([(30, 300), (w * .2, 190), (w * .33, 250), (w * .5, 160), (w * .56, 300)], fill=(58, 52, 44)); columns(d, w * .60, w - 14, 104, 316, 2, 13); a = arr(im); a *= (1 - .25 * soft(0, 1.8, noise(h, w, 40, 40, 31)))[..., None]; put('news', a)
    im, d, w, h = canvas('page', (190, 176, 142)); columns(d, 14, w - 14, 40, h * .45, 2, 14); u = w * .062 # a crossword, half filled in
    for j in range(13):
        for i in range(13): x, y = w * .1 + i * u, h * .48 + j * u; black = r.uniform() < .2; d.rectangle((x, y, x + u, y + u), fill=(44, 40, 36) if black else (206, 194, 162), outline=(60, 56, 48)); (not black and j < 7 and r.uniform() < .8) and d.line([(x + u * .3, y + u * .75), (x + u * r.uniform(.4, .6), y + u * .25), (x + u * .72, y + u * r.uniform(.5, .8))], fill=(40, 46, 80), width=2)
    put('page', arr(im) * (1 - .2 * soft(0, 1.8, noise(h, w, 40, 40, 33)))[..., None])
    im, d, w, h = canvas('book', (120, 92, 44)); f = font('shoulders.ttf', 56); d.rectangle((18, 18, w - 18, h - 18), outline=(52, 38, 20), width=5); [d.text((w / 2, h * a), t, font=f, fill=(46, 34, 20), anchor='mm') for a, t in ((.24, 'DIRECTORIO'), (.36, 'TELEFONICO'))]; columns(d, 60, w - 60, h * .55, h * .84, 1, 22, (70, 52, 28)); put('book', arr(im) * (.86 + .10 * noise(h, w, 2, 2, 35) * .4)[..., None])
    im, d, w, h = canvas('blind', (96, 88, 66)); a = arr(im); a = a * (.8 + .10 * noise(h, w, 60, 4, 36) + .10 * noise(h, w, 2, 1, 37) * .4)[..., None]; put('blind', a)
def woven():
    im, d, w, h = canvas('runner', (176, 166, 140)); u = h / 40. # the cloth on the sideboard, half of it: crochet at its end
    for x in np.arange(0, 104, 2.0): [d.ellipse((x * u, y * u, (x + 1.1) * u, (y + 1.1) * u), fill=(104, 92, 70)) for y in (2, 4.4, 34.6, 37)]
    for x in np.arange(6, 100, 11): petals(d, x * u, 20 * u, 3.4 * u, 8, (130, 66, 54), x); petals(d, x * u, 20 * u, 1.4 * u, 6, (190, 160, 90)); [petals(d, (x + 5.5) * u, (20 + s * 3) * u, 3 * u, 2, (88, 92, 62), s * .5) for s in (-1, 1)]
    a = arr(im); a *= (.90 + .05 * np.sin(np.arange(h) * 1.7)[:, None] * np.sin(np.arange(w) * 1.7)[None])[..., None]; a *= (1 - .3 * soft(.4, 2, noise(h, w, 30, 40, 41)))[..., None]; put('runner', a)
    im, d, w, h = canvas('calico', (92, 84, 80)) # a kitchen dress and a pinafore: small dots and sprigs
    for j in range(16):
        for i in range(22): x, y = (i + .5 * (j % 2)) * w / 21, j * h / 15; petals(d, x, y, w * .012, 5, (170, 158, 140), i); petals(d, x + w * .012, y + w * .016, w * .010, 2, (64, 70, 56), .9)
    put('calico', arr(im))
    for n, c, seed in (('leaf', (104, 70, 36), 51), ('leaf2', (78, 62, 40), 52)): # the middle rib runs from bottom to top
        x_, y_, w, h = AT[n]; w *= S; h *= S; y, x = np.mgrid[0:h, 0:w]; X = np.abs(x / w - .5) * 2; Y = 1 - y / h; vein = np.exp(-(X / .035) ** 2) + .7 * np.exp(-(((Y - X * .42) * 9 % 1 - .5) / .07) ** 2) * (X > .03); a = np.array(c) / 255 * (1 + .16 * noise(h, w, 16, 16, seed)[..., None] - .35 * soft(1.2, 2.2, noise(h, w, 5, 5, seed + 1))[..., None]); a = a * (1 - .30 * X ** 3)[..., None]; put(n, a + (np.array([.55, .42, .26]) - a) * (.5 * np.clip(vein, 0, 1))[..., None])
def pictures(): # two that hang on the walls
    im, d, w, h = canvas('sea', (120, 130, 128)); y, x = np.mgrid[0:h, 0:w]; sky = np.array([.62, .58, .46]) + (np.array([.42, .48, .50]) - np.array([.62, .58, .46])) * soft(.62, .0, y / h)[..., None]; hill = .56 + .05 * np.sin(x / w * 7 + 1) + .02 * np.sin(x / w * 19); far = soft(hill - .004, hill + .004, y / h); a = sky * (1 + .05 * noise(h, w, 12, 60, 61))[..., None]; a = a + (np.array([.34, .35, .28]) - a) * far[..., None]; hill2 = .70 + .06 * np.sin(x / w * 4 + 3); near = soft(hill2 - .006, hill2 + .006, y / h); a = a + (np.array([.46, .37, .17]) * (1 + .16 * noise(h, w, 9, 3, 62))[..., None] - a) * near[..., None]; im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')); d = ImageDraw.Draw(im); road = [(w * .46, h * .705), (w * .50, h * .705), (w * .72, h), (w * .34, h)]; d.polygon(road, fill=(136, 112, 74)); [d.ellipse((w * a - r, h * b - r * 1.3, w * a + r, h * b + r), fill=c) for a, b, r, c in ((.80, .52, 60, (52, 58, 38)), (.86, .56, 48, (44, 50, 34)), (.75, .58, 40, (58, 64, 40)))]; d.rectangle((w * .795, h * .56, w * .81, h * .74), fill=(56, 42, 28)); a = blur(arr(im), (2.2, 2.2, 0)); a = a * (1 + .05 * noise(h, w, 1.2, 5, 63))[..., None] * np.array([.86, .80, .64]); put('sea', a) # the road through the fields, painted by somebody in the family
    im, d, w, h = canvas('motto', (170, 158, 128)); u = w / 93.; r = np.random.default_rng(4) # cross stitch: a house, two trees, a border, no words
    def cross(i, j, c): x, y = i * u, j * u; d.line([(x, y), (x + u * .9, y + u * .9)], fill=c, width=int(u * .34)); d.line([(x + u * .9, y), (x, y + u * .9)], fill=c, width=int(u * .34))
    red, green, blue = (128, 46, 36), (74, 84, 50), (58, 70, 92)
    for i in range(4, 89): [cross(i, j, (red, green)[(i // 3) % 2]) for j in (4, 61) if i % 3]; 
    for j in range(4, 62): [cross(i, j, (red, green)[(j // 3) % 2]) for i in (4, 88) if j % 3]
    for j in range(16): [cross(46 + i, 18 + j, red) for i in range(-j, j + 1) if (i + j) % 1 == 0 and abs(i) >= j - 1 or j > 13]
    for j in range(34, 52): [cross(i, j, blue) for i in range(33, 60) if i in (33, 34, 58, 59) or j in (50, 51) or 43 <= i <= 49 and j > 40 or (i in (37, 38, 39, 53, 54, 55) and 38 <= j <= 42)]
    for cx in (18, 74): [cross(cx + i, 26 + j, green) for j in range(18) for i in range(-6, 7) if i * i / 36 + (j - 9) ** 2 / 81 < 1 and r.uniform() < .9]; [cross(cx + i, j, (92, 66, 40)) for j in range(44, 52) for i in (0, 1)]
    a = arr(im); a *= (.88 + .07 * np.sin(np.arange(h) / u * TAU)[:, None] * np.sin(np.arange(w) / u * TAU)[None])[..., None]; put('motto', a * (1 - .3 * soft(.3, 2, noise(h, w, 50, 60, 64)))[..., None])
def coir(): # half the mat before the door, its middle is the lower edge and the other half is this one turned round: stiff bristles, a dark band, and where people have stood the weave shows through
    _, _, w, h = AT['coir']; y, x = np.mgrid[0:h, 0:w].astype(float); edge = np.minimum(np.minimum(x, w - 1 - x), y) / w * .78 + .0016 * noise(h, w, 1.5, 1.5, 70); mix = lambda a, b, k: a + (np.asarray(b) - a) * k[..., None]; both = lambda n: n + (n[:, ::-1] - n) * .5 * (y / (h - 1)) ** 2 # left and right become one where the halves meet
    tuft = np.clip(.46 + .20 * noise(h, w, .65, .65, 71) + .10 * noise(h, w, 2., 2., 72) + .09 * np.sin(y / 5.2 * TAU + .7 * noise(h, w, 5, 18, 73)), 0, 1.15); a = mix(np.full((h, w, 3), (.15, .095, .055)), (.60, .43, .25), tuft); a *= (1 - .72 * soft(.036, .040, edge) * soft(.078, .074, edge))[..., None]
    foot = sum(np.exp(-np.abs(((x / w - .5) * .78 - s * .115) / .088) ** 3 - ((1 - y / h) * .235 / .165) ** 4) for s in (-1, 1)); weave = .5 + .5 * np.sin(x / 4.2 * TAU) * np.sin(y / 4.2 * TAU); a = mix(a, np.array([.33, .275, .20]) * (.55 + .55 * weave[..., None] + .06 * noise(h, w, 1, 1, 74)[..., None]), .9 * np.clip(foot, 0, 1) * soft(-.5, .9, both(noise(h, w, 4, 6, 75)) + 1.4 * np.clip(foot, 0, 1) - .5))
    put('coir', a * (1 - .40 * soft(.0, 1.8, both(noise(h, w, 18, 26, 76))))[..., None])
rug(); photos(); rounds(); tins(); papers(); woven(); pictures(); coir()
Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1')).save(OUT + 'atlas.png'); json.dump(AT, open(OUT + 'atlas.json', 'w')); print('atlas')
