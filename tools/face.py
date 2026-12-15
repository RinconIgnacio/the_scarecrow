"""blender -b --factory-startup --python tools/face.py -- /private/Cast.blend
Export the cap costume and face from the project's CC0 MakeHuman cast.
"""
from pathlib import Path
import sys
from math import sin, cos, tau

import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import harvest

source = sys.argv[sys.argv.index('--') + 1]
target = Path(__file__).resolve().parents[1] / 'assets' / 'double-face.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(source) as (_, keep):
    keep.objects = ['head', 'brows', 'baseball', 'seams', 'jacket', 'gussets', 'armL',
                    'upper', 'uniform', 'officerHat', 'whiskers', 'collar', 'legR', 'legL']
for obj in keep.objects:
    bpy.context.scene.collection.objects.link(obj)
    obj.hide_set(False)
    obj.hide_render = False
    obj.location = (0, 0, 0)
    if obj.name == 'armL':
        # Only the hand is needed, centred at the game's existing palm pivot.
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        bmesh.ops.delete(mesh, geom=[f for f in mesh.faces if f.material_index], context='FACES')
        bmesh.ops.bisect_plane(mesh, geom=list(mesh.verts)+list(mesh.edges)+list(mesh.faces),
                               plane_co=(0,0,-.406), plane_no=(0,0,1), clear_outer=True)
        for v in mesh.verts:
            v.co = (v.co - Vector((-.048, -.042, -.541))) * .82
        mesh.normal_update()
        mesh.to_mesh(obj.data)
        mesh.free()
        obj.data.materials.pop(index=1)
        obj.name = 'hand'


def sleeve(name, length, width, rings):
    # One continuous silhouette per joint. The end rounds over the elbow
    # so that the sleeves overlap even at maximum flexion.
    faces, points = [], []
    count = 16
    for j, (d, r) in enumerate(rings):
        t = min(1, max(0, d/length))
        for i in range(count):
            a = tau*i/count
            q = r*(1+.035*sin(4*a+j))
            points.append((width*t+q*cos(a), -.02*t-q*sin(a), -d+.003*sin(a+j)))
            if j:
                a0, b0 = j*count+i, j*count+(i+1)%count
                faces.append((a0-count, b0-count, b0, a0))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(bpy.data.objects['jacket'].data.materials[0])
    uv = mesh.uv_layers.new()
    for poly in mesh.polygons:
        poly.use_smooth = True
        j, i = divmod(poly.index, count)
        for index, (u,v) in zip(poly.loop_indices, [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]):
            uv.data[index].uv = (.004+.117*u/count, .129+.117*v/(len(rings)-1))
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,mesh))


sleeve('sleeve', .29, .03, [
    (-.058,0),(-.052,.047),(-.033,.077),(.009,.088),(.078,.083),(.13,.076),
    (.17,.073),(.18,.068),(.193,.073),(.234,.065),(.252,.069),(.29,.064),
    (.316,.057),(.34,.036),(.35,0)])
sleeve('forearm', .27, .022, [
    (-.05,0),(-.037,.043),(.005,.062),(.04,.067),(.06,.063),(.076,.068),
    (.16,.06),(.212,.051),(.223,.056),(.237,.049),(.24,.05),(.27,.049),(.27,0)])
# A less saturated cloth swatch for the deputy and both work shirts.
for name in ['sleeve', 'forearm']:
    shirt = bpy.data.objects[name].copy()
    shirt.data = shirt.data.copy()
    shirt.name = 'cotton'+name
    for loop in shirt.data.uv_layers.active.data:
        loop.uv.y += .125
    bpy.context.scene.collection.objects.link(shirt)
harvest.mimic()
harvest.bindings()
harvest.stains()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_vertex_color='ACTIVE',
                          export_animations=False, export_skins=False)
