"""Blender -b --factory-startup -P tools/mill.py [-- /private/mill.blend]
Mill, original meshes. Reuse the farm's weathering atlas recipe and Y-up exporter.
"""
from math import cos, sin, pi, tau
from pathlib import Path
import sys
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from hollow_props import box, beam, tube, piece, rim, export, wood, tin, paint, pale, iron, rubber


def hopper():
    # Fluted separator, feeding a double millstone housing on a bolted bed.
    box(tin, (0,.14,0), (3.78,.28,3.86))
    box(iron, (0,1.27,0), (3.06,2.03,3.12))
    box((tin,.73), (0,1.32,0), (3.15,1.5,3.19))
    for side in (-1,1):
        for x in (-1.6,1.6):
            box(paint, (x,1.89,side*1.59), (.19,3.22,.19))
            box(tin, (x,.42,side*1.59), (.34,.28,.34))
            box(iron, (x,2.95,side*1.59), (.25,.13,.25))
            beam(tin, (x,2.1,side*1.6), (x*.48,3.32,side*1.6), .087,.08)
            for i in range(5):
                tube(pale, (x,.48+.64*i,1.67*side), (x,.48+.64*i,1.72*side), .04,6)
        for x in (-.7,.7):
            box((pale,.41), (x,1.29,side*1.611), (1.32,1.37,.082))
            box(iron, (x,1.57,side*1.661), (.85,.42,.021))
            for i in range(6):
                box((tin,.64), (x,1.414+i*.061,side*1.69), (.894,.048,.068), (.33*side,0,0))
            box((paint,.84), (x,.95,side*1.69), (.336,.06,.084))
        # Side belt drives are visible from the central aisle and the perimeter.
        tube(iron, (1.44*side,1.25,0), (1.84*side,1.25,0), .185, 12)
        rim((paint,.78), (1.72*side,1.25,0), .82,.084,24)
        rim((pale,.55), (1.805*side,1.25,0), .84,.016,24)
        for i in range(8):
            a = i*pi/4
            beam(paint, (1.72*side,1.25,0), (1.72*side,1.25+.81*cos(a),.81*sin(a)), .11,.1)
        for i in range(13):
            y = .68+i*.15
            box(iron, (-1.787,y,-1.21), (.28,.043,.46))
    for y,r,h,end,mat in [
        (2.21,.46,.26,.46,iron),(2.47,.46,1.07,1.68,tin),
        (3.54,1.68,2.14,1.68,pale),(5.68,1.68,.51,.52,tin),(6.19,.52,1.51,.52,tin),
    ]:
        tube(mat,(0,y,0),(0,y+h,0),r,24,end)
    for y,r in [(2.38,.535),(3.41,1.77),(3.62,1.72),(4.09,1.702),(5.44,1.706),(5.7,1.74),(6.19,.59),(7.21,.59)]:
        tube(paint if y in (3.41,5.7) else iron, (0,y,0), (0,y+.094,0), r,24)
    for i in range(12):
        a = tau*i/12
        box((tin,.84), (1.687*sin(a),4.58,1.687*cos(a)), (.058,2.23,.062), (0,a,0))
    for i in range(3):
        y = 2.49+.34*i
        tube(tin, (.31,y,1.4), (.31,y,1.77), .172, 12)
        tube(iron, (.31,y,1.77), (.31,y,1.82), .13, 12)
    return piece('separator')


def recorder():
    # Oak cheeks, brushed aluminium transport, VU meters, piano keys and mic.
    box(wood, (0,1.2,0), (.78,.652,.255))
    box(iron, (0,1.2,.13), (.737,.64,.036))
    box((pale,.87), (0,1.28,.155), (.718,.442,.02))
    for side in (-1,1):
        box(iron, (side*.22,1.02,.169), (.161,.092,.035))
        box(pale, (side*.22,1.02,.189), (.139,.076,.008))
        for i in range(-4,5):
            box(rubber,(side*.22+.014*i,1.036-.001*i*i,.194), (.002,.016,.002),(0,0,-.19*i))
        box(paint,(side*.226,1.006,.197), (.003,.056,.003),(0,0,-side*.27))
        x = .168*side
        tube(iron,(x,1.329,.163),(x,1.329,.2),.154,28)
        tube(rubber,(x,1.329,.197),(x,1.329,.22),.129 if side<0 else .106,24)
        for y in (.97,1.06):
            tube(rubber,(side*.317,y,.16),(side*.317,y,.204),.029,12)
            tube(tin,(side*.317,y,.204),(side*.317,y,.216),.023,12)
        tube(rubber,(side*.127,1.127,.171),(side*.127,1.127,.216),.023,12)
        beam(iron,(side*.277,1.277,.204),(side*.127,1.11,.204),.004,.016)
    box(iron,(0,1.127,.206),(.195,.073,.071))
    box(pale,(0,1.132,.244),(.135,.025,.009))
    for i in range(-3,4):
        box(paint if i==-3 else rubber, (.034*i,.993,.192), (.029,.059,.049), (.2,0,0))
    for i in range(23):
        box(rubber,(-.315+.029*i,.916,.162),(.015,.048,.01))
    return piece('archivist')


