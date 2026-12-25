# The walls, what feet leave in the dust and the paper flags: python art/plaza/paint.py [wall feet flags]. Everything is drawn here, nothing is a photograph.
# out/wall_r.png, 2.6 m, seamless, y up: red what of the lime wash has gone when it goes there (1 = the last), green how the wash lies, blue the mud bricks under it. out/feet_n.png, 4.2 m, seamless: red and green the slope, blue how loose the dust is. out/flags_r.png, eight flags of .44 x .31 m, white is paper
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../farm')
import paint as farm
from paint import noise, rank, half, cells, soft, blur, np, Image, ImageDraw, TAU
OUT = HERE + '/out/'; farm.OUT = OUT; save = farm.save

def wall():
    n = 2048; m = n / 2.6; big, bd = cells(n, 96, 84, 1, 14); small, sd = cells(n, 30, 27, 5, 7); r = np.random.default_rng(9); A, B = r.normal(size=big.max() + 1), r.normal(size=small.max() + 1); y, x = np.mgrid[0:n, 0:n].astype(float); y = n - 1 - y # y goes up
    patch = noise(n, 150, 130, 11) + .62 * noise(n, 62, 55, 12) + .30 * noise(n, 24, 22, 13); hold = .90 * patch + .26 * A[big] + .15 * B[small] + .10 * noise(n, 5, 5, 14) + .05 * noise(n, 2, 2, 15) - .22 * np.exp(-(bd / 3.) ** 2) - .10 * np.exp(-(sd / 2.) ** 2); hold = rank(hold)
    # the wash: put on with a broad brush, this way and that, layer over layer; it has crazed, and here and there it cracks
    a = noise(n, 90, 6, 21); b = noise(n, 6, 80, 22); where = soft(-1.6, 1.6, noise(n, 150, 150, 23)); brush = .55 * a * where + .8 * b * (1 - where); lumps = noise(n, 46, 40, 24); craze = np.exp(-(sd / 1.4) ** 2) * soft(.2, 1.3, noise(n, 90, 90, 25)); q = np.abs(noise(n, 70, 70, 26) + .16 * noise(n, 11, 11, 27)); crack = np.exp(-(q / .016) ** 2) * soft(.4, 1.0, noise(n, 130, 130, 28)); pits = soft(2.3, 3.1, noise(n, 3.2, 3.2, 29))
    lime = np.clip(.62 + .055 * brush + .085 * lumps + .02 * noise(n, 2, 2, 30) - .16 * craze - .42 * crack - .22 * pits, 0, 1)
    # the bricks: 42 x 11 cm of mud and straw, no two alike, and the rain has rounded them
    wx, wy = x + 9 * noise(n, 60, 60, 31) + 3 * noise(n, 14, 14, 32), y + 7 * noise(n, 50, 70, 33) + 2.5 * noise(n, 12, 12, 34); rows = 20; per = 6; h = n / rows; w = n / per; row = np.floor(wy / h); rr = (row % rows).astype(int); off = r.uniform(0, 1, rows)[rr] * w; col = np.floor((wx + off) / w); cc = (col % per).astype(int); k = rr * per + cc; j = r.uniform(-.09, .09, rows * per)
    fx = (wx + off) / w - col - .5 - j[k] * .3; fy = wy / h - row - .5; dx, dy = (.5 - np.abs(fx)) * w, (.5 - np.abs(fy)) * h; d = np.minimum(dx, dy) - .35 * np.exp(-((dx - dy) / 26) ** 2) * 16; body = soft(5, 26, d); tone = r.normal(size=rows * per)[k]; straw = soft(1.7, 2.5, noise(n, 1.5, 13, 35)) + soft(1.9, 2.7, noise(n, 12, 1.5, 36)); holes = soft(1.5, 2.6, noise(n, 6, 7, 37))
    mud = np.clip(.16 + body * (.50 + .055 * tone + .07 * noise(n, 26, 30, 38)) + .035 * noise(n, 3, 3, 39) + .12 * straw * body - .20 * holes * body, 0, 1); save(half(np.stack([hold, lime, mud], -1)), 'wall_r.png')

