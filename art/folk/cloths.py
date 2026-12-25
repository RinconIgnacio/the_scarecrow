"""What her clothes are made of: python cloths.py -> out/print.png (the flowered cotton, 22 cm of it), out/knit_c.png, out/knit_n.png (5 cm of plain knitting)"""
from people import *
from kitpaint import noise, srgb, step, mix, bumps, pack
from PIL import Image
OUT = HERE + '/out/'
def cotton(N=1024):
    y, x = (np.mgrid[0:N, 0:N] + .5) / N * 22; r = np.random.default_rng(5); col = np.ones((N, N, 3)) * np.array([.60, .565, .47]); P = lambda f, s, o=1: noise(np.stack([x, y], -1) * 32 / 22 * f, 1, s, o)
    near = lambda a, b: ((x - a + 11) % 22 - 11, (y - b + 11) % 22 - 11); pts = []
    while len(pts) < 34: # nowhere two bunches on top of each other, and it repeats without a seam
        q = r.uniform(0, 22, 2); d = min([np.hypot(*((q - p[:2] + 11) % 22 - 11)) for p in pts] + [99]); (pts.append((*q, r.random(), r.uniform(0, 6.28), r.uniform(.8, 1.2))) if d > 2.75 else None)
    red, blue, gold, leaf = np.array([.42, .055, .05]), np.array([.10, .14, .30]), np.array([.50, .27, .05]), np.array([.10, .17, .075])
    for a, b, k, t, s in pts:
        for i, (da, L) in enumerate(((2.2, 1.35), (3.6, 1.2), (5.2, 1.05))): # leaves on thin stalks
            u, v = near(a, b); c, z = np.cos(t + da), np.sin(t + da); f, g = u * c + v * z, -u * z + v * c + .10 * np.sin((u * c + v * z) * 3); L *= s; col = mix(col, leaf, step(.05, .015, abs(g)) * (f > 0) * (f < L) * .8); w = .30 * s * np.sin(np.clip((f - L * .55) / (L * .75), 0, 1) * np.pi) ** .8; m = step(0, .05, w - abs(g)); col = mix(col, leaf * (1.25 - .5 * step(.05, .0, abs(g)))[..., None], m * .9)
        c0 = red if k < .52 else blue if k < .80 else gold; u, v = near(a, b); d, th = np.hypot(u, v), np.arctan2(v, u) - t; pet = .82 * s * (.70 + .30 * abs(np.cos(th * 2.5)) ** .7); m = step(.03, -.03, d - pet); vein = .72 + .5 * step(.1, .9, d / pet) + .10 * np.cos(th * 25) ; col = mix(col, np.clip(c0 * vein[..., None], 0, 1), m * .94); col = mix(col, np.array([.05, .02, .015]), step(.05, -.03, d - .27 * s) * .5); col = mix(col, gold * 1.2, step(.04, -.03, d - .17 * s) * .95)
        for _ in range(3): q = r.uniform(1.0, 1.6) * s; an = r.uniform(0, 6.28); u, v = near(a + q * np.cos(an), b + q * np.sin(an)); col = mix(col, c0 * 1.1, step(.03, -.03, np.hypot(u, v) - .13) * .85) # buds
    col = col * (1 + .05 * P(1, 1, 3) + .05 * P(12, 2))[..., None]; col = mix(col, np.array([.50, .455, .37]), np.full((N, N), .30)); col = col * (1 - .10 * np.clip(P(.5, 9, 3), 0, 1))[..., None]; thread = 1 - .05 * (np.sin(x * 2 * np.pi * 14) * np.sin(y * 2 * np.pi * 14)); im = Image.fromarray((srgb(np.clip(col * thread[..., None], 0, 1)) * 255).astype('u1')); im.resize((512, 512), Image.LANCZOS).save(OUT + 'print.png')
def knit(N=256, cols=10, rows=14): # every stitch is a V
    y, x = (np.mgrid[0:N, 0:N] + .5) / N; H = np.zeros((N, N)); w = 1 / cols; hh = 1 / rows
    for s in (1, -1):
        for dy in (-1, 0, 1):
            u = (x / w) % 1 - .5; v = (y / hh) % 1 - .5 + dy; a, b = s * .10, .62; c, d = s * .30, -.62; L = np.array([c - a, d - b]); t = np.clip(((u - a) * L[0] + (v - b) * L[1]) / (L @ L), 0, 1); q = np.hypot((u - a - t * L[0]), (v - b - t * L[1]) * hh / w); H = np.maximum(H, np.sqrt(np.clip(1 - (q / .235) ** 2, 0, 1)) * (.75 + .25 * np.sin(np.pi * t)))
    ply = noise(np.stack([x, y], -1), 32 * 4, 3, 2); H = H + .10 * ply; hx, hy = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2, (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2; n = np.stack([-hx * 6.5, hy * 6.5, np.ones_like(H)], -1); Image.fromarray(pack(n)).save(OUT + 'knit_n.png'); c = (.42 + .58 * np.clip(H, 0, 1) ** .8) * (1 + .10 * ply); Image.fromarray((srgb(np.clip(c, 0, 1))[..., None].repeat(3, -1) * 255).astype('u1')).save(OUT + 'knit_c.png')
cotton(); knit(); Image.fromarray((srgb(eye_picture(512, (.095, .050, .024), 4, .8, .40)) * 255).astype('u1')).save(OUT + 'eye.png')
