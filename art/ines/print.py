"""Her picture as it hangs in the eighth frame: in colour and new, under the four paper corners of the empty card.   python art/ines/print.py out.png"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.abspath(HERE + '/../folk/print.py'); s = open(F).read().split('\nsheet = ')[0]; G = {'__file__': F, '__name__': 'prints'}; exec(compile(s, F, 'exec'), G)
import numpy as np
from PIL import Image
W, HT, x, y, n, step, blur, noise = (G[k] for k in ('W', 'HT', 'x', 'y', 'n', 'step', 'blur', 'noise')); card = G['card'](); m = 44; w, h = W - 2 * m, HT - 2 * m # the pale place a picture would cover
im = Image.open(HERE + '/../folk/out/face7.png').convert('RGB'); k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); a, b = (im.width - w) // 2, (im.height - h) // 2; g = np.asarray(im.crop((a, b, a + w, b + h)), 'f4') / 255
g = np.clip((g - .5) * 1.12 + .52, 0, 1); g = g * np.array([1.04, .985, .90]) + np.array([.012, .008, .0]); g = np.clip(g + blur(np.random.default_rng(8).normal(0, 1, (h, w)), .6)[..., None] * .012, 0, 1) # a cheap colour print, a week old
yy, xx = np.mgrid[0:h, 0:w]; q = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)); r = step(12.5, 14.5, q)[..., None]; g = g * r + np.array([.93, .91, .86]) * (1 - r) * (1 - .10 * np.exp(-q / 2.))[..., None]
full = card.copy(); full[m:m + h, m:m + w] = g; keep = np.zeros((HT, W), 'f4')
for sx in (0, 1): # the corners lie on top of it
    for sy in (0, 1): A = (x - (m - 7)) if not sx else (W - 1 - m + 7 - x); B = (y - (m - 7)) if not sy else (HT - 1 - m + 7 - y); t = np.minimum(np.minimum(A, B), 58 - (A + B) * .72); keep = np.maximum(keep, step(-.8, .8, t)); full = full * (1 - .35 * (step(-7, 2, t) * (1 - step(-.8, .8, t)))[..., None])
keep = keep[..., None]; full = full * (1 - keep) + card * keep; Image.fromarray((np.clip(full, 0, 1) * 255 + .5).astype('u1')).save(sys.argv[1])
