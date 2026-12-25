"""The sheet over the sofa and the coats on their hooks, let fall in Blender: art/b.sh farm/drape.py -- sheet|long|work|dress   gives out/<name>.npz: P, N, F of a light mesh (y up, metres), M a picture of the normals before it was made light, U where each point is in it, W how far it can be trusted there"""
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props')
from cloth import *
import time; what = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); D = bpy.data; r = np.random.default_rng(5)
def solid(P, F): return obj('s', [tuple(p) for p in P], [tuple(f) for f in F])
def block(x0, x1, y0, y1, z0, z1, b=.05): # rounded, in Blender's own axes
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, scale=True, rotation=False); m = o.modifiers.new('b', 'BEVEL'); m.width = b; m.segments = 3; apply(o); return o
def out(o, tris, name, grid_=None, px=324): # fewer triangles, and what they lose goes into a picture of normals, as they stand in the house
    y = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1); me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    if grid_ is None: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); rim = [v.index for v in bm.verts if v.is_boundary]; bm.free(); V = np.array([v.co for v in me.vertices]); N = np.array([v.normal for v in me.vertices]); F = np.array([p.vertices[:] for p in me.polygons]); tree = BVHTree.FromPolygons(V.tolist(), F.tolist())
    if grid_ is not None: # the sheet: its picture is the sheet laid flat, with the creases it was folded away in
        nx, ny, w, h = grid_; H_ = 1024; W_ = int(H_ * w / h); G, Q = N.reshape(ny + 1, nx + 1, 3), V.reshape(ny + 1, nx + 1, 3); u, v = np.meshgrid((np.arange(W_) + .5) / W_, (np.arange(H_) + .5) / H_); a, b = np.clip(u * nx, 0, nx - 1e-6), np.clip(v * ny, 0, ny - 1e-6); i, k = a.astype(int), b.astype(int); a, b = (a - i)[..., None], (b - k)[..., None]; ss = lambda t: t * t * (3 - 2 * t); a, b = ss(a) * .5 + a * .5, ss(b) * .5 + b * .5
        at = lambda A: (A[k, i] * (1 - a) + A[k, i + 1] * a) * (1 - b) + (A[k + 1, i] * (1 - a) + A[k + 1, i + 1] * a) * b; unit = lambda A: A / np.maximum(np.linalg.norm(A, axis=-1, keepdims=True), 1e-9); M = unit(at(G)); tu, tv = unit(at(np.gradient(Q, axis=1))), unit(at(np.gradient(Q, axis=0)))
        for n, (t, l, tan) in enumerate([(u, w, tu)] * 3 + [(v, h, tv)] * 5): c = (n + 1) / 4 if n < 3 else (n - 2) / 6; d = (t - c) * l + .004 * np.sin((v if n < 3 else u) * 17 + n); M += tan * ((-1) ** n * .20 * np.where(np.abs(d) < .06, np.sign(d) * np.exp(-np.abs(d) / .012) * np.minimum(1, np.abs(d) / .0025), 0))[..., None]
        M = unit(M); where = lambda p, f, l: sum(np.array([(f_ % (nx + 1)) / nx, (f_ // (nx + 1)) / ny]) * l_ for f_, l_ in zip(f, l))
    else: # a coat: seen from the front
        lo, hi = V.min(0) - .006, V.max(0) + .006; W_ = px; H_ = int(px * (hi[2] - lo[2]) / (hi[0] - lo[0])); M = np.zeros((H_, W_, 3)); M[:] = (0, -1, 0); got = np.zeros((H_, W_), bool)
        for r_ in range(H_):
            for c in range(W_):
                p, n, f, d = tree.ray_cast(Vector((lo[0] + (hi[0] - lo[0]) * (c + .5) / W_, -1, hi[2] - (hi[2] - lo[2]) * (r_ + .5) / H_)), Vector((0, 1, 0)))
                if f is not None: l = bary(p, *V[F[f]]); n = sum(N[k_] * l_ for k_, l_ in zip(F[f], l)); M[r_, c] = n / np.linalg.norm(n) * (-1 if n[1] > .15 else 1); got[r_, c] = True
        for _ in range(14): # a little over the edge
            e = np.zeros_like(M); m = np.zeros((H_, W_)); 
            for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)): g = np.roll(got, (a, b), (0, 1)); e += np.roll(M, (a, b), (0, 1)) * g[..., None]; m += g
            new = ~got & (m > 0); M[new] = e[new] / m[new][:, None]; got |= new
        where = lambda p, f, l: np.array([(p[0] - lo[0]) / (hi[0] - lo[0]), (hi[2] - p[2]) / (hi[2] - lo[2])])
    k = tris / max(1, len(me.polygons)); bpy.context.view_layer.objects.active = o; g = o.vertex_groups.new(name='less'); g.add(list(range(len(me.vertices))), 1, 'REPLACE'); g.add(rim, .45, 'REPLACE')
    if k < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = k; d.vertex_group = 'less'; apply(o)
    me = o.data; me.calc_loop_triangles(); P = np.array([v.co for v in me.vertices]); n_ = np.array([v.normal for v in me.vertices]); f_ = np.array([t.vertices for t in me.loop_triangles]); U = np.zeros((len(P), 2)); S = np.ones(len(P))
    for i, p in enumerate(P):
        q, n, f, d = tree.find_nearest(Vector(p)); U[i] = where(q, F[f], bary(q, *V[F[f]]))
        if grid_ is None: hit = tree.ray_cast(Vector(p) + Vector((0, -.020, 0)), Vector((0, -1, 0)))[2]; S[i] = 0 if hit is not None else np.clip((-n_[i][1] - .18) / .30, 0, 1)
    np.savez(f'{HERE_}/out/{name}.npz', P=y(P), N=y(n_), F=f_, U=U, W=S, M=np.round((y(M) * .5 + .5) * 255).astype(np.uint8)); print(name, len(V), 'to', len(P), len(f_), M.shape, y(P).min(0).round(3), y(P).max(0).round(3), round(time.time() - T0, 1), 's', flush=True)
def bary(p, a, b, c): v0, v1, v2 = b - a, c - a, np.array(p) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01 or 1e-12; v = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k; return np.clip((1 - v - w, v, w), 0, 1)
def look(o, name, eye, at, wide=1.6):
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = 640; s.render.resolution_y = 640; c = D.objects.new('c', D.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c; c.location = eye; c.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); c.data.type = 'ORTHO'; c.data.ortho_scale = wide; [setattr(q, 'hide_render', True) for q in D.objects if q.type == 'MESH' and q != o]; s.display.shading.light = 'STUDIO'; s.display.shading.show_cavity = True; s.render.filepath = f'{HERE_}/out/{name}.png'; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
reset()
if what == 'sheet': # the sofa stands with its back to the west: front +x, 1.90 long (Blender's y), .98 deep. It is not in the house, only what lies over it
    parts = [block(-.42, .44, -.90, .90, 0, .40, .06), block(-.49, -.20, -.93, .93, 0, .83, .11), block(-.44, .40, -.95, -.72, 0, .60, .10), block(-.44, .40, .72, .95, 0, .60, .10), block(-.24, .45, -.71, -.02, .33, .49, .07), block(-.24, .45, .02, .71, .33, .47, .07), block(-3, 3, -3, 3, -.4, 0, .01)]
    nx, ny, w, h = 74, 104, 2.06, 2.90; a = .05; V = []; F = []
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = (i / nx - .5) * w, (j / ny - .5) * h; V.append((x * math.cos(a) - y * math.sin(a) + .03, x * math.sin(a) + y * math.cos(a) - .02, .90 + .004 * r.normal()))
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; o = solid(V, F); o = simulate(o, 58, parts, .22, 14, .35, 2.5); print('fell', round(time.time() - T0, 1), flush=True)
    P = np.array([v.co for v in o.data.vertices]).reshape(ny + 1, nx + 1, 3); up = lambda A, n: (lambda Q: (Q.__setitem__(slice(0, None, 2), A), Q.__setitem__(slice(1, None, 2), (A[1:] + A[:-1]) / 2), Q)[-1])(np.zeros((2 * n + 1, *A.shape[1:]))); P = up(P, ny); nx, ny, P = 2 * nx, 2 * ny, np.swapaxes(up(np.swapaxes(P, 0, 1), nx), 0, 1).reshape(-1, 3); F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; [c.modifiers.clear() for c in parts]; o = simulate(solid(P, F), 16, parts, .22, 12, .04, 2.5); print('creased', round(time.time() - T0, 1), flush=True) # once more in a finer cloth, for the small folds
    P = np.array([v.co for v in o.data.vertices]).reshape(ny + 1, nx + 1, 3)
    for _ in range(3): Q = np.pad(P, ((1, 1), (1, 1), (0, 0)), 'reflect', reflect_type='odd'); P = P * .5 + (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) * .125
    for v, p in zip(o.data.vertices, P.reshape(-1, 3)): v.co = p
    o.data.update(); look(o, 'sheet', (3, -2, 2.2), (0, 0, .3), 2.8); out(o, 2700, 'sheet', (nx, ny, w, h))
else:
    # (how far under the loop, half width, half depth) of the body; shoulder and cuff of a sleeve; where it opens
    BODY, ARM, SLIT, TRIS = {
        'long': ([(.020, .075, .060), (-.02, .085, .068), (-.05, .140, .082), (-.085, .205, .096), (-.13, .238, .108), (-.22, .246, .122), (-.40, .240, .126), (-.62, .246, .134), (-.90, .272, .150), (-1.18, .300, .165)], ((.180, -.145), (.315, -.74)), .012, 950),
        'work': ([(.018, .072, .058), (-.02, .082, .066), (-.05, .135, .080), (-.085, .200, .094), (-.13, .232, .106), (-.22, .240, .120), (-.40, .236, .124), (-.58, .232, .126), (-.70, .226, .124)], ((.176, -.142), (.305, -.70)), .016, 780),
        'dress': ([(.018, .066, .054), (-.02, .075, .060), (-.05, .120, .072), (-.085, .172, .084), (-.13, .198, .096), (-.22, .206, .108), (-.38, .192, .104), (-.52, .200, .112), (-.75, .252, .140), (-.98, .300, .165)], ((.150, -.140), (.255, -.62)), .010, 850)}[what]
    k = 44; a = np.linspace(0, math.tau, k, endpoint=False); se = lambda v, e=.86: np.sign(v) * np.abs(v) ** e
    def tube_(rings): # each ring k points, closed at both ends
        P = np.concatenate(rings); n = len(rings); return solid(P, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)] + [tuple(range(k))[::-1], tuple((n - 1) * k + j for j in range(k))])
    body = tube_([np.stack([w * se(np.cos(a)), -d * se(np.sin(a)), np.full(k, z)], 1) for z, w, d in BODY]); objs = [body] # Blender: -y is the front
    for s in (-1, 1): p, q = np.array([ARM[0][0] * s, .0, ARM[0][1]]), np.array([ARM[1][0] * s, .02, ARM[1][1]]); d = (q - p) / np.linalg.norm(q - p); x = np.cross(d, (0, 1, 0)); x /= np.linalg.norm(x); y = np.cross(d, x); objs.append(tube_([p + (q - p) * t + np.cos(a)[:, None] * x * w + np.sin(a)[:, None] * y * w * .84 for t, w in ((-.03, .078), (.25, .088), (.6, .080), (1, .070))]))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); o = body; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0165; apply(o); bm = bmesh.new(); bm.from_mesh(o.data); kill = []; top, low = BODY[0][0], BODY[-1][0]
    for f in bm.faces:
        c = f.calc_center_median(); cuff = np.array([abs(c.x) - ARM[0][0], c.z - ARM[0][1]]) @ (np.subtract(ARM[1], ARM[0]) / np.linalg.norm(np.subtract(ARM[1], ARM[0]))) > np.linalg.norm(np.subtract(ARM[1], ARM[0])) - .012 and abs(c.x) > ARM[1][0] - .075
        if c.z > top - .012 or c.z < low + .012 or cuff or (c.y < 0 and abs(c.x - .014) < SLIT and c.z < -.0): kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    for _ in range(12): # hems without the steps of the voxels
        q = {v: v.co * .5 + sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) * .25 for v in bm.verts if sum(e.is_boundary for e in v.link_edges) == 2}
        for v, c in q.items(): v.co = c
    bm.to_mesh(o.data); bm.free(); P = np.array([v.co for v in o.data.vertices]); pins = [int(i) for i in np.nonzero((np.abs(P[:, 0]) < .042) & (P[:, 1] > .02) & (P[:, 2] > -.028))[0]]; wall = block(-1.5, 1.5, .150, .5, -2, 1, .01); peg = block(-.012, .012, .0, .3, -.012, .010, .004); print('cloth', len(P), 'pinned', len(pins), flush=True)
    o = simulate(o, 66, [wall, peg], .42, 24, 2.2, 1.6, 0, pins); look(o, what, (.9, -3, .3), (0, 0, low / 2), 1.7); out(o, TRIS, what)
