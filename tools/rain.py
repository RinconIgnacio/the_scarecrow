"""Bake a small reflection mask on the supplied hunter's UV atlas. Run in background Blender."""
from pathlib import Path

import bpy
import numpy as np

base = Path(__file__).resolve().parents[1]/'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'creeper.glb'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 1
scene.cycles.device = 'CPU'
actor = next(o for o in scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='Hide')
bpy.ops.object.select_all(action='DESELECT')
actor.select_set(True)
bpy.context.view_layer.objects.active = actor
mesh = actor.data
# Pool water on upward-facing shoulders and hat. The wing skin and palms
# stay reflective where the coat weave absorbs most of the rain.
wet = mesh.attributes.new('Wetness','FLOAT','POINT')
normals = np.empty(3*len(mesh.vertices), dtype=np.float32)
mesh.vertices.foreach_get("normal", normals)
values = .13+.57*np.maximum(0,normals[2::3])**2
names = [g.name for g in actor.vertex_groups]
for v in mesh.vertices:
    damp = values[v.index]
    for g in v.groups:
        group = names[g.group]
        if group.startswith(('Fingers','Wing','Head','Jaw','Cheek')):
            damp += .38*g.weight
        if group.startswith(('Foot','Shin')):
            damp += .18*g.weight
    values[v.index] = min(1,damp)
wet.data.foreach_set("value",values)
target = bpy.data.images.new('Wet leather',width=1024,height=1024,alpha=False,is_data=True)
for mat in mesh.materials:
    graph = mat.node_tree
    graph.nodes.clear()
    def node(kind):
        return graph.nodes.new('ShaderNode'+kind)
    def connect(a,out,b,inp):
        graph.links.new(a.outputs[out],b.inputs[inp])
    mask = node('Attribute')
    mask.attribute_name = wet.name
    grain = node('TexNoise')
    grain.inputs['Scale'].default_value = 219
    grain.inputs['Detail'].default_value = 3
    fleck = node('Math')
    fleck.operation = 'GREATER_THAN'
    fleck.inputs[1].default_value = .685
    connect(grain,'Fac',fleck,0)
    water = node('Math')
    water.operation = 'MAXIMUM'
    connect(mask,'Fac',water,0)
    connect(fleck,0,water,1)
    light = node('Emission')
    connect(water,0,light,0)
    connect(light,0,node('OutputMaterial'),0)
    image = node('TexImage')
    image.image = target
    graph.nodes.active = image
bpy.ops.object.bake(type='EMIT',margin=5)
settings = scene.render.image_settings
settings.file_format = 'WEBP'
settings.color_mode = 'RGB'
settings.quality = 86
scene.view_settings.view_transform = 'Raw'
scene.view_settings.look = 'None'
target.save_render(str(base/'coat-rain.webp'),scene=scene)
print('Rain mask',max(target.pixels[::4]),sum(target.pixels[::4])/1024**2)
