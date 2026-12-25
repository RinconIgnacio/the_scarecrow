# A sack pulled over a skull and tied at the neck, by cloth simulation. sack(seed, form) returns the draped mesh, origin at the neck tie.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def skull(form='long'):
    """What presses through from inside. Not quite a person: long jaw, brow like a shelf, hollow temples."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
    g = lambda d, c, w: math.exp(-((d - Vector(c)).length / w) ** 2)
    for v in bm.verts:
        d = v.co.normalized(); r = 1.0
        long = {'long': 1.0, 'plain': .55, 'wide': .35}[form]
        r += .16 * long * g(d, (0, -.75, -.72), .42) + .05 * g(d, (0, -.96, .28), .5)      # chin, brow
        for s in (-1, 1):
            r += .10 * g(d, (s * .34, -.90, .30), .20) * long                              # brow ridge
            r -= .20 * g(d, (s * .33, -.94, .06), .17)                                     # sockets
            r += .10 * g(d, (s * .58, -.78, -.16), .22)                                    # cheekbones
            r -= .10 * g(d, (s * .62, -.62, -.50), .26) * long                             # hollow cheeks
            r -= .05 * g(d, (s * .95, -.25, .30), .35)                                     # temples
        r += .13 * g(d, (0, -1, -.08), .13) + .05 * g(d, (0, -1, .10), .12)                # nose
        v.co = Vector((d.x * r * .098, d.y * r * .118, d.z * r * (.158 if form == 'long' else .138))) + Vector((0, -.012, .185))
    me = bpy.data.meshes.new('skull'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('skull', me); bpy.context.collection.objects.link(o); return o

def sack(seed=0, form='long', width=.40, height=.52, res=.0095, frames=46, twist=0, name='sack', suck=False):
    random.seed(seed); nx = int(width / res); nz = int(height / res); V = []; U = []; F = []; idx = {}
    # Two sheets sewn on three sides: a real sack, so the corners stand out as they would.
    for side in (0, 1):
        for j in range(nz + 1):
            for i in range(nx + 1):
                edge = i in (0, nx) or j == nz
                if side and edge: idx[side, i, j] = idx[0, i, j]; continue
                x = (i / nx - .5) * width; z = j / nz * height - .10; e = min(i, nx - i) / nx * 2; f = math.sqrt(max(0, 1 - (1 - e) ** 2)) * min(1, (nz - j) / nz * 5) ** .5
                idx[side, i, j] = len(V); V.append(Vector((x * (.86 + .14 * (1 - f)), (-1 if side == 0 else 1) * f * .150 - .012, z)))
                U.append((x + side * .6 + seed * .37, z + seed * .21))
    for side in (0, 1):
        for j in range(nz):
            for i in range(nx):
                q = (idx[side, i, j], idx[side, i + 1, j], idx[side, i + 1, j + 1], idx[side, i, j + 1]); F.append(q if side == 0 else q[::-1])
    o = obj(name, V, F, U); k = skull(form); k.modifiers.new('c', 'COLLISION'); k.collision.thickness_outer = .004; k.collision.cloth_friction = 14
    # The tie: a ring of cloth drawn in tight.
    pin = o.vertex_groups.new(name='pin'); ring = [i for i, v in enumerate(V) if -.028 < v.z < .004]; pin.add(ring, 1, 'REPLACE')
    o.shape_key_add(name='Basis'); s = o.shape_key_add(name='tie')
    for i in ring:
        v = V[i]; a = math.atan2(v.y + .012, v.x); folds = 1 + .22 * math.sin(a * 17 + seed) + .10 * math.sin(a * 29 + 2 * seed); r = .046 * folds
        a += twist; s.data[i].co = Vector((math.cos(a) * r, math.sin(a) * r - .004, v.z * .5 - .004))
    s.value = 0; s.keyframe_insert('value', frame=1); s.value = 1; s.keyframe_insert('value', frame=24)
    m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = .24; c.tension_stiffness = 26; c.compression_stiffness = 26; c.shear_stiffness = 9; c.bending_stiffness = .35; c.air_damping = 2.2
    c.vertex_group_mass = 'pin'; c.pin_stiffness = 1; c.shrink_min = .03
    if suck: # the breath goes in: air is drawn out of the sack and it closes on the face
        c.use_pressure = True; c.uniform_pressure_force = 0; m.settings.keyframe_insert('uniform_pressure_force', frame=30); c.uniform_pressure_force = -9; m.settings.keyframe_insert('uniform_pressure_force', frame=44)
    q = m.collision_settings; q.collision_quality = 2; q.distance_min = .003; q.use_self_collision = True; q.self_distance_min = .003
    sc = bpy.context.scene; sc.frame_end = frames; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    n = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(n); me.shade_smooth(); bpy.data.objects.remove(k); sc.frame_set(1); return n

if __name__ == '__main__':
    import time; t = time.time(); seed, form = int(sys.argv[-2]), sys.argv[-1]; reset(); b = material('burlap', TEX + '/burlap_hessian.webp', TEX + '/burlap_hessian_n.webp', (.62, .55, .47))
    o = sack(seed, form); o.data.materials.append(b); m = o.modifiers.new('s', 'SUBSURF'); m.render_levels = 2
    for l in o.data.uv_layers[0].data: l.uv = l.uv * 3.2
    print('sim', round(time.time() - t, 1), flush=True); shot(OUT + f'/sack-{form}.jpg', (.35, -1.1, .22), (0, 0, .17), (700, 900), 70, ((-1.1, -.7, .7), 12), samples=24); print('all', round(time.time() - t, 1), flush=True)
