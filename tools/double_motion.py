"""Blender -b --factory-startup --python tools/double_motion.py [-- /private/Mimic.blend].

Six native Actions for the cap figure in storyprops.js. Run on a blank file.
Location is in metres, +Y up and +Z facing the viewer, as in the game.
"""
from math import sin, cos, atan2, hypot, acos, radians, degrees, tau, pi
from pathlib import Path
import sys
import json
import bpy
from mathutils import Matrix, Vector, Euler

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 100
scene.frame_start = 0
scene.tool_settings.use_keyframe_insert_auto = False
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
sides = ((-1, '.R'), (1, '.L'))

# All bind axes are vertical. Downward bones have signed local rotation channels.
data = bpy.data.armatures.new('Nico')
rig = bpy.data.objects.new('Nico', data)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
rig.rotation_euler.x = pi/2
bpy.ops.object.mode_set(mode='EDIT')


def bone(name, parent, at, length):
    b = data.edit_bones.new(name)
    b.head, b.tail = at, Vector(at)+Vector((0, length, 0))
    if parent:
        b.parent = data.edit_bones[parent]


bone('Weight', None, (0, .92, 0), .06)
bone('Spine', 'Weight', (0, .92, 0), .68)
bone('Head', 'Spine', (0, 1.60, 0), .29)
for s, k in sides:
    bone('Shoulder'+k, 'Spine', (s*.25, 1.50, 0), -.29)
    bone('Elbow'+k, 'Shoulder'+k, (s*.28, 1.21, .02), -.33)
    bone('Hip'+k, 'Weight', (s*.10, .94, 0), -.46)
    bone('Knee'+k, 'Hip'+k, (s*.115, .48, .02), -.36)
    bone('Ankle'+k, 'Knee'+k, (s*.125, .12, 0), -.12)
bpy.ops.object.mode_set(mode='OBJECT')
data.display_type = 'STICK'
rig.animation_data_create()
bones = rig.pose.bones
signs = {}
for b in bones:
    b.rotation_mode = 'XYZ'
    m = b.bone.matrix_local
    signs[b.name] = [round(m[i][i]) for i in range(3)]
    assert all(signs[b.name])

# An articulated costume and face proxy for scrubbing the actions in Blender.
palette = {}
for name, rgb in [('Canvas', 0xA17B32), ('Skin', 0x9c6c4e), ('Jeans', 0x273647),
                  ('Cap', 0x702D26), ('Boot', 0x32241D), ('Shadow', 0x16171A)]:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = tuple(((rgb >> i & 255)/255)**2.2 for i in (16, 8, 0)) + (1,)
    palette[name] = mat


def piece(joint, material, center, radii, box=False):
    if box:
        bpy.ops.mesh.primitive_cube_add(size=2)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10)
    part = bpy.context.object
    part.name = material+' '+joint
    part.data.materials.append(palette[material])
    part.parent, part.parent_type, part.parent_bone = rig, 'BONE', joint
    b = bones[joint].bone
    part.matrix_basis = (Matrix.Translation((0, -b.length, 0)) @ b.matrix_local.inverted()
                         @ Matrix.Translation(center) @ Matrix.Diagonal((*radii, 1)))
    part.select_set(False)


piece('Spine', 'Canvas', (0, 1.21, 0), (.21, .39, .145))
piece('Spine', 'Canvas', (0, 1.41, 0), (.27, .15, .15))
piece('Head', 'Skin', (0, 1.67, 0), (.05, .10, .05))
piece('Head', 'Skin', (0, 1.805, .012), (.098, .122, .11))
piece('Head', 'Skin', (0, 1.79, .122), (.02, .033, .026))
piece('Head', 'Cap', (0, 1.87, .005), (.112, .07, .118))
piece('Head', 'Cap', (0, 1.855, .105), (.09, .012, .075))
for s, k in sides:
    piece('Head', 'Shadow', (s*.036, 1.815, .11), (.022, .013, .012))
    piece('Shoulder'+k, 'Canvas', (s*.265, 1.355, .01), (.078, .21, .078))
    piece('Elbow'+k, 'Canvas', (s*.29, 1.08, .03), (.065, .19, .065))
    piece('Elbow'+k, 'Skin', (s*.305, .88, .045), (.038, .062, .026))
    piece('Hip'+k, 'Jeans', (s*.107, .71, .01), (.085, .30, .085))
    piece('Knee'+k, 'Jeans', (s*.12, .30, .01), (.068, .24, .068))
    piece('Ankle'+k, 'Boot', (s*.125, .075, .04), (.066, .065, .145))
    piece('Ankle'+k, 'Shadow', (s*.125, .015, .045), (.0625, .015, .15), True)