def feet():
    n, S = 1024, 4.2; r = np.random.default_rng(5); px = n / S; H = .0024 * noise(n, 34, 34, 1) + .0016 * noise(n, 12, 12, 2) + .0007 * noise(n, 5, 5, 12); loose = .5 + .10 * noise(n, 40, 40, 3)
    def sole(u, v, kind): # how deep it goes at u across, v along the foot, in metres. Under 0 there is no foot
        if kind == 0: w = np.interp(v, [-.135, -.12, -.06, -.02, .03, .08, .115, .132], [.0, .030, .033, .024, .034, .044, .034, 0]); d = w - np.abs(u + .006 * np.sin(v * 14)); gap = (v > -.045) & (v < -.030); return np.where(gap, -1, d) # a leather shoe with a heel
        if kind == 1: # bare, and small
            w = np.interp(v, [-.088, -.075, -.03, .01, .045, .062], [0, .021, .017, .022, .031, .012]); d = w - np.abs(u - .008 * np.exp(-(v / .035) ** 2)); 
            for i, t in enumerate((-.024, -.010, .002, .013, .023)): d = np.maximum(d, (.0085 if i == 0 else .0062) - np.hypot(u - t, v - (.079 - .0045 * i * i * .5)))
            return d
        if kind == 2: w = np.interp(v, [-.12, -.10, -.03, .02, .07, .105, .122], [0, .029, .031, .032, .041, .032, 0]); return w - np.abs(u) # a sandal cut from hide
        a = np.hypot(u, v); return np.where(v > -.035, .046 - a, -1) * np.where(a > .022, 1, .1) # a donkey
    for i in range(330):
        cx, cy, g = r.uniform(0, n, 2).tolist() + [r.uniform(0, TAU)] if i % 2 == 0 else (cx + math.sin(g + .1) * .30 * px + math.cos(g) * .09 * px, cy + math.cos(g + .1) * .30 * px - math.sin(g) * .09 * px, g + r.normal() * .12); kind = [0, 2, 1, 0, 2, 3][int(r.integers(6))] if i % 2 == 0 else kind; R_ = int(.19 * px); X, Y = np.meshgrid(np.arange(-R_, R_ + 1), np.arange(-R_, R_ + 1)); ix, iy = (int(cx) + X) % n, (int(cy) + Y) % n; ex, ey = (X - cx % 1) / px, (Y - cy % 1) / px
        if r.uniform() < .5: ex = ex * -1
        u, v = ex * math.cos(g) - ey * math.sin(g), ex * math.sin(g) + ey * math.cos(g); k = r.uniform(.86, 1.12); d = sole(u / k, v / k, kind); deep = r.uniform(.0012, .0048); inn = soft(-.0005, .0055, d); rim = np.exp(-((d + .004) / .0045) ** 2) * (d < 0.002) * (d > -.5); old = H[iy, ix]; H[iy, ix] = old * (1 - .72 * inn) - deep * inn * (.75 + .25 * soft(0, .10, np.abs(v))) + deep * .55 * rim; L = loose[iy, ix]; loose[iy, ix] = L + (.30 - L) * .75 * inn + .28 * rim
    drag = noise(n, 9, 60, 7) * soft(.6, 1.6, noise(n, 60, 60, 8)); H += .0007 * drag + .0008 * noise(n, 2.6, 2.6, 9); H = blur(H, 1.6, mode='wrap'); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * px / 2; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * px / 2; loose = blur(loose, 1.4, mode='wrap') + .05 * noise(n, 3, 3, 10); save(np.stack([.5 - gx * .9, .5 + gy * .9, np.clip(loose, 0, 1)], -1), 'feet_n.png') # x to the right, y up the picture

