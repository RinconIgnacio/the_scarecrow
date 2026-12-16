"""Blender -b --factory-startup --python tools/diner.py [-- /private/LastLight.blend].
Last Light, in game metres, Y up. The handset and its cradle have separate pivots.
"""
import sys
from math import cos, sin, pi, tau
from pathlib import Path
import bpy
import numpy as np
from mathutils import Euler

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import hollow_props as h

# Keep the oak and the chipped enamel quadrants for the bar and pump island.
# Polish the light quadrant to a fine grain for porcelain and vinyl.
atlas = bpy.data.images['Weathering']
pixels = np.empty((1024, 1024, 4), dtype='f')
atlas.pixels.foreach_get(pixels.ravel())
pixels[512:, 512:, :3] = pixels[512:, 512:, :3]*.31 + .69
atlas.pixels.foreach_set(pixels.ravel())
atlas.update()
atlas.pack()

cream=(1,.91,.72)
black=(.044,.047,.052)
iron=(.19,.20,.20)
jade=(.14,.37,.36)
red=(.74,.07,.048)
burgundy=(.34,.034,.03)
chrome=(.72,.79,.8)
brass=(.8,.55,.23)
coffee=(.115,.05,.023)
parts=[]


def finish(name, pivot=None):
    obj=h.piece(name)
    # The atlas has one UV island per facet. Share normals across those seams
    # on rounded edges, while retaining the hard corners of folded sheet metal.
    mesh=obj.data
    corners={}
    normals=[]
    for face in mesh.polygons:
        face.use_smooth=True
        for index in face.vertices:
            point=mesh.vertices[index].co.to_tuple(5)
            corners.setdefault(point,[]).append(face.normal.copy())
    for face in mesh.polygons:
        for index in face.vertices:
            options=corners[mesh.vertices[index].co.to_tuple(5)]
            normals.append(sum((v for v in options if face.normal.dot(v)>.64), h.V()).normalized())
    mesh.normals_split_custom_set(normals)
    if pivot:
        obj.location=(pivot[0],-pivot[2],pivot[1])
        for v in obj.data.vertices:
            v.co-=obj.location
    parts.append(obj)


def draw(color, shape, *args):
    if not isinstance(color,tuple):
        shape(color,*args)
        return
    start=len(h.tones)
    shape(h.pale,*args)
    for i in range(start,len(h.tones),4):
        for j in range(3):
            h.tones[i+j]*=color[j]


def box(color, x,y,z, w,height,d, turn=(0,0,0)):
    draw(color,h.box,(x,y,z),(w,height,d),turn)


def tube(color,a,b,r,n=10,end=None):
    draw(color,h.tube,a,b,r,n,end)


def line(color,path,r,n=6):
    # Seamless pipe through bend points. The local frame follows the tube.
    pts=list(map(h.V,path))
    side=h.V((0,0,1))
    last=None
    for i,p in enumerate(pts):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if abs(side.dot(tangent))>.999:
            side=h.V((1,0,0))
        up=tangent.cross(side).normalized()
        side=up.cross(tangent)
        ring=[p+r*(side*cos(tau*i/n)+up*sin(tau*i/n)) for i in range(n)]
        if last:
            for j in range(n):
                draw(color,h.panel,[last[j-1],last[j],ring[j],ring[j-1]])
        last=ring


def turned(color,x,y,z,profile,n=16,rot=0):
    # Open radial section. Almost-zero radii at either end close the mesh.
    angle=Euler((rot,0,0)).to_matrix()
    rings=[[h.V((x,y,z))+angle @ h.V((r*cos(tau*i/n),a,-r*sin(tau*i/n)))
            for i in range(n)] for a,r in profile]
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            draw(color,h.panel,[a[i-1],a[i],b[i],b[i-1]])


def bevel(color,x,y,z,w,height,d,r,rot=(0,0,0)):
    # Rounded rectangular section with a roll at each edge of the cushion.
    angle=Euler(rot).to_matrix()
    roll=min(height*.31,r*.85)
    loops=[]
    for dy,cut in [(-height/2,roll),(-height/2+roll,0),(height/2-roll,0),(height/2,roll)]:
        ring=[]
        for i in range(4):
            ox=(w/2-r)*(1 if i in (0,3) else -1)
            oz=(d/2-r)*(-1 if i<2 else 1)
            for j in range(3):
                t=(i+j/2)*pi/2
                ring.append(h.V((x,y,z))+angle @ h.V((ox+(r-cut)*cos(t),dy,oz-(r-cut)*sin(t))))
        loops.append(ring)
    for a,b in zip(loops,loops[1:]):
        for i in range(len(a)):
            draw(color,h.panel,[a[i-1],a[i],b[i],b[i-1]])
    for ring in [loops[0][::-1],loops[-1]]:
        uv=[(.25+.2*cos(tau*i/12),.25+.2*sin(tau*i/12)) for i in range(12)]
        draw(color,h.panel,ring,1,uv)