def reel():
    # Pivot at the spindle so both copies can turn as the tape plays.
    rim(pale,(0,0,0),.143,.012,28,pi/2)
    tube(pale,(0,0,-.01),(0,0,.014),.068,20)
    tube(iron,(0,0,.014),(0,0,.025),.038,12)
    tube(tin,(0,0,.025),(0,0,.03),.019,6)
    for i in range(3):
        a = tau*i/3
        box((pale,.9), (.09*cos(a),.09*sin(a),0), (.094,.046,.02), (0,0,a))
    return piece('spool')


def relay():
    box(tin,(0,1.13,0),(1.09,2.26,.59))
    box(iron,(0,1.21,.31),(.982,1.879,.058))
    box((pale,.55),(0,1.224,.353),(.923,1.817,.031))
    for i in range(3):
        x = -.294+.294*i
        tube(iron,(x,1.892,.364),(x,1.892,.407),.122,22)
        tube(pale,(x,1.892,.407),(x,1.892,.418),.109,22)
        for j in range(-6,7):
            a = .305*j
            box(rubber,(x+.085*sin(a),1.892+.085*cos(a),.422),(.006,.023,.004),(0,0,-a))
        a = [.62,-.21,-1.034][i]
        box(paint,(x+.033*sin(a),1.892+.033*cos(a),.425),(.008,.114,.006),(0,0,-a))
        tube(iron,(x,1.892,.427),(x,1.892,.434),.013,8)
        for j in range(2):
            y = 1.658-j*.128
            box(iron,(x,y,.386),(.256,.102,.05))
            for k in range(3):
                tube(tin,(x-.079+.079*k,y,.41),(x-.079+.079*k,y,.452),.031,10)
        for j in range(6):
            box(iron,(x,.46+.051*j,.373),(.21,.036,.039),(.5,0,0))
        tube(iron, (x,2.26,0), (x,3.32,0),.054,8)
    box(iron,(0,1.148,.396),(.76,.495,.057))
    for x in (-.17,.17):
        tube(tin,(x,1.028,.42),(x,1.028,.528),.068,12)
    for i in range(-2,3):
        box(rubber,(.149*i,.832,.404),(.113,.078,.089))
    return piece('relay')


def cutout():
    # Switch pivot at (0,1.028,.472) on the relay cabinet.
    for x in (-.17,.17):
        beam(tin,(x,0,0),(x,.234,.076),.072,.061)
        tube(iron,(x-.049,0,0),(x+.049,0,0),.045,12)
    tube(paint,(-.27,.234,.076),(.27,.234,.076),.048,14)
    return piece('cutout')


def shutter():
    box(iron,(0,1.49,0),(2.58,2.98,.087))
    for i in range(20):
        y = .089+.147*i
        box((tin,.87),(0,y,.051),(2.57,.14,.058),(.14,0,0))
    for x in (-1.16,1.16):
        box((paint,.75),(x,1.49,.087),(.08,2.98,.08))
    for y in (.16,2.89):
        box(iron,(0,y,.121),(2.61,.178,.094))
    return piece('shutter')


def locker():
    box(iron,(0,1,0),(1.28,2,.716))
    for x in (-.31,.31):
        box(tin,(x,1.023,.368),(.594,1.866,.058))
        box((pale,.87),(x,1.806,.414),(.167,.084,.028))
        for y in (.21,1.434):
            for i in range(6):
                box(iron,(x,y+i*.043,.401),(.34,.025,.027),(.34,0,0))
        tube(paint, (x+.18,.94,.424), (x+.18,1.126,.424),.023,8)
        for y in (.94,1.126):
            tube(iron,(x+.18,y,.383),(x+.18,y,.424),.029,8)
    return piece('locker')


if __name__ == '__main__':
    parts = [hopper(),recorder(),reel(),relay(),shutter(),locker(),cutout()]
    export('mill', parts)
    if '--' in sys.argv:
        for obj,x in zip(parts,[0,3.5,3.332,5,7.5,10]):
            obj.location.x = x
        parts[2].location = (3.332,-.236,1.329)
        parts[-1].location = (5,-.472,1.028)
        right = parts[2].copy()
        right.location.x += .336
        bpy.context.scene.collection.objects.link(right)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