W, H_ = 256, 180
def flags():
    S = 6; sheet = np.zeros((H_ * 2, W * 4))
    def paper(k):
        im = Image.new('L', (W * S // 2, H_ * S), 0); d = ImageDraw.Draw(im); u = S * W / 44. # centimetres. It was folded once and cut on the fold, x = 0
        P = lambda L, v=0: d.polygon([(x * u, y * u) for x, y in L], fill=v); O = lambda x, y, a, b=None, v=0: d.ellipse(((x - a) * u, (y - (b or a)) * u, (x + a) * u, (y + (b or a)) * u), fill=v)
        def leaf(x, y, g, l, w, v=0): t = np.linspace(0, 1, 12); s = np.sin(t * math.pi) ** .7 * w; c, q = math.cos(g), math.sin(g); P([(x + a * l * c - b * q, y + a * l * q + b * c) for a, b in [*zip(t, s), *zip(t[::-1], -s[::-1])]], v)
        def star(x, y, r0, r1, n, g=0, v=0): P([(x + math.cos(g + i * math.pi / n) * (r0 if i % 2 else r1), y + math.sin(g + i * math.pi / n) * (r0 if i % 2 else r1)) for i in range(2 * n)], v)
        def net(x0, x1, y0, y1, a, t, keep=lambda x, y: True): # a lattice: small squares on their corner, cut out
            for j in range(int((y1 - y0) / a * 2) + 2):
                for i in range(int((x1 - x0) / a) + 2):
                    x, y = x0 + (i + (j % 2) * .5) * a, y0 + j * a / 2; s = a / 2 - t
                    if x0 - .1 <= x - s * .5 and x + s * .5 <= x1 + .1 and y0 + s <= y <= y1 - s and keep(x, y): P([(x - s, y), (x, y - s), (x + s, y), (x, y + s)])
        x1 = 21.6; low = 24.6; d.rectangle((0, .25 * u, x1 * u, low * u), fill=255); n = (5, 4, 6, 5, 4, 7, 5, 6)[k] # the lower hem: bows, points or tongues
        for i in range(n):
            a = x1 * 2 / (2 * n - 1); x = i * a
            if k % 4 == 1: P([(x - a / 2, low - .1), (x + a / 2, low - .1), (x, low + 4.6)], 255); O(x, low + 1.3, .62)
            elif k % 4 == 2: d.rectangle(((x - a * .43) * u, (low - .1) * u, (x + a * .43) * u, (low + 3.0) * u), fill=255); O(x, low + 3.0, a * .43, 1.5, 255); leaf(x, low + .3, math.pi / 2, 3.2, a * .16)
            else: O(x, low, a * .5, 4.4 if k % 4 == 0 else 3.4, 255); star(x, low + 1.5, .34, .98, 5, .3) if k % 4 == 0 else [O(x + s * a * .22, low + 1.0, .42) for s in (-1, 1)]
        for i in range(12): O(.9 + i * 1.8, 1.9, .40, .62) # along the string
        for i in range(8): O(x1 - 1.0, 4.0 + i * 2.6, .42, .72) # and down the side
        if k == 0: # a sun
            [leaf(math.cos(a) * 6.6, 13 + math.sin(a) * 6.6, a, 3.1 if i % 2 else 4.2, .74) for i, a in enumerate(np.linspace(-math.pi / 2, math.pi / 2, 9))]; O(2.1, 11.6, 1.0, .62); P([(0, 12.4), (.75, 14.3), (0, 14.7)]); P([(0, 15.9), (1.4, 15.7), (2.7, 14.9), (1.6, 16.9), (0, 17.4)]); O(3.7, 14.2, .55); net(9.6, 18.6, 4.4, 23.6, 2.5, .34, lambda x, y: math.hypot(x, y - 13) > 12.0)
        elif k == 1: # two birds over a flower
            P([(4.2, 9.2), (6.6, 6.6), (9.8, 6.9), (12.4, 9.8), (17.0, 8.7), (14.6, 11.7), (17.4, 14.2), (12.2, 13.4), (8.6, 14.6), (6.6, 12.4), (6.9, 9.7)]); O(8.1, 8.2, .42, None, 255); leaf(9.6, 10.9, .15, 4.0, .75, 255); [leaf(0, 15.6, a, 4.6, .95) for a in (-1.57, -.95, -.30)]; leaf(1.4, 17.6, .55, 5.2, .9); leaf(3.4, 21.6, -.25, 6.0, .85); O(0, 15.6, .6, None, 255); [star(12.4 + 2.9 * i, 19.8 - (i % 2) * 2, .4, 1.15, 6) for i in range(3)]; [O(.0 + i * 2.6, 5.0, .5) for i in range(3)]
        elif k == 2: # two cobs of maize
            for j in range(9): [O(4.1 + (i - 1.5) * 1.12 * math.sin((j + 1.6) / 11 * math.pi) ** .45, 6.4 + j * 1.42, .42, .52) for i in range(4)]
            leaf(1.3, 21.2, -1.95 + .55, 11.5, .60); leaf(7.4, 21.6, -1.35, 13.0, .85); leaf(9.2, 21.8, -.85, 10.6, .85); leaf(10.4, 22.4, -.30, 8.8, .75); [star(12.4 + (i % 2) * 4.4, 5.6 + i * 2.6, .45, 1.25, 4, .78) for i in range(4)]; O(0, 9, .55, 1.6); O(0, 14, .55, 1.6)
        elif k == 3: # a heart with leaves round it
            P([(0, 19.6), (0, 18.0), (3.8, 14.0), (4.4, 11.6), (3.4, 9.7), (1.6, 9.6), (0, 11.3), (0, 9.4), (1.5, 7.9), (4.3, 8.1), (6.2, 10.6), (5.9, 14.3)]); star(0, 14.1, .5, 1.6, 6); [leaf(8.0 + 1.6 * math.sin(i * 1.1), 5.4 + i * 3.0, .15 + .35 * (i % 2), 4.4, .8) for i in range(6)]; net(13.6, 19.0, 4.2, 23.8, 2.7, .36); [leaf(1.0 + i * .1, 5.9 - i * .2, -.2 + .5 * i, 3.4, .55) for i in range(2)]; [O(2.2 + i * 2.7, 22.3, .58) for i in range(4)]
        elif k == 4: # a bell
            P([(0, 6.0), (1.9, 6.6), (3.2, 9.2), (3.9, 13.6), (5.9, 16.3), (5.9, 17.2), (0, 17.2), (0, 15.9), (3.8, 15.7), (2.5, 13.6), (2.0, 9.6), (0, 8.2)]); O(0, 18.9, 1.0); star(0, 12.2, .4, 1.3, 5); net(7.8, 18.8, 4.2, 23.9, 3.1, .42); [leaf(1.4 + i * 1.9, 22.7, -.5, 2.4, .5) for i in range(3)]
        elif k == 5: # one big flower
            [leaf(math.cos(a) * 2.3, 13.4 + math.sin(a) * 2.3, a, 5.8, 1.35) for a in np.linspace(-math.pi / 2, math.pi / 2, 7)]; [leaf(math.cos(a) * 9.2, 13.4 + math.sin(a) * 9.2, a, 3.0, .6) for a in np.linspace(-1.35, 1.35, 8)]; star(0, 13.4, .5, 1.5, 8); [leaf(16.2, 6 + i * 4.6, math.pi / 2 + (.5 if i % 2 else -.5), 4.2, .85) for i in range(4)]; [O(13.8, 5.4 + i * 5.6, .62) for i in range(4)]
        elif k == 6: # stars in a net
            net(0, 19.2, 4.0, 24.0, 2.9, .38, lambda x, y: math.hypot(x - 6.2, y - 11) > 4.6 and math.hypot(x - 15.4, y - 18.4) > 3.4); star(6.2, 11, 1.25, 3.9, 8, .2); star(15.4, 18.4, .8, 2.6, 6)
        else: # a jug with flowers in it
            P([(0, 14.0), (2.6, 14.0), (2.2, 15.2), (4.5, 17.6), (4.0, 20.8), (2.0, 22.8), (0, 22.8), (0, 21.3), (1.6, 21.0), (2.7, 19.2), (2.2, 17.6), (0, 17.0)]); [leaf(.5 + .4 * i, 13.0, -1.45 + i * .46, 5.6 + .6 * i, .62) for i in range(4)]; [star(x, y, .75, 2.0, 7) for x, y in ((0, 5.8), (6.4, 6.2), (11.0, 10.2))]; net(12.4, 19.0, 13.0, 24, 2.6, .36); [O(7.4 + i * 1.9, 21.9 - i * 1.3, .55) for i in range(3)]; O(15.6, 6.8, 1.0); O(18.2, 9.4, .6)
        a = np.asarray(im, float) / 255; return np.concatenate([a[:, ::-1], a], 1)
    for k in range(8): sheet[k // 4 * H_:(k // 4 + 1) * H_, k % 4 * W:(k % 4 + 1) * W] = paper(k).reshape(H_, S, W, S).mean((1, 3))
    save(sheet, 'flags_r.png')
if __name__ == '__main__': [globals()[k]() for k in (sys.argv[1:] or ('wall', 'feet', 'flags'))]
