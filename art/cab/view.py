"""A look at the bare shapes:   art/b.sh cab/view.py -- out.jpg yaw pitch [fov] [w h] [ex ey ez] [clay|light]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; import json
a = sys.argv[sys.argv.index('--') + 1:]; out, yaw, pitch = a[0], float(a[1]), float(a[2]); fov = float(a[3]) if len(a) > 3 else 68; w, h = (int(a[4]), int(a[5])) if len(a) > 5 else (960, 600); eye = [float(v) for v in a[6:9]] if len(a) > 8 else [0, 0, 0]
bpy.ops.wm.open_mainfile(filepath=WORK + '/cab.blend'); s = bpy.context.scene; L = json.load(open(WORK + '/layout.json')); up = Matrix.Rotation(math.pi / 2, 4, 'X')
COL = dict(paint=(.62, .55, .40), black=(.03, .03, .03), crackle=(.025, .025, .025), rubber=(.05, .05, .05), vinyl=(.20, .10, .06), cloth=(.45, .40, .32), steel=(.6, .6, .6), ply=(.40, .26, .14), grip=(.03, .03, .03), bone=(.7, .6, .42), dials=(.6, .55, .4), paper=(.75, .7, .6), wood=(.25, .12, .05), thread=(.3, .05, .04), pit=(.004, .004, .004), silver=(.3, .35, .4), silver2=(.3, .35, .4), lamp=(1, .4, .1), milk=(.8, .8, .75), window=(.05, .05, .06))
for o in list(bpy.data.objects):
    k = o['surface']
    if k in ('glass', 'glass2'): bpy.data.objects.remove(o); continue
    if 'thing' in o: q = L['move'][o['thing']]; M = Matrix(np.array(q['F']).T.tolist()).to_4x4(); M.translation = q['at']; o.matrix_world = up @ M
    m = bpy.data.materials.get(k) or material(k, color=COL[k], rough=.3 if k == 'steel' else .6, metal=.9 if k in ('steel', 'silver', 'silver2') else 0); o.data.materials.clear(); o.data.materials.append(m)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(fov); c.data.clip_start = .02; s.camera = c
c.matrix_world = up @ Matrix.Translation(eye) @ Matrix.Rotation(math.radians(yaw), 4, 'Y') @ Matrix.Rotation(math.radians(pitch), 4, 'X')
W0 = bpy.data.worlds.new('w'); s.world = W0; W0.use_nodes = True; W0.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); W0.node_tree.nodes['Background'].inputs[1].default_value = 1.1
l = bpy.data.lights.new('l', 'POINT'); l.energy = 6; l.shadow_soft_size = .1; lo = bpy.data.objects.new('l', l); lo.location = up @ Vector((.4, .25, .1)); bpy.context.collection.objects.link(lo)
s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 12; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.resolution_x = w; s.render.resolution_y = h; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 85; s.render.filepath = out; bpy.ops.render.render(write_still=True)
