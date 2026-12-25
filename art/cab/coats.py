"""Her raincoat, hung up by its loop and left to fall, and the long coat with the hat that stands beside it later.   art/b.sh cab/coats.py -- rain|long   gives out/rain.npz, out/long.npz (place, normal, shade, faces) and a picture"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; import time
what = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); D = bpy.data
def loft(name, rings, k=40):  # rings: (y, half width, half depth, z)
    a = np.linspace(0, math.tau, k, endpoint=False); P = np.array([[(w * np.sign(math.cos(t)) * abs(math.cos(t)) ** .85, y, z + d * np.sign(math.sin(t)) * abs(math.sin(t)) ** .85) for t in a] for y, w, d, z in rings]); return P
def closed(name, P):
    n, m = P.shape[:2]; F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)] + [list(range(m))[::-1], [(n - 1) * m + j for j in range(m)]]; me = D.meshes.new(name); me.from_pydata(P.reshape(-1, 3).tolist(), [], F); me.update(); o = D.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def merge(objs, voxel):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; bpy.ops.object.modifier_apply(modifier='r'); return o
def finish(o, tris, name):
    """Fewer triangles, shade from rays, out."""
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); n = sum(len(p.vertices) - 2 for p in o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / n); bpy.ops.object.modifier_apply(modifier='d'); o.data.calc_loop_triangles(); V = np.array([v.co for v in o.data.vertices]); N = np.array([v.normal for v in o.data.vertices]); F = np.array([t.vertices for t in o.data.loop_triangles]); from mathutils.bvhtree import BVHTree; tree = BVHTree.FromPolygons(V.tolist(), F.tolist()); g = np.random.default_rng(1); dirs = unit(g.normal(size=(48, 3))); ao = np.zeros((len(V), 2))
    N[np.linalg.norm(N, axis=1) < .5] = (0, 0, -1)
    for i, (v, q) in enumerate(zip(V, N)):  # both sides of the cloth
        for s in (0, 1):
            nn = q * (1 - 2 * s); d = dirs * np.sign(dirs @ nn)[:, None]; w = d @ nn; hit = np.array([tree.ray_cast(Vector(v + nn * .006), Vector(e), .35)[0] is not None for e in d]); ao[i, s] = (w * ~hit).sum() / w.sum()
    np.savez(f'{WORK}/{name}.npz', V=V, N=N, F=F, ao=ao); print(name, len(V), len(F), 'shade', ao.mean(0), round(time.time() - T0, 1), 's'); return V, N, F
def look(o, out):
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = 700; s.render.resolution_y = 700; c = D.objects.new('c', D.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = 2.2 if what == 'long' else 1.4; P = np.array([v.co for v in o.data.vertices]); m = (P.min(0) + P.max(0)) / 2; c.matrix_world = Matrix.Translation(Vector(m) + Vector((0, 0, -4))) @ Matrix.Rotation(math.pi, 4, 'Y'); s.display.shading.light = 'STUDIO'; s.display.shading.show_cavity = True; s.render.filepath = out; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
if what == 'rain':
    reset(); body = closed('b', loft('b', [(.034, .088, .074, .016), (.012, .074, .064, .012), (-.02, .082, .068, .01), (-.045, .125, .082, .005), (-.075, .180, .095, 0), (-.115, .220, .108, 0), (-.20, .232, .122, 0), (-.35, .232, .128, 0), (-.55, .238, .132, 0), (-.80, .262, .145, 0), (-1.12, .298, .165, 0)]))
    ARM = np.array([.165, -.125, 0]), np.array([.325, -.70, -.022])  # shoulder and cuff
    def sleeve(s): a, b = (q * [s, 1, 1] for q in ARM); d = unit(b - a); x = unit(np.cross(d, (0, 0, 1))); y = np.cross(d, x); g = np.linspace(0, math.tau, 24, endpoint=False); return closed('s', np.array([[a + (b - a) * t + (x * math.cos(u) * r + y * math.sin(u) * r * .85) for u in g] for t, r in ((-.02, .078), (.25, .086), (.6, .080), (1, .074))]))
    o = merge([body, sleeve(-1), sleeve(1)], .0155); bm = bmesh.new(); bm.from_mesh(o.data); kill = []
    for f in bm.faces:
        c = f.calc_center_median(); d = ARM[1] - ARM[0]; q = np.array([abs(c.x) - ARM[0][0], c.y - ARM[0][1], c.z]) @ unit(d)
        if c.y > .024 or c.y < -1.10 or q > np.linalg.norm(d) - .012 and abs(c.x) > .255 or (c.z < 0 and abs(c.x - .012) < .010 and c.y > -2): kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for _ in range(12):  # hems without the steps of the voxels
        q = {v: v.co * .5 + sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) * .25 for v in bm.verts if sum(e.is_boundary for e in v.link_edges) == 2}
        for v, c in q.items(): v.co = c
    bm.to_mesh(o.data); bm.free(); vg = o.vertex_groups.new(name='pin'); P = np.array([v.co for v in o.data.vertices]); top = [i for i, p in enumerate(P) if p[1] > -.105 and abs(p[0]) < .185 and o.data.vertices[i].normal.y > .45 or p[1] > -.03 and p[2] > .02 and abs(p[0]) < .06]  # a wooden hanger under the shoulders
    vg.add(top, 1, 'REPLACE'); print('cloth', len(P), 'pinned', len(top))
    s = bpy.context.scene; s.gravity = (0, -9.81, 0); m = o.modifiers.new('c', 'CLOTH'); st = m.settings; st.quality = 5; st.mass = .45; st.tension_stiffness = st.compression_stiffness = 30; st.shear_stiffness = 16; st.bending_stiffness = 3.5; st.air_damping = 2.2; st.vertex_group_mass = 'pin'; cs = m.collision_settings; cs.use_collision = False; cs.use_self_collision = True; cs.self_distance_min = .004; cs.collision_quality = 2; m.point_cache.frame_end = 200
    # the wall it hangs against does not exist: a breath from the front keeps it from closing up
    for f in range(1, 90):
        s.frame_set(f)
        if time.time() - T0 > 40: print('stopped at', f); break
    dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; bpy.ops.object.select_all(action='DESELECT'); q = np.array([v.co for v in me.vertices]); print('fell', q.min(0), q.max(0), round(time.time() - T0, 1)); me.shade_smooth(); finish(o, 3600, 'rain'); look(o, WORK + '/rain.png')
else:
    bpy.ops.wm.open_mainfile(filepath=HERE + '/../crows/out/cut.blend'); [D.objects.remove(o) for o in list(D.objects) if o.name not in ('coat', 'hat')]; turn_ = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])
    for n in ('coat', 'hat'):
        o = D.objects[n]; mats = [m.name for m in o.data.materials]; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if mats[f.material_index] != 'cloth'], context='FACES'); P = np.array([o.matrix_world @ v.co for v in bm.verts]) @ turn_.T  # y up, front towards -z
        if n == 'coat':  # his arms come down to his sides
            for s in (-1, 1): J = np.array([s * .205, 1.60, .0]); d = P - J; w = smooth(-.03, .13, d[:, 0] * s) * smooth(-.34, -.12, d[:, 1] + .22 * smooth(.04, .2, d[:, 0] * s)); a = -s * w * math.radians(84); c, q = np.cos(a), np.sin(a); x = d[:, 0] * c - d[:, 1] * q; y = d[:, 0] * q + d[:, 1] * c; P[:, 0] = J[0] + x; P[:, 1] = J[1] + y
        if n == 'coat':  # no arms in the sleeves: they fall from sloping shoulders, close to the body
            x = np.abs(P[:, 0]); k = smooth(.95, 1.25, P[:, 1]); P[:, 0] = np.sign(P[:, 0]) * np.where(x > .16, .16 + (x - .16) * lerp(.80, .60, k), x); x = np.abs(P[:, 0]); P[:, 1] -= (.36 * np.maximum(x - .07, 0) + .5 * np.maximum(x - .22, 0)) * smooth(1.2, 1.5, P[:, 1]); P[:, 2] *= .86
        if n == 'hat': c = np.array([0, 1.86, 0]); P = (P - [0, .10, 0] - c) @ turn('X', -9).T * [1.10, 1.06, 1.10] + c - [0, .055, .02]  # it hangs on the hook with the coat, brim on the collar and tipped to the front
        for v, p in zip(bm.verts, P): v.co = p
        bm.to_mesh(o.data); bm.free(); o.matrix_world = Matrix()
    bpy.ops.object.select_all(action='DESELECT'); [D.objects[n].select_set(True) for n in ('coat', 'hat')]; lining = closed('in', loft('in', [(1.95, .100, .095, -.01), (1.85, .118, .092, -.01), (1.77, .124, .088, 0), (1.71, .150, .090, 0), (1.63, .215, .100, 0), (1.50, .262, .105, 0), (1.32, .262, .105, 0), (1.10, .215, .100, 0), (.90, .20, .09, 0)], 24)); lining.select_set(True)  # nothing shines through: between hat and collar it is only black
    o = bpy.context.view_layer.objects.active = D.objects['coat']; bpy.ops.object.join(); o.data.shade_smooth(); finish(o, 5200, 'long'); look(o, WORK + '/long.png')