def mug(x,y,z,d=1):
    turned(cream,x,y,z,[(0,.026),(.004,.039),(.02,.045),(.094,.049),(.099,.048),
                         (.1,.043),(.095,.042),(.02,.039)],24)
    for a in [.077,.084]:
        turned(jade,x,y,z,[(a,.049),(a+.003,.049)],20)
    line(cream,[(x+d*(.043+.037*sin(i*pi/10)),y+.053+.029*cos(i*pi/10),z) for i in range(11)],.0085,8)
    tube(coffee,(x,y+.082,z),(x,y+.087,z),.0426,24)
    turned((.55,.29,.096),x,y,z,[(.087,.042),(.087,.04)],24)
    turned(cream,x,y,z,[(-.008,.04),(-.003,.068),(.01,.088),(.014,.087),(.003,.058),(.001,.001)],20)
    # Teaspoon resting across the rim.
    tube(chrome,(x-.036,y+.008,z-.059),(x+.09,y+.015,z-.052),.003)
    bevel(chrome,x-.044,y+.008,z-.059,.035,.005,.021,.01)


def caddy(x,y,z):
    bevel(chrome,x,y+.095,z,.158,.192,.118,.018)
    box(iron,x+.078,y+.095,z,.006,.131,.035)
    for i in range(3):
        box(cream,x+.085+i*.004,y+.101,z,.008,.122,.04,(.15*i,0,.1*i))
    for i,c in enumerate([red,(.92,.61,.07)]):
        a=x+.14+i*.1
        turned(c,a,y,z,[(0,.027),(.015,.037),(.14,.037),(.17,.018),(.194,.016)],12)
        turned(cream,a,y,z,[(.19,.021),(.207,.021),(.211,.011),(.244,.004)],10)


def booth(z):
    x=-2.62
    for s in [-1,1]:
        box(h.wood,x,.219,z+s*.857,1.57,.356,.487)
        box(iron,x,.077,z+s*.857,1.55,.15,.441)
        bevel(chrome,x,.357,z+s*.86,1.645,.036,.546,.048)
        bevel(red,x,.443,z+s*.86,1.64,.169,.536,.072)
        # Rolled backs, five vertical pleats and cream piping at the shoulders.
        bevel(burgundy,x,.85,z+s*1.104,1.64,.157,.858,.1,(pi/2-s*.06,0,0))
        for i in range(-2,3):
            bevel(red,x+.311*i,.81,z+s*1.034,.315,.163,.635,.059,(pi/2-s*.1,0,0))
        bevel(cream,x,1.126,z+s*1.08,1.595,.046,.231,.023)
        bevel(red,x,1.198,z+s*1.088,1.642,.13,.257,.06)
    for a in [-3.26,-2]:
        turned(chrome,a,0,z,[(.003,.174),(.042,.145),(.077,.049),(.71,.046),(.748,.125)],12)
    bevel(chrome,x,.755,z,1.56,.065,.831,.067)
    bevel(cream,x,.79,z,1.548,.018,.818,.061)
    for y in [.74,.757]:
        bevel(iron,x,y,z,1.565,.005,.835,.068)
    caddy(-3.196,.8,z-.06)
    # Enamel pendant with a flared white diffuser.
    tube(black,(x,2.299,z),(x,3.09,z),.008)
    turned(brass,x,2.27,z,[(0,.061),(.094,.058),(.109,.022)],12)
    turned(jade,x,2.08,z,[(0,.238),(.032,.235),(.117,.155),(.197,.074),(.204,.04)],20)
    turned(brass,x,2.08,z,[(-.008,.24),(.009,.24)],20)


def recorder():
    x,y,z=-1.991,.804,-.049
    bevel(black,x,y+.024,z,.111,.048,.181,.014)
    bevel(chrome,x,y+.032,z,.113,.01,.182,.012)
    box(iron,x,y+.048,z-.026,.096,.005,.103)
    box(cream,x,y+.051,z-.031,.085,.002,.061)
    box(black,x,y+.053,z-.031,.071,.003,.032)
    for dx in [-.021,.021]:
        tube(chrome,(x+dx,y+.053,z-.031),(x+dx,y+.056,z-.031),.012,14)
        tube(black,(x+dx,y+.056,z-.031),(x+dx,y+.057,z-.031),.005)
    for i in range(6):
        box(chrome,x,y+.049,z+.034+i*.005,.068,.003,.0016)
        box(red if i==0 else iron,x-.04+i*.016,y+.036,z+.095,.014,.016,.017)
    line(black,[(x+.047+.046*sin(pi*i/10),y+.017-.009*sin(pi*i/10),z-.043-.061*sin(tau*i/10)) for i in range(11)],.002)
    finish('diner_recorder')


