"""Blender -b --factory-startup --python tools/double_props.py [-- /private/Structures.blend]
Two landmarks in game coordinates (Y up). Both entrances face +Z.
"""
from pathlib import Path
import sys
from math import cos, sin, tau
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from hollow_props import (V, beam, box, export, iron, lathe, paint, pale, panel,
                          piece, rand, rim, rubber, tin, tones, tube, wood)


def old_yellow():
    # Respray only the intact enamel in the shed atlas. Leave bare steel and rust.
    atlas = bpy.data.images['Weathering']
    width, height = atlas.size
    rgba = np.empty((height, width, 4), dtype='f')
    atlas.pixels.foreach_get(rgba.ravel())
    layer = rgba[height//2:, :width//2, :3]
    original = layer[:, :, 0] - layer[:, :, 1] > .36
    layer[original] = (layer[original] + [.095, .38, -.025]).clip(0, 1)
    atlas.pixels.foreach_set(rgba.ravel())
    atlas.update()
    atlas.pack()


def tinted(color, draw, *args):
    first = len(tones)
    draw(pale, *args)
    for i in range(first, len(tones), 4):
        for j, k in enumerate(color):
            tones[i+j] *= k


def wheels():
    for z in (-3.78, 2.83):
        for side in (-1,1):
            x = side*1.226
            tube(iron, (side*.805,.533,z), (x,.533,z), .11)
            lathe(rubber, (x,.53,z), [(-.175,.289),(-.183,.446),(-.12,.563),
                                       (.125,.563),(.183,.45),(.175,.289)], 20)
            for dx in (-.075,.075):
                rim((pale,.045), (x+dx,.53,z), .557,.013)
            tube((tin,.64), (x-.14,.53,z), (x+.14,.53,z), .301, 18)
            rim((tin,.89), (x+side*.165,.53,z), .286,.024)
            tube(iron, (x,.53,z), (x+side*.192,.53,z), .126, 12)
            for i in range(6):
                t = i*tau/6
                y, a = .53+.18*cos(t), z+.18*sin(t)
                tube(tin, (x+side*.14,y,a), (x+side*.16,y,a), .026, 6)
            for i in range(-3,4):
                a = i*.393
                box(paint, (side*1.228,.53+.651*cos(a),z+.651*sin(a)),
                    (.453,.076,.271), (a,0,0))
            box(rubber, (side*1.24,.461,z+.633), (.345,.62,.046), (.17,0,0))


def cab():
    # Recessed radiator and long hood. Two different headlight lenses remain.
    box(iron, (0,.574,-3.53), (1.5,.353,2.61))
    box(paint, (0,1.124,-3.922), (1.812,.816,1.832))
    box(paint, (0,1.524,-3.89), (1.583,.208,1.968), (.044,0,0))
    box(rubber, (0,1.07,-4.857), (1.071,.808,.083))
    box((tin,.65), (0,.475,-4.915), (2.88,.287,.167))
    for i in range(9):
        box((pale,.26), (0,.751+.082*i,-4.909), (.983,.029,.037))
    for s in (-1,1):
        box(paint, (s*1.156,.953,-4.65), (.523,.561,.341))
        box(paint, (s*.854,1.5,-3.89), (.23,.126,1.928), (.044,0,-s*.67))
        for i in range(8):
            box(iron, (s*.91,1.311,-4.59+.126*i), (.032,.217,.043), (.22,0,0))
        tube(iron, (s*1.126,1.015,-4.782), (s*1.126,1.015,-4.87), .171, 12)
        tube(pale if s == 1 else tin, (s*1.126,1.015,-4.869), (s*1.126,1.015,-4.891), .136, 12)
        for x in (.011,1.321):
            box(iron, (s*x,2.13,-2.958), (.065,1.15,.088), (.134,0,0))
        beam(rubber, (s*.283,1.702,-3.077), (s*.77,2.29,-3.06), .027,.024)
        beam(rubber, (s*.424,2.13,-3.085), (s*1.118,2.43,-3.048), .048,.028)
        tube(tin, (s*1.334,1.38,-3.02), (s*1.441,2.117,-3.427), .024, 6)
        box(rubber, (s*1.434,2.164,-3.435), (.105,.359,.162), (0,s*.152,0))
    box(paint, (0,1.124,-2.999), (2.767,1.247,.174))
    box((tin,.51), (0,.394,-2.644), (2.689,.782,.906))
    box(iron, (0,1.078,-2.238), (2.675,.702,.169))
    box(iron, (0,1.428,-2.79), (2.698,.326,.37))
    tube(iron, (-.802,1.25,-2.825), (-.802,1.516,-2.414), .039)
    def steering(t):
        return (-.802+.236*cos(t), 1.516+.185*sin(t), -2.414-.14*sin(t))
    for i in range(12):
        tube(rubber, steering(i*tau/12), steering((i+1)*tau/12), .021, 6)
    for i in range(3):
        tube(iron, (-.802,1.516,-2.414), steering(i*tau/3), .015, 5)


def seats():
    for s in (-1,1):
        # Wheel wells and rails on raised seat platforms leave the sunken aisle free.
        box((tin,.51), (s*1.037,.323,.949), (.656,.434,7.885))
        for i in range(8):
            z = -1.851 + i*.847
            x = s*1.03
            box(iron, (x,.699,z), (.465,.34,.067))
            faded = (.148,.228,.221) if (i+s)%3 else (.32,.166,.102)
            tinted(faded, box, (x,.932,z), (.639,.164,.499))
            angle = .45 if s == 1 and i == 5 else rand(.034,.142)
            tinted(faded, box, (x,1.254,z+.218), (.641,.711,.11), (angle,0,0))
            tube(iron, (x-.314,1.254+.342*cos(angle),z+.218+.342*sin(angle)),
                 (x+.314,1.254+.342*cos(angle),z+.218+.342*sin(angle)), .042, 7)
    # A water-stained book left open between two rows.
    for s in (-1,1):
        box(paint, (-.942+s*.095,1.025,3.17), (.198,.021,.267))
        box(pale, (-.942+s*.092,1.058,3.17), (.186,.052,.252), (0,0,-s*.127))


def bus():
    wheels()
    cab()
    # Recessed floor and a buckled emergency exit sill.
    box((pale,.158), (0,.033,.875), (2.789,.094,7.84))
    box(tin, (0,.035,4.891), (1.399,.035,.213), (.327,0,0))
    for s in (-1,1):
        for a,b in ((-3.01,2.177),(3.48,4.904)):
            box(paint, (s*1.365,.724,(a+b)/2), (.102,.9,b-a))
        box(paint, (s*1.366,1.365,.949), (.099,.409,7.909))
        for i in range(6):
            box((tin,.37), (s*1.417,.741,-2.685+i*.079), (.025,.364,.042), (.122,0,0))
        for y in (.36,1.237,1.544,2.553):
            runs = ((-3.012,2.156),(3.492,4.914)) if y < 1 else ((-3.012,4.914),)
            for a,b in runs:
                box(rubber, (s*1.42,y,(a+b)/2), (.058,.086,b-a))
        box(paint, (s*1.355,2.685,.946), (.127,.238,7.936))
        for i in range(10):
            z = -2.965+i*.868
            box(iron, (s*1.36,2.075,z), (.095,1.034,.147))
            box(paint, (s*1.411,2.075,z), (.039,1.001,.088))
            if i == 9:
                continue
            if (i+s)%5:
                box((pale,.325), (s*1.364,2.238,z+.434), (.063,.044,.749),
                    (rand(-.016,.016),0,0))
            else:
                # Loose sash hanging into a shattered opening.
                beam(tin, (s*1.39,2.361,z+.053), (s*1.36,1.912,z+.789), .044,.058)
            if i in (2,6,7):
                # Both windings of the slivers catch the light through the windows.
                shard = [V((s*1.379,y,z+v)) for y,v in
                         ((1.555,.076),(1.555,.435),(1.922,.179))]
                for tri in (shard, shard[::-1]):
                    tinted((.19,.273,.286), panel, tri)
        # Curved roof shoulders and drip rails.
        box((tin,.9), (s*1.237,2.876,.936), (.439,.116,7.975), (0,0,-s*.735))
        box(paint, (s*.834,3.024,.936), (.61,.12,7.975), (0,0,-s*.168))
        box(tin, (s*1.416,2.775,.936), (.079,.051,8.012))
        # The emergency doors have been torn out. The hinges still hang.
        box(paint, (s*1.039,1.492,4.87), (.674,2.488,.123))
        box(rubber, (s*1.035,2.001,4.938), (.503,.827,.037))
        tinted((.101,.142,.155), box, (s*1.035,2.001,4.96), (.44,.761,.019))
        box(iron, (s*1.087,.351,4.903), (.768,.225,.178))
        for y in (.662,1.22):
            tube(rubber, (s*1.16,y,4.914), (s*1.16,y,4.973), .119, 10)
            tinted((.68,.035,.011), tube, (s*1.16,y,4.964), (s*1.16,y,4.981), .093, 10)
            box(tin, (s*.779,1.48*y,4.963), (.131,.125,.053))
    box(paint, (0,3.083,.938), (1.102,.127,7.984))
    for z,d in ((-2.997,-1),(4.862,1)):
        box(paint, (0,2.71,z), (2.669,.318,.132))
        box(paint, (0,2.967,z), (2.237,.211,.119))
        box(rubber, (0,2.792,z+d*.071), (1.411,.273,.024))
        for s in (-1,1):
            box(paint, (s*1.16,2.894,z), (.268,.157,.129), (0,0,-s*.735))
            for i in (0,1):
                x = s*(.887+.266*i)
                tube(rubber, (x,2.726,z), (x,2.726,z+.103*d), .127, 12)
                tinted((.76,.032,.018) if i else (.97,.35,.053), tube,
                       (x,2.726,z+.101*d), (x,2.726,z+.123*d), .099, 12)
    # Surviving ceiling ribs and two broken cabin lights.
    for z in (-2.075,-.347,1.389,3.125,4.843):
        box((tin,.62), (0,2.975,z), (2.22,.084,.085))
    for z in (-1.164,2.556):
        box(iron, (0,2.99,z), (.27,.095,.617))
        box(pale, (0,2.945,z), (.195,.061,.544))
    seats()
    return [piece("Roadside wreck | missing rear doors")]


def tower():
    post = (wood,.56)
    for s in (-1,1):
        for d in (-1,1):
            x,z = s*2.103,d*2.103
            box((pale,.42), (x,.168,z), (.447,.385,.447))
            box(post, (x,3,z), (.271,5.89,.271))
            for y in (.456,2.975,5.476):
                box(tin, (x,y,z), (.288,.151,.287))
            box(post, (x,7.446,z), (.164,2.951,.164))
            beam(wood, (x,8.071,z), (x-s*.736,8.789,z), .148,.119)
            beam(wood, (x,8.071,z), (x,8.789,z-d*.736), .136,.119)
        for y in (2.994,5.762):
            box(wood, (2.103*s,y,0), (.203,.248,4.641))
            box(wood, (0,y,2.103*s), (4.652,.256,.214))
            for d in (-1,1):
                box((tin,.75), (2.324*s,y,2.103*d), (.031,.278,.25))
                box((tin,.75), (2.103*d,y,2.324*s), (.25,.278,.031))
                tube(iron, (2.334*s,y,2.103*d), (2.369*s,y,2.103*d), .063, 6)
                tube(iron, (2.103*d,y,2.334*s), (2.103*d,y,2.369*s), .063, 6)
        for i in (0,1):
            base = i*2.655+.341
            for d in (-1,1):
                fixed = s*(2.099+d*.187)
                beam(post, (fixed,base,-2.165*d), (fixed,base+2.796,2.165*d), .174,.098)
                beam(wood, (-2.165*d,base,fixed), (2.165*d,base+2.796,fixed), .185,.088)
        # The guard rail is open at the ladder head.
        for y in (6.52,7.028):
            box(wood, (s*2.223,y,0), (.08,.148,4.479))
            box(post, (s*1.528,y,2.22), (1.36,.142,.079))
        for z in (-2.114,2.114):
            box(wood, (s*.937,6.541,z), (.124,1.172,.117))
        for z in (-1.158,.14,1.243):
            box(wood, (s*2.104,6.515,z), (.12,1.129,.109))
        box(post, (s*2.16,8.841,0), (.137,.196,4.882))
        box(wood, (0,8.841,s*2.123), (4.883,.214,.144))
        # Narrow gables, slotted roofing and a torn-off corner.
        for i in range(-5,6):
            z = i*.443
            reach = 1.635 if (i == 4 and s == 1) else rand(2.46,2.526)
            box((tin,.794), (s*reach*.482,9.535-reach*.131,z),
                (reach,.079,.441), (0,0,-s*.269))
            for dz in (-.16,.066):
                box(tin, (s*reach*.482,9.584-reach*.131,z+dz),
                    (reach,.044,.048), (0,0,-s*.269))
        for z in (-2.261,.026,2.261):
            beam(wood, (s*2.443,8.839,z), (0,9.486,z), .115,.131)
    box(tin, (0,9.586,0), (.191,.12,4.948))
    for y in (6.52,7.027):
        box(wood, (0,y,-2.231), (4.457,.151,.069))
    for x in (-1.2,-.42,.42,1.2):
        box(post, (x,5.783,0), (.142,.178,4.801))
    for i in range(-10,11):
        box(wood, (0,5.943,i*.229), (rand(4.802,4.91),.114,.223),
            shade=rand(.586,1))
    # Paired handholds rise above floor level at the ladder top.
    for s in (-1,1):
        box(wood, (s*.503,2.984,2.422), (.096,5.992,.134))
        beam(tin, (s*.503,5.98,2.422), (s*.863,6.625,2.33), .066,.064)
        for y in (.293,2.95,5.795):
            tube(tin, (s*.503,y,2.109), (s*.503,y,2.464), .046, 7)
    for i in range(1,21):
        box((wood,.726), (0,i*.291,2.455), (.968,.081,.083), (0,0,rand(-.024,.024)))
    # Rotten lengths of warning cloth snagged on the outer rail.
    for x in (-1.8,1.37):
        for i in range(7):
            dx = x+.074*i
            y = rand(5.55,6.62)
            outer = V((dx+.132*(7-y),y,2.347+.077*sin(i)))
            strip = [V((dx,7.1,2.259)), V((dx+.073,7.1,2.259)),
                     outer+V((.06,.074,0)),outer]
            for side in (strip,strip[::-1]):
                tinted((.48,.061,.028), panel, side)
    return [piece("Ridge lookout | storm shelter")]


old_yellow()
wreck = bus()
export('schoolbus', wreck)
lookout = tower()
export('lofttower', lookout)
if '--' in sys.argv:
    for part in wreck:
        part.location.x = 6
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
