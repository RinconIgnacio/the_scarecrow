"""Ines without clothes: MakeHuman's CC0 base mesh and morphs, read straight from the files of the MPFB add-on on this Mac.
human() -> dict: v (n,3) metres, Z up, facing -Y; faces [(verts, uvs)]; uv; group {name: vertex ids}; bone {name: (head, tail, parent)}; w {bone: {vertex: weight}}"""
import gzip, json, os, glob
import numpy as np
M = os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/user_default/mpfb/data')
SHAPE = { # who she is: a woman of 31, average build, a bit strong in the arms from lifting parcels
  'macrodetails/caucasian-female-young': .75, 'macrodetails/caucasian-female-old': .10, 'macrodetails/asian-female-young': .15,
  'macrodetails/universal-female-young-averagemuscle-averageweight': .66, 'macrodetails/universal-female-young-maxmuscle-averageweight': .12, 'macrodetails/universal-female-young-averagemuscle-minweight': .12, 'macrodetails/universal-female-old-averagemuscle-averageweight': .10,
  'chin/chin-width-incr': .15, 'nose/nose-hump-incr': .25, 'cheek/l-cheek-volume-decr': .35, 'cheek/r-cheek-volume-decr': .35, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3,
  'eyes/l-eye-bag-incr': .5, 'eyes/r-eye-bag-incr': .5, 'eyes/l-eye-height2-decr': .25, 'eyes/r-eye-height2-decr': .25, 'mouth/mouth-scale-horiz-incr': .1, 'eyebrows/eyebrows-trans-down': .2,
}
def target(name, n):
    out = np.zeros((n, 3))
    f = f'{M}/targets/{name}.target.gz'
    if not os.path.exists(f): print('no target', name); return out
    for l in gzip.open(f, 'rt'):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split(); out[int(i)] = float(x), float(y), float(z)
    return out
def human(tall=1.70):
    V, U, F, group, g = [], [], [], {}, None
    for l in open(M + '/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': U.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            q = [t.split('/') for t in p[1:]]; F.append((g, [int(t[0]) - 1 for t in q], [int(t[1]) - 1 for t in q])); group.setdefault(g, set()).update(F[-1][1])
    v = np.array(V); u = np.array(U); n = len(v)
    for k, a in SHAPE.items(): v = v + a * target(k, n)
    b = v[sorted(group['body'])]; k = tall / (b[:, 1].max() - b[:, 1].min()); v = (v - [0, b[:, 1].min(), 0]) * k; v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    rig = json.load(open(M + '/rigs/standard/rig.game_engine.json')); wt = json.load(open(M + '/rigs/standard/weights.game_engine.json'))['weights']; rig = rig.get('bones', rig)
    def at(e):
        s = e['strategy']
        if s == 'CUBE': return v[sorted(group[e['cube_name']])].mean(0)
        if s == 'VERTEX': return v[e['vertex_index']]
        return v[e['vertex_indices']].mean(0)
    bone = {k: (at(b['head']), at(b['tail']), b['parent']) for k, b in rig.items()}
    return dict(v=v, uv=u, faces=F, group={k: sorted(s) for k, s in group.items()}, bone=bone, w={k: {i: x for i, x in l} for k, l in wt.items()})
if __name__ == '__main__':
    h = human(); print(h['v'][h['group']['body']].min(0), h['v'][h['group']['body']].max(0)); print([k for k in h['group'] if not k.startswith('joint')]); print({k: (b[0].round(2).tolist(), b[1].round(2).tolist(), b[2]) for k, b in h['bone'].items()})
