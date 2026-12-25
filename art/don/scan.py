"""Takes the points and triangles out of a scan (Draco inside a glb): b.sh don/scan.py -- file.glb out.npz. Millimetres, as it comes."""
import bpy, sys
import numpy as np
f, out = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); V, T, n = [], [], 0
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    me = o.data; me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t); m = np.array(o.matrix_world); V.append(v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]); T.append(t.reshape(-1, 3) + n); n += len(V[-1])
V, T = np.concatenate(V), np.concatenate(T); k, i = np.unique(V.round(4), axis=0, return_inverse=True); T = i.ravel()[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; np.savez_compressed(out, v=k, t=T); print('scan', k.shape, T.shape)
