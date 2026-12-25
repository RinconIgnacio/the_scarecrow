"""Bend him and look.   ./b.sh pose.py -- arms|walk|claw|roar|fold|back"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import Quaternion
v = sys.argv[-1]; bpy.ops.wm.open_mainfile(filepath=OUT + '/him.blend'); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 8; s.cycles.use_denoising = True; rig = bpy.data.objects['Rig']; b = rig.pose.bones
def r(k, x=0, y=0, z=0): # degrees about his own right, forward and up (Blender bone axes: X right, Z back, Y up)
    b[k].rotation_mode = 'QUATERNION'; b[k].rotation_quaternion = Quaternion((0, 1, 0), math.radians(z)) @ Quaternion((0, 0, -1), math.radians(y)) @ Quaternion((1, 0, 0), math.radians(x))
P = {'arms': [('Clav_L', 0, 12), ('Clav_R', 0, -12), ('Arm_L', 0, 47), ('Arm_R', 0, -47)], 'walk': [('Thigh_L', -38), ('Shin_L', 46), ('Foot_L', -10), ('Thigh_R', 24), ('Shin_R', 18), ('Foot_R', -30), ('Arm_L', 28), ('Arm_R', -34), ('Fore_R', -30), ('Spine2', 14), ('Neck2', -10)],
     'claw': [('Arm_R', -75, 0, 10), ('Fore_R', -20), ('Hand_R', -10)], 'roar': [('Jaw', 34), ('Brow_L', -6), ('Head', -8)], 'fold': [('WingA_L', 0, -62), ('WingA_R', 0, 62), ('WingB_L', 0, 95), ('WingB_R', 0, -95)], 'back': []}
for q in P[v]: r(*q)
if v == 'roar':
    for S in 'LR': b['Lip_' + S].location = (0, .006, 0)
for m in bpy.data.materials:
    p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED') if m.use_nodes else None
V = {'arms': ((.3, -5.4, 1.5), (0, 0, 1.2), 60, 5), 'walk': ((-4.4, -3, 1.4), (0, 0, 1.1), 60, 5), 'claw': ((1.7, -2.4, 1.9), (.3, -.4, 1.7), 60, 2.5), 'roar': ((.25, -.85, 1.95), (0, -.08, 1.97), 80, 1), 'fold': ((1.2, 5, 1.9), (0, 0, 1.3), 60, 5), 'back': ((1.2, 5, 1.9), (0, 0, 1.3), 60, 5)}
e, a, l, d = V[v]; shot(f'{OUT}/pose-{v}.jpg', e, a, (640, 760), l, ((-.45 * d, -.5 * d if e[1] < 0 else .5 * d, .45 * d), 40 * d * d), fill=.12)
