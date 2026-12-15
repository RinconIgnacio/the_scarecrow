"""Additional meshes for the CC0 cast. Distances are in metres, Z up."""
from math import sin, cos, tau, exp, pi

from tempfile import TemporaryDirectory
from pathlib import Path

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def surface(name, color, rough=.43):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = rough
    return mat


def add(name, points, faces, mat, uv=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = True
    if uv:
        layer = mesh.uv_layers.new()
        for loop in mesh.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def cord(name, strands, material, sides=6):
    points, faces = [], []
    for path in strands:
        normal = Vector((0, 1, 0))
        for j, (v, r) in enumerate(path):
            tangent = (path[min(j+1,len(path)-1)][0]-path[max(j-1,0)][0]).normalized()
            across = tangent.cross(normal).normalized()
            normal = across.cross(tangent)
            start = len(points)
            for i in range(sides):
                a = tau*i/sides
                points.append(v+r*(cos(a)*normal+sin(a)*across))
                if j:
                    lo, hi = start+i, start+(i+1)%sides
                    faces.append((lo-sides,hi-sides,hi,lo))
    return add(name,points,faces,material)


def complexion(obj, injured):
    """Bake pigmentation in the head's original UVs so the marks move with the jaw."""
    mesh = obj.data
    size = 1024
    source = bpy.data.images['flesh']
    pixels = np.empty((size,size,4),'f')
    source.pixels.foreach_get(pixels.ravel())
    # Allocate more texels to the cheeks and eyes than the full body map does.
    lo = np.array([.695,.315])
    span = np.array([.31,.37])
    uv = mesh.uv_layers.active.data
    coords = np.zeros((size,size,3),'f')
    for tri in mesh.loop_triangles:
        if tri.material_index:
            continue
        a,b,c = (np.array(uv[j].uv) for j in tri.loops)
        a,b,c = ((t-lo)*size/span-.5 for t in (a,b,c))
        x0,y0 = np.maximum(np.floor(np.minimum.reduce([a,b,c])).astype(int),0)
        x1,y1 = np.minimum(np.ceil(np.maximum.reduce([a,b,c])).astype(int)+1,size)
        if x0>=x1 or y0>=y1:
            continue
        dy,dx = np.mgrid[y0:y1,x0:x1]
        dx,dy = dx-a[0],dy-a[1]
        b,c = b-a,c-a
        det = b[0]*c[1]-b[1]*c[0]
        if abs(det)<.00001:
            continue
        u,v = (dx*c[1]-dy*c[0])/det,(dy*b[0]-dx*b[1])/det
        inside = (u>=0)&(v>=0)&(u+v<=1)
        p,q,r = (np.array(mesh.vertices[i].co)*1000 for i in tri.vertices)
        coords[y0:y1,x0:x1][inside] = p+u[inside,None]*(q-p)+v[inside,None]*(r-p)
    # Keep the original texture and UVs outside the head patch.
    material = surface('Bruised' if injured else 'Weathered',(1,1,1),.63)
    mesh.materials.append(material)
    for f in mesh.polygons:
        if f.material_index==0 and all(np.all((t>=0)&(t<=1)) for j in f.loop_indices
                                       for t in [(np.array(uv[j].uv)-lo)/span]):
            for j in f.loop_indices:
                uv[j].uv = (np.array(uv[j].uv)-lo)/span
            f.material_index = len(mesh.materials)-1
    yy,xx = np.mgrid[:size,:size].astype('f')
    xx,yy = np.clip((xx+.5)*span[0]+size*lo[0]-.5,0,size-1.01),np.clip((yy+.5)*span[1]+size*lo[1]-.5,0,size-1.01)
    i,j = xx.astype(int),yy.astype(int)
    def row(k):
        return pixels[k,i]+(xx-i)[:,:,None]*(pixels[k,i+1]-pixels[k,i])
    rgba = (row(j)+(yy-j)[:,:,None]*(row(j+1)-row(j))).astype('f')
    front = coords[:,:,1]<-36
    x,y,z = coords[front].T
    rgb = rgba[front,:3]
    rng = np.random.default_rng(739)
    def noise(step):
        grid = rng.normal(0,1,(size//step+3,)*2).astype('f')
        v,u = np.nonzero(front)
        s,t = u%step/step,v%step/step
        v,u = v//step,u//step
        return (1-t)*((1-s)*grid[v,u]+s*grid[v,u+1])+t*((1-s)*grid[v+1,u]+s*grid[v+1,u+1])
    def spot(a,b,w,h):
        return np.exp(-((x-a)/w)**2-((z-b)/h)**2)
    def tint(amount,color):
        rgb[:] *= 1-amount[:,None]*np.array(color)
    def paint(amount,color):
        rgb[:] += np.clip(amount[:,None],0,1)*(np.array(color)-rgb)
    grain,fine,mottle,cloud = (noise(i) for i in [1,3,11,39])
    rgb *= np.clip(1+.066*grain+.072*fine+.054*mottle+.052*cloud,.58,1.33)[:,None]
    tint(cloud*.075+mottle*.05,[.22,.81,1])
    # Brow and eyelid occlusion, tear trough, nasolabial fold, beard shadow.
    for side,cx,cz in [(-1,-22,128),(1,49,132)]:
        d = side*(x-cx)
        tint(spot(cx,cz,25,16),[.54,.61,.57])
        tint(spot(cx,cz+7-.018*d*d,15,1.1),[.51,.55,.53])
        tint(spot(cx,cz-10+.014*(d+2)**2+.14*fine,17,1.25),[.35,.43,.38])
        tint(spot(cx,cz-13+.017*d*d,14,.72),[.18,.28,.2])
        tint(spot(cx+8*side,99,20,13),[.01,.14,.18])
        fold=20+side*(18+(85-z)*.54)
        tint(spot(fold,73,1.9,18),[.25,.31,.28])
        for slope in [-.36,-.12,.25]:
            tint(spot(cx+21*side,cz+slope*(d-12)+.27*mottle,6,.55),[.19,.23,.2])
        # Break up the brow with individual short fibres.
        brow=cz+14+.063*d-.007*(d-3)**2+.52*mottle
        weight=spot(cx,brow,23,3.7)
        tint(weight,[.89,.91,.90])
        paint(weight*(.49+.36*np.sin(6*x-3*z+fine)+.21*grain),[.012,.006,.003])
        # Trace the lower lids and tear ducts. Break the cheek shadow around
        # the zygoma and let the sideburns thin out towards the ear.
        tint(spot(cx,cz-5+.014*d*d,15,.85),[.38,.49,.45])
        tint(spot(cx-14*side,cz-1,4,2),[.14,.51,.48])
        tint(spot(cx+12*side,79+.68*d,22,11),[.23,.3,.26])
        tint(spot(cx+18*side,113-.25*d,16,15),[.01,.19,.22])
        edge = 44-.21*(z-cz)+1.6*mottle+.74*fine
        hairline = np.clip((d-edge)/8,0,1)*np.clip((z-cz+28)/25,0,1)
        paint(hairline*(.81+.21*grain),[.013,.009,.008])
    # Small sun spots, broken whiskers and vertical creases at the lip.
    paint(np.maximum(0,fine+.55*grain-1.22)*spot(13,103,72,21)*.52,[.089,.023,.011])
    tint(spot(20,37,16,4),[.37,.43,.41])
    for h in [163,169,177]:
        tint(spot(13,h+1.6*np.sin(x*.077)+.4*mottle,43,.75),[.16,.21,.2])
    lip=56+.042*(x-22)
    tint(spot(22,lip,26,1.4),[.84,.91,.93])
    tint(spot(21,lip+3,23,5),[.20,.27,.20])
    tint(spot(21,lip,23,6)*(.24+.14*np.sin(3*x+.57*z+fine)),[.13,.84,.71])
    tint(spot(21,84,20,3),[.31,.36,.32])
    beard=np.maximum.reduce([spot(16,17,67,27),spot(-34,57,18,32),
                             spot(71,60,16,34),spot(21,68,26,5)])
    beard=np.maximum(beard,spot(21,66-.009*(x-19)**2,29,5))
    tint(beard,[.53,.46,.39])
    paint(beard*np.maximum(0,-fine-.59)*.39,[.021,.013,.01])
    paint(beard*np.maximum(0,-grain-.59)*.38,[.016,.011,.01])
    tint(np.clip((z-130)/48,0,1),[.44,.46,.43])
    if injured:
        rgb[:] = rgb*.7+.3*rgb.mean(axis=1)[:,None]
        tint(spot(-22,125,32,23),[.57,.7,.62])
        tint(spot(47,129,24,19),[.52,.6,.52])
        tint(spot(-23,113,26,13),[.28,.56,.37])
        tint(spot(60,77,26,36),[.35,.54,.49])
        # Coagulation follows the right corner of the mouth. Unequal runs
        # follow gravity, keeping the lips and the other cheek legible.
        edge = 53+.54*(x-44)+1.3*np.sin(x*.58)+.65*mottle+.29*fine
        wound = spot(52,edge,20,3.4)
        bruise = spot(53,edge,24,11)
        paint(bruise*(.67+.11*cloud+.14*mottle),[.135,.021,.016])
        paint(wound*2,[.032,.002,.002])
        paint(spot(24,lip,25,2.5)*1.4,[.046,.005,.005])
        for a,b,length,width in [(-29,128,61,1.7),(-21,124,37,.82),(35,58,55,2.7),
                                  (44,56,44,1.35),(53,59,29,1.2),(62,63,18,.68)]:
            track=a+.038*(b-z)+.77*np.sin(z*.25+a)+.22*mottle
            run=np.maximum(0,1-abs(x-track)/width+.19*fine+.16*mottle)
            run*=np.clip((z-b+length)*.6,0,1)*np.clip(b-z,0,1)
            paint(run*2.7,[.103,.004,.004])
        for a,b in [(53,57),(-27,115),(29,34)]:
            paint(np.maximum(0,fine+.46*grain-1.42)*spot(a,b,22,29)*2,[.115,.007,.005])
    blend=np.clip((-y-36)/24,0,1)[:,None]
    rgba[front,:3] += (np.clip(rgb,0,1)-rgba[front,:3])*blend
    bake_color(material, rgba)
    assert sum(f.material_index==3 for f in mesh.polygons)>1000


def bake_color(material, rgba, node=None):
    height,width = rgba.shape[:2]
    name = node.image.name.split('.')[0] if node else material.name
    image=bpy.data.images.new(name,width=width,height=height,alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    # The glTF exporter otherwise stores generated opaque images as PNGs.
    with TemporaryDirectory() as directory:
        image.filepath_raw=str(Path(directory)/(name+'.jpg'))
        image.file_format='JPEG'
        image.save(quality=94)
        baked=bpy.data.images.load(image.filepath_raw)
        baked.pack()
        bpy.data.images.remove(image)
        image=baked
    if node:
        node.image=image
        return
    tree=material.node_tree
    node=tree.nodes.new('ShaderNodeTexImage')
    node.image=image
    shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    tree.links.new(node.outputs[0],shader.inputs[0])


def chest_panels():
    """Use the two retired face patches in the garment atlas for fitted twill."""
    mat = bpy.data.objects['jacket'].data.materials[0]
    tex = next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE')
    rgba = np.empty((1024,1024,4),'f')
    tex.image.pixels.foreach_get(rgba.ravel())
    rng = np.random.default_rng(452)
    z,x = np.mgrid[0:384,-256:256].astype('f')
    z = z*2.1-100
    for k,name in enumerate(['jacket','uniform']):
        mesh = bpy.data.objects[name].data
        uv = mesh.uv_layers.active.data
        for p in mesh.polygons:
            tile = tuple(int(t*8) for t in uv[p.loop_start].uv)
            if tile != (0,1+k) or p.center.y > -.025:
                continue
            for i in p.loop_indices:
                a,_,c = 1000*mesh.vertices[mesh.loops[i].vertex_index].co
                uv[i].uv = ((256+k*512+a)/1024,(640+(100+c)/2.1)/1024)
        # The thread, rain marks and tension folds stay aligned across panels.
        grit = rng.normal(0,1,x.shape)
        dirt = np.zeros_like(x)
        for w in [28,12,5,2]:
            a,b = rng.uniform(0,tau,2)
            dirt += np.sin(x/w+a+np.cos(z/w*.56))*np.cos(z/w+b)
        arm = abs(x)+.38*(z-485)+3*dirt
        seam = z-587+.33*abs(x)+.012*x+dirt
        shade = .97+.09*grit+.073*dirt+.087*np.sin(2.23*x+.97*z)
        shade -= .34*np.exp(-((arm-163)/8)**2)
        shade += .17*np.exp(-((arm-148)/13)**2)
        shade -= .31*np.exp(-(seam/4.8)**2)
        shade += .22*((abs(seam+6)<1.6)&(np.cos(.91*x)>0))
        # Keep the old back UVs and sample the cloth before the pocket shadows.
        dye = [.67,.412,.183] if not k else [.479,.379,.267]
        rgba[(k+1)*128:(k+2)*128,:128,:3] = np.clip(shade[::3,::4,None],.08,1.39)*dye
        # Contact shadows at the patch pockets, placket and narrow shirt collar.
        pocket = np.maximum(abs(abs(x)-103)-46,abs(z-410)-52)
        shade *= 1-.41*np.exp(-((pocket-3)/7)**2)
        shade *= 1-.44*np.exp(-((abs(x)-(56 if not k else 17))/13)**2)
        shade *= 1-.46*np.exp(-((z-603)/61)**2-(x/107)**2)
        shade *= 1-.27*np.clip((300-z)/285+.21*dirt,0,1)
        rgba[640:,k*512:k*512+512,:3] = np.clip(shade,.08,1.39)[:,:,None]*dye
    bake_color(mat,rgba,tex)


def workwear():
    """One continuous piece of twill from shoulder to cuff, shared by both outfits."""
    rng = np.random.default_rng(724)
    size = 448
    v,u = np.mgrid[:size,:size].astype('f')/(size-1)
    angle = u*tau
    grit = rng.normal(0,1,u.shape)
    weave = np.sin(157*angle+773*v) + np.cos(83*angle-508*v)
    dirt = np.zeros_like(u)
    for frequency in (3,7,17,32,74):
        phase = rng.uniform(0,tau)
        dirt += np.sin(angle*frequency+phase+np.sin(v*frequency*4))*np.cos(8*frequency*v+phase)
    # Dark compressed fabric beneath the arm, elbow folds, and damp cuffs.
    shade = .53 + .031*weave + .04*grit + .043*dirt
    shade -= .14*np.exp(-((v-.54-.024*np.sin(angle*2))/.095)**2)
    shade[v>.914] *= .67
    grime = np.clip(.64+1.7*(v-.97)+dirt*.18+grit*.08,0,.85)
    shade *= 1-.65*grime
    # Raised flat-felled seam, twin rows of stitches and a tarnished snap.
    seam = u-.118-.026*np.sin(4*v)
    shade -= .18*np.exp(-(seam/.009)**2)
    shade += .10*np.exp(-((seam-.014)/.007)**2)
    shoulder = v-.152-.035*np.cos(angle)
    shade -= .17*np.exp(-(shoulder/.013)**2)
    for edge,along in [(seam-.011,v),(seam+.014,v),(v-.924,u),(v-.959,u),(shoulder-.009,u)]:
        shade += np.where((abs(edge)<.0027)&(np.cos(along*58*tau)>.06),.26,0)
    pin = np.hypot((u-.178)*.72,v-.943)
    shade[pin<.016] = .041
    shade[pin<.011] = .39
    shade[(pin<.009)&(v<.941)] = .64
    rgba = np.ones((size,size,4),'f')
    rgba[:,:,:3] = np.clip(shade[:,:,None]*(1-grime[:,:,None]*[.03,.23,.38]),.013,.95)
    mat = surface('Work twill',(1,1,1),.87)
    bake_color(mat, rgba)
    return mat


def mimic():
    # Stop headlights showing through the narrow opening between the lips.
    palate = bmesh.new()
    bmesh.ops.create_uvsphere(palate,u_segments=14,v_segments=8,radius=1)
    for vert in palate.verts:
        x,y,z = vert.co
        vert.co = (.028+x*.038,-.087+y*.014,.055+z*.014)
    palate.verts.index_update()
    add('mouth',[v.co[:] for v in palate.verts],[[v.index for v in face.verts] for face in palate.faces],
        surface('Inside',(.006,.001,.001),.98))
    palate.free()
    # The torso has its own neck ring. Taper its top inside the moving jaw.
    seams = bpy.data.objects['seams'].data
    patina=seams.color_attributes.new(name='Occlusion',domain='POINT',type='BYTE_COLOR')
    for v in seams.vertices:
        x,y,z=v.co
        shade=1
        if z>.5:
            taper=max(0,min(1,(z-.635)/.106))
            v.co=(x*(1-.71*taper),y*(1-.65*taper),z-.04*taper)
            shade=.39-.17*taper
        patina.data[v.index].color=(shade,shade,shade,1)
    # Keep broad highlights off the cornea and the flat hair cards.
    for name,rough,spec in [('Eyes',.31,.24),('Hair',.82,.17)]:
        nodes=bpy.data.materials[name].node_tree.nodes
        bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        bsdf.inputs['Roughness'].default_value=rough
        bsdf.inputs['Specular IOR Level'].default_value=spec
    head = bpy.data.objects['head']
    mesh=head.data
    for j in mesh.loops:
        x,y,z=mesh.vertices[j.vertex_index].co
        neck=min(1,max(0,(.04-z)/.065))*min(1,max(0,(y+.10)/.045))
        if neck:
            color=mesh.color_attributes['Color'].data[j.index]
            color.color=(*(c*(1-.59*neck) for c in color.color[:3]),1)
    for v in mesh.vertices:
        x,y,z=v.co
        taper=min(1,max(0,-z/.078))*min(1,max(0,(y+.09)/.03))
        v.co=(x*(1-.48*taper),y*(1-.36*taper),z+.014*taper)
    copy = head.copy()
    copy.data = head.data.copy()
    copy.name = 'hollow'
    bpy.context.scene.collection.objects.link(copy)
    for obj in [head,copy]:
        complexion(obj,obj==copy)
        for vert in obj.data.vertices:
            x,y,z = vert.co
            # Keep the facial landmarks intact on both versions of Nico.
            cheek=exp(-((abs(x-.015)-.047)/.024)**2-((z-.077)/.027)**2)
            vert.co.y += (.004 if obj==copy else .002)*max(0,min(1,(-y-.025)/.06))*cheek
    deputy=head.copy()
    deputy.data=head.data.copy()
    deputy.name='deputy'
    bpy.context.scene.collection.objects.link(deputy)
    for vert in deputy.data.vertices:
        x,y,z=vert.co
        jaw=exp(-((z-.039)/.054)**2)
        vert.co.x += (x-.014)*.136*jaw
        vert.co.y -= .006*exp(-((z-.094)/.024)**2-((x-.017)/.026)**2)*min(1,max(0,-y/.09))
        vert.co.z -= .004*jaw
    # Stubble darkens towards the jaw. Tint only the officer's vertex data.
    colors=deputy.data.color_attributes['Color'].data
    for loop in deputy.data.loops:
        x,y,z = deputy.data.vertices[loop.vertex_index].co
        beard = max(exp(-((z-.061)/.007)**2-((x-.021)/.03)**4),
                    .54*exp(-((z-.017)/.026)**2)) if y<-.06 else 0
        if beard:
            colors[loop.index].color=(*(c*(1-.78*beard) for c in colors[loop.index].color[:3]),1)
    bm = bmesh.new()
    bm.from_mesh(copy.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    # The lash line sits on the upper lid. Keep both irises unobstructed.
    rng=np.random.default_rng(731)
    lashes=[]
    for side,cx,cz in [(-1,-.022,.128),(1,.048,.132)]:
        for d in np.linspace(-.011,.011,24):
            x=cx+side*d
            z=cz+.0052-.0038*(d/.012)**2
            hit=tree.ray_cast((x,-.4,z),(0,1,0))[0]
            size=rng.uniform(.0021,.0047)
            lashes.append([(hit+Vector((side*k*.0016,-size*k-.0004,k*k*.0013)),r)
                           for k,r in [(0,.00022),(.56,.00016),(1,.00003)]])
    # Vary the direction from the upright inner hairs to the swept tails.
    # Cast each control point back onto the brow, before the common pose fit.
    for side,cx,cz in [(-1,-22,128),(1,49,132)]:
        for d in rng.uniform(-21,18,35):
            root = rng.uniform(-3,1.7)
            strand = []
            for t,r in [(0,.00024),(.55,.00031),(1,.000026)]:
                u = d+t*(6+.16*d)
                x = cx+side*u
                z = cz+14+.063*u-.007*(u-3)**2+root+t*(1.25-.13*d)+sin(pi*t)
                hit = tree.ray_cast((x*.001,-.4,z*.001),(0,1,0))[0]
                hit.y -= .0002+.0011*sin(pi*t)
                strand.append((hit,r))
            lashes.append(strand)
    cord('lashes',lashes,surface('Lashes',(.016,.008,.006),.84),3)
    sutures=[]
    for x,lean in [(.042,-.002),(.048,.002),(.054,-.003),(.063,-.002)]:
        z=.05+.54*(x-.044)+.0013*sin(x*580)
        strand=[]
        for i in range(9):
            t=i/8
            hit=tree.ray_cast((x+lean*(2*t-1),-.4,z+.012*(t-.5)),(0,1,0))[0]
            if not hit or hit.y>-.07:
                # Avoid dropping a loop inside the opening between the lips.
                hit=min((p for dz in (-.003,.003,-.006,.006)
                         if (p:=tree.ray_cast((x+lean*(2*t-1),-.4,z+.012*(t-.5)+dz),(0,1,0))[0])),key=lambda p:p.y)
                hit.z=z+.012*(t-.5)
            assert hit and hit.y<-.07, (x,t,hit)
            hit.y += .00055-.00225*sin(t*pi)**.55
            strand.append((hit,.00053))
        sutures.append(strand)
    cord('stitches',sutures,surface('Thread',(.029,.016,.012),.36))


def neutral_pose():
    """Undo the Traveler's baked head turn before the game animates the neck."""
    # The source pose blends into the neck through the jaw. Fit a series of
    # horizontal sections, in mm, through the chin, lips, nose and eye sockets.
    # Each row holds height, lateral offset at the skull axis, and yaw.
    sections = np.array([
        (-70, 0, 0), (-15, -4, .21), (15, 9, .14), (40, 13, .148),
        (65, 13, .153), (85, 10, .157), (105, 7, .11),
        (130, 7.4, .073), (160, 6, .05), (200, 7, .027), (260, 7, 0)
    ])
    for name in ['head', 'hollow', 'deputy', 'mouth', 'lashes', 'stitches', 'temple']:
        mesh = bpy.data.objects[name].data
        hair = {i for f in mesh.polygons if mesh.materials[f.material_index].name=='Hair'
                for i in f.vertices}
        for vert in mesh.vertices:
            x, y, z = vert.co * 1000
            axis = np.interp(z, sections[:,0], sections[:,1])
            yaw = np.interp(z, sections[:,0], sections[:,2])
            x -= axis
            x, y = x*cos(yaw)+y*sin(yaw), y*cos(yaw)-x*sin(yaw)
            z -= .05*x*min(1,max(0,(z+25)/105))
            # Set back the mouth beneath the nose and soften the long chin.
            front = min(1,max(0,(-y-57)/55))
            y += front*(10*exp(-((z-56)/33)**2)+4*exp(-((z-14)/21)**2))
            z += 10*front*exp(-((z-4)/46)**2)
            # Relax the upper lid and bring the brow bone forward.
            brow = exp(-((abs(x)-35)/24)**2)*front
            y -= 3*brow*exp(-((z-146)/9)**2)
            z -= 1.55*brow*exp(-((z-135)/4.3)**2)
            x *= 1+.069*front*exp(-((z-32)/26)**2)
            # Keep the hair cards just clear of the scalp above both ears.
            if vert.index in hair:
                x *= 1+.055*exp(-((z-149)/42)**2-(y/52)**2)
            if name=='lashes':
                z -= .8
            vert.co = (.0009*x,.00095*y,.001*z)
        mesh.update()


def bindings():
    strands = []
    for s in (-1,1):
        for j in range(5):
            path = []
            for i in range(25):
                a = tau*i/24
                x = s*(.765+.008*(j-2)+.018*sin(a+j))
                path.append((Vector((x,.102-.16*cos(a),.635+.048*x+.084*sin(a))),.005))
            strands.append(path)
        for j in [0,1]:
            strands.append([(Vector((s*(.76+.015*sin(i+j)), -.038+.008*i, .61-i*(.027+j*.012))),.004)
                            for i in range(7)])
    cord('bindings',strands,surface('Hemp',(.22,.119,.046),.88),5)


def stains():
    """Project the blood onto the actual polygons so it bends with each part."""
    rng = np.random.default_rng(9021)
    size = 384
    v,u = np.mgrid[:size,:size].astype('f')/(size-1)

    def texture(name, blots, runs, spray, pool=False):
        field = -np.ones_like(u)
        grain = rng.normal(0,1,u.shape).astype('f')
        for x,y,rx,ry in blots:
            field = np.maximum(field,1-((u-x)/rx)**2-((v-y)/ry)**2)
        noise = np.zeros_like(u)
        for f in (15,36,85,180,354):
            a,b = rng.uniform(0,tau,2)
            noise += (.135 if f<40 else .065)*np.sin(f*u+a+np.sin(f*v+b))*np.cos(f*v+b)
        field += noise + grain*.04
        for x,y,length,width in runs:
            t = np.clip((y-v)/length,0,1)
            x0 = x + t*(.005*np.sin(24*v+x*230)+.002*np.sin(83*v)+rng.uniform(-.04,.04))
            r = width*(1.55-t+.18*np.sin(60*v+150*x))
            field = np.maximum(field,1-((u-x0)/r)**2-((v-y+t*length)/r)**2+noise)
            field = np.maximum(field,1-((u-x0)/(width*1.1))**2-((v-y+length)/(width*1.55))**2)
        for x,y,count,spread in spray:
            for _ in range(count):
                a,b = rng.normal((x,y),spread)
                r = min(6,.42+rng.exponential(1.17))
                i,j = int(a*size),int(b*size)
                area = np.s_[max(0,j-20):j+21,max(0,i-20):i+21]
                if not (0<i<size and 0<j<size):
                    continue
                d = ((u[area]-a)*size/r)**2+((v[area]-b)*size/(r*rng.uniform(.7,1.9)))**2
                field[area] = np.maximum(field[area],1-d+noise[area])
        wet = np.clip(field*.7+.3*noise+grain*.05,0,1)
        color = np.empty((*u.shape,4),dtype='f')
        color[:,:,:3] = [.125,.047,.029]+wet[:,:,None]*[.25,.017,.016]
        color[:,:,3] = np.clip(field*6,0,1)
        if pool:
            color[:,:,3] *= np.clip(np.minimum.reduce([u,v,1-u,1-v])*32-1,0,1)
        color[color[:,:,3]==0] = 0
        image = bpy.data.images.new(name,width=size,height=size,alpha=True)
        image.pixels.foreach_set(color.ravel())
        image.pack()
        mat = surface('Blood_'+name,(1,1,1),.28)
        shader = next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = image
        for channel in ['Color','Alpha']:
            mat.node_tree.links.new(node.outputs[channel],shader.inputs['Base Color' if channel=='Color' else channel])
        return mat

    def project(name, obj, mat, bounds):
        mesh = bpy.data.objects[obj].data
        x0,z0,w,h = bounds
        coords, faces, uv, indices = [], [], [], {}
        for p in mesh.polygons:
            x,y,z = p.center
            if y>-.03 or not (x0<x<x0+w and z0<z<z0+h):
                continue
            face = []
            for i in p.vertices:
                if i not in indices:
                    indices[i] = len(coords)
                    vert = mesh.vertices[i]
                    # Skin on the original capture mesh has reversed winding.
                    co = vert.co+Vector((0,-.00065,0))
                    coords.append(co)
                    uv.append(((co.x-x0)/w,(co.z-z0)/h))
                face.append(indices[i])
            faces.append(face)
        add(name,coords,faces,mat,uv)

    injury = texture('temple',[(.28,.69,.124,.18),(.19,.74,.13,.1),(.59,.328,.084,.049)],
                     [(.3,.59,.41,.017),(.37,.72,.28,.009),(.55,.345,.39,.018),(.6,.32,.19,.01)],
                     [(.38,.56,290,.18)])
    project('temple','head',injury,(-.09,-.02,.2,.218))
    for obj, name, x in [('jacket','bib',.36),('upper','soaked',.63)]:
        mat = texture(name,[(x,.79,.24,.163),(.48,.91,.091,.178),(x-.02,.637,.141,.112)],
                      [(rng.normal(x,.114),rng.uniform(.72,.85),rng.uniform(.2,.83),rng.uniform(.002,.013))
                       for _ in range(24)],[(x,.67,750,.183),(.59,.43,245,.147)])
        project(name,obj,mat,(-.24,-.09,.48,.8))
    pool = texture('pool',[(.48,.51,.34,.31),(.73,.4,.16,.21),(.31,.61,.17,.19),(.39,.27,.12,.132)],
                   [(.33,.51,.39,.018),(.58,.54,.31,.052)],[(.47,.49,360,.225)],True)
    add('pool',[(-.725,-.55,0),(.725,-.55,0),(.725,.55,0),(-.725,.55,0)],
        [(0,1,2,3)],pool,[(0,0),(1,0),(1,1),(0,1)])
