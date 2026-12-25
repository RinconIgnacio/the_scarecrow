# Shared Blender helpers for the mill's cloth and wood bodies. Run headless: Blender -b --factory-startup -P file.py
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out'
TEX = HERE + '/../../assets-staging/textures'

def reset(engine=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; engine = engine or os.environ.get('ENGINE', 'cpu')
    if engine == 'eevee': s.render.engine = next(i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items if 'EEVEE' in i.identifier)
    else:
        s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.cycles.device = 'CPU'
        if engine == 'metal':
            p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
            for d in p.devices: d.use = True
            s.cycles.device = 'GPU'
    s.view_settings.view_transform = 'AgX'
    return s

def material(name, diff=None, normal=None, color=(1, 1, 1), rough=.95, scale=1.0, strength=1.0, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if diff:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(diff, check_existing=True)
        mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1; mix.inputs[7].default_value = (*color, 1)
        l.new(t.outputs[0], mix.inputs[6]); l.new(mix.outputs[2], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*color, 1)
    if normal:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(normal, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'
        k = n.new('ShaderNodeNormalMap'); k.inputs[0].default_value = strength; l.new(t.outputs[0], k.inputs[1]); l.new(k.outputs[0], b.inputs['Normal'])
    return m

def obj(name, verts, faces, uvs=None, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if uvs:
        lay = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: lay.data[li].uv = uvs[me.loops[li].vertex_index]
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    return o

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o

def tube(name, pts, radii, sides=10, mat=None, uv=2.0, wob=0, seed=0, caps=True, lump=0):
    """Tube through points. radii: one per point. UVs in metres times uv."""
    pts = [Vector(p) for p in pts]; n = len(pts); V = []; U = []; F = []; dist = 0
    t0 = (pts[1] - pts[0]).normalized(); ref = Vector((0, 0, 1)) if abs(t0.z) < .9 else Vector((0, 1, 0)); a = t0.cross(ref).normalized()
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized(); a = (a - t * a.dot(t)).normalized(); b = t.cross(a)
        if i: dist += (p - pts[i - 1]).length
        for s in range(sides + 1):
            g = s % sides * math.tau / sides; r = radii[i]
            if wob: r *= 1 + wob * noise.noise(Vector((math.cos(g) * 1.5 + seed, math.sin(g) * 1.5, dist * 9)))
            if lump: r *= 1 + lump * noise.noise(Vector((math.cos(g) * .8 + seed * 3, math.sin(g) * .8, dist * 30)))
            V.append(p + (a * math.cos(g) + b * math.sin(g)) * r); U.append((s / sides * math.tau * radii[0] * uv, dist * uv))
    w = sides + 1
    for i in range(n - 1):
        for s in range(sides): F.append((i * w + s, i * w + s + 1, (i + 1) * w + s + 1, (i + 1) * w + s))
    if caps:
        for i, rev in ((0, True), (n - 1, False)):
            c = len(V); V.append(pts[i]); U.append((0, 0)); r = range(sides)
            for s in r: F.append((i * w + s + 1, i * w + s, c) if rev else (i * w + s, i * w + s + 1, c))
    return obj(name, V, F, U, mat)

def path(points, n):
    """Catmull-Rom through points, n samples."""
    P = [Vector(p) for p in points]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; seg = len(P) - 3
    for i in range(n):
        u = i / (n - 1) * seg; k = min(int(u), seg - 1); t = u - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.name = o.data.name = name; return o

def shot(file, eye, at, size=(900, 900), lens=50, light=((-1.2, -2.2, 1.2), 60), fill=.02, samples=None, ortho=None):
    s = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.data.lens = lens
    if ortho: cam.data.type = 'ORTHO'; cam.data.ortho_scale = ortho
    cam.location = eye; cam.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
    lo = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); bpy.context.collection.objects.link(lo); lo.data.energy = light[1]; lo.data.size = .5
    lo.location = Vector(at) + Vector(light[0]); lo.rotation_euler = (-Vector(light[0])).to_track_quat('-Z', 'Y').to_euler()
    if not s.world: s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    next(x for x in s.world.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (fill, fill * 1.15, fill * 1.4, 1)
    s.render.resolution_x, s.render.resolution_y = size; s.render.filepath = file; s.render.image_settings.file_format = 'JPEG'
    if samples and s.render.engine == 'CYCLES': s.cycles.samples = samples
    bpy.ops.render.render(write_still=True); bpy.data.objects.remove(cam); bpy.data.objects.remove(lo)
