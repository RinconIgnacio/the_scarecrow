# What a sign painter put on the boards: one picture, painted with strokes. python -I art/ride/paint.py -> out/paint.png (1024 x 1024: skirt, crown, rim, organ, three panels)
import math, os; import numpy as np; from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; Z = 4; r = np.random.default_rng(4); TAU = math.pi * 2; a_ = np.array
CREAM, RED, WINE, BLUE, SKY, GREEN, LEAF, OCHRE, GOLD, ROSE, DARK = [a_(c) for c in ((164, 150, 116), (126, 34, 24), (72, 20, 20), (28, 52, 72), (66, 104, 112), (34, 60, 42), (74, 98, 50), (150, 98, 34), (168, 126, 52), (160, 84, 72), (26, 20, 18))]
def round_(p, n=8): # a line that bends through its points
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; return np.concatenate([.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])] + [p[-1:]])
class Board:
    def __init__(s, w, h, ground): s.w, s.h = w, h; s.i = Image.new('RGB', (w * Z, h * Z), tuple(int(v) for v in ground)); s.d = ImageDraw.Draw(s.i)
    def poly(s, p, c, wrap=True):
        for o in (0, -s.w, s.w) if wrap else (0,): s.d.polygon([((x + o) * Z, y * Z) for x, y in p], fill=tuple(int(v) for v in np.clip(c, 0, 255)))
    def stroke(s, p, w, c, light=.22): # a loaded brush: thick in the middle, light on one side
        p = a_(p, float); p = round_(p) if 2 < len(p) < 12 else p; n = max(8, int(np.linalg.norm(np.diff(p, axis=0), axis=1).sum() / 1.2)); t = np.linspace(0, 1, len(p)); u = np.linspace(0, 1, n); q = np.stack([np.interp(u, t, p[:, k]) for k in (0, 1)], 1); d = np.gradient(q, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); nn = np.stack([-d[:, 1], d[:, 0]], 1); wd = np.interp(u, np.linspace(0, 1, len(w)), w) if np.ndim(w) else np.full(n, w)
        s.poly(np.concatenate([q + nn * wd[:, None], (q - nn * wd[:, None])[::-1]]), c)
        if light: s.poly(np.concatenate([q + nn * wd[:, None] * .75, (q + nn * wd[:, None] * .25)[::-1]]), c + (255 - c) * light)
    def petal(s, x, y, a, l, w, c, light=.25): t = np.linspace(0, 1, 9); s.stroke([(x + math.cos(a) * l * k, y + math.sin(a) * l * k) for k in t], w * np.sin(np.clip(t * 1.05, 0, 1) ** .7 * math.pi) + .3, c, light)
    def dot(s, x, y, q, c, light=.3): t = np.linspace(0, TAU, 20); s.poly([(x + math.cos(a) * q, y + math.sin(a) * q) for a in t], c); light and s.poly([(x - q * .25 + math.cos(a) * q * .45, y - q * .3 + math.sin(a) * q * .4) for a in t], c + (255 - c) * light)
    def scroll(s, x, y, a, size, c, turn=1, turns=1.35, w=4.5): # a tendril that rolls itself up
        t = np.linspace(0, 1, 40); an = a + turn * t ** 1.25 * turns * TAU; k = (1 - t) ** .9; d = np.stack([np.cos(an), np.sin(an)], 1) * k[:, None]; p = np.cumsum(d, 0); p *= size / np.linalg.norm(p.max(0) - p.min(0)); s.stroke(p + (x, y), w * a_([.25, .9, 1., .8, .55, .7, .9]), c); e = p[-1] + (x, y); s.dot(*e, w * 1.05, c)
    def rose(s, x, y, q, c, hole=GOLD): # petals over petals, each with a dark edge below it and a light one above
        for k, (n, f, m) in enumerate(((8, 1., .62), (7, .74, .84), (5, .47, 1.06), (3, .20, 1.22))):
            for i in range(n):
                a = i / n * TAU + k * .5 + r.normal(0, .05); u, v, w = x + math.cos(a) * q * f * .62, y + math.sin(a) * q * f * .62, q * .41 * (1 - k * .16); s.dot(u, v, w, c * m * .45, 0); s.dot(u - math.cos(a) * w * .16, v - math.sin(a) * w * .16 - w * .06, w * .88, c * m, 0)
                t = np.linspace(-1.0, 1.0, 9) + a; w > 3 and s.stroke([(u + math.cos(b) * w * .62, v + math.sin(b) * w * .62) for b in t], w * .16 * np.cos(np.linspace(-1.4, 1.4, 9)), c * m + (np.array((205, 190, 150)) - c * m) * .55, 0)
        s.dot(x, y, q * .15, hole)
    def bird(s, x, y, m, k, body, wing, c3=GOLD): # sits and sings, m: which way
        f = lambda a: [(x + m * u * k, y + v * k) for u, v in a]; s.stroke(f([(-46, 34), (-26, 16), (-6, 4)]), [1.5 * k, 5 * k, 7 * k], wing, .15); s.stroke(f([(-44, 26), (-24, 10), (-4, 0)]), [1 * k, 4 * k, 6 * k], c3, .1); s.stroke(f([(-18, 8), (0, 2), (18, -10), (25, -21)]), [3 * k, 12.5 * k, 12 * k, 8 * k], body, .18); s.dot(*f([(27, -25)])[0], 8.6 * k, body, .15); s.poly(f([(34, -30), (49, -27), (34, -22)]), OCHRE); s.dot(*f([(29, -27)])[0], 2.3 * k, DARK, 0)
        for i in range(3): s.stroke(f([(12 - i * 3, -4 + i * 5), (-8 - i * 4, -3 + i * 6), (-25 - i * 3, 5 + i * 6)]), [3.4 * k, 4.2 * k, .8 * k], wing if i != 1 else c3, .2)
        s.stroke(f([(4, 13), (5, 24)]), 1.3 * k, OCHRE, 0); s.stroke(f([(10, 11), (12, 24)]), 1.3 * k, OCHRE, 0)
    def leaves(s, x, y, a, n, l, w, c):
        for i in range(n): s.petal(x, y, a + (i - (n - 1) / 2) * .55, l * (1 - .12 * abs(i - (n - 1) / 2)), w, c)
    def done(s): # brush marks, unevenness. The picture runs on at its sides, and nothing in it is brighter than the lamps allow
        v = np.asarray(s.i.resize((s.w, s.h), Image.LANCZOS), float); W, e = s.w + 48, 48; pic = lambda q, h, w: np.asarray(Image.fromarray(q.clip(0, 255).astype('u1')).resize((w, h), Image.BICUBIC), float); n = lambda sig, k: (lambda x: (x - x.mean()) / x.std())(np.asarray(Image.fromarray(r.normal(128, 40, (s.h, W)).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(sig)), float)) * k; hair = pic(r.normal(128, 50, (s.h, max(4, W // 14))), s.h, W); hair = (hair - hair.mean()) / hair.std() * .035
        f = 1 + n(16, .06) + n(3, .035) + hair; k = np.linspace(0, 1, e); f[:, :e] = f[:, -e:] * (1 - k) + f[:, :e] * k; v = np.maximum(v * f[:, :s.w, None], 0); m = v.max(2, keepdims=True); return v * np.where(m > 150, 150 + (m - 150) * .3, m) / np.maximum(m, 1)
def skirt(): # 512 across a metre, and it runs on at its sides
    b = Board(512, 512, RED); s = 512
    b.poly([(0, 418), (s, 418), (s, 512), (0, 512)], BLUE, False); b.poly([(0, 410), (s, 410), (s, 421), (0, 421)], OCHRE, False); b.poly([(0, 0), (s, 0), (s, 40), (0, 40)], BLUE, False)
    for i in range(8): x = i * 64 + 32; t = np.linspace(0, math.pi, 14); b.poly([(x + math.cos(a) * 32, 40 + math.sin(a) * 34) for a in t], CREAM); b.poly([(x + math.cos(a) * 23, 40 + math.sin(a) * 25) for a in t], RED * .8); b.dot(x, 50, 6.5, GOLD); b.dot(x + 32, 74, 4.2, GOLD); b.petal(x - 12, 20, 0, 24, 4.4, CREAM, .1)
    c, y = 256, 242; t = np.linspace(0, TAU, 40); lo = lambda q: [(c + np.sign(math.cos(a)) * abs(math.cos(a)) ** 1.25 * 128 * q, y + np.sign(math.sin(a)) * abs(math.sin(a)) ** 1.25 * 138 * q) for a in t]; b.poly(lo(1.07), GOLD, False); b.poly(lo(1.), CREAM, False); b.poly(lo(.90), BLUE, False)
    b.leaves(c, y + 6, -math.pi / 2, 3, 84, 9, LEAF); b.leaves(c, y + 6, math.pi / 2, 3, 84, 9, LEAF); b.leaves(c - 6, y, math.pi, 3, 74, 8, LEAF); b.leaves(c + 6, y, 0, 3, 74, 8, LEAF); b.rose(c, y, 46, ROSE); [b.rose(c + dx, y + dy, 17, CREAM * .95, OCHRE) for dx, dy in ((-72, -2), (72, -2), (0, -88), (0, 88))]
    # between two of them: a plant with a tulip on it, and two birds that sing at each other over it
    b.stroke([(0, 356), (1, 300), (0, 246), (0, 176)], [3.4, 3, 2.6, 2.4], LEAF, .1); [b.stroke([(0, y0), (m * 26, y0 - 13), (m * 47, y0 - 6 + 9 * (y0 > 300))], [1.4, 2.4, 1.2], LEAF, .1) for y0 in (338, 282) for m in (1, -1)]; [b.petal(m * 6, y0, -math.pi / 2 + m * w_, 40, 7, LEAF * (1.05 if w_ > 1 else .85)) for y0, w_ in ((330, 1.25), (300, .8), (232, 1.05), (212, .6)) for m in (1, -1)]
    for a, l, c_ in ((-.62, 50, RED * 1.25), (.62, 50, RED * 1.25), (-.30, 58, OCHRE), (.30, 58, OCHRE), (0, 60, CREAM)): b.petal(math.sin(a) * 3, 180, -math.pi / 2 + a, l, 9.5, c_, .22)
    [b.dot(m * 51, 328, 8, ROSE * 1.1) or b.dot(m * 51, 328, 3, GOLD, 0) for m in (1, -1)]; b.bird(71, 252, -1, .92, SKY * 1.05, CREAM); b.bird(441, 252, 1, .92, SKY * 1.05, CREAM); b.stroke([(-60, 352), (-20, 358), (20, 358), (60, 352)], [2, 7, 7, 2], GOLD); b.stroke([(-34, 368), (0, 374), (34, 368)], [1.5, 5, 1.5], GOLD * .85)
    for m in (1, -1): f = lambda d: (0 if m > 0 else 512) + m * d; b.scroll(f(66), 376, -.1 if m > 0 else math.pi + .1, 92, GOLD, -m, 1.15, 4.4); b.scroll(f(40), 112, .35 if m > 0 else math.pi - .35, 100, GOLD, m, 1.15, 4.4); b.leaves(f(140), 372, .9 if m > 0 else math.pi - .9, 2, 26, 4.5, SKY)
    for i in range(8): x = i * 64; b.petal(x + 8, 462, 0, 48, 8, SKY); b.dot(x, 462, 5.5, CREAM); b.petal(x + 32, 450, math.pi / 2, 24, 4, OCHRE)
    return b.done()
def crown(): # the round boards under the roof: 512 x 256 for 1.1 x .46 m
    b = Board(512, 256, GREEN); b.poly([(0, 0), (512, 0), (512, 22), (0, 22)], GOLD, False); b.poly([(0, 26), (512, 26), (512, 32), (0, 32)], CREAM, False); b.poly([(0, 222), (512, 222), (512, 256), (0, 256)], RED, False); b.poly([(0, 216), (512, 216), (512, 223), (0, 223)], GOLD, False); t = np.linspace(0, TAU, 40); o = lambda q, w=1.: [(256 + math.cos(a) * 118 * q, 126 + math.sin(a) * 82 * q) for a in t]
    b.poly(o(1.10), GOLD, False); b.poly(o(1.02), WINE, False); b.poly(o(.94), SKY * 1.05, False) # a small landscape: hills, a pond, a moon that he could paint
    clip = lambda f: [(x, min(f(x), 126 + 82 * .94 * math.sqrt(max(0, 1 - ((x - 256) / (118 * .94)) ** 2)))) for x in np.linspace(256 - 110, 256 + 110, 40)] + [(256 + math.cos(a) * 118 * .94, 126 + math.sin(a) * 82 * .94) for a in np.linspace(0, math.pi, 20)]
    b.poly(clip(lambda x: 112 + 14 * math.sin(x * .031 + 1)), a_((70, 92, 84)), False); b.poly(clip(lambda x: 134 + 12 * math.sin(x * .027 + 3)), LEAF * .85, False); b.poly(clip(lambda x: 162 + 5 * math.sin(x * .05)), GREEN * 1.3, False); b.dot(300, 84, 13, CREAM, 0); b.poly([(222, 150), (222, 128), (238, 114), (254, 128), (254, 150)], CREAM * .9, False); b.poly([(216, 129), (238, 109), (260, 129)], RED, False); b.poly([(233, 150), (233, 137), (243, 137), (243, 150)], DARK, False); [b.stroke([(x, 160), (x + 1, 128)], [3, 1.5], DARK * 1.5, 0) or b.dot(x, 118, 13, GREEN * 1.2, .1) for x in (184, 330)]
    for m in (1, -1): f = lambda d: 256 + m * d; b.scroll(f(134), 126, -.5 if m > 0 else math.pi + .5, 104, GOLD, m, 1.2, 6); b.scroll(f(134), 128, .5 if m > 0 else math.pi - .5, 104, GOLD, -m, 1.2, 6); b.rose(f(238), 124, 26, ROSE); b.leaves(f(238), 98, -math.pi / 2, 3, 46, 7, LEAF * 1.2); b.leaves(f(238), 150, math.pi / 2, 3, 46, 7, LEAF * 1.2)
    for i in range(16): b.dot(i * 32 + 16, 239, 5.5, CREAM)
    for i in range(16): b.petal(i * 32 + 4, 11, 0, 24, 5, WINE, 0)
    return b.done()
def rim(): # 512 x 64 for a metre of the edge of the floor
    b = Board(512, 64, WINE); b.poly([(0, 0), (512, 0), (512, 9), (0, 9)], GOLD, False); b.poly([(0, 55), (512, 55), (512, 64), (0, 64)], GOLD, False)
    for i in range(4): x = i * 128; b.scroll(x + 14, 32, -.7, 62, CREAM, 1, 1.1, 4); b.scroll(x + 116, 32, math.pi + .7, 62, CREAM, -1, 1.1, 4); b.rose(x + 64, 33, 15, OCHRE, RED); b.dot(x, 32, 7, SKY)
    return b.done()
def organ(): # 512 x 512: the front below its pipes, 512 x 256, and the side of the box, 512 x 256
    b = Board(512, 512, a_((52, 30, 44))); 
    for y0, h in ((0, 256), (256, 256)): b.poly([(6, y0 + 6), (506, y0 + 6), (506, y0 + h - 6), (6, y0 + h - 6)], GOLD, False); b.poly([(13, y0 + 13), (499, y0 + 13), (499, y0 + h - 13), (13, y0 + h - 13)], BLUE if y0 else RED * .9, False); b.poly([(22, y0 + 22), (490, y0 + 22), (490, y0 + h - 22), (22, y0 + h - 22)], GOLD * .9, False); b.poly([(25, y0 + 25), (487, y0 + 25), (487, y0 + h - 25), (25, y0 + h - 25)], BLUE * .8 if y0 else RED, False)
    for y in (128, 384):
        for m in (1, -1): f = lambda d: 256 + m * d; b.scroll(f(52), y, -.6 if m > 0 else math.pi + .6, 128, CREAM, m, 1.25, 6.5); b.scroll(f(52), y, .6 if m > 0 else math.pi - .6, 128, CREAM, -m, 1.25, 6.5); b.leaves(f(150), y, 0 if m > 0 else math.pi, 5, 66, 8, LEAF); b.rose(f(162), y, 28, OCHRE if y > 200 else SKY * 1.2, RED); b.dot(f(214), y - 66, 7, GOLD); b.dot(f(214), y + 66, 7, GOLD)
        b.leaves(256, y - 10, -math.pi / 2, 5, 82, 10, LEAF); b.leaves(256, y + 10, math.pi / 2, 5, 82, 10, LEAF); b.rose(256, y, 48, ROSE if y > 200 else CREAM, GOLD)
    return b.done()
def panel(k): # 256 x 448, on the drum in the middle: a vase, a bird, a heart of flowers
    b = Board(256, 448, (CREAM * .94, BLUE, WINE)[k]); e = (RED, GOLD, GOLD)[k]
    for q, c in ((5, e), (13, (CREAM * .94, BLUE, WINE)[k])): b.poly([(q, q), (256 - q, q), (256 - q, 448 - q), (q, 448 - q)], c, False)
    ink = (GREEN * 1.2, LEAF * 1.2, LEAF * 1.15)[k]
    if k == 1: # a crane that dances
        b.stroke([(120, 330), (118, 260), (128, 236)], [2.5, 3, 4], OCHRE, 0); b.stroke([(142, 330), (140, 270), (136, 236)], [2.5, 3, 4], OCHRE, 0); b.petal(176, 196, math.pi * .86, 108, 34, CREAM); [b.petal(150 + i * 9, 214 - i * 10, .32 - i * .16, 70 - i * 4, 8, CREAM * .82) for i in range(5)]; b.stroke([(88, 214), (62, 186), (68, 150), (92, 130), (90, 104)], [13, 8, 6.5, 6, 9], CREAM); b.petal(86, 226, -.45, 52, 17, CREAM, .1); b.dot(90, 98, 12, CREAM); b.petal(82, 98, math.pi * .96, 44, 3.6, OCHRE, 0); b.dot(88, 95, 2.4, DARK, 0); b.dot(94, 87, 7, RED, 0)
    else:
        if k == 0: b.poly([(92, 300), (164, 300), (152, 372), (104, 372)], BLUE, False); b.poly([(84, 290), (172, 290), (168, 306), (88, 306)], GOLD, False); [b.dot(100 + i * 14, 338, 4.5, CREAM) for i in range(5)]
        for x, y, q, c in ((128, 150, 40, ROSE if k == 0 else CREAM), (76, 214, 28, RED if k == 0 else ROSE), (182, 212, 28, OCHRE), (92, 102, 20, SKY), (170, 98, 20, SKY), (128, 238, 22, OCHRE if k == 0 else ROSE)): b.stroke([(128, 296 if k == 0 else 330), ((x + 128) / 2, (y + 330) / 2), (x, y)], [3, 2.4, 2], ink, 0); b.leaves((x + 128) / 2, (y + 300) / 2, math.atan2(y - 300, x - 128), 3, 46, 7, ink); b.rose(x, y, q, c, GOLD)
        if k == 2: b.stroke([(60, 344), (96, 366), (128, 346), (160, 366), (196, 344)], [3, 8, 9, 8, 3], GOLD); b.stroke([(128, 346), (104, 396)], [6, 3], GOLD); b.stroke([(128, 346), (154, 398)], [6, 3], GOLD)
    for x, y, a in ((24, 24, .78), (232, 24, 2.36), (24, 424, -.78), (232, 424, -2.36)): b.leaves(x, y, a, 3, 42, 6, e)
    return b.done()
if __name__ == '__main__':
    o = np.zeros((1024, 1024, 3)); o[:512, :512] = skirt(); o[:256, 512:] = crown(); o[256:320, 512:] = rim(); o[320:384, 512:] = rim()[:, ::-1] * .9; o[384:512, 512:] = 40; o[512:, :512] = organ()
    for k, x in enumerate((512, 768)): o[512:960, x:x + 256] = panel(k)
    p = np.asarray(Image.fromarray(panel(2).astype('u1')).resize((73, 128), Image.LANCZOS)); o[384:512, 512:585] = p
    for k in range(6): c = (CREAM, RED, BLUE, GOLD, GREEN, WINE)[k]; b = Board(70, 124, c); o[386:510, 590 + k * 72:660 + k * 72] = b.done() # plain colours, for mouldings
    Image.fromarray(np.clip(o, 0, 255).astype('u1')).save(OUT + 'paint.png'); print('paint', (np.asarray(o).reshape(-1, 3).max(0)).round())
