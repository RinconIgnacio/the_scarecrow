"""Shoes, buttons, ties and belts on what folk.py cut, their skin turned into cotton gloves and stockings, and all of it with few triangles: python sew.py id ... -> out/id.fine.pkl, and a picture"""
from folk import *
import json, outfit, thin
from outfit import dresses, wy, eul, Y, basis, put
from things import Part, tube, hands, BI, BONES, grid
MAN, BODIES = 4700, dict(suit=4700, vest=4700, cardi=4900, blouse=4900, father=4300, mother=5200, beto=3700, sing1=4300, sing2=4300, sing3=4300)
outfit.A = A; thin.ROUNDS = 3; thin.WANT.update(BODIES); thin.OWN.update({k: dict(skirt=2.2, trousers=1.8) for k in IDS}); outfit.SKIN.update({k: (1.62, 1.56, 1.40) for k in IDS}); outfit.LEATHER.update({k: (.30, .25, .22) for k in IDS}); outfit.LEATHER.update(beto=(.62, .44, .30), mother=(.24, .22, .22), cardi=(.34, .22, .18))
outfit.WOOL |= {(k, n) for k, n in (('suit', 'jacket'), ('suit', 'trousers'), ('vest', 'vest'), ('vest', 'trousers'), ('cardi', 'jacket'), ('father', 'trousers'), ('mother', 'shawl'), ('sing1', 'jacket'), ('sing1', 'trousers'), ('sing2', 'jacket'), ('sing3', 'vest'), ('sing3', 'trousers'))}
outfit.DENS.update({(k, n): v for k, l in dict(suit=dict(trousers=.55, shirt=.8), vest=dict(trousers=.55), cardi=dict(skirt=.5), blouse=dict(skirt=.5), father=dict(trousers=.55), mother=dict(skirt=.5, blouse=.8), beto=dict(jacket=1.05), sing1=dict(trousers=.5, jacket=.7, shirt=.8), sing2=dict(skirt=.45, jacket=.7, blouse=.8), sing3=dict(trousers=.5, shirt=.75, vest=.75)).items() for n, v in l.items()})
def tie(o, layer, piece, long=.30, wide=.034, paint='tie'):
    """A knot and what hangs from it, laid on his shirt"""
    q = o.L_[layer]; i = q.isle == q.pieces.index(piece); v1 = q.uv[np.unique(q.F[i])]; top = v1[abs(v1[:, 0]) < .012][:, 1].max() - .004; P, U = [], []
    for s in np.linspace(0, 1, 13):
        w = wide * (.62 + .5 * s) / 2 if s < .93 else wide * .56 * (1 - s) / .07; w = max(w, .0006)
        for k in (-1, -.5, .5, 1): p, n, _ = o.on_cloth(layer, piece, k * w, top - s * long, 'photo', .0075 - .0035 * (abs(k) > .7)); P.append(p); U.append((k * w, -s * long))
    o.add('tie', ({'photo': np.array(P)}, grid(np.array(P).reshape(13, 4, 3), np.array(U).reshape(13, 4, 2), True)[1], np.array(U)), 'chest', kind='cloth', paint=f'{o.id}.tie', dens=1.3); p, n, _ = o.on_cloth(layer, piece, 0, top + .004, 'photo', .010)
    a = np.linspace(0, 2 * np.pi, 9); K = np.array([[p + V(np.cos(b) * r, y, 0) + n * (np.sin(b) * .008) for b in a] for y, r in ((.013, .0165), (.004, .0155), (-.011, .0095), (-.016, .0075))]); g = grid(K[::-1], np.array([[(b * .012 - .04, y) for b in a] for y in (-.016, -.011, .004, .013)])); o.add('tieknot', ({'photo': g[0]}, g[1], g[2]), 'chest', kind='cloth', paint=f'{o.id}.tie', dens=1.3)
def row(o, layer, piece, u, lo, hi, n, r=.0085, paint='horn'): o.buttons(layer, piece, [(u, lo + (hi - lo) * i / (n - 1)) for i in range(n)], r, paint)
def painted(o, layer, piece, r, paint): lo, hi = span(o, layer, piece); o.buttons(layer, piece, [(0, y) for y in hi - .125 - .078 * np.arange(12) if y > lo + .03], r, paint) # where the paint has its buttonholes
def span(o, layer, piece): q = o.L_[layer]; v = q.uv[np.unique(q.F[q.isle == q.pieces.index(piece)])]; m = abs(v[:, 0]) < .02; return v[m, 1].min(), v[m, 1].max()
def man(id, layer='jacket', piece='jF', n=3, neck='tie', belt=True):
    @dresses(id)
    def _(o, h, T):
        o.shoes('shoe', point=.006); lo, hi = span(o, layer, piece); row(o, layer, piece, .006, hi - .045 - .095 * (n - 1) if n < 5 else lo + .03, hi - .025, n, .0095 if layer == 'jacket' else .0068)
        if neck == 'tie': tie(o, 'shirt', 'sF')
        if neck == 'bow': c = [o.on_cloth('shirt', 'sF', 0, span(o, 'shirt', 'sF')[1] - .002, 'photo', .012)]; o.bow('tie', lambda p: c[0][0], {p: c[0][1] for p in T}, 'chest', .046, .038, 0)
