# second half of build.py: seats, floor, the wall behind, and everything that moves (each with its own origin)
import json
def cushion(name, half, r, puff, pleats, at, F, n=(22, 5, 14), piping=True, sag=0, seed=1):
    """A stuffed seat: a round-edged box, puffed out on its +y side, sewn down along `pleats` (x of the seams)."""
    hx, hy, hz = half; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.scale(bm, vec=half, verts=bm.verts)
    for a in range(3):
        for i in range(1, n[a]): co = [0, 0, 0]; no = [0, 0, 0]; no[a] = 1; co[a] = -half[a] + 2 * half[a] * i / n[a]; bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=co, plane_no=no, dist=1e-6)
    H = np.array(half); X = np.array([v.co for v in bm.verts]); core = np.clip(X, -H + r, H - r); d = X - core; X2 = core + unit(d) * r
    u, w = X[:, 0] / hx, X[:, 2] / hz; up = np.clip(X2[:, 1] / hy, 0, 1); body = (1 - np.abs(u) ** 6) * (1 - np.abs(w) ** 6); seam = sum(np.exp(-((X[:, 0] - p) / .0055) ** 2) for p in pleats) if pleats else 0; seam = seam * smooth(1, .90, np.abs(w)); fold = np.array([noise.noise((p[0] * 9 + seed, p[2] * 9, p[1] * 9)) + .5 * noise.noise((p[0] * 22 + seed, p[2] * 14, 3)) for p in X])
    X2[:, 1] += up * (puff * body - .0085 * np.minimum(seam, 1) - sag * np.exp(-((X[:, 0] / hx) ** 2 + (w - .1) ** 2) * 2.2) + .0035 * fold * body); X2[:, [0, 2]] += (unit(d)[:, [0, 2]] * .002 * fold[:, None])
    for v, p in zip(bm.verts, X2): v.co = p
    o = solid(name, bm, 'vinyl', 0, at=at, rot=F, sharp=70); o.data.attributes.new('seam', 'FLOAT', 'POINT')
    if piping:
        for s in ((1, -1)): q = dense(rounded(2 * hx - .012, 2 * hz - .012, r + .012, 7), .02); sweep(name + 'pipe', 'vinyl', (np.stack([q[:, 0], np.full(len(q), s * (hy - r * .42)), q[:, 1]], 1)) @ np.asarray(F).T + at, ring(.0048, 6), np.asarray(F)[:, 1], closed=True)
def seat(x, seed):
    cushion('seat', (.255, .070, .255), .040, .024, [-.17, -.085, 0, .085, .17], (x, -.805, -.02), turn('X', 5), sag=.012 if x == 0 else .006, seed=seed)
    B = turn('X', 90 - 13); cushion('back', (.250, .055, .290), .040, .022, [-.17, -.085, 0, .085, .17], (x, -.440, .315), B, sag=.006, seed=seed + 5)
    for s in (-1, 1): rod('leg', 'black', [(x + s * .20, -1.14, .19), (x + s * .20, -.90, .20), (x + s * .20, -.90, -.20), (x + s * .20, -1.14, -.21)], .012, 8); rod('hinge', 'steel', [(x + s * .262, -.86, .235), (x + s * .262, -.60, .30)], [.011, .009], 8)
seat(0, 1); seat(.84, 9)
# floor with its hump, the wall in front of the feet, pedals, gear stick
xs, zs = np.meshgrid(np.linspace(-.54, 1.34, 50), np.linspace(-1.04, .57, 34)); ys = -1.14 + .115 * smooth(.23, .13, np.abs(xs - CX)) * smooth(.45, .1, zs) + .14 * smooth(-.86, -1.05, zs); grid('floor', 'rubber', np.stack([xs, ys, zs], -1), flip=True, uv=lambda i, j: (xs[i, j], zs[i, j]))
xs, t = np.meshgrid(np.linspace(-.54, 1.34, 30), np.linspace(0, 1, 12)); grid('wall', 'rubber', np.stack([xs, -1.02 + .60 * t, -1.03 + .15 * t ** 2 + .02 * np.sin(xs * 9)], -1), flip=True, uv=lambda i, j: (xs[i, j], t[i, j] * .62))
for x, y, w, h in ((-.125, -.955, .058, .066), (.015, -.955, .062, .066), (.145, -.990, .044, .120)):
    B = turn('X', -38); c = np.array([x, y, -.895]); slab('pedal', 'black', rounded(w, h, .008, 3), .010, c, B, bevel=.003); rod('pedalarm', 'steel', [c - B[:, 2] * .008, c + [0, .05, -.055], c + [0, .22, -.05]], .008, 8, n=8)
    for i in range(4 if h < .1 else 7): box('rib', 'black', c + B @ np.array([0, -h * .36 + i * .0155, .0012]), (w * .82, .005, .004), .0014, B)
