"""Makes the old print of 1928 from the picture dev/photo.js takes in the game: python print.py plate.jpg ../../assets/tex/j-photo.webp
A soft lens, light that crept round the edges, silver that has faded, scratches on the plate, and the year in white ink."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1024, 737
roll = np.random.default_rng(1928)
im = Image.open(sys.argv[1]).convert('L').resize((W, H), Image.LANCZOS)
blur = lambda a, r: np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), dtype=float) / 255
a = np.asarray(im, dtype=float) / 255
y, x = np.mgrid[0:H, 0:W]; u, v = x / W - .5, y / H - .5; r = np.hypot(u * 1.25, v * 1.1)
k = np.clip((r - .22) / .42, 0, 1)[..., None][..., 0] ** 1.5
a = a * (1 - k) + blur(a, 3.4) * k                                  # sharp in the middle only
a = a + .16 * np.clip(blur(a, 16) - .42, 0, 1)                      # light spreads in the glass
a = a * (1 - .62 * np.clip((r - .30) / .42, 0, 1) ** 1.7)           # and falls off towards the corners
a = np.clip((a - .02) * 1.04, 0, 1); a = a + .10 * np.sin((a - .5) * np.pi) * a * (1 - a) * 4 * .5
def cloud(n):
    c = np.asarray(Image.fromarray((roll.random((n, int(n * 1.4))) * 255).astype('uint8')).resize((W, H), Image.BICUBIC), dtype=float) / 255
    return c - .5
a = .085 + a * .80 + .035 * cloud(5) + .022 * cloud(16)             # no black is black any more
a += blur(roll.normal(.5, .16, (H, W)), .7) * .16 - .08             # grain
ink = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(ink)
for _ in range(26):                                                 # scratches, most of them the way the plate was wiped
    p, q = roll.random() * W * 2, roll.random() * H * 2; l, w = 30 + roll.random() ** 3 * 420, roll.normal(1.45, .16)
    d.line([p, q, p + np.cos(w) * l, q + np.sin(w) * l], fill=int(40 + roll.random() * 90), width=1)
for _ in range(150):
    p, q, s = roll.random() * W * 2, roll.random() * H * 2, .7 + roll.random() ** 4 * 3.4; d.ellipse([p - s, q - s, p + s, q + s], fill=int(60 + roll.random() * 120))
# 1928, written on the plate with a pen
def pen(points, at, size, wide):
    P = [(at[0] + p * size, at[1] + q * size) for p, q in points]; out = []
    for i in range(len(P) - 1):                                     # Catmull and Rom
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for t in np.linspace(0, 1, 14):
            out.append(tuple(.5 * (2 * b + (c - a_) * t + (2 * a_ - 5 * b + 4 * c - e) * t * t + (3 * b - a_ - 3 * c + e) * t ** 3) for a_, b, c, e in zip(p0, p1, p2, p3)))
    for i, (p, q) in enumerate(out):
        s = wide * (.75 + .35 * np.sin(i * .21 + at[0])); d.ellipse([p - s, q - s, p + s, q + s], fill=235)
S, X, Y = 78, 1660, 1322
pen([(.05, .28), (.22, .08), (.20, .5), (.16, 1)], (X, Y), S, 2.6)
pen([(.52, .22), (.34, .02), (.10, .20), (.20, .46), (.46, .40), (.53, .16), (.50, .55), (.38, 1.02)], (X + 44, Y + 3), S, 2.6)
pen([(.04, .24), (.22, .02), (.44, .16), (.34, .50), (.02, .96), (.22, .90), (.40, 1.0), (.58, .88)], (X + 100, Y - 2), S, 2.6)
pen([(.46, .12), (.22, .02), (.10, .22), (.30, .44), (.48, .70), (.34, .98), (.10, .92), (.10, .68), (.30, .46), (.46, .24), (.44, .08)], (X + 160, Y + 1), S, 2.6)
ink = np.asarray(ink.resize((W, H), Image.LANCZOS), dtype=float) / 255
a = a + (0.93 - a) * np.clip(ink * 1.1, 0, 1) * .85
m = 13; e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)) + 2.2 * cloud(40) * 2; edge = np.clip((e - m) / 1.6, 0, 1)
a = a * edge + (.90 + .04 * cloud(9)) * (1 - edge)                  # the white rim of the paper
Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')).convert('RGB').save(sys.argv[2], quality=84, method=6)
