"""Bake the growth around the chapel's drain. Run with Blender and IvyGen enabled."""
from pathlib import Path
from math import sin, cos, pi
from random import Random

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.ivygen')
scene = bpy.context.scene
rng = Random(171)
# Origin is the drain, X towards the road, Y along the clapboards.
bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.04, 0, 2.5))
wall = bpy.context.object
wall.dimensions = (1, 9, 5.5)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
props = bpy.context.window_manager.ivy_gen_props
props.ivySize = .052
props.gravityWeight = .37
props.branchingProbability = .024
props.maxFloatLength = .25
props.maxAdhesionDistance = .4
props.growLeaves = False
props.maxTime = 0
verts, faces, colors = [], [], []


def point(p, rgb, shade):
    verts.append(p)
    colors.append((*[c*shade for c in rgb], 1))
    return len(verts)-1


def shoot(vine):
    old = None
    bark = (.17, .088, .044)
    for i, p in enumerate(vine):
        radius = .011 - .008*i/len(vine)
        ring = [point(p+Vector((cos(a)*radius, sin(a)*radius, 0)), bark, .77+.25*cos(a))
                for a in (0, 2*pi/3, 4*pi/3)]
        if old:
            for n in range(3):
                faces.append((old[n-1], old[n], ring[n], ring[n-1]))
        old = ring
        if rng.random()>.67:
            continue
        # Paired lobes, a raised midrib and a tapered point catch the raking light.
        s = (-1 if i%2 else 1)*rng.uniform(.7, 1.28)
        w = rng.uniform(.034, .073)
        t = Vector((.29, s, rng.uniform(-1.18, .24))).normalized()*w
        h = Vector((rng.uniform(-.44, .31), -t.z/w, t.y/w))*w
        c = p + t*.88
        green = rng.choice([(.15,.18,.066),(.19,.21,.06),(.27,.15,.061),(.08,.146,.043)])
        light = rng.uniform(.63,1.23)
        mid = point(c+Vector((.016,0,0)), green, light*1.24)
        edge = [point(c+a*t+b*h,green,light*k) for a,b,k in
                [(-.87,0,.51),(-.72,-.62,.62),(-.14,-.48,.8),(.1,-.74,1.08),
                 (1.21,0,.92),(.1,.74,.97),(-.14,.48,.76),(-.72,.62,.57)]]
        for j,v in enumerate(edge):
            faces.append((edge[j-1],v,mid))


for y,seed,length in [(-.73,38,3.52),(1.34,57,2.64),(2.66,11,1.74)]:
    scene.cursor.location = (-.51, y, .03)
    props.randomSeed = seed
    props.maxIvyLength = length
    bpy.context.view_layer.objects.active = wall
    wall.select_set(True)
    assert bpy.ops.curve.ivy_gen(updateIvy=True)=={'FINISHED'}
    for branch in list(scene.objects):
        if branch.type!='CURVE':
            continue
        for spline in branch.data.splines[:9]:
            path = []
            for v in spline.points:
                q = branch.matrix_world @ v.co.xyz
                if q.z<0 or abs(q.y-.32)<.72 and q.z>1.17:
                    break
                q.x = max(-.505,min(-.39,q.x))
                path.append(q)
            if len(path)>2:
                shoot(path[::2])
        bpy.data.objects.remove(branch,do_unlink=True)
bpy.data.objects.remove(wall, do_unlink=True)
mesh = bpy.data.meshes.new('Tendrils')
mesh.from_pydata(verts,[],faces)
mesh.update()
obj = bpy.data.objects.new(mesh.name,mesh)
scene.collection.objects.link(obj)
attr = mesh.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT')
for item,color in zip(attr.data,colors):
    item.color = color
mesh.calc_loop_triangles()
print('Growth',len(mesh.loop_triangles),'triangles', list(obj.dimensions),flush=True)
assert 350<len(mesh.loop_triangles)<8000
bpy.ops.export_scene.gltf(filepath=str(root/'assets/churchyard.glb'),export_format='GLB',export_animations=False,
                          export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_active_vertex_color_when_no_material=True)
