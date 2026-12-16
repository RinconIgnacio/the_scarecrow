"""blender -b --factory-startup --python tools/face.py -- /private/Cast.blend
Export the cap costume and face from the project's CC0 MakeHuman cast.
"""
from pathlib import Path
import sys
from math import sin, cos, exp, tau

import bpy
import bmesh
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import harvest

source = sys.argv[sys.argv.index('--') + 1]
target = Path(__file__).resolve().parents[1] / 'assets' / 'double-face.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(source) as (_, keep):
    keep.objects = ['head', 'baseball', 'seams', 'jacket', 'gussets', 'armL',
                    'upper', 'uniform', 'officerHat', 'collar', 'legR', 'legL']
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


def worn_canvas(name, dye):
    mesh = bpy.data.objects[name].data
    colors = mesh.color_attributes.new(name='Patina', domain='POINT', type='BYTE_COLOR')
    for v in mesh.vertices:
        x,y,z = v.co
        shade = .94 + .07*sin(43*x+81*z)*cos(65*y-z*18) + .05*sin(172*x+251*z+35*y)
        if name in ('jacket', 'uniform'):
            # The lower edges pick up mud. The collar and flaps shade the cloth below.
            shade -= .42*max(0, 1-(z+.06)/.22)
            if y < -.06:
                shade -= .36*exp(-((z-.424)/.018)**2-((abs(x)-.11)/.057)**2)
                shade -= .4*exp(-((z-.548)/.06)**2-(x/.098)**2)
            shade -= .34*max(0, (abs(x)-.158)/.082)
            shade -= .18*exp(-((z-.655)/.06)**2)
            fold = exp(-((z-.245)/.17)**2)
            v.co.y += fold*(.004*sin(63*z+37*x)+.003*sin(123*z-16*x))
            v.co.z -= .014*max(0, (abs(x)-.145)/.09)
        else:
            shade -= .2*max(0, -v.normal.z)
            shade *= .8+.12*sin(93*x+39*y)*cos(122*z)
            if name=='baseball':
                shade -= .21*exp(-(x/.009)**2)
        colors.data[v.index].color = (*[shade*c for c in dye], 1)
    if name in ('jacket', 'uniform'):
        # Darken the edge binding and soften the bright collar trim.
        uv = mesh.uv_layers.active.data
        trim = {(2,1):.53, (7,1):.21, (3,1):.51, (6,4):.63} if name=='jacket' else {(5,3):.72}
        for poly in mesh.polygons:
            tile = tuple(int(t*8) for t in uv[poly.loop_start].uv)
            if tile in trim:
                for i in poly.vertices:
                    colors.data[i].color = (*[trim[tile]*c for c in dye],1)
    if name == 'jacket':
        # Recess the duck canvas behind the open placket (first tile of row two).
        uv = mesh.uv_layers.active.data
        canvas = {i for p in mesh.polygons if uv[p.loop_start].uv.x < .125 and
                  .125 < uv[p.loop_start].uv.y < .25 for i in p.vertices}
        for i in canvas:
            v = mesh.vertices[i]
            if v.co.y < -.06:
                v.co.y += .017*exp(-(v.co.x/.048)**2)


# The patch and its embroidery are separate islands in Cast.blend.
cap = bpy.data.objects['baseball'].data
bm = bmesh.new()
bm.from_mesh(cap)
badge = [f for f in bm.faces if all(abs(v.co.x)<.031 and v.co.y<-.115
                                    and .205<v.co.z<.246 for v in f.verts)]
assert len({v for f in badge for v in f.verts}) == 33, 'Check the cap patch against the source cast'
bmesh.ops.delete(bm, geom=badge, context='FACES')
for v in bm.verts:
    x,y,z = v.co
    v.co.x *= .924
    v.co.y *= .97
    brim = max(0, (-y-.11)/.095)
    v.co.z -= .009+.016*brim+.012*brim*(x/.09)**2+.008*x
    v.co.z += .003*sin(69*x+24*y)*min(1, max(0, (z-.2)/.07))
bm.normal_update()
bm.to_mesh(cap)
bm.free()
worn_canvas('baseball', (.41,.41,.38))
worn_canvas('officerHat', (.58,.59,.63))
worn_canvas('jacket', (.62,.68,.87))
worn_canvas('uniform', (.57,.62,.7))


