"""The fine leather of his coat, one picture that repeats: python -I art/him/grain.py out.webp
Bumps and dark places in one. From two CC0 materials of ambientCG, see assets/him.txt."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as N
D = os.path.dirname(os.path.abspath(__file__)) + '/../../../assets-staging/mill/leather/'
L = lambda a, k: np.asarray(Image.open(f'{D}{a}/{a}_1K-JPG_{k}.jpg').convert('L'), float) / 255
w = dict(mode='wrap')
g, c, r = L('Leather032', 'Displacement'), L('Leather033B', 'Displacement'), L('Leather032', 'Roughness')
g = g - N.gaussian_filter(g, 24, **w); g /= g.std()   # the pebbles alone, without the wide waves that would show as a pattern
c = c - N.gaussian_filter(c, 60, **w); c /= c.std()   # cracks and rubbed places
s = np.clip((r - N.gaussian_filter(r, 6, **w) - .12) / .3, 0, 1)   # scratches
h = .10 * np.tanh(g * .7) + .13 * np.tanh(c * .8) - .05 * s
h = (h - h.mean()) / np.abs(h - h.mean()).max() * .5 + .5
Image.fromarray((h * 255).round().astype('uint8')).resize((512, 512), Image.LANCZOS).save(sys.argv[1], quality=80, method=6)
