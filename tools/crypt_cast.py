"""blender --background --factory-startup --python tools/crypt_cast.py -- /private/Crypt.blend

Block the five adults in the actual room, metres, Z up. Only the clothed
human meshes and sheets ship. Leave the working scene in the private folder.
"""
from math import sin, cos, exp, pi
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

assets = Path(__file__).resolve().parents[1] / 'assets'
archive = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
assert not archive.is_relative_to(assets.parent)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(assets/'double-face.glb'))
scene = bpy.context.scene
base = {o.name: o.data for o in scene.objects}
for obj in list(scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

# The face is already painted on the cast's UVs. Lower both lids onto
# the lash line, shade the sockets and relax the jaw for these poses.
def rest(mesh, style):
    eyes = {i for f in mesh.polygons if mesh.materials[f.material_index].name == 'Eyes'
            for i in f.vertices}
    for v in mesh.vertices:
        x,y,z = v.co
        if y < -.072:
            d = abs(x)-.0325
            h = z-.129
            near = exp(-(d/.018)**6)
            v.co.z -= near * (.91*h+.002) * exp(-(h/.008)**4)
            if v.index in eyes:
                v.co.z = .127+.13*h
            v.co.z -= (.002+.001*style)*exp(-((z-.038)/.021)**2)
        v.co.x *= 1+(.045 if style%2 else -.05)*exp(-((z-.08)/.09)**2)

def rotate(axis, angle):
    return Matrix.Rotation(angle,4,axis)

def scale(x,y,z):
    return Matrix.Diagonal((x,y,z,1))

move = Matrix.Translation

def part(name, matrix, ratio, dye=(1,1,1)):
    mesh = base[name].copy()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if name in ('head','deputy'):
        rest(mesh,style)
    if name == 'hand':
        # Roll the fingertips in toward the palm.
        for v in mesh.vertices:
            v.co.x += .015*max(0,-v.co.z/.074)**2
    # Restore geometric continuity at UV splits before simplifying.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    if name == 'uniform':
        # Keep the canvas pockets, remove the deputy's badge, tie and pins.
        uv = bm.loops.layers.uv.active
        def trim(face):
            u,v = face.loops[0][uv].uv
            tile = int(u*8)+8*int(v*8)
            return tile in (21,25,26) or (tile==23 and (face.calc_center_median().z>.42 or abs(face.calc_center_median().x)>.117))
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if trim(f)],context='FACES')
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000005)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.transform(matrix)
    if matrix.determinant() < 0:
        mesh.flip_normals()
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new('Silhouette','DECIMATE')
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh = obj.data
    # Collapsing very small seams can leave a duplicate triangle.
    mesh.validate()
    colors = mesh.color_attributes.active_color
    if not colors:
        colors = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for sample in colors.data:
            sample.color = (1,1,1,1)
    for f in mesh.polygons:
        mat = mesh.materials[f.material_index].name
        tone = dye
        if name in ('jacket','uniform'):
            tone = (dye[0]*.92,dye[1]*1.19,dye[2]*(1.68 if name=='uniform' else 2.71))
        if mat in ('Skin','Weathered'):
            tone = skin
        elif mat == 'Hair':
            tone = [(1,.96,.9),(.51,.45,.39),(1.5,1.6,1.75),(.73,.47,.38),(.83,.81,.82)][style]
        elif mat in ('Inside','Eyes'):
            tone = (.021,.014,.015)
        for j in f.loop_indices:
            sample = colors.data[j]
            sample.color = (*(a*b for a,b in zip(sample.color,tone)),1)
    parts.append(obj)


def arm(start, elbow, wrist, drop, side):
    a,b,c = map(Vector,(start,elbow,wrist))
    # The cast cut has a small bias out from the side of the shirt.
    def align(origin, target, length, bias):
        offset = Vector((side*bias,-.02,-length))
        direction = target-origin
        r = offset.rotation_difference(direction).to_matrix().to_4x4()
        return move(origin) @ r @ scale(side,1,direction.length/offset.length)
    part('sleeve',align(a,b,.29,.03),.30,sleeves)
    part('forearm',align(b,c,.27,.022),.34,sleeves)
    fingers = Vector(drop).normalized()
    hand = Vector((0,0,-1)).rotation_difference(fingers).to_matrix().to_4x4()
    part('hand',move(c+fingers*.075) @ hand @ scale(-side,1,1),.61)


