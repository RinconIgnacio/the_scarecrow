"""Step 7. Put skin and skeleton together and save him.   ./b.sh skin7_rig.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np, json
bpy.ops.wm.open_mainfile(filepath=OUT + '/him-mesh.blend'); o = bpy.data.objects['Him']; me = o.data; D = np.load(OUT + '/him-weights.npz'); W, names = D['W'], D['names'].tolist(); B = json.load(open(OUT + '/him-bones.json'))
# Every bone stands straight up, so a turn about x is always a nod and never a surprise.
rig = bpy.data.objects.new('Rig', bpy.data.armatures.new('Rig')); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for k in names: b = rig.data.edit_bones.new(k); b.head = B[k][0]; b.tail = b.head + Vector((0, 0, .05)); b.roll = 0
for k in names:
    if B[k][2]: rig.data.edit_bones[k].parent = rig.data.edit_bones[B[k][2]]
bpy.ops.object.mode_set(mode='OBJECT'); o.vertex_groups.clear()
for i, k in enumerate(names):
    g = o.vertex_groups.new(name=k); w = np.round(W[:, i] * 200) / 200
    for v in np.unique(w[w > 0]): g.add(np.where(w == v)[0].tolist(), float(v), 'REPLACE')
c = me.color_attributes; print('colours', [(a.name, a.domain, a.data_type) for a in c]); c.active_color_index = c.render_color_index = c.find('Col'); a = c['Col']; col = np.empty(len(a.data) * 4, 'f4'); a.data.foreach_get('color', col); print('darkest', col.reshape(-1, 4).min(0))
o.parent = rig; md = o.modifiers.new('Rig', 'ARMATURE'); md.object = rig
for k in ('part', 'low', 'bag'): me.attributes.remove(me.attributes[k])
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/him.blend')
for q in bpy.context.selected_objects: q.select_set(False)
o.select_set(True); rig.select_set(True); bpy.ops.export_scene.gltf(filepath=OUT + '/him.glb', use_selection=True, export_animations=False, export_yup=True, export_skins=True, export_materials='EXPORT', export_vertex_color='ACTIVE'); print('glb', os.path.getsize(OUT + '/him.glb') // 1024, 'KB')
