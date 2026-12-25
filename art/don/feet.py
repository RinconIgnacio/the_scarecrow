"""His feet, a little thicker, for the blanket to fall on. python feet.py -> out/feet.npz"""
from cut import *
h = sit(man()); F = quads(h, 'body')[0]; c = h['rest'][F].mean(1); f, u = compact(F[c[:, 2] < .16]); v = h['v'][u]; v = v + normals(v, f) * .008; v[:, 2] = np.maximum(v[:, 2], .002); np.savez(OUT + 'feet.npz', v=v, F=f)