# Shelf coordinates are local to the horizontal planks. Front is -Y.
# A hip, a collar and a turned head remain on the same support plane.
def lying(turn, tilt, near, far):
    body = move((0,0,.108)) @ rotate('Z',pi/2) @ rotate('X',-pi/2)
    part('jacket' if style%2 else 'uniform',body,.55,shirt)
    part('seams',body,.23)
    head = move((-.665,0,.086)) @ rotate('Z',pi/2) @ rotate('X',-pi/2)
    head = head @ rotate('Y',tilt) @ rotate('Z',turn)
    part('deputy' if style%2 else 'head',head,.58 if style==0 else .39)
    part('mouth',head,.25)
    for s,(elbow,wrist,fingers) in zip((-1,1),(near,far)):
        arm((-.57,.206*s,.11),elbow,wrist,fingers,s)
        bone = body @ move((s*.096,0,.014)) @ rotate('Y',-s*(.028+.017*style))
        part('legL' if s<0 else 'legR',bone @ rotate('Z',s*(.53 if s<0 else .21)),.24)


def seated():
    # Hips against the wall. The knees are splayed, one shoulder has
    # dropped and the chin has fallen into the hollow of the collar.
    hip = move((0,0,.135))
    spine = hip @ rotate('Y',-.23) @ rotate('X',.12)
    part('jacket',spine,.63,shirt)
    part('seams',spine,.25)
    head = spine @ move((0,-.015,.66)) @ rotate('X',.59) @ rotate('Z',-.43)
    part('deputy',head,.46)
    part('mouth',head,.24)
    for s in (-1,1):
        thigh = hip @ move((s*.098,0,0)) @ rotate('Z',.54+s*.28) @ rotate('X',-1.47)
        part('legL' if s<0 else 'legR',thigh @ rotate('Z',s*.45),.23)
    arm(spine @ Vector((-.21,0,.58)),(-.365,-.14,.334),(-.335,-.195,.066),(.35,-1,-.415),-1)
    arm(spine @ Vector((.21,0,.58)),(.266,-.176,.49),(.291,-.37,.278),(.13,-1,-.55),1)


def bvh(objects):
    points,faces = [],[]
    for obj in objects:
        offset = len(points)
        points.extend(v.co.copy() for v in obj.data.vertices)
        faces.extend([i+offset for i in f.vertices] for f in obj.data.polygons)
    return BVHTree.FromPolygons(points,faces)


# Lay damp linen over the actual anatomy. Relax the height field out
# from every contact point, then wrinkle the edges and darken the folds.
def linen(start, name):
    tree = bvh(parts)
    rows,cols = (28,13) if name=='Linen' else (36,17)
    t,u = np.mgrid[0:1:complex(rows),-1:1:complex(cols)]
    x = start+(1.018-start)*t+.043*np.sin(4*u+style)*(1-t)
    y = .395*u+.013*np.cos(13*x+u)
    heights = np.zeros_like(x)
    for i,j in np.ndindex(x.shape):
        hit = tree.ray_cast((x[i,j],y[i,j],.6),(0,0,-1))[0]
        if hit:
            heights[i,j] = hit.z + .018
    z = heights
    for _ in range(9):
        pad = np.pad(z,1)
        z = np.maximum(heights, (pad[:-2,1:-1]+pad[2:,1:-1]+pad[1:-1,:-2]+pad[1:-1,2:])*.25)
    fold = np.sin(41*x+13*y+3*np.sin(u*3))+.65*np.sin(60*y+2*np.cos(9*x))
    z += .018+.011*fold
    z[:,[0,-1]] *= .17
    z[-1,:] *= .13
    points = np.stack((x,y,z),axis=2).reshape(-1,3)
    faces = [(i,i+cols,i+cols+1,i+1) for i in range((rows-1)*cols) if (i+1)%cols]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(),[],faces)
    mesh.materials.append(base['forearm'].materials[0])
    uv = mesh.uv_layers.new()
    colors = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for f in mesh.polygons:
        f.use_smooth = True
        for j in f.loop_indices:
            i = mesh.loops[j].vertex_index
            uv.data[j].uv = (points[i,0]+.4,points[i,1]+.48)
            light = .83+.1*fold.flat[i]-.31*abs(u.flat[i])**4
            if i<cols or i>cols*(rows-2):
                light *= .63
            colors.data[j].color = (light,light*.93,light*.76,1)
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    return obj


def shade():
    # A short, soft occlusion bake on the vertices stays visible under
    # infrared and costs no extra texture reads on the phone.
    tree = bvh(parts)
    rays = []
    for i in range(28):
        z = (2*i+1)/28-1
        r = (1-z*z)**.5
        rays.append(Vector((cos(i*2.4)*r,sin(i*2.4)*r,z)))
    for obj in parts:
        mesh = obj.data
        factors = []
        for v in mesh.vertices:
            normal = v.normal
            origin = v.co+.003*normal
            blocked = 0
            for ray in rays:
                cosine = ray.dot(normal)
                if cosine <= 0:
                    continue
                hit = tree.ray_cast(origin,ray,.154)[3]
                if hit:
                    blocked += (1-hit/.154)*cosine
            factors.append((1-.64*min(1,blocked/6.8))*(.45+.55*min(1,max(0,v.co.z/.108))))
        colors = mesh.color_attributes.active_color.data
        for j in mesh.loops:
            c = colors[j.index]
            c.color = (*(k*factors[j.vertex_index] for k in c.color[:3]),1)


