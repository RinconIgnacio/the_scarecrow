# A quick look at a Soup with its real surfaces, in Blender on the processor: view(soup, file, eye, at)
from cloth import *
def view(s, file, eye, at, size=(900, 700), lens=40, key=((-1.4, 1.6, 1.8), 90), fill=.05, samples=10):
    reset(); G = lambda v: (v[0], -v[2], v[1]); k = s.K; x, y = k % 8, k // 8
    for lay in np.unique(s.K[s.F[:, 0]]):
        F = s.F[s.K[s.F[:, 0]] == lay]; used, inv = np.unique(F, return_inverse=True); inv = inv.reshape(-1, 3); me = bpy.data.meshes.new('m'); me.from_pydata([G(p) for p in s.P[used]], [], inv.tolist()); me.update()
        uv = me.uv_layers.new(name='uv'); li = inv.reshape(-1); uv.data.foreach_set('uv', np.stack([s.U[used][li, 0], 1 - s.U[used][li, 1]], 1).ravel()); ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([s.C[used] ** 2.2, np.ones((len(used), 1))], 1).ravel())
        me.normals_split_custom_set_from_vertices([G(n) for n in s.N[used]]); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = next(q for q in n if q.type == 'BSDF_PRINCIPLED'); im = {}
        for name in ('p-all', 'p-all_n', 'p-all_r'):
            f = f'{OUT}tile-{lay}{name}.png'
            if not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(OUT + name + '.png'):
                big = bpy.data.images.load(OUT + name + '.png', check_existing=True); w, h = big.size; px = np.zeros(w * h * 4, np.float32); big.pixels.foreach_get(px); px = px.reshape(h, w, 4)[::-1]; t = px[lay // 8 * 512:lay // 8 * 512 + 512, lay % 8 * 512:lay % 8 * 512 + 512][::-1]; g = bpy.data.images.new('t', 512, 512); g.pixels.foreach_set(t.ravel()); g.filepath_raw = f; g.file_format = 'PNG'; g.save()
            t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); im[name] = t
            if name != 'p-all': t.image.colorspace_settings.name = 'Non-Color'
        c = n.new('ShaderNodeVertexColor'); c.layer_name = 'c'; mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; l.new(im['p-all'].outputs[0], mx.inputs[6]); l.new(c.outputs[0], mx.inputs[7]); l.new(mx.outputs[2], b.inputs['Base Color']); sp = n.new('ShaderNodeSeparateColor'); l.new(im['p-all_n'].outputs[0], sp.inputs[0]); l.new(sp.outputs[2], b.inputs['Roughness']); s2 = n.new('ShaderNodeSeparateColor'); l.new(im['p-all_r'].outputs[0], s2.inputs[0]); l.new(s2.outputs[0], mx.inputs[0]); l.new(s2.outputs[1], b.inputs['Metallic']); me.materials.append(m)
    shot(file, G(eye), G(at), size, lens, (G(key[0]), key[1]), fill, samples)
