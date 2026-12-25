"""Step 1. His coat and hat, off his back and with the sleeves straight out.   ../b.sh crows/cut.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import *
import numpy as np
from mathutils import Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.open_mainfile(filepath=OUT + '/him.blend'); him, rig = bpy.data.objects['Him'], bpy.data.objects['Rig']; b = rig.pose.bones
def r(k, x=0, y=0, z=0): b[k].rotation_mode = 'QUATERNION'; b[k].rotation_quaternion = Quaternion((0, 1, 0), math.radians(z)) @ Quaternion((0, 0, -1), math.radians(y)) @ Quaternion((1, 0, 0), math.radians(x))
for S, s in (('L', 1), ('R', -1)): r('Clav_' + S, 0, 12 * s); r('Arm_' + S, 0, 44 * s); r('Fore_' + S, 16, 0)
bpy.context.view_layer.update()
for S in 'LR': print(S, [tuple(round(c, 3) for c in p) for p in (b['Arm_' + S].head, b['Arm_' + S].tail, b['Twist_' + S].head, b['Twist_' + S].tail)])
me = bpy.data.meshes.new_from_object(him.evaluated_get(bpy.context.evaluated_depsgraph_get())); names = [g.name for g in him.vertex_groups]
top = np.array([max(v.groups, key=lambda g: g.weight).group if v.groups else 0 for v in him.data.vertices]); nm = np.array(names)[top]
legs = np.array([k.startswith(('Thigh', 'Shin', 'Foot', 'Toe')) for k in nm]); wing = np.array([k.startswith(('Wing', 'Web', 'W1', 'W2', 'W3')) for k in nm]); hat = nm == 'Hat'
n = len(me.polygons); mi = np.empty(n, int); me.polygons.foreach_get('material_index', mi); cloth = [m.name for m in him.data.materials].index('cloth')
P = np.array([p.vertices[0] for p in me.polygons]); print('cloth faces', (mi == cloth).sum(), 'wing', wing[P[mi == cloth]].sum(), 'legs', legs[P[mi == cloth]].sum())
def part(name, keep):
    o = bpy.data.objects.new(name, me.copy()); bpy.context.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep[f.index]], context='FACES'); bm.to_mesh(o.data); bm.free(); return o
any_ = lambda q: np.array([q[list(p.vertices)].any() for p in me.polygons])
W, H, L = any_(wing), any_(hat), any_(legs); C = mi == cloth
head = np.array([k in ('Head', 'Jaw', 'Neck1', 'Neck2', 'Lip_L', 'Lip_R', 'Brow_L', 'Brow_R', 'FlapA_L', 'FlapA_R', 'FlapB_L', 'FlapB_R') for k in nm]); Hd = any_(head)
ho = part('hat', C & (H | (Hd & (me.vertices and True)) ) & ~W); co = part('coat', C & ~W & ~H & ~L & ~Hd); tr = part('legs', C & L & ~W)
for o in (him, rig): bpy.data.objects.remove(o)
for o in (ho, co, tr): # islands
    bm = bmesh.new(); bm.from_mesh(o.data); seen = set(); out = []
    for v in bm.verts:
        if v in seen: continue
        st = [v]; seen.add(v); isl = []
        while st:
            q = st.pop(); isl.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        c = np.array([q.co for q in isl]); out.append((len(isl), c.min(0).round(2).tolist(), c.max(0).round(2).tolist()))
    out.sort(reverse=True); print(o.name, len(o.data.polygons), len(out), out[:8]); bm.free()
bpy.ops.wm.save_as_mainfile(filepath=HERE + '/out/cut.blend', copy=True)
m = material('c', OUT + '/cloth-color.png', OUT + '/cloth-normal.png'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 8; s.cycles.use_denoising = True
for o in (ho, co, tr): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
tr.hide_render = True
shot(HERE + '/out/cut-front.jpg', (.6, -4.6, 1.5), (0, 0, 1.25), (760, 760), 60, ((-2, -2.5, 2), 500), .3); shot(HERE + '/out/cut-back.jpg', (-.6, 4.6, 1.5), (0, 0, 1.25), (760, 760), 60, ((2, 2.5, 2), 500), .3)