def solve(down, forward, first, second, direction):
    # Pitch of a two-link chain. Knees face forward, elbows fold back.
    bend = direction*acos(max(-1, min(1, (down**2+forward**2-first**2-second**2)/(2*first*second))))
    pitch = atan2(-forward, down)-atan2(second*sin(bend), first+second*cos(bend))
    return degrees(pitch), degrees(bend)


def leg(height, z=0, lift=0, toe=0, spread=0):
    a, f = radians(spread), radians(toe)
    sole = .12*cos(f)+.195*sin(f)
    down = (height-lift+(.025-.0625)*sin(a))/cos(a)-sole
    hip, knee = solve(down, z, hypot(.46, .02), hypot(.36, .02), 1)
    hip += degrees(atan2(.02, .46))
    knee -= degrees(atan2(.02, .46)+atan2(.02, .36))
    return hip, knee, toe-hip-knee, spread


def stand(h, spine, head, right, left, lean=0, stagger=0):
    return [lean, h-.94, *spine, *head, *right, *left, *leg(h, stagger), *leg(h, -stagger)]


def stride(t, travel, support):
    if t < support:
        return travel*(support/2-t), 0
    u = (t-support)/(1-support)
    return travel*support*(u*u*(3-2*u)-.5), sin(pi*u)**2


def stalk(t):
    # Counter-swing the shoulders. The head goes still before the trailing foot lands.
    beat = cos(t*tau)
    h = .883+.036*sin(t*tau)**2
    p = [.036*sin(t*tau), h-.94, 13+2*beat, -10*beat, 4*sin(t*tau),
         -10+4*beat, 9*beat, -17+6*sin(t*tau)]
    for s, _ in sides:
        p.extend((-13-s*21*beat, s*6, s*6, -8+s*5*beat))
    for s, _ in sides:
        z, lift = stride((t+(.5 if s>0 else 0))%1, 1.12, .5)
        p.extend(leg(h, z, .095*lift, 16*lift))
    return p


def crawl(t):
    # The two diagonal pairs trade support. Hands and boots travel backwards
    # during contact to cancel 3.2 metres per second of root progression.
    h, pitch = .536+.026*cos(2*tau*t), 96-2*cos(2*tau*t)
    p = [0, h-.94, pitch, 0, 0, -81-3*sin(t*tau), 4*sin(t*tau), -12*cos(t*tau)]
    for s, _ in sides:
        z, lift = stride((t+(.5 if s>0 else 0))%1, 1.28, .425)
        roll = radians(s*(23+14*lift))
        down = (h-.02+.58*cos(radians(pitch))+.055*s*sin(roll)-.05-.12*lift)/cos(roll)
        sh, elbow = solve(down, z, hypot(.29, .02), hypot(.33, .025), -1)
        # Express the planted arm in the tilted chest's frame of reference.
        shoulder = (Matrix.Rotation(-radians(pitch), 3, 'X') @ Matrix.Rotation(roll, 3, 'Z')
                    @ Matrix.Rotation(radians(sh)+atan2(.02, .29), 3, 'X')).to_euler()
        p.extend((*map(degrees, shoulder), elbow+degrees(atan2(.025, .33)-atan2(.02, .29))))
    for s, _ in sides:
        z, lift = stride((t+(.5 if s<0 else 0))%1, 1.28, .425)
        p.extend(leg(h, z-.367, .115*lift, 51, 27+16*lift))
    return p


