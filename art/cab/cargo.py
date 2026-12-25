"""What the wide mirror shows: the cargo room behind the seats, with its light baked, and the two coats.   art/b.sh cab/cargo.py -- build | bake | dump"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; import time
what = sys.argv[sys.argv.index('--') + 1]; CX = .40; Z0, Z1, FLOOR, TOP = .57, 3.30, -1.15, .47; END = {-1: 2.16, 1: 1.66}; g = random.Random(21); T0 = time.time(); BULB = (.42, .285, 1.72)
def parcel(c, s, yaw, label=False, string=True):
    """A box in brown paper: c is the middle of its underside."""
    R = turn('Y', yaw); w, h, d = s; at = lambda x, y, z: np.array(c) + R @ np.array([x, y, z]); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True); k = g.random() * 50
    for v in bm.verts: q = Vector(v.co); v.co += Vector(noise.noise_vector(q * 6 + Vector((k, 0, 0)))) * .006 * (1.2 - abs(2 * q.y / h) ** 8)
    solid('parcel', bm, 'parcel', .006, 2, at=at(0, h / 2, 0), rot=R, sharp=40)
    if string:
        for a, b in ((w, d), (d, w)):
            RR = R if a == w else R @ turn('Y', 90); q = np.array([(x * .5 * (a + .006), y, 0) for x, y in ((-1, 0), (-1, h), (1, h), (1, 0), (-1, 0))]); [rod('string', 'thread', [np.array(c) + RR @ (q[i] + [0, .002 if i in (1, 2) else 0, .012 * (a == w)]), np.array(c) + RR @ (q[i + 1] + [0, .002 if i + 1 in (1, 2) else 0, .012 * (a == w)])], .0028, 5) for i in range(3)]
    if label: l = min(w * .45, .13); decal(slab('label', 'paper', rounded(l, l * .62, .002, 2), .001, at(.02, h * .52, -d / 2 - .0045), R @ turn('Y', 180) @ turn('Z', g.uniform(-6, 6)), bevel=0), at(.02, h * .52, -d / 2), R @ turn('Y', 180), (l * 1.05, l * .66), g.choice([(644, 104, 736, 170), (739, 104, 831, 170), (834, 104, 926, 170)]))
if what == 'build':
    reset(); box('floor', 'ply', (CX, FLOOR - .01, 1.93), (1.84, .02, 2.76), .001)
    for s in (-1, 1):  # sides: sheets of plywood, a seam and a batten between them
        x = CX + s * .92
        for a, b in ((Z0, 1.45), (1.455, 2.36), (2.365, Z1)): slab('wall', 'ply', [((b - a) / 2, .81), (-(b - a) / 2, .81), (-(b - a) / 2, -.81), ((b - a) / 2, -.81)], .012, (x, (FLOOR + TOP) / 2, (a + b) / 2), np.stack([(0, 0, s), (0, 1, 0), (-s, 0, 0)], 1), bevel=.002)
        for z in (1.4525, 2.3625, .60, 3.27): box('rib', 'paint', (x - s * .016, (FLOOR + TOP) / 2, z), (.03, TOP - FLOOR, .045), .004)
        for y in (-.44, .055): m, d = (END[s] + .755) / 2, END[s] - .755; box('shelf', 'wood', (x - s * .185, y, m), (.35, .022, d), .003); box('lip', 'steel', (x - s * .362, y + .008, m), (.006, .045, d), .001)  # they end before the doors: there the coats hang
        for z in (.80, END[s] - .04): rod('upright', 'steel', [(x - s * .355, FLOOR, z), (x - s * .355, TOP, z)], .011, 8)
    n = 26; xs, zs = np.meshgrid(np.linspace(-.54, 1.34, n), np.linspace(Z0, Z1, 14)); grid('roof', 'paint', np.stack([xs, TOP + .05 - .11 * np.abs((xs - CX) / .94) ** 4, zs], -1), uv=lambda i, j: (xs[i, j], zs[i, j]))
    for z in (1.02, 1.93, 2.84): x = np.linspace(-.53, 1.33, 22); sweep('hoop', 'paint', np.stack([x, TOP + .04 - .11 * np.abs((x - CX) / .94) ** 4, np.full(22, z)], 1), [(-.018, 0), (-.014, .018), (.014, .018), (.018, 0)], (0, -1, 0))
    # the two back doors, each with its small window
    for s in (-1, 1):
        c = np.array([CX + s * .462, -.34, Z1]); F = np.stack([(-1, 0, 0), (0, 1, 0), (0, 0, -1)], 1); hole = [(x, y + .47) for x, y in rounded(.40, .30, .045)]; slab('door', 'paint', [(.455, .81), (-.455, .81), (-.455, -.81), (.455, -.81)], .03, c, F, holes=[hole[::-1]], bevel=.006); q = np.array([(x, y + .47) for x, y in rounded(.405, .305, .047)]); sweep('gum', 'black', np.array([c + F @ np.array([x, y, .004]) for x, y in q]), ring(.011, 6), (0, 0, -1), closed=True)
        grid('pane', 'pane', np.array([[c + F @ np.array([x, y, -.012]) for x in np.linspace(-.21, .21, 6)] for y in (.31, .63)]), uv=lambda i, j, s=s: (.5 + s * .25 + j * .05, i), flip=False); box('stile', 'paint', c + F @ np.array([0, -.12, .012]), (.62, .05, .02), .005); box('stile', 'paint', c + F @ np.array([0, -.62, .012]), (.62, .05, .02), .005)
    rod('bolt', 'steel', [(CX + .03, TOP, Z1 - .03), (CX + .03, FLOOR, Z1 - .03)], .009, 8); box('latch', 'steel', (CX + .03, -.30, Z1 - .04), (.05, .10, .03), .004); rod('lever', 'steel', [(CX + .03, -.30, Z1 - .06), (CX + .18, -.31, Z1 - .07)], [.010, .008], 8)
    # two rails across with a hook each, a caged bulb
    for x, z in ((.84, 2.02), (.08, 2.46)): rod('rail', 'steel', [(-.53, .405, z), (1.33, .405, z)], .012, 10); rod('hook', 'steel', [(x, .418, z), (x, .43, z - .008), (x, .415, z - .025), (x, .37, z - .025), (x, .345, z - .015), (x, .335, z), (x, .345, z + .016), (x, .362, z + .02)], .0042, 7, n=22)
    b = np.array(BULB); lathe('socket', 'black', [(.0, .115), (.03, .11), (.034, .09), (.024, .07), (.02, .045), (.017, .04)], b, frame((0, 1, 0), (0, 0, 1)), 16); lathe('bulb', 'bulb', [(0, -.040), (.018, -.036), (.028, -.022), (.030, -.004), (.022, .020), (.014, .038)], b, frame((0, 1, 0), (0, 0, 1)), 18)
    for i in range(6): a = i * math.tau / 6; rod('cage', 'steel', [b + [.028 * math.cos(a), .06, .028 * math.sin(a)], b + [.047 * math.cos(a), .02, .047 * math.sin(a)], b + [.047 * math.cos(a), -.03, .047 * math.sin(a)], b + [.018 * math.cos(a), -.062, .018 * math.sin(a)]], .0018, 5, n=9)
    rod('flex', 'black', [b + [0, .10, 0], b + [-.02, .19, .02], b + [-.04, .20, -.32], b + [.03, .205, -1.12]], .0045, 6, n=20)
    # the load
    def row(x0, y, zs, big, s):
        z = zs[0]
        while z < zs[1]:
            w, h, d = g.uniform(.17, .34), g.uniform(*big), g.uniform(.16, .30)
            if g.random() < .84 and z + w < zs[1] + .05: parcel((x0 + s * g.uniform(-.02, .035), y, z + w / 2), (d, h, w), g.uniform(-9, 9), g.random() < .8, g.random() < .7); (g.random() < .28 and h < .2) and parcel((x0, y + h, z + w / 2), (d * .7, g.uniform(.05, .10), w * .7), g.uniform(-30, 30), True)
            z += w + g.uniform(.012, .09)
    for s in (-1, 1): x = CX + s * .735; row(x, -.429, (.84, END[s] - .12), (.12, .36), s); row(x, .066, (.84, END[s] - .12), (.09, .27), s)
    parcel((-.27, FLOOR, 2.96), (.42, .74, .4), 8, True); parcel((1.08, FLOOR, 2.92), (.40, .86, .44), -9, True)
    # one body, flat layout
    V, F, S, U, N = [], [], [], [], []; base = 0; up = Matrix.Rotation(-math.pi / 2, 4, 'X')
    for o in list(bpy.data.objects):
        me = o.data; M = np.array(up @ o.matrix_basis); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3) @ M[:3, :3].T; uv = np.empty(len(me.loops) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); eye = np.array([CX, 0, Z0 + .02])
        for p in me.polygons:
            l = list(p.loop_indices); Q = P[[me.loops[i].vertex_index for i in l]]; n = M[:3, :3] @ np.array(p.normal)
            if o['surface'] not in ('pane', 'bulb') and max((eye - q) @ n for q in Q) < .02: continue  # its back to us
            if Q[:, 1].max() < -.95: continue
            F.append([base + me.loops[i].vertex_index for i in l]); U.append(uv[l]); N.append(cn[l]); S.append(o['surface'])
        V.append(P); base += len(P); bpy.data.objects.remove(o)
    V = np.concatenate(V); used, inv = np.unique(np.concatenate(F), return_inverse=True); k = 0; F2 = []
    for f in F: F2.append(inv[k:k + len(f)].tolist()); k += len(f)
    me = bpy.data.meshes.new('room'); me.from_pydata(V[used].tolist(), [], F2); kinds = sorted(set(S)); [me.materials.append(bpy.data.materials.new(q)) for q in kinds]; me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.concatenate(U).ravel()); me.polygons.foreach_set('material_index', [kinds.index(s) for s in S]); me.shade_smooth(); me.normals_split_custom_set(np.concatenate(N).tolist()); o = bpy.data.objects.new('room', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); lay = me.uv_layers.new(name='Light'); me.uv_layers.active = lay
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0022, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.wm.save_as_mainfile(filepath=WORK + '/room.blend'); print('ROOM', len(me.polygons), 'faces', sum(len(p.vertices) - 2 for p in me.polygons), 'triangles', round(time.time() - T0, 1))
if what == 'bake':
    bpy.ops.wm.open_mainfile(filepath=WORK + '/room.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 16; s.cycles.max_bounces = 3; s.cycles.sample_clamp_indirect = 3; s.cycles.use_adaptive_sampling = False; o = bpy.data.objects['room']; n_ = 1024; im = bpy.data.images.new('flat', n_, n_, float_buffer=True, is_data=True); GREY = dict(ply=.26, paint=.42, parcel=.30, paper=.55, wood=.16, steel=.3, black=.03, thread=.2, pane=.05, bulb=.5); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND').inputs[1].default_value = 0
    def mats(light):
        for m in bpy.data.materials:
            m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; k = m.name.split('.')[0]
            if light == 'place': e = nt.nodes.new('ShaderNodeEmission'); q = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(q.outputs['Position'], e.inputs[0]); nt.links.new(e.outputs[0], out.inputs[0]); continue
            if k == light: e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = dict(bulb=60, pane=2.2)[k]; nt.links.new(e.outputs[0], out.inputs[0]); continue
            d = nt.nodes.new('ShaderNodeBsdfDiffuse'); v = GREY.get(k, .3); d.inputs[0].default_value = (v, v, v, 1); nt.links.new(d.outputs[0], out.inputs[0])
    bpy.context.view_layer.objects.active = o; o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['Light']; s.render.bake.margin = 0
    def run(kind, **k): bpy.ops.object.bake(type=kind, **k); p = np.empty(n_ * n_ * 4, np.float32); im.pixels.foreach_get(p); return p.reshape(n_, n_, 4)[:, :, :3].copy()
    mats('place'); s.cycles.samples = 1; p = run('EMIT'); q = run('NORMAL', normal_space='OBJECT'); np.save(WORK + '/c-place.npy', np.concatenate([p, q * 2 - 1], 2)); s.cycles.samples = 16
    for k in ('bulb', 'pane'): mats(k); p = run('DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}).mean(2); np.save(f'{WORK}/c-{k}.npy', p); print(k, 'mean', p.mean(), np.percentile(p[p > 1e-6], [50, 90, 99, 99.9]), round(time.time() - T0, 1))
if what == 'dump':
    bpy.ops.wm.open_mainfile(filepath=WORK + '/room.blend'); o = bpy.data.objects['room']; P, N, U, L, K = corners(o.data); names = [m.name.split('.')[0] for m in o.data.materials]; put_out('room', P, N, U, L, np.array([IDS.index(n) for n in names])[K])
    for n, kind in (('rain', 'oilskin'), ('long', 'felt')):  # shade of both sides goes where the light uv is
        d = np.load(f'{WORK}/{n}.npz'); t = d['F'].ravel(); P = d['V'].copy()
        if n == 'long': P = (P - [0, 2.17, 0]) * .93
        put_out(n, P[t], d['N'][t], np.zeros((len(t), 2)), d['ao'][t], np.full(len(t), IDS.index(kind)))
    write('cargo')