for name in ('upper', 'legL', 'legR', 'hand'):
    mesh = bpy.data.objects[name].data
    colors = mesh.color_attributes.active_color
    if name=='upper':
        for v in mesh.vertices:
            x,y,z = v.co
            # Fold the edges of the old sleeve openings under the shoulder.
            armhole = min(1,max(0,(abs(x)-.136)/.065))*min(1,max(0,(z-.39)/.08))
            v.co.z -= armhole*.036
            v.co.y *= 1-.42*armhole
            # Cover the waist as the torso bends forward.
            hem = max(0,1-(z-.08)/.13)
            v.co.z -= .08*hem
            v.co.x *= 1+.09*hem
            v.co.y += .004*sin(113*z+23*x)+.003*sin(76*z-35*x)
    for loop in mesh.loops:
        x,y,z = mesh.vertices[loop.vertex_index].co
        grain = sin(85*x+157*z)*sin(147*y+77*z)
        if name=='upper':
            damp = .55*exp(-((x-.055)/.138)**2-((z-.46)/.19)**2) if y<-.05 else 0
            mud = max(0, .56-4*z+.12*grain)
        elif name=='hand':
            damp = .2*exp(-((z-.058)/.02)**2)
            mud = max(0,.09-6*z+.14*grain)
        else:
            damp = .32*exp(-((z+.45+.027*sin(45*x))/.082)**2)
            mud = max(0, -2.8*(z+.61)+.15*grain)
        color = colors.data[loop.index].color
        for n,k in enumerate((.62,.85,.96)):
            color[n] *= max(.14,1-damp-mud*k+.085*grain)


harvest.chest_panels()
twill = harvest.workwear()


def sleeve(name, length, width, rings):
    # Each ring gives distance along the limb, radius and depth of the fold.
    faces, points, light = [], [], []
    count = 20
    for j, (d, r, crease) in enumerate(rings):
        t = min(1, max(0, d/length))
        shoulder = max(0, (.082-d)/.127) if name=='sleeve' else 0
        for i in range(count):
            a = tau*i/count
            bunch = .4+.32*sin(2*a+21*d)+.28*cos(a-35*d)
            q = r*(1+.035*sin(4*a+19*d)+.019*cos(7*a-9*d)) + crease*bunch
            # Drop the outside of the shoulder. Bias folds across the inner elbow.
            x = width*t-.032*shoulder+q*cos(a)
            y = -.02*t-q*sin(a)*(1+.20*shoulder)
            wave = .009*sin(2*a+17*d)+.008*cos(a-14*d)
            z = -d + min(1,r/.056)*(wave-.023*shoulder*cos(a))
            points.append((x,y,z))
            cuff = .17 if name=='forearm' and d>=.238 else 0
            light.append(.94 + 21*crease*bunch - .36*max(0,-cos(a))**2 - .14*t - cuff)
            if j:
                a0, b0 = j*count+i, j*count+(i+1)%count
                faces.append((a0-count, b0-count, b0, a0))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(twill)
    uv = mesh.uv_layers.new()
    for poly in mesh.polygons:
        poly.use_smooth = True
        j, i = divmod(poly.index, count)
        for index, (u,v) in zip(poly.loop_indices, [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]):
            d = rings[v][0]+(.29 if name=='forearm' else 0)
            uv.data[index].uv = (u/count, (d+.04)/.625)
    colors = mesh.color_attributes.new(name='Patina', domain='POINT', type='BYTE_COLOR')
    for i, shade in enumerate(light):
        colors.data[i].color = (.93*shade,.49*shade,.112*shade,1)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,mesh))


sleeve('sleeve', .29, .03, [
    (-.037,.001,0),(-.029,.041,0),(-.014,.061,0),(.012,.071,.003),
    (.048,.072,-.002),(.084,.068,.003),(.11,.068,-.003),(.13,.068,.004),
    (.154,.066,0),(.169,.065,-.002),(.184,.065,.003),(.195,.065,-.004),
    (.219,.062,.006),(.235,.062,-.004),(.252,.061,.005),(.269,.061,-.005),
    (.284,.061,.005),(.303,.06,-.002),(.321,.046,0),(.338,.022,0),(.342,.002,0)])
sleeve('forearm', .27, .022, [
    (-.047,.002,0),(-.036,.038,0),(-.01,.056,0),(.016,.061,.002),
    (.035,.06,-.005),(.049,.061,.005),(.062,.06,-.003),(.083,.06,.004),
    (.115,.057,-.004),(.136,.055,.005),(.148,.054,-.005),(.171,.052,.004),
    (.19,.052,-.004),(.201,.052,.007),(.218,.051,-.005),(.229,.049,.004),
    (.238,.047,-.005),(.24,.046,.001),(.261,.045,0),(.269,.046,.002),
    (.272,.045,-.001),(.272,.029,0)])
# A cool, washed grey for the work shirts and deputy.
for name in ['sleeve', 'forearm']:
    shirt = bpy.data.objects[name].copy()
    shirt.data = shirt.data.copy()
    shirt.name = 'cotton'+name
    for color in shirt.data.color_attributes.active_color.data:
        shade = color.color[0]
        color.color = (.44*shade,.49*shade,.57*shade,1)
    bpy.context.scene.collection.objects.link(shirt)
harvest.mimic()
harvest.bindings()
harvest.stains()
harvest.neutral_pose()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_vertex_color='ACTIVE',
                          export_animations=False, export_skins=False)
