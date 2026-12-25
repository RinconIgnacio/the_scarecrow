"""Seven old prints and one empty card on one sheet, 4 x 2 cells of 512 x 640: out/faces.png.   python print.py   It ships as assets/tex/f-faces.webp: sharp, webp, quality 80, effort 6"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/../her']
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as edt
from kitpaint import noise, step
W, HT = 512, 640; y, x = np.mgrid[0:HT, 0:W].astype('f4'); XY = np.stack([x, y], -1) / W; n = lambda f, s, o=3: noise(XY, f, s, o) # -1..1
#        dark tone          middle             light              fade  contrast grain blur border weights r g b
LOOK = [((.105, .062, .036), (.47, .335, .205), (.900, .805, .620), .10, 1.18, .055, .9, 26, (.18, .42, .40)),
        ((.120, .078, .050), (.50, .370, .240), (.905, .825, .660), .13, 1.05, .050, .7, 22, (.25, .50, .25)),
        ((.150, .095, .065), (.55, .410, .275), (.930, .840, .680), .17, .98, .040, .7, 0, (.30, .50, .20)),
        ((.115, .075, .050), (.47, .345, .225), (.890, .800, .630), .09, 1.12, .050, .6, 18, (.27, .50, .23)),
        ((.165, .115, .080), (.56, .430, .300), (.925, .850, .710), .19, .95, .032, .5, 0, (.30, .50, .20)),
        ((.110, .075, .055), (.48, .365, .250), (.900, .825, .680), .08, 1.10, .034, .4, 0, (.36, .46, .18)),
        ((.130, .095, .070), (.52, .405, .290), (.915, .850, .730), .11, 1.04, .022, .3, 0, (.30, .52, .18))]
# where the face is (across, down, how wide), how much light the printer gave it, and how hard its paper was: young skin needs it, old skin has lines enough
FACE = [(.44, .505, .19, .10, .5), (.46, .565, .18, .42, 1), (.56, .57, .19, .32, .9), (.50, .51, .19, .12, .5), (.50, .55, .19, .12, .2), (.50, .545, .17, .20, .8), (.49, .56, .18, .44, 1)]
# where water got in: (which edge, how far, seed), scratches, brown spots
WET = [[('b', .30, 3)], [('l', .22, 8)], [('t', .16, 5), ('r', .14, 9)], [('b', .20, 12)], [('r', .26, 15)], [('b', .12, 21)], [('l', .10, 27)], [('b', .24, 31)]]
def water(img, wet, seed, paper):
    for e, far, s in wet:
        d = {'b': (HT - y) / W, 't': y / W, 'l': x / W, 'r': (W - x) / W}[e]; f = d - far * (1 + .75 * n(2.1, s, 2) + .18 * n(9, s + 1, 2)); 
        for off, k in ((0, 1), (.055 * (1 + .5 * n(3, s + 2)), .55)):
            g = f + off; ins = step(.004, -.006, g); rim = np.exp(-np.abs(np.minimum(g, 0)) / .007) * ins * (.65 + .35 * n(14, s + 3)) + .25 * np.exp(-np.abs(np.minimum(g, 0)) / .035) * ins
            img = img * (1 - (rim * .50 * k)[..., None] * np.array([.62, .85, 1.0])); w = (ins * (.13 + .08 * n(5, s + 4)) * k)[..., None]; img = img * (1 - w) + (img * .55 + paper * .45) * w
        lost = step(.70, .74, n(6, s + 5, 4) + .16 * n(26, s + 7, 3) + .45 * step(.0, -far * .9, f)) * step(0, -.02, f); edge = np.clip(blur(lost, 1.4) - lost * .9, 0, 1) * 1.3; img = img * (1 - edge[..., None] * np.array([.42, .52, .60])); img = img * (1 - lost[..., None] * .9) + np.minimum(1, (paper * .5 + np.array([.43, .40, .345])) * (1.0 + .05 * n(34, s + 6))[..., None]) * lost[..., None] * .9 # the picture came off
    return img
def spots(img, seed, many):
    r = np.random.default_rng(seed)
    for _ in range(many): a, b, z = r.uniform(0, W), r.uniform(0, HT), r.uniform(1.2, 5) ** 1.15; d = np.hypot(x - a, y - b) / z; k = step(1.3, .5, d + .5 * n(20, seed)) * r.uniform(.12, .42); img = img * (1 - k[..., None] * np.array([.45, .75, .95]))
    return img
def scratch(img, seed, many, paper):
    r = np.random.default_rng(seed + 90)
    for _ in range(many): a, b, t, l = r.uniform(0, W), r.uniform(0, HT), r.normal(1.4, .5), r.uniform(30, 300); u = (x - a) * np.cos(t) + (y - b) * np.sin(t); v = -(x - a) * np.sin(t) + (y - b) * np.cos(t) + 3 * np.sin(u / 40); k = np.exp(-(v / .7) ** 2) * step(l, l * .7, abs(u)) * r.uniform(.12, .5) * (n(40, seed) > -.35); img = img * (1 - k[..., None]) + paper * .95 * k[..., None]
    return img
def picture(i):
    dark, mid, light, fade, con, grain, soft, border, wt = LOOK[i]; im = np.asarray(Image.open(f'{HERE}/out/face{i}.png').convert('RGB').resize((W, HT), Image.LANCZOS), 'f4') / 255; g = (im @ np.array(wt)) ; g = blur(g, soft); g = g * .75 + blur(g, 7) * .25 + (blur(g, 2) - blur(g, 7)) * .25; lo, hi = np.percentile(g, [1, 99.3]); g = np.clip((g - lo) / (hi - lo), 0, 1.06) ** (.70, .92, 1, .66, .95, .80, 1)[i]; # a cap throws a deep shadow, the printer held it back
    fx, fy, fr, lit, hard = FACE[i]; d = np.hypot((x / W - fx) / fr, (y / HT - fy) / (fr * 1.02)); near = np.exp(-(d ** 4)); far = step(1.25, 2.6, d); g = g * (1 - far) + blur(g, 1.6 + soft * 1.6) * far # sharp where the eyes are, the shoulders are nearer and go soft
    g = g + near * 1.1 * hard * (g - blur(g, 5)) + near * step(.12, .40, g) * (.030 * n(26, i + 11) + .022 * n(60, i + 12)); g = g * (1 + lit * near * (.55 + .9 * step(.30, .75, g))) # held back in the enlarger: skin is not one colour, and eyes have a light in them
    g = .5 + (g - .5) * con; g = np.clip(g, 0, 1); g = g * g * (3 - 2 * g) * .35 + g * .65
    r = np.hypot((x - W / 2) / W, (y - HT / 2) / HT); g *= 1 - .42 * step(.34, .74, r) * (1 if i < 4 else .45); rnd = np.random.default_rng(i); gr = blur(rnd.normal(0, 1, (HT, W)), .75); gr /= gr.std(); g = g + gr * grain * (.35 + 1.3 * g * (1 - g)); g = np.clip(fade + g * (1 - fade * 1.15), 0, 1) + .035 * n(1.6, i + 40); g = np.clip(g, 0, 1)[..., None]
    dark, mid, light = map(np.array, (dark, mid, light)); img = np.where(g < .5, dark + (mid - dark) * g * 2, mid + (light - mid) * (g * 2 - 1)); paper = light * (.98 + .05 * n(3, i + 60))[..., None] + .02
    if i == 0: o = np.hypot((x - W / 2) / (W * .425), (y - HT * .485) / (HT * .435)); k = step(1.04, .93, o)[..., None]; img = img * k + paper * .93 * (1 - k) # an oval, printed through a mask
    if border: q = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, HT - 1 - y)) + (1.6 * n(9, i + 70) if i else 0); k = step(border - 1, border + 1, q)[..., None]; img = img * k + paper * (1 - k) * (1 - .05 * step(8, 0, q))[..., None]
    img = water(img, WET[i], i, paper); img = spots(img, i + 5, [46, 30, 22, 34, 18, 10, 6][i]); img = scratch(img, i, [16, 10, 9, 12, 7, 5, 3][i], paper); e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, HT - 1 - y)); img = img * (1 - .22 * np.exp(-e / 9) * (1 + .6 * n(8, i + 80)))[..., None]; return img
def card():
    """Nothing in it yet: brown card, four paper corners, and the paler place a picture would cover"""
    c = np.array([.44, .345, .235]); rnd = np.random.default_rng(77); fib = blur(rnd.normal(0, 1, (HT, W)), (.6, 3.5)) * 2.2 + blur(rnd.normal(0, 1, (HT, W)), (3, .6)) * 1.8; g = 1 + .035 * fib + .09 * n(2.2, 71) + .05 * n(11, 72); img = c * g[..., None]; m = 46; q = np.minimum(np.minimum(x - m, W - 1 - m - x), np.minimum(y - m, HT - 1 - m - y)); k = step(-1.5, 1.5, q)[..., None]; img = img * (1 + .13 * k) * (1 - .22 * np.exp(-np.abs(q) / 1.6))[..., None]
    for sx in (0, 1):
        for sy in (0, 1): a = (x - (m - 7)) if not sx else (W - 1 - m + 7 - x); b = (y - (m - 7)) if not sy else (HT - 1 - m + 7 - y); t = np.minimum(np.minimum(a, b), 58 - (a + b) * .72); k = step(-.8, .8, t); sh = step(-7, 2, t) * (1 - k); img = img * (1 - .38 * sh[..., None]) * (1 - k[..., None]) + np.array([.085, .066, .05]) * (1 + .12 * fib + .55 * np.exp(-np.abs(t - 1.5) / 1.1))[..., None] * k[..., None]
    img = water(img, WET[7], 7, c * 1.25); return spots(img, 44, 26)
sheet = np.concatenate([np.concatenate([picture(i) if i < 7 else card() for i in range(r * 4, r * 4 + 4)], 1) for r in (0, 1)], 0); Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1')).save(HERE + '/out/faces.png'); print(sheet.shape)