rod('stick', 'steel', [(.315, -1.03, -.40), (.312, -.90, -.395), (.285, -.76, -.36), (.255, -.615, -.315)], [.0075, .0075, .0065, .006], n=16); lathe('boot', 'black', [(.012, .115), (.016, .10), (.024, .085), (.026, .072), (.038, .058), (.040, .042), (.058, .028), (.066, .004), (.07, 0)], (.315, -1.035, -.40), frame((0, 1, .02), (0, 0, -1)), 20)
lathe('stickknob', 'black', [(0, .044), (.010, .043), (.0175, .037), (.0205, .027), (.0185, .015), (.011, .005), (.008, 0)], (.258, -.628, -.319), frame((-.25, .85, .30), (0, 0, -1)), 22)
# the wall behind the seats: plywood, battens, the little square window with its frame
wc = np.array([CX, -.02, .55]); back = np.stack([(-1, 0, 0), (0, 1, 0), (0, 0, -1)], 1); hole = rounded(.306, .306, .035, 5); slab('ply', 'ply', [(.96, .44), (-.96, .44), (-.96, -1.14), (.96, -1.14)], .012, wc, back, holes=[hole[::-1]], bevel=.001, seg=1)
grid('winrim', 'black', np.stack([np.array([wc + back @ np.array([x, y, h]) for x, y in off(dense(rounded(.300, .300, .033, 7), .02), d)]) for d, h in ((-.004, -.012), (-.004, .003), (.001, .0085), (.010, .010), (.018, .006), (.020, 0))], 1), True, False, sharp=50)
for x in (-.40, .40, -.88, .88): box('batten', 'ply', (CX + x, -.34, .541), (.045, 1.56, .020), .003)
for x in (-.40, .40):
    for y in (-.95, -.6, -.25, .1, .28): lathe('screw', 'steel', [(0, .003), (.004, .0026), (.0062, .0006), (.0066, 0)], (CX + x, y, .5305), back, 12)
box('batten2', 'ply', (CX, -.225, .541), (.76, .04, .018), .003); rod('winbar', 'steel', [wc + [-.152, .0, -.006], wc + [.152, .0, -.006]], .004, 8)
def side():
    slab('sidewall', 'paint', [(-.13, 1.52), (.13, 1.52), (.13, 0), (-.13, 0)], .02, (-.478, -1.14, .45), np.stack([(0, 0, -1), unit((.10, 1, 0)), unit(np.cross((0, 0, -1), unit((.10, 1, 0))))], 1), bevel=.003)
    y = np.linspace(-.345, .385, 16); f = np.clip((y + .272) / .555, -.3, 1.25); front = lerp(-.652, -.478, f) - .030; v = np.clip((y + .297) / .59, -.08, 1.12); q = W(np.full(16, -1.045), v); p = D(front, y, -.012); T = np.linspace(0, 1, 6); P = np.array([[lerp(a, b, t) + np.array([.010, 0, .010]) * math.sin(math.pi * t) for t in T] for a, b in zip(q, p)]); grid('pillar', 'paint', P, flip=True)
    slab('footwall', 'paint', [(.40, .74), (-.02, .74), (-.02, 0), (.40, 0)], .02, (-.500, -1.14, -.60), np.stack([(0, 0, -1), (0, 1, 0), (1, 0, 0)], 1), bevel=.003)
mirrored(made(side))
# what lies about: a folded map, a pencil and a rag on the shelf, one box of matches
def flatpack(name, c, w, h, t, yaw, uv): F = turn('Y', yaw) @ np.stack([(1, 0, 0), (0, 0, -1), (0, 1, 0)], 1); a, b = np.linspace(-.5, .5, 9), np.linspace(-.5, .5, 7); P = np.array([[np.array(c) + F @ np.array([u * w, v * h, t + .006 * abs(math.sin((u + .5) * math.pi * 2)) * (.4 + v) + .003 * noise.noise((u * 3, v * 3, yaw))]) for u in a] for v in b]); grid(name, 'paper', P, uv=lambda i, j: cell(uv, j / 8, i / 6)); decal(box(name + 'b', 'paper', np.array(c) + [0, t / 2 - .001, 0], (w * .985, t, h * .985), .001, turn('Y', yaw)), np.array(c), F, (9, 9), (20, 340, 24, 344))
flatpack('map', (.80, -.3015, -.775), .215, .115, .009, 9, (6, 326, 482, 506)); rod('pencil', 'wood', [(.50, -.2999, -.735), (.665, -.3002, -.752)], .0036, 6)

