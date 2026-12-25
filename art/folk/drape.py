"""Lets her clothes fall: art/b.sh folk/drape.py -- skirt|cardigan [picture.jpg]. out/cut.npz -> out/<part>.npy"""
import os, sys, time; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/..']
from kit import *
import numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); O = HERE + '/out/'
a = sys.argv[sys.argv.index('--') + 1:]; what = a[0]; s = reset(); D = np.load(O + 'cut.npz'); t0 = time.time(); rng = np.random.default_rng(3)
def mesh(name, P, F): me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in P], [], [tuple(map(int, f)) for f in F]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.shade_smooth(); return o
def solid(o, thick=.003): o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.cloth_friction = 12; return o
have = lambda k: np.load(O + k + '.npy') if os.path.exists(O + k + '.npy') else D[k + '.p']
solid(mesh('body', D['body.p'], D['body.f'])); P, F = D[what + '.p'], D[what + '.f']; big = P.copy(); END = 45
if what == 'skirt': nz, na = D['skirt.grid']; pin = np.zeros(len(P)); pin[:na] = 1; pin[na:2 * na] = .4; stiff, bend, mass, grav = 18, .6, .25, 1.0; big = big.reshape(nz, na, 3); c = big.mean(1, keepdims=True); big[..., :2] = c[..., :2] + (big[..., :2] - c[..., :2]) * 1.06; big = big.reshape(-1, 3)
else: pin = D['cardigan.pin']; stiff, bend, mass, grav = 12, 2.2, .5, .9; solid(mesh('bodice', D['bodice.p'], D['bodice.f'])); solid(mesh('skirt', have('skirt'), D['skirt.f']), .004); c = P.mean(0); arm = D['cardigan.arm']; big[:, 2] = P[:, 2].max() + (P[:, 2] - P[:, 2].max()) * np.where(arm < .3, 1.045, 1.0); big[:, 0] *= 1.03
o = mesh(what, P + rng.normal(0, .0006, P.shape), F); g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'REPLACE') for i in np.nonzero(pin > .01)[0]]; o.shape_key_add(name='Basis'); k = o.shape_key_add(name='cut'); k.value = 0; k.data.foreach_set('co', big.astype('f4').ravel())
m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = mass; c.tension_stiffness = stiff; c.compression_stiffness = stiff; c.shear_stiffness = stiff / 3; c.bending_stiffness = bend; c.bending_damping = 1; c.air_damping = 2; c.vertex_group_mass = 'pin'; c.rest_shape_key = k; c.effector_weights.gravity = grav; m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = 3; m.collision_settings.use_self_collision = what == 'skirt'; m.collision_settings.self_distance_min = .003; s.frame_end = END; m.point_cache.frame_end = END
for f in range(1, END + 1): s.frame_set(f)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V = np.empty(len(P) * 3, 'f4'); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3); np.save(O + what + '.npy', V); print(what, 'moved', abs(V - P).max().round(3), 'low', V[:, 2].min().round(3), round(time.time() - t0, 1), flush=True)
if len(a) > 1:
    for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)
    mats = {'body': (.5, .32, .22), 'bodice': (.6, .55, .45), 'skirt': (.6, .55, .45), 'cardigan': (.16, .24, .17)}
    for j, (ang, dx) in enumerate(((0, 0), (-.7, .85), (1.6, 1.6), (3.14, 2.35))):
        R = np.array(Matrix.Rotation(ang, 3, 'Z'))
        for n in ('body', 'bodice', 'skirt', 'cardigan'):
            if n == 'cardigan' and what == 'skirt': continue
            o = mesh(n, (D[n + '.p'] if n in ('body', 'bodice') else have(n)) @ R.T + [dx, 0, 0], D[n + '.f']); o.data.materials.append(material(n, color=mats[n], rough=.8))
    shot(a[1], (1.15, -6, .75), (1.15, 0, .74), (1500, 760), 60, ((-.9, -1.6, .9), 220), fill=.25, samples=6, ortho=3.1); print('picture', round(time.time() - t0, 1))
