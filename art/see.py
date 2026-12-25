"""Look at him from the saved file.   ./b.sh see.py -- him-mesh front,face"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
f, v = sys.argv[-2:]; bpy.ops.wm.open_mainfile(filepath=f'{OUT}/{f}.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 10; s.cycles.use_denoising = True
for m in bpy.data.materials:
    m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); p = N.new('ShaderNodeBsdfPrincipled'); L.new(p.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
    if m.name.startswith('mouth'): c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; L.new(c.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .25; continue
    def tex(k, data): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{OUT}/{m.name}-{k}.png'); t.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return t
    L.new(tex('color', 0).outputs[0], p.inputs['Base Color']); q = N.new('ShaderNodeSeparateColor'); L.new(tex('orm', 1).outputs[0], q.inputs[0]); L.new(q.outputs[1], p.inputs['Roughness']); nm = N.new('ShaderNodeNormalMap'); L.new(tex('normal', 1).outputs[0], nm.inputs[1]); L.new(nm.outputs[0], p.inputs['Normal'])
V = {'front': ((0, -5.2, 1.3), (0, 0, 1.15), 60, 5), 'back': ((1.6, 5, 1.6), (0, 0, 1.15), 60, 5), 'face': ((.12, -1.0, 1.99), (0, -.06, 2.0), 95, 1), 'side': ((-.85, -.55, 1.97), (0, -.06, 2.0), 85, 1), 'mouth': ((.1, -.5, 1.95), (0, -.12, 1.965), 130, .5), 'hand': ((-.98, -.6, 1.15), (-.56, -.09, 1.06), 75, 1), 'legs': ((.4, -2.2, .7), (0, 0, .5), 60, 2.5)}
for k in v.split(','): e, a, l, d = V[k]; shot(f'{OUT}/see-{k}.jpg', e, a, (640, 760), l, ((-.45 * d, -.5 * d if e[1] < 0 else .5 * d, .45 * d), 34 * d * d), fill=.05)