def payphone():
    x=.25
    # Enclosed shelf and blue enamel privacy hood.
    box(iron,x,1.455,-4.903,.87,1.22,.098)
    box(jade,x,1.48,-4.841,.836,1.141,.042)
    for s in [-1,1]:
        bevel(chrome,x+s*.422,1.502,-4.679,1.218,.047,.569,.071,(0,0,pi/2))
        box(jade,x+s*.395,1.499,-4.681,.011,1.045,.47)
    bevel(black,x,.926,-4.612,.941,.054,.671,.073)
    box(jade,x,2.035,-4.658,.884,.243,.557)
    box(chrome,x,1.918,-4.655,.886,.021,.561)
    bevel(black,x,1.445,-4.735,.429,.193,.808,.034,(pi/2,0,0))
    bevel(chrome,x,1.576,-4.639,.399,.021,.497,.018,(pi/2,0,0))
    box(iron,x+.047,1.434,-4.618,.17,.188,.03)
    for i in range(4):
        for j in range(3):
            bevel(cream,x+.001+j*.046,1.492-i*.04,-4.59,.039,.026,.031,.006,(pi/2,0,0))
    for i in range(3):
        a=x-.013+i*.069
        tube(iron,(a,1.762,-4.631),(a,1.762,-4.615),.026,14)
        box(chrome,a,1.762,-4.612,.004,.043,.009)
    box(cream,x+.047,1.624,-4.624,.211,.133,.009)
    box(iron,x+.059,1.202,-4.633,.139,.126,.023)
    box(chrome,x+.059,1.223,-4.619,.12,.071,.022,(-.189,0,0))
    box(black,x+.059,1.177,-4.616,.12,.02,.021)
    for dx in [-.153,.142]:
        tube(brass,(x+dx,1.111,-4.651),(x+dx,1.111,-4.618),.023,16)
        box(black,x+dx,1.111,-4.617,.006,.021,.003)
    for a in [.062,.155]:
        box(iron,a,1.62,-4.57,.027,.036,.118)
        box(iron,a,1.645,-4.523,.027,.051,.024)
    # Armoured cord loops under the return flap.
    path=[]
    for i in range(41):
        t=i/40
        path.append((.107+.275*t-.091*sin(tau*t),1.307-.147*t-.252*sin(pi*t),-4.51+.052*sin(pi*t)-.105*t))
    line(black,path,.0145,8)
    line(chrome,[(a,b,c+.013) for a,b,c in path],.004,5)
    # A severed line alongside the intact handset cord. The copper ends
    # are visible on the push-in, just ahead of the voice on the dead phone.
    tube(iron,(.471,1.379,-4.7),(.504,1.379,-4.7),.021,12)
    line(cream,[(.494,1.379,-4.7),(.551,1.379,-4.669),(.571,1.362,-4.634),
                (.571,1.34,-4.615),(.55,1.296,-4.58)],.012)
    for s,c in [(-1,red),(1,jade)]:
        end=(.545+s*.018,1.27,-4.561)
        tube(c,(.55,1.296,-4.58),end,.0045)
        tube(brass,end,(.534+s*.023,1.251,-4.549),.0026)
    finish('diner_phone')
    # Bakelite receiver is pivoted at its upper earpiece.
    line(black,[(.108,1.474+.179*cos(i*pi/12),-4.524+.057*sin(i*pi/12)) for i in range(13)],.031,12)
    for s in [-1,1]:
        y=1.474+s*.173
        turned(black,.108,y,-4.52,[(-.079,.057),(-.045,.062),(.017,.056),(.046,.042),(.054,.022),(.054,.001)],22,pi/2)
        turned(iron,.108,y,-4.52,[(-.049,.063),(-.036,.063)],22,pi/2)
    finish('diner_receiver',(.108,1.647,-4.52))


