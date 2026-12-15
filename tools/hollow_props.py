"""Run Blender -b --factory-startup --python tools/hollow_props.py [-- /private/source.blend].
Authored in game space, with Y up. All surfaces generated here, no external assets.
"""
from pathlib import Path
from math import sin, cos, pi, tau, atan, hypot
from random import Random
import sys
import bpy
from mathutils import Vector, Euler
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
rng = Random(1958)
rand = rng.uniform
V = Vector
bpy.ops.wm.read_factory_settings(use_empty=True)


def weather():
    # Dried wood and three different degrees of corrosion in one atlas.
    side = 512
    tex = np.random.default_rng(662)
    y, x = np.indices((side, side)) / side

    def noise(w, h=None, u=x, v=y):
        h = h or w
        a = tex.standard_normal((h, w))
        j, i = v*h, u*w
        di, dj = i % 1, j % 1
        i, j = np.floor(i).astype(int) % w, np.floor(j).astype(int) % h
        def row(n):
            return a[n, i]*(1-di) + a[n, (i+1) % w]*di
        return row(j)*(1-dj) + row((j+1) % h)*dj

    fibres = x + .008*noise(4, 2) + .002*noise(16, 4)
    for a, b in tex.random((17, 2)):
        fibres += .028*np.tanh((x-a)*80)*np.exp(-((x-a)*19)**2 - ((y-b)*9)**2)
    grain = 17*noise(210, 6, fibres) + 13*noise(70, 2, fibres) + 9*noise(380, 170)
    cracks = noise(265, 8, fibres) + .4*noise(165, 21)
    wood = np.array([168, 146, 113]) + (grain - 54*(cracks > 1.25) + 11*noise(7))[..., None]
    grit = 14*noise(500) + 9*noise(130) + 6*noise(60)
    chips = sum(noise(k)*k**-.22 for k in (7, 19, 49, 130, 312, 500))
    rust = [151, 88, 47] + (grit + 25*noise(23) + 14*noise(44, 7))[..., None]
    bright = [219, 200, 161] + grit[..., None]
    iron = [134, 138, 136] + (grit + 14*noise(60, 6) + 14*noise(7))[..., None]
    oxide = np.where((chips > .04)[..., None], rust, iron)
    paint = [199, 58, 33] + (grit + 14*noise(72, 4) + 13*noise(5))[..., None]
    enamel = np.where((chips > .46)[..., None], rust,
                      np.where((chips > .36)[..., None], bright, paint))
    dull = [203, 197, 181] + (grit + 12*noise(9) + 13*noise(21, 11))[..., None]
    rgb = np.vstack([np.hstack([wood, oxide]), np.hstack([enamel, dull])])
    image = bpy.data.images.new('Weathering', side*2, side*2)
    pixels = np.ones((side*2, side*2, 4), dtype='f')
    pixels[:, :, :3] = rgb.clip(0, 255)/255
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    m = bpy.data.materials.new('Rain stains')
    m.use_backface_culling = True
    nodes = m.node_tree.nodes
    texnode = nodes.new("ShaderNodeTexImage")
    texnode.image = image
    texnode.location = (-710, 170)
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = 'Shade'
    color.location = (-620, -200)
    mul = nodes.new("ShaderNodeMixRGB")
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    mul.location = (-265, 140)
    links = m.node_tree.links
    links.new(texnode.outputs[0], mul.inputs[1])
    links.new(color.outputs[0], mul.inputs[2])
    links.new(mul.outputs[0], nodes['Principled BSDF'].inputs[0])
    return m


material = weather()
wood, tin, paint, pale = range(4)
iron, rubber = (pale, .23), (pale, .06)
points, faces, tones, texcoords = [], [], [], []


