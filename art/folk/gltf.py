"""A glTF writer like the one in ../her/kitpaint.py, with two things more: shade per point (COLOR_0) and other faces (morph targets). Bones have no rotation at rest."""
import json, struct, io
import numpy as np
def write(file, bones, prims, images, materials, extras=None):
    """bones [(name, parent or -1, head)]; prims [dict(name, pos, nor, uv (v up), col, tri, joints, weights, mat, targets {name: moves})], glTF axes; images {name: png}; materials: glTF dicts naming images"""
    j = dict(asset=dict(version='2.0'), scene=0, buffers=[], bufferViews=[], accessors=[], nodes=[], meshes=[], images=[], textures=[], materials=[], samplers=[{}]); B = io.BytesIO(); names = list(images)
    def view(b): B.write(b'\0' * (-B.tell() % 4)); j['bufferViews'].append(dict(buffer=0, byteOffset=B.tell(), byteLength=len(b))); B.write(b); return len(j['bufferViews']) - 1
    def acc(a, t, c, box=False, norm=False): a = np.ascontiguousarray(a); d = dict(bufferView=view(a.tobytes()), componentType=c, count=len(a), type=t); d |= dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if box else {}; d |= dict(normalized=True) if norm else {}; j['accessors'].append(d); return len(j['accessors']) - 1
    for k in names: j['images'].append(dict(name=k, mimeType='image/png', bufferView=view(images[k]))); j['textures'].append(dict(source=len(j['images']) - 1, sampler=0))
    fix = lambda o: {k: dict(index=names.index(v)) if k.endswith('Texture') else fix(v) if isinstance(v, dict) else v for k, v in o.items()}; j['materials'] = [fix(m) for m in materials]
    for n, p, h in bones: j['nodes'].append(dict(name=n, translation=(np.array(h) - (np.array(bones[p][2]) if p >= 0 else 0)).tolist()))
    for i, (_, p, _) in enumerate(bones): p >= 0 and j['nodes'][p].setdefault('children', []).append(i)
    ib = np.tile(np.eye(4, dtype='f4'), (len(bones), 1, 1)); ib[:, 3, :3] = -np.array([b[2] for b in bones], 'f4'); j['skins'] = [dict(joints=list(range(len(bones))), inverseBindMatrices=acc(ib.reshape(-1, 16), 'MAT4', 5126))]; roots = [i for i, b in enumerate(bones) if b[1] < 0]
    for p in prims:
        at = dict(POSITION=acc(p['pos'].astype('f4'), 'VEC3', 5126, True), NORMAL=acc(p['nor'].astype('f4'), 'VEC3', 5126), TEXCOORD_0=acc(np.stack([p['uv'][:, 0], 1 - p['uv'][:, 1]], 1).astype('f4'), 'VEC2', 5126), JOINTS_0=acc(p['joints'].astype('u1'), 'VEC4', 5121), WEIGHTS_0=acc(p['weights'].astype('f4'), 'VEC4', 5126), COLOR_0=acc((np.clip(np.c_[p['col'], np.ones(len(p['col']))], 0, 1) * 255 + .5).astype('u1'), 'VEC4', 5121, norm=True)); g = dict(attributes=at, indices=acc(p['tri'].astype('u4').reshape(-1), 'SCALAR', 5125), material=p['mat']); m = dict(name=p['name'], primitives=[g])
        if p.get('targets'): g['targets'] = [dict(POSITION=acc(t.astype('f4'), 'VEC3', 5126, True)) for t in p['targets'].values()]; m |= dict(weights=[0] * len(g['targets']), extras=dict(targetNames=list(p['targets'])))
        j['meshes'].append(m); j['nodes'].append(dict(name=p['name'], mesh=len(j['meshes']) - 1, skin=0)); roots.append(len(j['nodes']) - 1)
    j['nodes'][0]['extras'] = extras or {}; j['scenes'] = [dict(nodes=roots)]; j['buffers'] = [dict(byteLength=B.tell())]; s = json.dumps(j).encode(); s += b' ' * (-len(s) % 4); b = B.getvalue(); b += b'\0' * (-len(b) % 4); open(file, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(b)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(b), 0x004E4942) + b)