# ---- things that move: built at their place, then given their own origin
MOVE = {}
def moving(name, make, at, F):
    """Takes the parts `make` builds out of the van and turns them into a thing whose own axes are F at `at`."""
    new = made(make); M = Matrix([list(r) for r in np.asarray(F).T]).to_4x4() @ Matrix.Translation(-Vector(at)); MOVE[name] = dict(at=[float(v) for v in at], F=[[float(v) for v in c] for c in np.asarray(F).T])
    for o in new: PARTS[o['surface']].remove(o); o.data.transform(M); o['thing'] = name
def wheel():
    R, r = .205, .0148; n, k = 96, 14; a = np.linspace(0, math.tau, n, endpoint=False); g = np.linspace(0, math.tau, k, endpoint=False); P = np.zeros((n, k, 3))
    for i, t in enumerate(a):
        grip = .5 + .5 * math.cos(t * 48); rr = r * (1 + .035 * noise.noise((math.cos(t) * 3, math.sin(t) * 3, 0)))
        for j, b in enumerate(g): back = max(0, -math.sin(b - .5)); q = rr * (1 - .10 * grip * back ** 1.5) * (1 + .10 * abs(math.cos(b)) ** 2 * 0); P[i, j] = q_w((R + q * math.cos(b)) * math.cos(t), (R + q * math.cos(b)) * math.sin(t), q * 1.12 * math.sin(b))
    grid('rim', 'grip', P, True, True, sharp=80)
    for s in (-1, 1):
        for d in (-.011, .011): c, sn = s * math.cos(math.radians(14)), -math.sin(math.radians(14)); nn = np.array([-sn, c]) * s; pts = [q_w(c * R * t + nn[0] * d * (1.25 - .5 * t), sn * R * t + nn[1] * d * (1.25 - .5 * t), -.034 + .034 * smooth(.15, .95, t)) for t in np.linspace(.12, .97, 16)]; rod('spoke', 'steel', pts, np.linspace(.0050, .0042, 16), 8, WF[:, 2])
        c, sn = s * math.cos(math.radians(14)), -math.sin(math.radians(14)); pts = np.array([q_w(c * R * t, sn * R * t, -.034 + .034 * smooth(.15, .95, t)) for t in (.84, .90, .96, 1.0)]); rod('ferrule', 'grip', pts, [.0125, .0155, .0165, .0145], 12, WF[:, 2])
    lathe('hub', 'grip', [(.030, -.052), (.040, -.047), (.046, -.036), (.0465, -.026), (.043, -.020), (.034, -.0165), (.0325, -.0185)], WC, WF, 32); lathe('horn', 'steel', [(0, -.0065), (.012, -.0070), (.022, -.0095), (.029, -.0145), (.0315, -.020)], WC, WF, 32); lathe('horncap', 'bone', [(0, -.0050), (.010, -.0053), (.0155, -.0072), (.0165, -.0088)], WC, WF, 28)
    a = np.linspace(math.radians(200), math.radians(340), 40); rod('hornring', 'steel', [q_w(.118 * math.cos(t), .118 * math.sin(t), -.010) for t in a], .0033, 8, WF[:, 2]); [rod('hornarm', 'steel', [q_w(.030 * math.cos(t), .030 * math.sin(t), -.018), q_w(.118 * math.cos(t), .118 * math.sin(t), -.010)], .0030, 6, WF[:, 2]) for t in (a[0], a[-1])]
q_w = lambda x, y, z: WC + WF @ np.array([x, y, z]); moving('wheel', wheel, WC, WF)
HC = np.array([.262, .135, -.512])
def charm():
    y = -np.linspace(0, .122, 20); rod('cord', 'thread', [HC + [.004 * math.sin(-t * 60) * t / .12, t, .0] for t in y], .0011, 6)
    for i, t in enumerate(np.linspace(-.030, -.112, 9)): r = .0049 if i % 4 else .0062; lathe('bead', 'wood', [(0, r), (r * .62, r * .80), (r * .97, r * .25), (r * .97, -r * .25), (r * .62, -r * .80), (0, -r)], HC + [.004 * math.sin(-t * 60) * t / .12, t, 0], frame((0, 1, .01), (0, 0, 1)), 12)
    c = HC + [0, -.158, 0]; box('cross', 'wood', c, (.0095, .068, .0055), .0018); box('crossarm', 'wood', c + [0, .012, 0], (.042, .0090, .0055), .0018); lathe('ringlet', 'steel', [(.0035, .001), (.005, 0), (.0035, -.001)], c + [0, .038, 0], frame((1, 0, 0)), 12); rod('tassel', 'thread', [c + [0, -.034, 0], c + [.001, -.052, .001]], [.0018, .0036], 7)
