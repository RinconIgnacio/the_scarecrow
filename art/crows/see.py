"""Look at the fine scarecrow and the sheets.   ../b.sh crows/see.py -- coat hi|low head0 front,back"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grid import *
import json
kind, what, head, views = sys.argv[-4:]; bpy.ops.wm.open_mainfile(filepath=W + f'/{kind}-hi.blend'); on = json.load(open(W + f'/{kind}-on.json')); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 8; s.cycles.use_denoising = True
show = {k for p, v in on.items() if not p.startswith('head') or p == head for k in v} if what == 'hi' else {'low_' + p for p in on if not p.startswith('head') or p == head}
for o in bpy.data.objects: o.hide_render = o.name not in show
V = {'front': ((.7, -4.4, 1.6), (0, 0, 1.3), 60, 4.6), 'back': ((-.7, 4.4, 1.6), (0, 0, 1.3), 60, 4.6), 'face': ((.12, -1.0, 1.72), (0, 0, 2.02), 75, 1.2), 'arm': ((.75, -1.2, 1.6), (.65, 0, 1.75), 60, 1.2), 'belly': ((.2, -1.6, 1.4), (0, 0, 1.3), 50, 2), 'flat': ((0, 8.4, .8), (0, 10, .8), 40, 2)}
F = []
for v in views.split(','): e, a, l, d = V[v]; f = W + f'/see-{v}.jpg'; F.append(f); shot(f, e, a, (640, 640), l, ((-.45 * d, (-.5 if e[1] < 0 or v == 'flat' else .5) * d, .45 * d), 40 * d * d), fill=.25)
