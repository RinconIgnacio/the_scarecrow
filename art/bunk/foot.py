"""Her left foot off MakeHuman's CC0 body, made round, with a picture of its own: art/b.sh bunk/foot.py   Writes out/foot.npz
Axes of somebody who stands, z up, origin at the ankle; paint.py lays her down."""
import sys, os, time; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_, H_ + '/..', H_ + '/../her']
from kit import *
import numpy as np
reset()
def human_lying():
    """Her body on its back: z up, head towards +y. Eyes over (0, -.28)."""
    from human import human
    h = human(); v = h['v']; return h, np.stack([v[:, 0], v[:, 2] - 1.59 - .28 + 0.0, -v[:, 1]], 1)
if True:
    h, v = human_lying(); v0 = h['v']; A = np.array(h['bone']['foot_l'][0]); B = np.array(h['bone']['ball_l'][0]); F = [f for f in h['faces'] if f[0] == 'body' and all(v0[i][0] > 0 and v0[i][2] < A[2] + .235 for i in f[1])]; used = sorted({i for f in F for i in f[1]}); at = {i: k for k, i in enumerate(used)}
    P = v0[used] - A; R = Matrix.Rotation(math.radians(24), 3, 'X'); P2 = np.array([tuple(R @ Vector(p)) for p in P]); k = np.clip((.045 - P[:, 2]) / .06, 0, 1); k = (k * k * (3 - 2 * k))[:, None]; P = P * (1 - k) + P2 * k # the foot of somebody who lies hangs forward
    o = obj('foot', P, [tuple(at[i] for i in f[1]) for f in F]); lay = o.data.uv_layers.new(name='UVMap'); U = h['uv']
    for p, f in zip(o.data.polygons, F):
        for li, t in zip(p.loop_indices, f[2]): lay.data[li].uv = U[t]
    o.data.uv_layers.new(name='own'); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; apply(o); print('foot', len(F), 'faces ->', len(o.data.polygons))
    # A picture of its own: two halves, cut along the inside and the outside of the foot
    bpy.context.view_layer.objects.active = o; o.select_set(True); o.data.uv_layers.active_index = 1; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.data; m.calc_loop_triangles(); V = np.array([tuple(x.co) for x in m.vertices]); N = np.array([tuple(x.normal) for x in m.vertices]); T = np.array([t.loops[:] for t in m.loop_triangles]); L = np.array([l.vertex_index for l in m.loops]); uv0 = np.array([tuple(d.uv) for d in m.uv_layers[0].data]); uv1 = np.array([tuple(d.uv) for d in m.uv_layers[1].data]); ball = np.array(tuple(R @ Vector(B - A))); np.savez_compressed(H_ + '/out/foot.npz', v=V, n=N, t=T, l=L, uv0=uv0, uv1=uv1, ball=ball); print(len(T), 'triangles', V.min(0), V.max(0), 'ball', ball)
