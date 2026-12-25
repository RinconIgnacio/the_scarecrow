# The folds of the sheet and of the coats (out/*.npz from drape.py) on one picture of normals, as they stand in the house: python art/farm/folds.py. out/fold_n.png and out/fold.json: where each of them is, in pixels, and how it is turned
import numpy as np, os, json
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; AT = {}; pic = np.full((1024, 1024, 3), (128, 255, 128), 'u1')
for n, x, y, w, ry in (('sheet', 0, 0, 720, 0), ('long', 728, 0, 146, -np.pi / 2 + .06), ('work', 728, 640, 146, -np.pi / 2 + .10), ('dress', 878, 0, 146, -np.pi / 2 - .10)):
    m = np.load(OUT + n + '.npz')['M']; h = 1024 if n == 'sheet' else round(w * m.shape[0] / m.shape[1]); a = np.asarray(Image.fromarray(m).resize((w, h), Image.LANCZOS), float) / 127.5 - 1; a = a @ np.array([[np.cos(ry), 0, -np.sin(ry)], [0, 1, 0], [np.sin(ry), 0, np.cos(ry)]]); a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6); pic[y:y + h, x:x + w] = np.round((a * .5 + .5) * 255); AT[n] = (x, y, w, h, ry)
Image.fromarray(pic).save(OUT + 'fold_n.png'); json.dump(AT, open(OUT + 'fold.json', 'w')); print(AT)
