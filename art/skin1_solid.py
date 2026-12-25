"""Step 1. The villain's model came as 1,200 loose shards. Make one closed skin of it.   ./b.sh skin1_solid.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh, numpy as np
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../parts/source-art/Originals/creeper.glb')
reset(); bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); o = next(o for o in bpy.data.objects if o.type == 'MESH' and o.parent == arm)
k = arm.pose.bones['Root'].scale[0]; o.modifiers.clear(); o.parent = None
b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.scale(b, vec=(k, k, k), verts=b.verts); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0012)
bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=24); b.to_mesh(o.data); b.free()
m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0022
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='r'); me = o.data
co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); q = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', q); P = co.reshape(-1, 3); q = q.reshape(-1, 4)
d1 = np.linalg.norm(P[q[:, 0]] - P[q[:, 2]], axis=1) <= np.linalg.norm(P[q[:, 1]] - P[q[:, 3]], axis=1)
T = np.where(d1[:, None], q[:, [0, 1, 2, 0, 2, 3]], q[:, [1, 2, 3, 1, 3, 0]]).reshape(-1, 3)
# Only the one big body: crumbs from the shards go.
lab = np.arange(len(P))
while True:
    m1 = lab[T].min(1); new = lab.copy(); np.minimum.at(new, T.ravel(), np.repeat(m1, 3)); new = new[new]
    if (new == lab).all(): break
    lab = new
v, n = np.unique(lab, return_counts=True); T = T[lab[T[:, 0]] == v[n.argmax()]]
# Where the triangles are worth spending: 0 body, 1 face, 2 hat, 3 hands, 4 feet, 5 wings
c = P[T].mean(1); x, y, z = c.T; a = abs(x); R = np.zeros(len(T), 'B')
R[(z > 2.02) & (a < .3)] = 2; R[(a < .125) & (z > 1.88) & (z < 2.105) & (y < .1)] = 1; R[(a > .40) & (z < 1.3)] = 3; R[(z < .17) & (y < .16)] = 4; R[(y > .168) & (a > .16) & (z > 1.2)] = 5
P.astype('<f4').tofile(OUT + '/fine.pos'); T.astype('<u4').tofile(OUT + '/fine.tri'); R.tofile(OUT + '/fine.reg'); print('solid', len(P), len(T), np.bincount(R))