man('suit'); man('sing1'); man('vest', 'vest', 'vF', 5, 'bow'); man('sing3', 'vest', 'vF', 5, 'tie')
@dresses('father')
def _(o, h, T): # braces over his shirt, held by a belt nobody needs
    o.shoes('shoe'); lo, hi = span(o, 'shirt', 'sF'); painted(o, 'shirt', 'sF', .0062, 'pearl')
    for k in (-1, 1):
        s = np.linspace(0, 1, 15); P, U = [], []
        for t in s:
            for w in (-.5, 0, .5): p, n, _ = o.on_cloth('shirt', 'sF', k * (.062 + .012 * t) + w * .032, lo + .01 + t * (hi - lo + .015), 'photo', .0055); P.append(p); U.append((w * .032, t * (hi - lo)))
        o.add(f'brace{k}', ({'photo': np.array(P)}, grid(np.array(P).reshape(15, 3, 3), np.array(U).reshape(15, 3, 2))[1], np.array(U)), 'chest', kind='cloth', paint='father.brace', dens=.9)
        P, U = [], []; lb, hb = span(o, 'shirt', 'sB')
        for t in s:
            for w in (-.5, 0, .5): p, n, _ = o.on_cloth('shirt', 'sB', k * (.012 + .055 * t) + w * .032, lb + .01 + t * (hb - lb - .004), 'photo', .0055); P.append(p); U.append((w * .032, t * (hb - lb)))
        o.add(f'braceb{k}', ({'photo': np.array(P)}, grid(np.array(P).reshape(15, 3, 3), np.array(U).reshape(15, 3, 2))[1], np.array(U)), 'chest', kind='cloth', paint='father.brace', dens=.9)
@dresses('cardi')
def _(o, h, T): o.shoes('shoe', point=.004); lo, hi = span(o, 'jacket', 'jF'); row(o, 'jacket', 'jF', .0, lo + .03, hi - .02, 5, .0080, 'pearl')
@dresses('sing2')
def _(o, h, T): o.shoes('shoe', point=.004); lo, hi = span(o, 'jacket', 'jF'); row(o, 'jacket', 'jF', .0, lo + .03, hi - .02, 6, .0080, 'pearl')
@dresses('blouse')
def _(o, h, T): o.shoes('shoe', point=.004); painted(o, 'blouse', 'bF', .0062, 'pearl'); o.sash('ribbon', (0, wy(h, .03), 0), (0, 1, 0), .034, src=('skirt', 'blouse'), lift=.004, K=40)
@dresses('mother')
def _(o, h, T): o.shoes('shoe'); lo, hi = span(o, 'blouse', 'bF'); painted(o, 'blouse', 'bF', .0062, 'pearl'); p, n, _ = o.on_cloth('blouse', 'bF', 0, hi - .012, 'photo', .010); g = outfit.lathe([(.0145, -.002), (.0135, .003), (.009, .0052), (0, .006)], 14, True); g = put(g, basis(y=n, z=(0, 1, 0)), p); o.add('brooch', ({'photo': g[0]}, g[1], g[2]), 'chest', kind='metal', paint='brass')
@dresses('beto')
def _(o, h, T): o.shoes('shoe', boot=.02)
def cotton(id):
    """outfit(), without his head: that one is sewn by itself (heads.py)"""
    h, T, ps = outfit.outfit(id); q = ps[0]; w = q.W[:, 3:5].sum(1); q.F = q.F[~(w > .12)[q.F].any(1)]; return h, T, ps
thin.outfit = cotton; _split = thin.split_skin
def split(q):
    o = []; g = np.stack([q.W[:, 5:11].sum(1), q.W[:, 1:5].sum(1), q.W[:, [0, *range(11, 17)]].sum(1)], 1).argmax(1); f = g[q.F]; k = np.where((f == f[:, :1]).all(1), f[:, 0], f.max(1))
    for i, n in enumerate(('arms', 'face', 'legs')):
        F = q.F[k == i]
        if n != 'face' and len(F): u, inv = np.unique(F, return_inverse=True); o.append(Part(n, inv.reshape(-1, 3), q.uv[u], {p: x[u] for p, x in q.X.items()}, q.W[u], 'skin', 'skin', 0, q.tint[u]))
    return o
thin.split_skin = split
class Finer: # the hand that lies beside her is seen from as near as her own
    def __getattr__(o, k): return getattr(json, k)
    def dump(o, d, f): [p.update(fix=.0011) for p in d['parts'] if p['name'] == 'arms' and d['out'].endswith('/blouse.idx')]; json.dump(d, f)
thin.json = Finer()
if __name__ == '__main__':
    from PIL import Image
    for id in sys.argv[1:]:
        h, T, ps = thin.thin(id); outfit.COL.update(skin=(.42, .40, .35)); Image.fromarray(look([(q.thin['photo'], q.low, outfit.COL[q.kind] if q.kind != 'hair' else (.1, .1, .1)) for q in ps], id)).save(f'{fast.OUT}{id}.low.jpg', quality=88)