def counter():
    bevel(h.wood,1.802,.51,0,.787,.936,7.293,.221)
    bevel(chrome,1.802,1.002,0,.876,.091,7.432,.256)
    bevel(cream,1.802,1.058,0,.873,.029,7.43,.255)
    for y in [.156,.267,.319,.782,.844,.979]:
        bevel(chrome,1.802,y,0,.805,.024,7.309,.226)
    for i in range(7):
        z=(i-3)*1.04
        turned(chrome,1.052,0,z,[(0,.161),(.041,.157),(.078,.075),(.157,.054),(.62,.05),(.66,.183),(.695,.201)],16)
        turned(chrome,1.052,0,z,[(.257,.173),(.257,.192),(.279,.19),(.279,.173),(.257,.173)],16)
        for s in [-1,1]:
            tube(chrome,(1.052,.268,z), (1.052+.173*s,.268,z),.009,6)
        turned(red,1.052,0,z,[(.689,.2),(.715,.215),(.78,.211),(.805,.182),(.812,.001)],20)
        turned(cream,1.052,0,z,[(.713,.216),(.721,.216)],20)
    for z in [-2.36,1.46]:
        caddy(1.703,1.073,z)
    mug(1.583,1.081,-.454,-1)
    # Under-counter cabinetry and pass shelf behind the stools.
    box(jade,3.155,.473,0,.628,.912,7.81)
    box(chrome,3.135,.94,0,.689,.061,7.91)
    for i in range(-5,6):
        box(iron,2.829,.451,i*.696,.026,.822,.68)
        box(jade,2.808,.451,i*.696,.034,.781,.642)
        box(chrome,2.758,.773,i*.696,.074,.025,.216)
    for y in [1.57,2.178]:
        box(chrome,3.265,y,-.22,.41,.047,4.62)
        for i in range(-4,5):
            z=i*.49-.179
            for k in range(2+(i%3)):
                turned(cream,3.22,y+.025+k*.024,z,[(0,.074),(.023,.121),(.029,.116),(.013,.005)],10)
    for z in [-3.098,2.763]:
        # Brewer and twin chrome urns.
        box(iron,3.08,1.004,z,.526,.07,.812)
        for s in [-1,1]:
            a=z+s*.192
            turned(chrome,3.088,1.04,a,[(0,.131),(.039,.172),(.39,.164),(.49,.17),(.528,.063),(.53,.001)],16)
            tube(black,(3.088,1.56,a),(3.088,1.61,a),.038)
            tube(black,(2.991,1.2,a),(2.884,1.2,a),.019)
            tube(chrome,(2.885,1.17,a),(2.885,1.276,a),.017)
            box(red,2.877,1.271,a,.059,.027,.021)
    # Mechanical till and keys.
    bevel(iron,1.835,1.126,2.482,.518,.11,.444,.036)
    bevel(jade,1.739,1.277,2.482,.289,.237,.415,.063)
    box(iron,1.592,1.292,2.482,.019,.098,.357)
    for i in range(7):
        box(cream,1.579,1.292,2.356+.041*i,.011,.063,.024)
        for j in range(3):
            box(black if i%3 else red,1.914+j*.054,1.194,2.34+.044*i,.031,.025,.033)
    finish('diner_counter')


def canopy():
    box(iron,-10.6,4.155,3.2,6.3,.451,11.8)
    for y,c in [(4.06,red),(4.286,cream)]:
        box(c,-10.6,y,3.2,6.341,.168,11.841)
    for z in [-.4,6.8]:
        bevel(iron,-10.6,.074,z,1.417,.191,3.482,.592)
        box(jade,-10.6,1.973,z,.372,3.936,.423)
        for s in [-1,1]:
            a=z+s*.942
            bevel(h.paint,-10.591,.678,a,.633,1.086,.75,.086)
            bevel(cream,-10.591,1.518,a,.677,.781,.817,.127)
            box(iron,-10.236,1.58,a,.052,.42,.572)
            for i in range(2):
                box(cream,-10.205,1.512+i*.161,a,.022,.079,.398)
            # The hose makes a hanging U between the side coupling and handle.
            for x in [-10.753,-10.416]:
                tube(iron,(x,1.423,a+s*.33),(x,1.423,a+s*.447),.045)
            line(black,[(-10.59-.164*cos(pi*t/24),1.423-.918*sin(pi*t/24),
                         a+s*(.445+.14*sin(pi*t/24))) for t in range(25)],.028,7)
            box(red,-10.334,1.355,a+s*.447,.135,.237,.077,(0,0,-.43))
            tube(chrome,(-10.304,1.428,a+s*.447),(-10.336,1.513,a+s*.314),.031)
            for y,c in [(1.2,chrome),(.241,iron)]:
                bevel(c,-10.591,y,a,.68,.069,.792,.086)
            tube(chrome,(-10.281,.802,a),(-10.246,.802,a),.167,20)
            tube(jade,(-10.246,.802,a),(-10.232,.802,a),.148,20)
            for i in range(3):
                box(cream,-10.219,.751+i*.05,a,.029,.022,.187-i*.042)
    finish('diner_fuel')


for i,z in enumerate([0,-2.57,2.57]):
    booth(z)
    if i==0:
        mug(-1.99,.807,.24)
        mug(-2.77,.807,-.194,-1)
    if i==1:
        mug(-2.161,.807,z+.163)
    finish('diner_booth_'+str(i))
recorder()
payphone()
counter()
canopy()
h.export('diner',parts)
if '--' in sys.argv:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