rest = [0]*24
still = stand(.90, (8, -4, 1), (-7, 2, 0), (-5, 0, -3, -9), (-10, 0, 3, -6))
twist = stand(.846, (27, -21, -15), (-19, 34, 82), (-8, -12, -58, -56), (-38, 12, 28, -5), -.045, .14)
motions = {
    'stalk': [(i*10, stalk(i/16)) for i in range(17)],
    'contort': [
        (0, stalk(0)), (25, still),
        (47, stand(.91, (6, -3, 0), (-8, 5, -8), (-5, 0, -3, -6), (-9, 0, 4, -12))),
        (54, stand(.91, (8, -4, 0), (-11, 12, 47), (-5, 0, -4, -6), (-9, 0, 4, -12))),
        (64, stand(.91, (8, -4, 0), (-9, 12, 42), (-5, 0, -4, -6), (-9, 0, 4, -12))),
        (107, stand(.894, (18, -10, -10), (-14, 23, 58), (-3, 2, -29, -34), (-19, 8, 18, -6))),
        (131, twist), (140, twist)],
    'drop': [
        (0, twist),
        (13, stand(.875, (19, -14, -10), (-7, 23, 68), (-10, 0, -80, -32), (-28, 4, 58, -14))),
        (27, stand(.76, (47, -8, -6), (-27, 18, 31), (-81, 0, -60, -33), (-84, 0, 48, -15))),
        (40, stand(.574, (84, 0, 0), (-60, 12, 8), (-92, -12, -10, -35), (-106, 18, 0, -26))),
        (50, crawl(0)), (65, crawl(0))],
    'crawl': [(i*2, crawl(i/20)) for i in range(21)],
    'window': [
        (0, stand(.686, (32, 8, -16), (-5, -22, 13), (-47, 0, -20, -47), (-16, 0, 10, -31), .04)),
        (58, stand(.755, (31, 0, -21), (-32, -22, 22), (-52, 0, -28, -57), (-42, 0, 20, -47), .03)),
        (108, stand(.904, (17, 4, -10), (-20, -8, 11), (-70, 0, -36, -49), (-63, 0, 28, -33))),
        (167, stand(.912, (23, 2, -1), (-25, 0, 10), (-69, 0, -34, -49), (-69, 0, 35, -45))),
        (195, stand(.908, (25, 2, -3), (-27, 0, 18), (-69, 0, -34, -49), (-69, 0, 35, -45))),
        (202, stand(.908, (25, 2, -3), (-26, 0, -33), (-69, 0, -34, -49), (-69, 0, 35, -45))),
        (240, stand(.89, (29, 3, 1), (-29, -2, -37), (-70, 0, -32, -49), (-66, 0, 35, -45)))],
    'protect': [
        (0, rest), (18, still),
        (39, stand(.831, (16, -9, 4), (-7, 16, -3), (-48, 32, -29, -79), (-22, -40, 21, -56), -.03, .15)),
        (61, stand(.751, (27, -13, 7), (6, -10, -6), (-75, 48, -40, -117), (-15, -66, 20, -96), -.04, .19)),
        (90, stand(.786, (23, -11, 4), (4, -9, -5), (-74, 48, -40, -117), (-15, -65, 20, -99), -.03, .19)),
        (140, stand(.764, (24, -12, 5), (5, -10, -5), (-75, 48, -40, -117), (-15, -66, 20, -96), -.03, .19))]
}

# The right leg kicks back as the left hand catches the fall. Solve the
# intermediate foot plants rather than interpolating across the floor.
crouch, planted = motions['drop'][3][1], motions['drop'][4][1]
for frame in [42, 44, 46, 48]:
    t = (frame-40)/10
    impact = [a+(b-a)*t for a, b in zip(crouch, planted)]
    impact[15] -= 15*sin(pi*t)
    for i, (z, spread) in enumerate([(-.61, 29.5), (-.095, 27)]):
        j = 16+i*4
        impact[j:j+4] = leg(.94+impact[1], z*t, .092*sin(pi*t) if i == 0 else 0, 51*t, spread*t)
    motions['drop'].insert(-2, (frame, impact))

# Store native, separately editable actions. The game uses the evaluated channels
# at the same linear keys as the Blender player, rounded to tenths of a degree.
def set_angle(name, x, y=0, z=0):
    bones[name].rotation_euler = [axis*radians(deg) for axis, deg in zip(signs[name], (x, y, z))]


def get_angle(name):
    return [round(degrees(v)*axis*10) for axis, v in zip(signs[name], bones[name].rotation_euler)]


