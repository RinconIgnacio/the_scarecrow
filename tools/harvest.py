"""Additional meshes for the CC0 cast. Distances are in metres, Z up."""
from math import sin, cos, tau, exp
import random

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


def mimic():
    rng = random.Random(273)
    head = bpy.data.objects['head']
    copy = head.copy()
    copy.data = head.data.copy()
    copy.name = 'hollow'
    bpy.context.scene.collection.objects.link(copy)
    # Stretch the chin, hollow the cheeks and pull one side higher.
    for v in copy.data.vertices:
        x,y,z = v.co
        mask = min(1,max(0,(-y-.026)/.06))
        jaw = mask*exp(-((z-.026)/.046)**2)
        v.co.z -= (.022-.17*x)*jaw
        v.co.x += .001*jaw
        v.co.y += .011*mask*exp(-((abs(x-.012)-.046)/.02)**2-((z-.078)/.032)**2)
    bm = bmesh.new()
    bm.from_mesh(copy.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()

    def skin(x,z,offset):
        hit = tree.ray_cast((x,-.4,z),(0,1,0))[0]
        # The original lip seam is open. Bridge it to the surrounding skin.
        if hit is None or hit.y > -.06:
            hit = min((h for dz in (-.004,.004,-.009,.009)
                       if (h := tree.ray_cast((x,-.4,z+dz),(0,1,0))[0])),key=lambda h:h.y)
        assert hit.y < -.045, (x,z,hit)
        return Vector((x,hit.y-offset,z))

    def lip(t, side):
        x = .019+.054*t
        z = .039+.048*t*t+.008*t+.0012*sin(13*t)+side*.016*(1-t*t)
        return skin(x,z,.0025)

    # Curved dark palate inset between two folds of torn lip.
    rim = [[(lip(i/28,s),.0023+.0013*cos(i*.13)**2) for i in range(-28,29)] for s in [-1,1]]
    cord('grin',rim,surface('Gums',(.115,.005,.009),.24))
    points, faces = [], []
    for i in range(57):
        a,b = (path[i][0] for path in rim)
        for j in range(7):
            p = a.lerp(b,j/6)
            p.y = min(p.y, tree.ray_cast((p.x,-.4,p.z),(0,1,0))[0].y-.0015)
            points.append(p)
            if i and j:
                k = len(points)-1
                faces.append((k-8,k-1,k,k-7))
    add('palate',points,faces,surface('Abyss',(.004,.0004,.001)))
    teeth, thread, drops = [], [], []
    for s in [-1,1]:
        for i in range(-6,7):
            t = (i+.18*s)/7.7
            start = lip(t,s)
            start.y -= .001
            length = rng.uniform(.007,.015)*(1-.7*t*t)
            width = rng.uniform(.0026,.00385)
            lean = rng.uniform(-.0018,.0018)
            teeth.append([(start+Vector((lean*k,-.001*sin(k*3),-s*k*length)),width*w)
                          for k,w in [(0,.78),(.27,1),(.86,.86),(1,.48),(1.02,0)]])
        for i in range(4):
            t = s*(.45+i*.141)
            a,b = lip(t,-1),lip(t+rng.uniform(-.16,.13),1)
            a.z -= .005
            b.z += .006
            thread.append([(skin(p.x,p.z,-.001+.009*sin(tau*k/12)**.6),.0011)
                           for k in range(7) for p in [a.lerp(b,k/6)]])
        a = lip(.32*s,-1)
        for x in [a.x,a.x+.004]:
            length = rng.uniform(.022,.063)
            drops.append([(Vector((x,a.y-.002,a.z-k*length)),r) for k,r in
                          [(0,.002),(.25,.001),(.87,.0006),(.95,.0016),(1,0)]])
    cord('teeth',teeth,surface('Enamel',(.58,.42,.23),.29),8)
    cord('stitches',thread,surface('Twine',(.31,.19,.075)))
    cord('drips',drops,surface('Clot',(.21,.003,.005),.17))

    def sockets(name, material, rx, rz, depth):
        pts, faces = [], []
        for x,z in [(-.021,.128),(.048,.133)]:
            for j in range(5):
                for i in range(24):
                    a = tau*i/24
                    p = skin(x+rx*j/4*cos(a),z+rz*j/4*sin(a)+.001*sin(a*3)*j/4,depth+.002*(1-j/4))
                    pts.append(p)
                    if j:
                        k = len(pts)-1
                        q = k+1 if i<23 else k-23
                        faces.append((k-24,k,q,q-24))
        add(name,pts,faces,material)
    sockets('sockets',surface('AbyssEyes',(.001,.001,.001),.38),.021,.012,.001)
    sockets('glints',surface('Glint',(.92,.78,.45)),.0024,.003,.004)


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
                r = min(10,1+rng.exponential(1.8))
                i,j = int(a*size),int(b*size)
                area = np.s_[max(0,j-20):j+21,max(0,i-20):i+21]
                if not (0<i<size and 0<j<size):
                    continue
                d = ((u[area]-a)*size/r)**2+((v[area]-b)*size/(r*rng.uniform(.7,1.9)))**2
                field[area] = np.maximum(field[area],1-d+noise[area])
        wet = np.clip(field*.7+.3*noise+grain*.05,0,1)
        color = np.empty((*u.shape,4),dtype='f')
        color[:,:,:3] = [.17,.028,.024]+wet[:,:,None]*[.38,.018,.025]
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

    face = texture('weeping',[(.355,.68,.113,.075),(.708,.71,.116,.083),
                              (.587,.277,.22,.133),(.338,.362,.117,.095),(.745,.418,.117,.111)],
                   [(x,y,rng.uniform(.15,y+.01),rng.uniform(.005,.024))
                    for x,y in [(.32,.69),(.36,.68),(.4,.69),(.68,.7),(.735,.71),(.78,.7),
                                (.33,.36),(.51,.29),(.54,.26),(.66,.3),(.77,.4)]],
                   [(.49,.34,390,.147),(.68,.65,135,.095)])
    project('weeping','hollow',face,(-.09,-.02,.2,.218))
    injury = texture('temple',[(.28,.69,.124,.18),(.19,.74,.13,.1),(.59,.328,.084,.049)],
                     [(.3,.59,.41,.017),(.37,.72,.28,.009),(.55,.345,.39,.018),(.6,.32,.19,.01)],
                     [(.38,.56,290,.18)])
    project('temple','head',injury,(-.09,-.02,.2,.218))
    for obj, name, x in [('jacket','bib',.36),('upper','soaked',.63)]:
        mat = texture(name,[(x,.79,.24,.163),(.48,.91,.124,.155),(x-.02,.637,.141,.112)],
                      [(rng.normal(x,.114),rng.uniform(.72,.85),rng.uniform(.2,.83),rng.uniform(.004,.022))
                       for _ in range(24)],[(x,.67,750,.183),(.59,.43,245,.147)])
        project(name,obj,mat,(-.24,-.09,.48,.8))
    pool = texture('pool',[(.48,.51,.34,.31),(.73,.4,.16,.21),(.31,.61,.17,.19),(.39,.27,.12,.132)],
                   [(.33,.51,.39,.018),(.58,.54,.31,.052)],[(.47,.49,360,.225)],True)
    add('pool',[(-.725,-.55,0),(.725,-.55,0),(.725,.55,0),(-.725,.55,0)],
        [(0,1,2,3)],pool,[(0,0),(1,0),(1,1),(0,1)])