def panel(surface, pts, shade=1, uv=None):
    mat, tone = surface if isinstance(surface, tuple) else (surface, 1)
    n = len(points)
    faces.append(list(range(n, n+len(pts))))
    u, v = (mat % 2)*.5, (mat//2)*.5
    if uv is None:
        a, b = (pts[1]-pts[0]).length, (pts[-1]-pts[0]).length
        # Align the grain along each piece of timber.
        turn = a > b
        w, h = min(.47, .24*min(a, b)), min(.47, .16*max(a, b))
        x, y = rand(.008, .49-w), rand(.008, .49-h)
        uv = [(x, y), (x+w, y), (x+w, y+h), (x, y+h)]
        if turn:
            uv.reverse()
            uv = uv[1:]+uv[:1]
    for p, (a, b) in zip(pts, uv):
        points.append((p.x, -p.z, p.y))
        # Soil splash near the ground, weather protected rafters.
        k = min(1., tone*shade*(.47 + .53*min(1., max(.0, p.y*1.65))))
        tones.extend([k, k, k, 1])
        texcoords.extend([a+u, b+v])


def piece(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(material)
    mesh.uv_layers.new(name='Atlas').data.foreach_set('uv', texcoords)
    colors = mesh.color_attributes.new(name='Shade', type='BYTE_COLOR', domain='CORNER')
    colors.data.foreach_set('color', tones)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    points.clear()
    faces.clear()
    tones.clear()
    texcoords.clear()
    return obj


def box(m, c, size, r=(0, 0, 0), shade=1):
    rot = Euler(r).to_matrix() if isinstance(r, tuple) else r
    x, y, z = V(size)/2
    pts = [V(c)+rot @ V((a, b, d)) for d in (-z, z) for b in (-y, y) for a in (-x, x)]
    for f in [(0,2,3,1), (4,5,7,6), (0,4,6,2), (1,3,7,5), (0,1,5,4), (2,6,7,3)]:
        panel(m, [pts[i] for i in f], shade)


def beam(m, a, b, w, d):
    a, b = V(a), V(b)
    v = b-a
    box(m, (a+b)/2, (v.length, w, d), v.to_track_quat('X', 'Z').to_matrix())


def tube(m, a, b, r, n=10, end=None):
    a, b = V(a), V(b)
    rot = (b-a).to_track_quat('Z','Y').to_matrix()
    unit = [rot @ V((cos(tau*i/n), sin(tau*i/n), 0)) for i in range(n)]
    lower, upper = [a+r*v for v in unit], [b+(end or r)*v for v in unit]
    for i in range(n):
        panel(m, [lower[i-1], lower[i], upper[i], upper[i-1]])
    uv = [(.25 + .23*cos(tau*i/n), .25 + .23*sin(tau*i/n)) for i in range(n)]
    panel(m, lower[::-1], uv=uv)
    panel(m, upper, uv=uv)


def lathe(m, c, profile, n=20, tilt=0):
    # section is a closed loop (axial distance, radius) about X.
    rot = Euler((0, tilt, 0)).to_matrix()
    rings = [[V(c)+rot @ V((x, r*cos(tau*i/n), r*sin(tau*i/n)))
              for i in range(n)] for x, r in profile]
    for a, b in zip(rings, rings[1:]+rings[:1]):
        for i in range(n):
            panel(m, [a[i-1], a[i], b[i], b[i-1]])


def rim(m, c, r, d, n=20, tilt=0):
    lathe(m, c, [(-d, r-d), (-d, r+d), (d, r+d), (d, r-d)], n, tilt)


def shed():
    for s in (-1, 1):
        for x in (-3.86, -1.62, 1.62, 3.86):
            box((wood, .61), (x, 1.7, s*2.87), (.23, 3.53, .24))
        box(wood, (s*3.86, 1.72, 0), (.22, 3.44, .2))
        for z in (-2.87, 0, 2.87):
            beam((wood, .72), (0, 5.15, z), (s*4.27, 3.28, z), .2, .18)
            beam(wood, (s*3.85, 2.25, z), (s*2.77, 3.32, z), .15, .143)
        box(wood, (s*3.85, 3.31, 0), (.23, .23, 6.45))
        for y in (.24, 1.78, 3.12):
            box((wood, .5), (s*3.84, y, 0), (.13, .18, 5.8))
        for i in range(23):
            z = (i-11)*.26
            h = rand(3.16, 3.48)
            if i in (8, 9, 10, 17):
                h = rand(.65, 1.12)
                box(wood, (s*3.964, 2.98, z), (.07, rand(.72, 1.2), .237), (rand(-.05, .05),0,0))
            box(wood, (s*3.964, h/2-.05, z), (.08, h, rand(.223,.254)),
                (rand(-.012,.012),0,0), rand(.42,.95))
        for i in range(-15, 16):
            x = i*.254
            if abs(i) == 6:
                x = 1.63 if i > 0 else -1.63
            top = 5.15 - abs(x)*.437
            bottom = 3.31 if abs(i) < 6 else rand(-.12, .17)
            tilt = rand(-.018,.018)
            if i*s in (-10, 13, 14):
                bottom = rand(.85, 1.8)
                tilt *= 6
                for j in (-1, 1):
                    length = rand(.07, .46)
                    box(wood, (x+.045*j+tilt*(top-bottom)*.5, bottom-length*.5+.028, 2.957*s),
                        (rand(.022,.073), length,.061), (0,0,tilt))
            if abs(i) == 6:
                tilt = 0
            box(wood, (x, (top+bottom)/2, 2.957*s), (.239, top-bottom, .072),
                (0,0,tilt), rand(.47,.97))
        box((wood,.53), (0,3.26,s*3), (8.36,.22,.22))
        for d in (-1,1):
            for y in (.35, 2.82):
                box(wood, (2.83*d, y, s*2.84), (2.15,.14,.13))
            beam((wood,.68), (3.8*d,.32,s*3.04), (1.66*d,2.91,s*3.04), .126,.082)
            beam((wood,.63), (0,5.19,3.23*s), (4.24*d,3.33,3.23*s), .19,.13)
        # Empty eye of a broken ventilator above the door.
        tube(iron, (0,4.13,3*s), (0,4.13,3.045*s), .55, 18)
        rim(tin, (0,4.13,3.06*s), .54, .045, 18, pi/2)
        for i in range(-3, 4):
            box((wood,.65), (0,4.13+i*.131,3.1*s), (.95-i*i*.038,.062,.077), (.5,0,0))
        # Corrugated roof pitched down to the eaves. Missing sheets let light through.
        angle = atan(.437)
        for i in range(-5,6):
            if i in ((-3, -2) if s > 0 else (2,)):
                continue
            z = i*.597
            length = rand(4.44, 4.72)
            box(tin, (s*length*.458, 5.24-length*.20,z), (length,.048,.60),
                (0,0,-s*angle), rand(.6,1))
            for j in (-.26,-.1,.06,.22):
                box((tin,.82), (s*length*.458,5.28-length*.20,z+j),
                    (length,.06,.05),(0,0,-s*angle))
        for x in (.08,1.53,3.06):
            box((wood,.55), (s*x,5.145-.437*x,0), (.12,.13,6.54))
    box(tin, (0,5.29,0), (.27,.14,6.64))
    box(wood, (0,3.28,0), (7.87,.18,.18))
    for z in (-2.86, 0, 2.86):
        box(wood, (0,4.19,z), (.165,1.73,.16))
    shell = piece("Intake 9 | storm damage")
    # Cast-iron head, pressure vessel and old valve on the west wall.
    box((pale,.38), (-3,.15,0), (1.63,.30,3.6))
    for z, y in [(-.89,2.31), (.74,1.48)]:
        x = -3
        tube(tin, (x,.29,z), (x,y,z), .595, 16)
        tube(tin, (x,y,z), (x,y+.17,z), .595, 16, .37)
        for level in (.42, y-.13):
            tube(iron, (x,level,z), (x,level+.09,z), .626, 16)
        tube(tin, (x,y,z), (x,y+.56,z), .133)
    for z in (-.89,.74):
        tube(tin, (-3,1.05,z), (-2.26,1.05,z), .16)
    tube(tin, (-2.3,1.05,-.89), (-2.3,1.05,1.8), .105)
    tube(tin, (-2.3,1.05,1.71), (-2.3,0,1.71), .11)
    for z in (-.71,.46,1.48):
        tube(iron, (-2.3,1.05,z), (-2.3,1.05,z+.11), .14)
    tube(tin, (-3,2.07,.74), (-3,2.07,2.96), .125)
    tube(tin, (-3,2.84,-.89), (-3,2.84,-2.96), .135)
    tube(iron, (-3,1.05,.06), (-2.09,1.05,.06), .063)
    rim(paint, (-2.12,1.05,.06), .33,.029)
    for i in range(5):
        a = i*tau/5
        tube(paint, (-2.12,1.05,.06), (-2.12,1.05+.323*cos(a),.06+.323*sin(a)), .022,6)
    # Loops of slack cable disappearing into the roof.
    for x in (2.73, 2.92, 3.17):
        for i in range(12):
            def sag(t):
                return (x+.18*sin(t*pi), 3.4-(2.65+2*(x-2.8))*t*(1-t), 5.8*t-2.9)
            tube(iron, sag(i/12), sag((i+1)/12), .023, 5)
    return [shell, piece("Seized pump and cables")]


def tractor():
    # Small steering wheels and heavy drivers, with a continuous shoulder
    # and opposing chevron lugs around the centre of the tread.
    for z, y, offset, w, count in ((-1.08,.86,.979,.208,18), (1.28,.52,.873,.126,13)):
        tube(iron, (-offset,y,z), (offset,y,z), y*.16)
        for side in (-1, 1):
            x = side*offset
            r = y-.036
            center = (x,y,z)
            lathe(rubber, center, [(-w*.83,.48*r),(-w,.74*r),(-w*.84,.94*r),
                                   (-w*.6,r),(w*.6,r),(w*.84,.94*r),(w,.74*r),
                                   (w*.83,.48*r)], 24)
            for i in range(count):
                for d in (-1, 1):
                    a = (i+.07*d)*tau/count
                    rot = Euler((a,0,0)).to_matrix() @ Euler((0,.64*d,0)).to_matrix()
                    box((pale,.081), (x+d*w*.4, y+r*cos(a), z+r*sin(a)),
                        (1.28*w,.088 if y>.6 else .067,.46*w),rot)
            tube((tin,.71), (x-w*.68,y,z), (x+w*.68,y,z), .52*r, 20)
            rim((pale,.66), (x+side*w*.82,y,z), r*.49, .04)
            tube(paint, (x,y,z), (x+side*w,y,z), .29*r, 14)
            tube(iron, (x,y,z), (x+side*(w+.037),y,z), .18*r, 10)
            for i in range(6):
                a = i*tau/6
                cy, cz = y+.236*r*cos(a), z+.236*r*sin(a)
                tube(tin, (x+side*w,cy,cz), (x+side*(w+.028),cy,cz), .031*r, 6)
    wheels = piece("Herringbone tyres and bolted rims")
    box(iron, (0,.70,.07), (.81,.29,3.45))
    box(tin, (0,1.17,.87), (.79,.76,1.71))
    # Rolled hood, slatted front radiator, enamel side skirts and old belt drive.
    box(paint, (0,1.68,.906), (.77,.23,1.84))
    for s in (-1,1):
        box(paint, (s*.427,1.646,.91), (.218,.16,1.837), (0,0,-s*.72))
        box(paint, (s*.49,1.41,.91), (.085,.29,1.83))
        box((pale,.83), (s*.532,1.46,.93), (.018,.05,1.79))
        for j in range(8):
            box(iron, (s*.536,1.35,1.15+.074*j), (.027,.113,.038), (.28,0,0))
        for j in range(4):
            tube(tin, (s*.425,.91,.28+j*.214), (s*.425,1.29,.28+j*.214), .083)
        for j in (0,1):
            tube(iron, (s*.44,.89+.17*j,.21), (s*.44,.89+.17*j,1.64), .038)
        tube(tin, (s*.53,1.01,1.41), (s*.53,1.01,1.63), .089)
        tube(tin, (s*.4,1.41,1.58), (s*.648,1.41,1.58), .036)
        tube(tin, (s*.641,1.41,1.48), (s*.641,1.41,1.72), .137, 12)
        tube(pale, (s*.641,1.41,1.72), (s*.641,1.41,1.74), .105, 12)
        box(paint, (s*.483,1.11,1.725), (.103,.78,.168))
        # Rolled rear wings follow the tyre arc.
        for i in range(-4,5):
            a = i*.19
            box(paint, (s*.88,.86+.96*cos(a),-1.08+.96*sin(a)),
                (.406,.061,.19), (a,0,0))
        box(tin, (s*.673,1.296,-1.057), (.072,1.01,1.02))
        box(iron, (s*.532,.684,-.17), (.471,.07,.683))
        box(tin, (s*.69,.45,-.15), (.26,.044,.45))
        for z in (-.34,.04):
            box(iron, (s*.616,.55,z), (.05,.26,.05))
    box((pale,.027), (0,1.17,1.755), (.888,.797,.108))
    for i in range(-6,7):
        box((pale,.48), (.066*i,1.175,1.821), (.022,.741,.027))
    box(paint, (0,1.222,1.85), (.197,.186,.048), (0,0,.785))
    box(tin, (0,.665,1.876), (1.3,.195,.189))
    box(tin, (0,1.021,-.921), (.437,.454,.489))
    box((pale,.127), (0,1.308,-.886), (.653,.113,.586), (-.065,0,0))
    box((pale,.154), (0,1.475,-1.174), (.661,.389,.12), (-.247,0,0))
    for s in (-1,1):
        tube(tin, (s*.242,1.216,-1.04), (s*.242,1.562,-1.28), .03, 6)
        tube(iron, (s*.317,.706,-.463), (s*.327,1.32,-.312), .023, 6)
        tube(rubber, (s*.327,1.32,-.312), (s*.327,1.427,-.29), .047)
    # Steering column, handwheel and controls.
    tube(iron, (0,1.31,.072), (0,1.75,-.33), .05)
    hub = V((0,1.75,-.33))
    def spoke(a):
        return hub+V((.285*cos(a),.203*sin(a),.203*sin(a)))
    for i in range(14):
        tube(rubber, spoke(i*tau/14), spoke((i+1)*tau/14), .023, 6)
    for i in range(3):
        tube(tin, hub, spoke(i*tau/3), .019, 6)
    # Soot-black stack and mushroom air intake.
    tube(tin, (.262,1.73,1.08), (.262,2.791,1.08), .071)
    tube(iron, (.262,1.942,1.08), (.262,2.572,1.08), .106)
    tube(iron, (.262,2.78,1.08), (.262,2.859,.931), .073)
    tube(tin, (-.24,1.73,.57), (-.24,2.151,.57), .07)
    tube(tin, (-.24,2.119,.57), (-.24,2.234,.57), .153, 12,.071)
    return [wheels, piece("Faded oxblood | engine and driving position")]


def export(name, components):
    bpy.ops.object.select_all(action='DESELECT')
    for o in components:
        o.select_set(True)
        assert not o.data.validate(), o.name
    bpy.ops.export_scene.gltf(filepath=str(ROOT / 'assets' / (name+'.glb')),
                              use_selection=True, export_format='GLB',
                              export_image_format='JPEG', export_image_quality=84,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    print(name, sum(len(o.data.loop_triangles) for o in components), "triangles")


if __name__ == '__main__':
    pump = shed()
    export('pumphouse', pump)
    machine = tractor()
    export('harrow', machine)
    if '--' in sys.argv:
        for part in machine:
            part.location.x = 6.5
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