clips = {}
for name, keys in motions.items():
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    for frame, row in keys:
        assert len(row) == 24
        bones['Weight'].location = (*row[:2], 0)
        bones['Weight'].keyframe_insert('location', frame=frame)
        set_angle('Spine', *row[2:5])
        set_angle('Head', *row[5:8])
        for i, (s, k) in enumerate(sides):
            n = 16+4*i
            set_angle('Shoulder'+k, *row[8+4*i:11+4*i])
            set_angle('Elbow'+k, row[11+4*i])
            set_angle('Hip'+k, row[n], 0, s*row[n+3])
            set_angle('Knee'+k, row[n+1])
            set_angle('Ankle'+k, row[n+2])
        for b in bones:
            if b.name != 'Weight':
                b.keyframe_insert('rotation_euler', frame=frame)
    output = []
    for frame, row in keys:
        scene.frame_set(frame)
        sample = [round(v*1000) for v in bones['Weight'].location[:2]]
        sample.extend(get_angle('Spine')+get_angle('Head'))
        for s, k in sides:
            sample.extend(get_angle('Shoulder'+k)+get_angle('Elbow'+k)[:1])
        for s, k in sides:
            hip = get_angle('Hip'+k)
            sample.extend([hip[0], get_angle('Knee'+k)[0], get_angle('Ankle'+k)[0], s*hip[2]])
        assert all(abs(a-b*(1000 if n < 2 else 10)) < .51 for n, (a, b) in enumerate(zip(sample, row)))
        output.append([frame, *sample])
    clips[name] = output
    print(name, len(output), 'keys', action.frame_range[:])
    if name in ('stalk', 'crawl'):
        assert output[-1][1:] == output[0][1:]
rig.animation_data.action = bpy.data.actions['crawl']
scene.frame_end = 39
scene.frame_set(0)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
if '--' in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))

source = """// Generated by tools/double_motion.py. Centiseconds, millimetres and tenths of a degree.
const doubleMotions={
"""
for name, frames in clips.items():
    source += ' '+name+':[\n  '+',\n  '.join(json.dumps(row, separators=(',', ':')) for row in frames)+'\n ],\n'
source += """};

// The existing cap figure has rigid limbs. Reparent its lower segments at their
// modelled joints once, leaving the director in charge of the root transform.
const doubleJoints=new WeakMap();
function poseDouble(figure,action,seconds=0,steady=false){
 let rig=doubleJoints.get(figure);
 if(!rig){
  if(action==='reset')return;
  function pivot(parent,start,x,y,z){
   const joint=new THREE.Group();
   joint.position.set(x,y,z);
   for(const mesh of parent.children.slice(start)){
    mesh.position.sub(joint.position);joint.add(mesh)
   }
   parent.add(joint);
   return joint
  }
  rig=figure.legs.map((leg,i)=>{
   const side=i?1:-1,arm=figure.arms[i];
   const elbow=pivot(arm,3,side*.03,-.29,.02);
   const knee=pivot(leg,2,side*.015,-.46,.02);
   const ankle=pivot(knee,1,side*.01,-.36,-.02);
   return {side,arm,elbow,leg,knee,ankle}
  });
  doubleJoints.set(figure,rig)
 }
 if(action==='reset'){
  figure.upper.position.set(0,.92,0);
  figure.upper.rotation.set(0,0,0,'XYZ');figure.head.rotation.set(0,0,0,'XYZ');
  for(const {side,arm,elbow,leg,knee,ankle} of rig){
   leg.position.set(side*.1,.94,0);
   for(const part of [arm,elbow,leg,knee,ankle])part.rotation.set(0,0,0,'XYZ')
  }
  return
 }
 const keys=doubleMotions[action],end=keys[keys.length-1][0];
 const loop=action==='stalk'||action==='crawl';
 let t=Math.max(0,seconds)*100;
 t=loop?t%end:Math.min(t,end);
 // Keep the change in silhouette with reduced motion, avoiding rapid cycling and head snaps.
 if(steady){
  if(loop)t=0;
  if(action==='window')t=Math.min(180,t)
 }
 let i=1;
 while(i<keys.length-1&&keys[i][0]<t)i++;
 const smooth=steady&&action==='contort';
 const a=keys[smooth?0:i-1],b=keys[smooth?keys.length-1:i],u=(t-a[0])/(b[0]-a[0]);
 const value=n=>a[n]+(b[n]-a[n])*u,r=n=>value(n)*Math.PI/1800;
 const rotate=(part,n)=>part.rotation.set(r(n),r(n+1),r(n+2),'ZYX');
 const dx=value(1)*.001,dy=value(2)*.001;
 figure.upper.position.set(dx,.92+dy,0);
 rotate(figure.upper,3);rotate(figure.head,6);
 for(let j=0;j<2;j++){
  const {side,arm,elbow,leg,knee,ankle}=rig[j],n=9+j*4,m=17+j*4;
  rotate(arm,n);elbow.rotation.x=r(n+3);
  leg.position.set(side*.1+dx,.94+dy,0);
  leg.rotation.set(r(m),0,side*r(m+3),'ZYX');
  knee.rotation.x=r(m+1);ankle.rotation.x=r(m+2)
 }
}
"""
(ROOT/'mimic.js').write_text(source, encoding='utf8')