def join(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    objects[0].name = name
    return objects[0]


# Upper arm, cuff, finger direction. Slack palms rest on the wood or
# fold over the lip. Index 0 is the table by the entry.
poses = [
    (-1.11, .096, ((-.329,-.461,.069),(-.168,-.539,-.121),(.26,-.02,-1)),
                  ((-.29,.286,.06),(-.048,.26,.033),(1,-.21,-.064))),
    (-.55,-.066, ((-.26,-.236,.07),(-.016,-.293,.04),(1,.52,-.08)),
                 ((-.29,.26,.05),(-.05,.223,.073),(1,.15,-.12))),
    (-1.31,.05, ((-.27,-.296,.061),(-.042,-.342,.043),(.82,-.21,-.08)),
                ((-.29,.256,.055),(-.091,.242,.07),(.73,.59,-.16))),
    (-.16,.063, ((-.32,-.411,.063),(-.165,-.466,-.148),(.21,-.08,-1)),
                ((-.297,.305,.055),(-.031,.24,.06),(.96,.23,-.1)))
]
# Game x, y, z, yaw, width, shirt dye, skin tone. The shelf supports
# and the contact patches use the same centres in crypt.js.
marks = [
    ('Table',23,.87,-21.983,0,1,(.54,.71,.76),(1,.985,1.11)),
    ('West',18.412,1.076,-18.6,pi/2,.95,(.91,.52,.32),(.73,.68,.69)),
    ('East',27.588,1.076,-27.8,-pi/2,1,(.68,.78,.58),(.98,1.07,1.15)),
    ('North',20.912,1.076,-29.588,0,.92,(.88,.79,.61),(.79,.79,.9)),
    ('Wall',27.78,0,-20.77,-pi/2,1,(.71,.36,.28),(.95,.89,.94))
]
groups = []
for style,(label,x,y,z,yaw,size,shirt,skin) in enumerate(marks):
    parts = []
    sleeves = (shirt[0]*.94,shirt[1]*1.88,shirt[2]*7.7)
    if style == 4:
        seated()
    else:
        lying(*poses[style])
    # A soft back and the heels flatten onto the board under their weight.
    for obj in parts:
        for v in obj.data.vertices:
            if v.co.z<0 and (style==4 or v.co.y>-(.43 if style==0 else .347)):
                v.co.z *= .03
        obj.data.update()
    if style == 0:
        covered = linen(-.993,'Linen')
        covered.location = (18.412,18.6,.355)
        covered.rotation_euler.z = pi/2
    if style in (1,2,3):
        start = [0,-.175,-.484,.173][style]
        cloth = linen(start,'Sheet')
        # Drop geometry that is completely covered by the sheet.
        for obj in list(parts):
            if not obj.name.startswith(('head','mouth','deputy')):
                bm = bmesh.new()
                bm.from_mesh(obj.data)
                bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(v.co.x>start+.09 and abs(v.co.y)<.372 for v in f.verts)],context='FACES')
                bm.to_mesh(obj.data)
                bm.free()
                if not obj.data.polygons:
                    parts.remove(obj)
                    bpy.data.objects.remove(obj,do_unlink=True)
        parts.append(cloth)
    shade()
    placement = move((x,-z,y)) @ rotate('Z',yaw) @ scale(size,size,size)
    for obj in parts:
        obj.matrix_world = placement
        obj.name = label+'_'+obj.name
    groups.append((label,parts))

bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version = 0
# Leave the artist facing the room when reopening this file.
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.region_3d.view_location = (23,22,1)
        view.region_3d.view_distance = 3.2
        view.region_3d.view_rotation = Vector((.5,1,-.4)).to_track_quat('-Z','Y')
        view.shading.color_type = 'TEXTURE'
        view.overlay.show_overlays = False
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(archive),compress=True)
for label,objects in groups:
    join(objects,label)
for obj in scene.objects:
    assert not obj.data.validate(),obj.name
    print(obj.name,len(obj.data.loop_triangles),'triangles')
bpy.ops.export_scene.gltf(filepath=str(assets/'crypt-cast.glb'),export_format='GLB',
                          export_vertex_color='ACTIVE',export_animations=False,export_skins=False)
