"""The dirt on the windscreen, with what the wipers leave: v-dirt_r. R the film, G flies and dried drops, B smears of a hand on the inside. Laid out as the pane in build.py: u -1.02..1.02 across, v -.01..1.01 up. Run by paint.py dirt"""
from paint import *; import json
def W(u, v): return np.stack([.40 + u * (.80 - .11 * v), -.297 + .59 * v, -.87 + .235 * v + .13 * np.abs(u) ** 2.6 - .012 * np.sin(np.pi * clip(v, 0, 1))], -1)
def dirt():
    h, w = 512, 1024; u, v = np.meshgrid(np.linspace(-1.02, 1.02, w), np.linspace(1.01, -.01, h)); P = W(u, v); L = json.load(open(H + 'out/layout.json'))['move']; g = random.Random(4); wet = np.zeros((h, w)); ridge = np.zeros((h, w)); lines_ = np.zeros((h, w)); far = np.minimum(1 - abs(u), np.minimum(v, 1 - v) * .8)
    c1 = cloud(h, w, 2, 12, 1.3, seed=1); c2 = cloud(h, w, 20, 200, .7, seed=2); c3 = cloud(h, w, 200, 480, .1, seed=3)
    for k, name in enumerate(('wiperL', 'wiperR')):
        F = np.array(L[name]['F']); q = (P - np.array(L[name]['at'])) @ F.T; r, a = np.hypot(q[..., 0], q[..., 1]), np.degrees(np.arctan2(q[..., 1], q[..., 0])); r = r + .0035 * c1 * .5; a1 = 101 + 1.6 * c1; on = smooth(.115, .13, r) * smooth(.553, .543, r) * smooth(1.5, 4.5, a) * smooth(a1 + 1, a1 - 2.5, a); wet = np.maximum(wet, on)
        ridge += np.exp(-((r - .551) / .0035) ** 2) * smooth(0, 8, a) * smooth(a1 + 2, a1 - 4, a) + .8 * np.exp(-((a - a1) / 1.1) ** 2) * smooth(.12, .16, r) * smooth(.56, .53, r) + .7 * np.exp(-((a - 2.2) / 1.0) ** 2) * smooth(.12, .16, r) * smooth(.56, .53, r)
        prof = np.zeros(2048); gen = np.random.default_rng(9 + k); [prof.__setitem__(slice(i, i + int(b)), prof[i:i + int(b)] + s) for i, b, s in zip(gen.integers(400, 2000, 46), gen.integers(3, 26, 46), gen.random(46) ** 2.5)]; prof = nd.gaussian_filter1d(prof, 1.3); lines_ += on * prof[clip((r / .60 * 2047).astype(int), 0, 2047)] * (.55 + .45 * np.sin(np.radians(a) * (3 + k) + 1.3 * c1))
    film = (.50 + .13 * c1 + .07 * c2 + .30 * smooth(.16, .0, far)) * (1 - wet) + wet * (.085 + .025 * c1 + .02 * c2 + .05 * smooth(.2, .02, far)) + ridge * (.30 + .10 * c2) + lines_ * .16; film *= 1 + .05 * c3
    spots = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(spots); wd = np.asarray(Image.fromarray((wet * 255).astype(np.uint8)).resize((w * 2, h * 2)))
    for _ in range(900):  # dried drops: a ring, a little foot
        x, y, r = g.random() * w * 2, g.random() * h * 2, abs(g.gauss(0, 3.2)) + 1.2; inside = wd[int(y) % (2 * h), int(x) % (2 * w)] > 128
        if inside and g.random() < .93: continue
        f = g.randint(40, 120); d.ellipse([x - r, y - r * 1.15, x + r, y + r * 1.15], outline=f, width=max(1, int(r * .3))); r > 4 and d.ellipse([x - r * .7, y + r * .2, x + r * .7, y + r * 1.1], fill=f // 2)
    for _ in range(34):  # flies
        x, y = g.random() * w * 2, (.1 + .85 * g.random()) * h * 2; inside = wd[int(y) % (2 * h), int(x) % (2 * w)] > 128
        if inside and g.random() < .6: continue
        s = g.uniform(3, 9) * (.5 if inside else 1); a = g.gauss(-1.57, .5)
        for i in range(16): b = a + g.gauss(0, .5); l = s * g.uniform(.2, 2.6); X, Y = x + math.cos(b) * l, y + math.sin(b) * l; q = s * g.uniform(.10, .42) * (1 - .25 * l / s / 2.6); d.ellipse([X - q, Y - q, X + q, Y + q], fill=g.randint(120, 255))
    spots = nd.gaussian_filter(np.asarray(spots.resize((w, h), Image.LANCZOS), float) / 255, .5)
    hand = np.zeros((h, w)); yy, xx = np.mgrid[:h, :w]
    for cx, cy, R, t0, t1, wd_ in ((330, 420, 250, -2.5, -1.2, 58), (300, 470, 210, -2.3, -1.0, 46), (560, 520, 330, -2.2, -1.5, 40)):  # the back of a hand across the breath on the glass
        r = np.hypot(xx - cx, yy - cy); a = np.arctan2(yy - cy, xx - cx); hand = np.maximum(hand, np.exp(-((r - R) / wd_) ** 4) * smooth(t0, t0 + .25, a) * smooth(t1, t1 - .3, a) * (.35 + .65 * np.abs(np.sin(r * .42 + 1.5 * c1)) ** .6))
    for cx, cy in ((742, 300), (756, 318), (735, 330), (250, 180), (264, 196)): r = np.hypot((xx - cx) * 1.0, (yy - cy) * .78); hand += .8 * smooth(9.5, 7.5, r) * (.5 + .5 * np.sin(r * 2.2 + (xx - cx) * .25 + c1))
    save('v-dirt_r', np.dstack([film, spots, hand * (.7 + .2 * c1)]), 82)
