"""Step 2. Four sack heads, tied at the neck by cloth simulation and squeezed under a hat.   ../b.sh crows/heads.py -- 0"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import *
from sack import sack
import time; HERE = os.path.dirname(os.path.abspath(__file__)); t = time.time(); reset(); i = int(sys.argv[-1])
seed, form, w, h, tw = [(3, 'long', .36, .46, 0), (8, 'plain', .33, .43, .35), (14, 'wide', .38, .44, -.3), (21, 'plain', .34, .44, .2)][i]
o = sack(seed, form, w, h, res=.0085, frames=44, twist=tw, name=f'head{i}'); co = np = None
import numpy as np
co = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); r = np.hypot(co[:, 0], co[:, 1] + .012)
top = .262; lim = top - .10 * np.clip((r - .105) / .10, 0, 1.2) ** .8 # the brim presses the corners down
over = co[:, 2] - lim; out = r > .100; co[:, 2] = np.where(out & (over > -.03), lim - .03 * np.exp(-np.clip(over + .03, 0, None) / .03), co[:, 2])
o.data.vertices.foreach_set('co', co.ravel()); o.data.update(); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .3; m.iterations = 2; m = o.modifiers.new('u', 'SUBSURF'); m.levels = m.render_levels = 1; apply(o); o.data.shade_smooth()
print('head', i, len(o.data.vertices), co.min(0), co.max(0), round(time.time() - t, 1)); bpy.ops.wm.save_as_mainfile(filepath=HERE + f'/out/head{i}.blend', copy=True)