moving('charm', charm, HC, np.eye(3))
def wiper(P0, P1, P2):  # pivot, where the tip lies when parked, a point it reaches when up
    x = unit(P1 - P0); z = unit(np.cross(x, P2 - P0)); y = np.cross(z, x); F = np.stack([x, y, z], 1); p = lambda a, b, c: P0 + F @ np.array([a, b, c])  # z points into the cab
    def make():
        lathe('nut', 'black', [(0, .003), (.0045, .002), (.006, -.004), (.0065, -.02)], P0 - z * .030 - y * .004, F, 12); rod('arm', 'black', [p(0, 0, -.030), p(.08, .002, -.032), p(.20, .004, -.024), p(.335, .004, -.020)], [.0065, .0055, .0042, .0036], 8, z); rod('spine', 'black', [p(.125, .003, -.0095), p(.335, .004, -.0155), p(.545, .003, -.0095)], [.0026, .0036, .0026], 6, z, n=14)
        sweep('blade', 'black', [p(a, 0, -.004) for a in np.linspace(.12, .55, 24)], [(-.0034, -.004), (-.0010, .0035), (.0010, .0035), (.0034, -.004)], z)
    return make, P0, F
for name, u0 in (('wiperL', -.72), ('wiperR', .04)): moving(name, *(lambda w: (w[0], w[1], w[2]))(wiper(W(u0, -.005), W(u0 + .69, .035), W(u0 - .05, .80))))
# her mirror outside the door
def outside():
    c = np.array([-.80, -.02, -.62]); Z = frame((.62, 0, .78)); o = dense(rounded(.115, .185, .03, 6), .02); grid('sidemirror', 'black', np.stack([np.array([c + Z @ np.array([x, y, h]) for x, y in off(o, d)]) for d, h in ((-.004, .0), (-.002, .003), (.003, .002), (.004, -.006), (-.01, -.022), (-.045, -.028))], 1), True, False); rod('sidearm', 'black', [c + Z @ np.array([.0, -.03, -.02]), (-.72, -.10, -.66), (-.56, -.22, -.68)], .008, 8, n=10)
outside()
o = dense(rounded(.440, .125, .053, 9), .02); bm = bmesh.new(); bm.faces.new([bm.verts.new(m(x, y, .0015)) for x, y in o]); me = bpy.data.meshes.new('glassface'); bm.to_mesh(me); bm.free(); lay = me.uv_layers.new(name='UVMap'); [setattr(l, 'uv', (o[me.loops[i].vertex_index][0] / .440 + .5, o[me.loops[i].vertex_index][1] / .125 + .5)) for i, l in enumerate(lay.data)]; put('mirror', me, 'silver', False)
c = np.array([-.80, -.02, -.62]); Z = frame((.62, 0, .78)); o = rounded(.107, .177, .028, 6); bm = bmesh.new(); bm.faces.new([bm.verts.new(c + Z @ np.array([x, y, .0015])) for x, y in o]); me = bpy.data.meshes.new('sideface'); bm.to_mesh(me); bm.free(); put('sideglass', me, 'silver2', True)
# a black skin outside: no gap shows the road, and light only comes in through the glass
for c, z in (((CX, .43, .02), (2.2, .02, 1.22)), ((CX, -1.2, -.2), (2.4, .02, 1.8)), ((CX, -.4, .60), (2.4, 1.8, .02)), ((CX, -.78, -1.06), (2.4, .88, .02)), ((CX, -.352, -1.0), (2.2, .02, .16)), *((q, z) for x, k in ((-.60, 1), (1.40, -1)) for q, z in (((x, -.78, -.2), (.02, .92, 1.8)), ((x + .06 * k, .1, .46), (.02, .7, .40)), ((x + .14 * k, .37, 0), (.10, .02, 1.2))))): box('shell', 'pit', c, z, 0)
wp = np.array([[wc + back @ np.array([x, y, -.006]) for x in (-.155, .155)] for y in (-.155, .155)]); grid('backpane', 'window', wp, uv=lambda i, j: (j, i))
json.dump(dict(move=MOVE, mirror=dict(at=MC.tolist(), F=MF.T.tolist(), size=[.440, .125]), window=dict(at=wc.tolist(), size=.31), wheel=dict(r=.205), dials=dict(O=O.tolist(), A=A.T.tolist())), open(WORK + '/layout.json', 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=WORK + '/cab.blend'); n = {}
for o in bpy.data.objects: k = o.get('thing', 'still') + ' ' + o['surface']; n[k] = n.get(k, 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
print('PARTS', json.dumps(n, indent=0)); print('TRIANGLES', sum(n.values()))
