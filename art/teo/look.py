"""Quick grey look at him while he is being shaped: art/b.sh teo/look.py -- face|whole [move]"""
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)) + '/..']
from kit import *
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)) + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; m = np.load(D + 'man.npz'); reset(); v = m['v'] + (m[a[1]] if len(a) > 1 else 0); o = obj('b', v, m['F'].tolist(), None, material('s', color=(.32, .17, .10), rough=.5)); o.modifiers.new('s', 'SUBSURF').render_levels = 1
for e in m['eye']:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=float(m['R']) * .99, location=e, segments=32, ring_count=16); bpy.context.object.data.materials.append(material('e', color=(.6, .56, .5), rough=.1)); bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_uv_sphere_add(radius=float(m['R']) * .5, location=(e[0], e[1] - m['R'] * .56, e[2])); bpy.context.object.data.materials.append(material('i', color=(.02, .012, .008), rough=.1))
if a[0] == 'face':
    for n, eye, light in (('a', (.0, -.62, 1.64), ((-.5, -.8, .5), 7)), ('b', (.46, -.45, 1.62), ((-.1, -.9, -.35), 6)), ('c', (.70, -.02, 1.64), ((.4, -.7, -.1), 6))): shot(D + f'look-{n}.jpg', eye, (0, -.03, 1.625), (330, 420), 70, light, fill=.06, samples=10)
else:
    for n, eye in (('a', (0, -3.4, 1.2)), ('b', (3.0, -1.4, 1.2))): shot(D + f'look-{n}.jpg', eye, (0, -.03, .9), (330, 620), 50, ((-1.6, -2.0, 1.2), 90), fill=.1, samples=8)
