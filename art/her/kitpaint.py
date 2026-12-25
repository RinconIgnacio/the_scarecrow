"""Painting without Blender: noise in space, triangles into a map, heights into bumps, and a small glTF writer whose bones have no rotation at rest."""
import json, struct, io
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter, zoom, distance_transform_edt
from PIL import Image
def noise(P, freq, seed=0, octaves=1):
    out = 0; amp = 1; tot = 0
    for o in range(octaves):
        g = np.random.default_rng(seed * 31 + o).random((32, 32, 32)).astype('f4') * 2 - 1; q = np.asarray(P, 'f4') * freq * 2 ** o + 7.3 * o; q = q.reshape(-1, q.shape[-1]).T
        if q.shape[0] == 2: q = np.vstack([q, np.zeros(q.shape[1], 'f4')])
        i = np.floor(q); f = q - i; q = i + f * f * (3 - 2 * f); out = out + amp * map_coordinates(g, q % 32, order=1, mode='grid-wrap').reshape(np.shape(P)[:-1]); tot += amp; amp *= .5
    return out / tot
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * (k[..., None] if np.ndim(b) != np.ndim(k) or np.shape(b) != np.shape(k) else k)
lin = lambda c: np.where((c := np.asarray(c, 'f4') / 255) < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where((c := np.clip(c, 0, 1)) < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def raster(uv, tri, attr, w, h):
    """uv (n,2) 0..1 with v up, tri (m,3), attr (n,k): the attributes painted into an h x w map, and which pixels were hit."""
    out = np.zeros((h, w, attr.shape[1]), 'f4'); hit = np.zeros((h, w), bool); p = np.stack([uv[:, 0] * w - .5, (1 - uv[:, 1]) * h - .5], 1)
    for t in tri:
        a, b, c = p[t]; x0, y0 = np.maximum(np.floor(p[t].min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(p[t].max(0)).astype(int) + 2, [w, h])
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1; m = (l0 > -.02) & (l1 > -.02) & (l2 > -.02)
        out[Y[m], X[m]] = l0[m][:, None] * attr[t[0]] + l1[m][:, None] * attr[t[1]] + l2[m][:, None] * attr[t[2]]; hit[Y[m], X[m]] = True
    return out, hit
def bleed(img, hit):
    """Colour runs past the edge of every island, so nothing dark shows on a seam."""
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True); return img[i[0], i[1]]
def bumps(H, mu, mv=None):
    """Heights in metres, mu/mv metres per pixel -> slope along u and along v (v up)."""
    gy, gx = np.gradient(H); return gx / mu, -gy / (mv if mv is not None else mu)
pack = lambda n: (np.clip(n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5, 0, 1) * 255 + .5).astype('u1')
def normals(v, tri):
    n = np.zeros_like(v); f = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    for k in range(3): np.add.at(n, tri[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def glb(file, bones, prims, images, materials, extras=None):
    """bones [(name, parent index or -1, head)]; prims [dict(pos, nor, uv, tri, joints, weights, mat, name)] in glTF axes; images {name: png bytes}; materials: glTF dicts that name images."""
    j = dict(asset=dict(version='2.0'), scene=0, buffers=[], bufferViews=[], accessors=[], nodes=[], meshes=[], images=[], textures=[], materials=[], samplers=[{}]); B = io.BytesIO()
    def view(b): 
        while B.tell() % 4: B.write(b'\0')
        j['bufferViews'].append(dict(buffer=0, byteOffset=B.tell(), byteLength=len(b))); B.write(b); return len(j['bufferViews']) - 1
    def acc(a, t, c, box=False): 
        a = np.ascontiguousarray(a); d = dict(bufferView=view(a.tobytes()), componentType=c, count=len(a) if t != 'SCALAR' else a.size, type=t)
        if box: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        j['accessors'].append(d); return len(j['accessors']) - 1
    names = list(images)
    for k in names: j['images'].append(dict(name=k, mimeType='image/png', bufferView=view(images[k]))); j['textures'].append(dict(source=len(j['images']) - 1, sampler=0))
    def fix(o): return {k: (dict(index=names.index(v), **({'scale': 1} if k == 'normalTexture' else {})) if k.endswith('Texture') else fix(v) if isinstance(v, dict) else v) for k, v in o.items()}
    j['materials'] = [fix(m) for m in materials]
    for n, p, h in bones: j['nodes'].append(dict(name=n, translation=(np.array(h) - (np.array(bones[p][2]) if p >= 0 else 0)).tolist()))
    for i, (n, p, h) in enumerate(bones):
        if p >= 0: j['nodes'][p].setdefault('children', []).append(i)
    roots = [i for i, b in enumerate(bones) if b[1] < 0]
    if bones:
        ib = np.tile(np.eye(4, dtype='f4'), (len(bones), 1, 1)); ib[:, 3, :3] = -np.array([b[2] for b in bones], 'f4'); j['skins'] = [dict(joints=list(range(len(bones))), inverseBindMatrices=acc(ib.reshape(-1, 16), 'MAT4', 5126))]
    by = {}
    for p in prims:
        at = dict(POSITION=acc(p['pos'].astype('f4'), 'VEC3', 5126, True), NORMAL=acc(p['nor'].astype('f4'), 'VEC3', 5126), TEXCOORD_0=acc(np.stack([p['uv'][:, 0], 1 - p['uv'][:, 1]], 1).astype('f4'), 'VEC2', 5126))
        if 'joints' in p: at.update(JOINTS_0=acc(p['joints'].astype('u1'), 'VEC4', 5121), WEIGHTS_0=acc(p['weights'].astype('f4'), 'VEC4', 5126))
        if p['name'] not in by: by[p['name']] = len(j['meshes']); j['meshes'].append(dict(name=p['name'], primitives=[])); j['nodes'].append(dict(name=p['name'], mesh=by[p['name']], **({'skin': 0} if 'joints' in p else {}))); roots.append(len(j['nodes']) - 1)
        j['meshes'][by[p['name']]]['primitives'].append(dict(attributes=at, indices=acc(p['tri'].astype('u4').reshape(-1), 'SCALAR', 5125), material=p['mat']))
    j['scenes'] = [dict(nodes=roots, extras=extras or {})]; j['buffers'] = [dict(byteLength=B.tell())]
    if not j['samplers']: del j['samplers']
    if bones and extras: j['nodes'][0]['extras'] = extras
    s = json.dumps(j).encode(); s += b' ' * (-len(s) % 4); b = B.getvalue(); b += b'\0' * (-len(b) % 4)
    open(file, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(b)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(b), 0x004E4942) + b)
def png(a): f = io.BytesIO(); Image.fromarray(a).save(f, 'PNG', compress_level=1); return f.getvalue()
def top4(W):
    """(n, bones) weights -> the four strongest, adding up to one."""
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = np.where(w < .01, 0, w); return i, w / np.maximum(w.sum(1, keepdims=True), 1e-9)
yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)  # Blender axes to glTF
