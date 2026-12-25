"""What each piece of cloth, straw, leather and wood looks like. A painter gets the place on the cut in metres and gives a colour (0..255, never over TOP) and a height in metres."""
import os, sys; sys.path.append(os.path.dirname(os.path.abspath(__file__)) + '/../her')
import numpy as np
from kitpaint import noise, step, mix, lin, srgb
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image
TOP = 161 # .36 linear: the lamps of the fair are strong
KINDS = dict(cotton=0, wool=1, straw=2, skin=3, smooth=4, hair=5, glow=6, ikat=7, stripe=8); STOCK = os.path.dirname(os.path.abspath(__file__)) + '/../../../assets-staging/house/don/'
C = lambda *a: np.array(a, 'f4')
DUST, WHITE, CREAM = C(126, 108, 84), C(156, 149, 134), C(150, 139, 116)
def kind_of(id, q):
    n, k = q['name'], q['kind']
    if (id, n) == ('mother', 'shawl'): return KINDS['ikat']
    if (id, n) in (('he', 'trousers'), ('cup', 'jacket'), ('cup', 'vest'), ('cup', 'trousers')): return KINDS['stripe']
    return KINDS[dict(cloth='cotton', leather='smooth', metal='smooth', wood='smooth', wax='smooth').get(k, k)]
class Ctx:
    def __init__(o, p, uv, edge, y, ao, hit): o.p, o.key, o.u, o.v, o.edge, o.y, o.ao, o.hit = p, p.key, uv[..., 0], uv[..., 1], edge, y, ao, hit; o.who, _, o.piece = p.key.partition('/'); o.id = o.who.split('.')[0]; o.seed = sum(map(ord, p.key)) % 997
    def n(o, f, s=0, oc=1, sx=1., sy=1.): return noise(np.stack([o.u * sx, o.v * sy, np.full(o.u.shape, o.seed * .37 + s)], -1), f, s, oc)
grey = lambda k: k[..., None]
def cloth(c, base, dirt=1., hem=.022, fade=.5, wear=1., grain=1.):
    """Any woven cloth that has been washed often: uneven, pale where it rubs, dusty below, a stitched edge"""
    n, e = c.n, c.edge; a = base * grey(1 + .025 * n(2.6, 1) + .045 * n(9, 2, 2) + .03 * n(45, 3) + .035 * grain * n(150, 4) + .02 * n(26, 5, 1, 1, 9)); f = 1 - np.abs(n(11, 6, 3, 1, .45)); crease = step(.90, .99, f) * step(.05, .45, n(8, 16)); a = a * grey(1 + .06 * crease * wear - .05 * step(.86, .90, f) * (1 - crease)) # ironed, folded, worn: thin pale lines
    a = a * grey(.80 + .20 * step(.15, .75, c.ao)); pale = step(.93, 1., c.ao) * (.5 + .5 * n(7, 8)) * wear; a = mix(a, a * 1.10 + 4 * fade, pale * .6)
    d = dirt * np.clip((.36 - c.y) / .34, 0, 1) ** 1.4 * (.62 + .5 * n(12, 9, 2)); a = mix(a, DUST * (.55 + .45 * (base.mean() / 140)), np.clip(d * .62, 0, .8))
    H = .0010 * step(hem + .001, hem - .001, e) - .0008 * step(.0022, .0010, np.abs(e - hem)) + .0005 * crease; st = step(.0020, .0010, np.abs(e - hem)) * (np.sin(c.u * 2100 + c.v * 1700) > -.2); a = a * grey(1 - .16 * st + .05 * step(.006, .002, e) * wear); return a, H
# ---- What a tailor does: seams, pockets, a crease with the iron; and what the body does to it: folds at the knee, the elbow, over the shoe. Nothing under 4 mm, that is one point of the picture
def folds(c, at, wide, much, f=34, s=301, flat=.22):
    """Folds that lie across, round the height `at`"""
    n = 1 - np.abs(c.n(f, s, 2, flat, 1)) * 2.2; return much * np.exp(-((c.v - at) / wide) ** 2) * np.clip(n, -.4, 1) * (.6 + .5 * c.n(9, s + 1))
def ends(a, H, d, on, high=.0016, dark=.36): # one cloth ends on another along d = 0, the upper one where d > 0; its stitches 7 mm inside
    return a * grey(1 - on * (dark * step(.0050, .0010, np.abs(d + .0015)) + .11 * step(.0030, .0010, np.abs(d - .0075)))), H + on * high * step(-.0025, .0015, d) * np.exp(-np.maximum(d, 0) / .030)
def across(c, p, q): d = np.subtract(q, p); l = np.hypot(*d); x, y = c.u - p[0], c.v - p[1]; t = (x * d[0] + y * d[1]) / l; return (x * d[1] - y * d[0]) / l, step(-.002, .002, t) * step(l + .002, l - .002, t)
def button(c, a, H, u, v, col, r=.0062): d = np.hypot(c.u - u, c.v - v); k = step(r + .0012, r - .0012, d); return mix(a * grey(1 - .45 * step(r + .0065, r, d)), col * grey(1 - .45 * step(.0026, .0012, d)), k), H + .0020 * k
def seam(c, a, H, d, dark=.30, high=.0014): return a * grey(1 - dark * step(.0045, .0010, np.abs(d))), H - high * step(.0050, .0005, np.abs(d)) + .0007 * np.exp(-np.abs(d) / .014) * c.n(110, 311)
def trousers(c, base, dirt=1., iron=0., pocket=1., **o):
    a, H = cloth(c, base, dirt, .003, **o); out = 1 if c.piece[1:] in ('FL', 'BR') else -1; back = c.piece[1] == 'B'; u, v, m = c.u * out, c.v, c.hit; lo, hi = v[m].min(), v[m].max(); cr = v[m][u[m].argmin()]; kn = lo + .42 * (hi - lo); mid = np.median(u[m & (np.abs(v - kn) < .03)]) if (m & (np.abs(v - kn) < .03)).any() else .09
    a, H = seam(c, a, H, c.edge - .003); a, H = ends(a, H, lo + .034 - v, 1., .0014, .22)
    H = H + folds(c, kn + .02, .085, .0052 if back else .0030) + folds(c, lo + .055, .060, .0050, 30, 305) + iron * .0050 * np.exp(-np.abs(u - mid) / .016) * step(hi - .10, hi - .22, v) + (folds(c, cr - .045, .050, .0050, 30, 307) if back else 0)
    r, t = np.hypot(u + .01, v - cr), np.arctan2(v - cr, u + .01); H = H + .0030 * np.exp(-((r - .085) / .055) ** 2) * np.clip(1 - np.abs(np.sin(t * 6.5 + 1.2 * c.n(9, 309))) * 2, -.3, 1) * (0 if back else 1)
    if pocket and not back: w = np.interp(hi - .03, [cr, hi], [u[m].max(), u[m & (v > hi - .02)].max()]); d, on = across(c, (out * (w - .040), hi - .035), (out * (w + .012), hi - .20)); a, H = ends(a, H, -d * out, on * pocket)
    if pocket and c.piece == 'tFL': a, H = ends(a, H, np.where(v > hi - .15, .036 - u, .036 - np.hypot(u, np.minimum(v - hi + .15, 0) * 1.1)), step(-.002, .002, u) * step(cr + .02, cr + .04, v), .0010, .10)
    if pocket and back: x, y = u - .105, v - (hi - .085); on = step(.066, .063, np.abs(x)); a, H = ends(a, H, .007 - np.abs(y), on * pocket, .0016, .40); a, H = button(c, a, H, out * .105, hi - .085 - .022, base * .55)
    return a, H
def shirt(c, base, dirt=.3, placket=1., yoke=.10, buttons=C(148, 142, 126), **o):
    a, H = cloth(c, base, dirt, **o); v, m, p = c.v, c.hit, c.piece[1:]; lo, hi = v[m].min(), v[m].max()
    if p == 'F' and placket:
        a, H = ends(a, H, .017 - np.abs(c.u), 1., .0013, .24)
        for k in range(12): a, H = button(c, a, H, 0, hi - .125 - .078 * k, buttons)
    if p == 'B': a, H = ends(a, H, v - hi + yoke, 1., .0014, .26); H = H + .0040 * np.exp(-np.abs(np.abs(c.u) - .014) / .006) * step(hi - yoke, hi - yoke - .02, v) * step(hi - yoke - .25, hi - yoke - .05, v)
    if p in ('SL', 'SR'): full = -lo > .36; H = H + (folds(c, -.265, .075, .0050) + folds(c, lo + .095, .060, .0042, 34, 313) if full else 0); a, H = ends(a, H, lo + (.052 if full else .030) - v, 1., .0014, .26); H = H + (.0030 * np.clip(1 - np.abs(c.n(46, 315, 1, 1, .12)) * 2.4, -.3, 1) * step(lo + .050, lo + .056, v) * step(lo + .13, lo + .06, v) if full else 0); a, H = button(c, a, H, .075, lo + .026, buttons) if full else (a, H)
    return a, H
def coat(c, base, dirt=.3, hem=.014, pocket=None, **o):
    """pocket: height of the flaps"""
    a, H = cloth(c, base, dirt, hem, **o); v, m, p = c.v, c.hit, c.piece[1:]; lo, hi = v[m].min(), v[m].max()
    if p == 'B': a, H = seam(c, a, H, c.u)
    if p in ('SL', 'SR'): H = H + folds(c, -.265, .080, .0056) + folds(c, lo + .10, .06, .0036, 34, 313)
    if p in ('FL', 'FR') and pocket: x, y = np.abs(c.u) - .150, v - pocket; d = np.minimum(.068 - np.abs(x), np.where(y > 0, .004 - y, y + .050)); a, H = ends(a, H, d, 1., .0024, .42)
    return a, H
def strap(c, a, H, v, col): # behind a waistcoat: two straps and a buckle that draw it in
    H = H + .0055 * np.exp(-((c.v - v) / .075) ** 2) * np.clip(1 - np.abs(c.n(30, 317, 2, 1, .22)) * 2.2, -.4, 1) * step(.16, .03, np.abs(c.u)); d = .011 - np.abs(c.v - v - .10 * np.abs(c.u) ** 1.2); k = step(-.0012, .0012, d) * step(.205, .195, np.abs(c.u)); a = mix(a, col * grey(1 + .06 * c.n(60, 319)), k); a, H = ends(a, H, d, step(.205, .195, np.abs(c.u)), .0020, .40); q = np.maximum(np.abs(c.u) / .017, np.abs(c.v - v) / .0150); b = step(1.12, .98, q) * step(.52, .64, q); return mix(a, C(140, 116, 66), b), H + .0022 * b
def motif(s, t, period, r, turn=0.):
    """A row of small flowers with two leaves between: s along, t across, metres. -> petals, middle, leaves 0..1"""
    k = np.floor(s / period); x = s - (k + .5) * period; a, d = np.arctan2(t, x) + turn + k * .7, np.hypot(x, t); pet = step(1.02, .90, d / (r * (.72 + .28 * np.cos(a * 5)))); mid = step(1.05, .85, d / (r * .30)); q = np.abs(np.abs(x) - period * .5 + .0); lf = step(1.05, .85, np.hypot(q / (period * .24), (t - .30 * r * np.sign(x) * 1) / (r * .34))); stem = step(.0018, .0008, np.abs(t - .25 * r * np.sin(s / period * 2 * np.pi))); return pet, mid, np.maximum(lf, stem * .8) * (1 - pet)
def embroider(c, a, H, s, t, period, r, petals, leaf=C(60, 86, 48), mid=C(152, 122, 44), **o):
    p, m, l = motif(s, t, period, r, **o); k = np.floor(s / period).astype(int) % len(petals); th = 1 + .16 * c.n(420, 21); a = mix(a, leaf * grey(th), l); a = mix(a, np.array(petals, 'f4')[k] * grey(th), p); a = mix(a, mid * grey(th), m); return a, H + .0007 * np.maximum(p, l) + .0004 * m
def ribbon(c, a, H, t, w, col, line=None): k = step(w / 2 + .0008, w / 2 - .0008, np.abs(t)); a = mix(a, col * grey(1 + .06 * c.n(60, 31) + .05 * c.n(300, 32)), k); a = a * grey(1 - .22 * step(.0022, .0008, np.abs(np.abs(t) - w / 2))); a = mix(a, line, k * step(w * .10, w * .06, np.abs(t))) if line is not None else a; return a, H + .0009 * k
def dots(c, a, period, r, col, k=.9): i = np.floor(c.v / period * 2); x = (c.u / period + (i % 2) * .5) % 1 - .5; y = (c.v / period * 2) % 1 - .5; return mix(a, col, k * step(1.15, .8, np.hypot(x * period, y * period / 2) / r))
def patch_(c, a, H, u, v, w, h, col, tilt=.1): x, y = (c.u - u) * np.cos(tilt) + (c.v - v) * np.sin(tilt), (c.v - v) * np.cos(tilt) - (c.u - u) * np.sin(tilt); d = np.minimum(w / 2 - np.abs(x), h / 2 - np.abs(y)) + .002 * c.n(40, 41); k = step(-.0005, .0008, d); st = step(.0018, .0008, np.abs(d - .006)) * (np.sin((x + y) * 900) > -.1); a = mix(a, col * grey(1 + .07 * c.n(20, 42, 2) + .05 * c.n(160, 43)), k); return a * grey(1 - .30 * st - .25 * step(.002, .0, np.abs(d))), H + .0014 * k - .0006 * st
def straw(c, base=C(148, 122, 72), band=None, polar=True):
    r = np.hypot(c.u, c.v); a = np.arctan2(c.v, c.u); w = r / .0085 + a / (2 * np.pi); f = w % 1; k = np.floor(w); pl = np.sin(a * np.maximum(r, .02) / .0045 + (k % 2) * np.pi + f * 3); g = 1 - .30 * step(.16, .0, np.minimum(f, 1 - f)) + .09 * pl + .10 * c.n(38, 51, 2) + .06 * c.n(6, 52); col = base * grey(g); col = mix(col, col * C(1.06, .92, .74), .5 + .5 * c.n(5, 53)); col = col * grey(1 - .30 * step(.60, 1., r / max(r[c.hit].max(), .1)) ** 2 * (.5 + .5 * c.n(18, 54))); H = .0010 * np.sin(np.pi * f) ** .5 + .0003 * pl
    if band: lo, hi, b, l = band; k = step(-.0008, .0008, np.minimum(r - lo, hi - r)); col = mix(col, b * grey(1 + .08 * c.n(60, 55) + .05 * c.n(260, 56)), k); col = mix(col, l, k * step(.0040, .0028, np.abs(r - (lo + hi) / 2))) if l is not None else col; H = H * (1 - k) + .0016 * k
    return col, H
def wood(c, base, along=0, dark=.35, f=1.): s, t = (c.u, c.v) if along == 0 else (c.v, c.u); g = noise(np.stack([s * 5, t * 70 * f, np.full(s.shape, c.seed * .1)], -1), 1., 61, 3); r = np.sin((t * 260 * f + 5 * noise(np.stack([s * 3, t * 12, 0 * s], -1), 1., 62)) * 1.); return base * grey(1 + dark * .5 * g + .07 * r + .04 * c.n(14, 63)), .0002 * g
_skin = {}
def flesh(c):
    old = c.key[4] == '1'; f = STOCK + ('mh-skins02/old_eurasian_male_diffuse.png' if old else 'mh-system/middleage_lightskinned_male_diffuse.png')
    if f not in _skin: im = lin(np.array(Image.open(f).convert('RGB'), 'f4')); _skin[f] = im
    im = _skin[f]; h, w = im.shape[:2]; y, x = (1 - c.v) * h - .5, c.u * w - .5; t = np.stack([map_coordinates(im[..., i], [y, x], order=1, mode='nearest') for i in range(3)], -1); m = np.median(t[c.hit], 0) if c.hit.any() else C(.5, .4, .3); q = (t / m) ** (.95 if old else 1.1); q = q * grey(1 + .06 * noise(np.stack([c.u, c.v, 0 * c.u], -1), 60, 71, 2)); q = mix(q, q * C(1.10, .90, .86), .5 + .5 * noise(np.stack([c.u, c.v, 0 * c.u], -1), 24, 72)); return srgb(np.clip(.27 * q, 0, .36)) * 255, 0 * c.u
def hair(c): l = c.v + .0014 * np.sin(c.u * 60) + .0012 * c.n(22, 81); g = noise(np.stack([c.u * 14, l * 900, 0 * l], -1), 1., 82, 2); s = noise(np.stack([c.u * 9, l * 240, 0 * l], -1), 1., 83); return C(146, 146, 146) * grey(np.clip(.80 + .26 * g + .24 * s, .25, 1.1)), .0008 * s + .0003 * g
def braid(c): r = .0155; x = ((c.u / (2 * np.pi * r)) * 2) % 1; m = np.abs(x - .5) * 2; f = (c.v / .034 + m * .55 + (np.floor(c.u / (np.pi * r)) % 2) * .5) % 1; d = np.minimum(f, 1 - f); g = noise(np.stack([(c.v + m * .02) * 40, (c.u + c.v * .8) * 900, 0 * c.u], -1), 1., 84, 2); return C(146, 146, 146) * grey(np.clip(.35 + .65 * step(0, .20, d) + .22 * g - .25 * step(.12, 0, m), .15, 1.1)), .0034 * np.sqrt(np.clip(d * 2, 0, 1)) + .0003 * g
def shoes(c): # one last for everybody, dyed by the colour of the points. u round the foot, v along it
    a = C(150, 148, 145) * grey(1 + .10 * c.n(30, 91, 2) + .06 * c.n(160, 92)); sole = step(.112, .118, c.u) * 0 + (step(.128, .124, c.u) * step(-.004, 0, c.u)) * 0; cr = np.exp(-((c.v - .185) / .022) ** 2) * (1 - np.abs(c.n(90, 93, 1, .3, 1.6))) ** 5; a = a * grey(1 - .35 * cr); toe = step(.0016, .0007, np.abs(c.v - .222 - .010 * np.cos((c.u - .06) * 40))); st = toe * (np.sin(c.u * 2600) > -.3); a = a * grey(1 - .4 * toe); d = step(.045, .0, c.y) * (.6 + .4 * c.n(24, 94)); a = mix(a, C(168, 150, 124) * .92, d * .38); a = mix(a, a * 1.22, step(.24, .28, c.v) * step(.30, .27, c.v) * (.5 + .5 * c.n(40, 95))); return a, -.0008 * cr - .0005 * toe
def sandals(c): a = C(146, 142, 136) * grey(1 + .12 * c.n(40, 96, 2) + .06 * c.n(200, 97)); return mix(a, C(160, 144, 118), step(.03, .0, c.y) * .35 * (.6 + .4 * c.n(20, 98))), .0003 * c.n(90, 99)
def tin(c): a = C(104, 106, 104) * grey(1 + .10 * c.n(30, 101, 2) + .05 * c.n(240, 102, 1, 1, .1)); r = step(.18, .55, c.n(26, 103, 3)); a = mix(a, C(104, 62, 36) * grey(1 + .2 * c.n(90, 104)), r * .75); soot = step(.115, .14, c.v) * step(.3, .32, c.u) * step(.62, .60, c.u); return mix(a, C(34, 31, 29), soot * .7), .0006 * r + .0002 * c.n(120, 105)
def guitar(c):
    u, v = c.u, c.v; a, H = wood(c, C(150, 108, 58), 0, .30); f = (np.abs(v) < .19) & (u < .29); d = np.hypot(u - .078, v); a2 = mix(a, C(150, 108, 58) * grey(1 + .10 * np.sin(v * 1300 + 2 * c.n(5, 114))), .72 + 0 * u); H = np.where(f, H * .3, H)
    for r, w, col in ((.0505, .0030, C(60, 32, 20)), (.0555, .0040, C(150, 138, 112)), (.0600, .0028, C(116, 44, 30))): a2 = mix(a2, col, step(w * .6, w * .4, np.abs(d - r)))
    a2 = mix(a2, C(14, 11, 9), step(.0445, .0430, d)); hw = np.interp(u, [-.20, -.185, -.15, -.09, -.02, .05, .10, .16, .21, .245, .26], [.05, .105, .152, .172, .155, .117, .112, .127, .124, .085, .028]) - np.abs(v); a2 = mix(a2, C(58, 34, 22), step(.0075, .0055, np.abs(hw - .003))); a2 = mix(a2, a2 * C(1.05, 1., .90), .5 + .5 * c.n(9, 111)); sc = step(.86, .97, c.n(60, 112, 1, 1, .15)) * step(.09, .03, np.hypot(u - .07, v + .07)); a2 = mix(a2, C(160, 128, 84), sc * .6) # where forty years of nails went over it
    back, _ = wood(c, C(104, 58, 32), 0, .5); a = np.where((u > .29)[..., None] & (np.abs(v) < .19)[..., None], back, np.where(f[..., None], a2, a)); a = np.where(((v > .27) & (v < .41))[..., None], wood(c, C(98, 54, 30), 0, .5)[0], a); nk = (v > .42) & (v < .485); far = np.clip(u + .075, .05, 1); fr = np.log(far / .62) * 17.31; fr = np.abs(fr - np.round(fr)) * far / 17.31; fb = C(48, 33, 25) * grey(1 + .2 * c.n(60, 113, 2)); fb = mix(fb, C(138, 128, 104), step(.0016, .0009, fr) * (u > .16) * (u < .54)); a = np.where(nk[..., None], fb, a); a = np.where(((v >= .485) & (v < .55))[..., None], wood(c, C(92, 52, 30), 0, .4)[0], a); a = np.where((v > .555)[..., None] & (v < .566)[..., None], C(150, 144, 126), a); a = np.where((v > .566)[..., None], C(140, 132, 112), a); return a, H
def wicker(c): u, v = c.u, c.v; h = u > 1.25; st = np.floor(u / .021); r = np.floor(v / .0072); s = (st + r) % 2; x, y = (u / .021) % 1 - .5, (v / .0072) % 1 - .5; over = np.where(s > 0, np.cos(x * np.pi), .35 * np.cos(x * np.pi)); a = C(140, 106, 60) * grey(.62 + .42 * over * np.cos(y * np.pi) ** .6 + .10 * c.n(50, 121, 2) + .10 * noise(np.stack([r * 3.1, st * .1, 0 * u], -1), 1., 122)); t = ((u + v * .9) / .016) % 1; a2 = C(130, 96, 54) * grey(.62 + .5 * np.sin(t * np.pi) + .08 * c.n(80, 123)); return np.where(h[..., None], a2, a), np.where(h, .0018 * np.sin(t * np.pi), .0022 * over * np.cos(y * np.pi) ** .6)
def flowers(c):
    lf = c.u > .5; k = np.clip(np.floor(c.u / .1), 0, 4).astype(int); x, y = c.u - k * .1 - .05, c.v - .05; r, a = np.hypot(x, y) / .042, np.arctan2(y, x); col = np.array([(156, 88, 20), (140, 34, 34), (152, 86, 98), (154, 148, 134), (156, 128, 36)], 'f4')[k]; pet = .5 + .5 * np.cos(a * 5 + k); fine = noise(np.stack([a * 7, r * 1.5, k * 3.], -1), 1.5, 131, 2); g = .55 + .45 * step(.15, .75, r) - .25 * (1 - pet) ** 3 + .16 * fine; o = col * grey(g); o = mix(o, np.array([(96, 48, 14), (54, 20, 18), (150, 120, 40), (150, 118, 36), (112, 62, 18)], 'f4')[k], step(.30, .22, r)); g = noise(np.stack([c.u * 90, c.v * 90, 0 * c.u], -1), 1., 137, 2); w = noise(np.stack([c.u * 260, c.v * 70, 0 * c.u], -1), 1., 138); return np.where(lf[..., None], mix(C(38, 58, 26), C(74, 98, 44), step(-.2, .5, g)) * grey(.8 + .35 * w), o), np.where(lf, .0014 * g, .0012 * pet)
def glass(c): return C(150, 104, 44) * grey(1 + .06 * c.n(20, 141)), 0 * c.u
RED, GOLD, BLUE, GREEN = C(136, 38, 32), C(154, 120, 46), C(46, 72, 116), C(56, 84, 56)
def mother(c, part):
    if part == 'blouse': a, H = cloth(c, C(92, 110, 134), .3); a = dots(c, a, .030, .0030, C(150, 150, 146), .8); return ribbon(c, a, H, c.edge - .010, .012, C(152, 148, 136)) if 'S' not in c.piece else (a, H)
    if part == 'skirt':
        a, H = cloth(c, C(62, 54, 84)); v = c.v - c.v[c.hit].min(); a = dots(c, a, .058, .0042, C(140, 104, 98), .85); a = dots(c, a, .058 / 2.01, .0014, C(84, 104, 76), .5); a, H = ribbon(c, a, H, v - .115, .022, C(118, 44, 52), C(150, 124, 76)); return ribbon(c, a, H, v - .160, .012, C(150, 124, 76))
    if part == 'apron':
        a, H = cloth(c, C(154, 145, 124), .5, .016); v = c.v - c.v[c.hit].min(); a, H = ribbon(c, a, H, v - .118, .006, RED); a, H = ribbon(c, a, H, v - .030, .006, RED); a, H = embroider(c, a, H, c.u, v - .074, .078, .026, (RED, C(60, 78, 124), GOLD, C(144, 74, 84))); return a, H
    if part == 'shawl': # dark blue, dipped: the pale flecks are in the thread, the detail picture draws them
        a, H = cloth(c, C(66, 76, 104), .3, .004, fade=0); u = np.abs(c.u - np.median(c.u[c.hit])); s = np.abs(((c.v / .105) % 1) - .5); a = a * grey(1 - .30 * step(.44, .47, s)); w = u.max() - u; return mix(a, C(132, 134, 140), .55 * step(.07, .055, w) * (np.sin(c.v * 560) > .1)), H
    return C(118, 44, 52) * grey(1 + .08 * c.n(80, 151)), 0 * c.u
def lantern(c, part):
    if part == 'trousers': return trousers(c, C(156, 148, 130), 1.1, pocket=0)
    if part == 'shirt':
        a, H = shirt(c, C(156, 148, 130), 1.1, placket=0)
        if c.piece[-1] == 'F': k = np.abs(((c.u + .0) / .012) % 1 - .5); v = c.v[c.hit].max() - c.v; m = (np.abs(c.u) < .075) * step(.34, .33, v); H = H + .0011 * m * np.sin(np.minimum(k * 2, 1) * np.pi); a = a * grey(1 - .12 * m * step(.40, .49, k)) # small tucks down the front
        return a, H
    if part == 'sash': a, H = cloth(c, RED, .3, .003, fade=0); s = c.v / .015; return mix(mix(a, GOLD, .85 * step(.16, .10, np.abs(s % 1 - .5) * 1.0) * ((np.floor(s) % 3) == 1)), C(40, 28, 30), .8 * step(.12, .08, np.abs(s % 1 - .5)) * ((np.floor(s) % 3) == 0)), H
    return straw(c, C(150, 128, 82), (.160, .186, C(48, 40, 38), None))
def he(c, part):
    if part == 'shirt': return shirt(c, WHITE, .4)
    if part == 'trousers': return trousers(c, C(66, 62, 66), 1., iron=1)
    if part == 'vest':
        a, H = cloth(c, C(74, 48, 38) if c.piece == 'vF' else C(70, 62, 60), .2, .012)
        if c.piece == 'vB': a, H = seam(c, a, H, c.u); a, H = strap(c, a, H, c.v[c.hit].min() + .085, C(60, 52, 50))
        if c.piece == 'vF': # his mother made it
            for k in (1, -1): x = k * c.u - .030 - .010 * np.sin(c.v * 26); s = c.v; b = step(.0022, .0010, np.abs(x)); a, H = embroider(c, a, H, s + .02 * (k > 0), k * c.u - .045 - .008 * np.sin(c.v * 21), .062, .0175, (C(150, 60, 44), C(152, 128, 60), C(96, 118, 140)), C(92, 108, 58)); 
        a, H = ribbon(c, a, H, c.edge - .004, .008, C(38, 28, 26)); return a, H
    if part.startswith('scarf'): a = RED * grey(1 + .07 * c.n(30, 161, 2)); return dots(c, a, .017, .0021, C(150, 142, 124)), 0 * c.u
    return leather(c, C(64, 42, 28))
def leather(c, base): return base * grey(1 + .14 * c.n(50, 171, 2) + .06 * c.n(220, 172) - .3 * step(.0016, .0008, np.abs(c.edge - .004))), .0002 * c.n(160, 173)
def she(c, part):
    if part == 'blouse':
        a, H = cloth(c, C(158, 152, 138), .2); P = [C(146, 34, 34), C(40, 76, 122), C(154, 116, 36), C(148, 70, 86)]; top_ = c.v[c.hit].max() - c.v
        if c.piece[-1] in 'FB': t = c.edge; q = np.hypot(c.u, (c.v - c.v[c.hit].max()) * .92); a, H = embroider(c, a, H, np.arctan2(c.u, c.v[c.hit].max() + .02 - c.v) * .13, q - .145, .066, .024, P); a, H = embroider(c, a, H, np.arctan2(c.u, c.v[c.hit].max() + .02 - c.v) * .20 + .03, q - .198, .060, .017, P[::-1])
        else: a, H = embroider(c, a, H, c.u, c.v - c.v[c.hit].min() - .042, .062, .021, P)
        return a, H
    if part == 'skirt':
        a, H = cloth(c, C(140, 36, 32), .6, fade=0); v = c.v - c.v[c.hit].min()
        for y, w, col, l in ((.062, .026, GOLD, None), (.104, .014, C(40, 62, 108), None), (.262, .026, C(152, 146, 130), C(40, 62, 108)), (.300, .012, GOLD, None), (.330, .012, C(46, 84, 60), None)): a, H = ribbon(c, a, H, v - y, w, col, l)
        a, H = embroider(c, a, H, c.u, v - .182, .115, .034, (C(154, 126, 48), C(152, 146, 132), C(150, 84, 96), C(84, 110, 146)), C(40, 70, 42), C(110, 30, 28)); return a, H
    return C(38, 60, 106) * grey(1 + .08 * c.n(80, 151)), 0 * c.u
def guitar_man(c, part):
    if part == 'jacket': a, H = coat(c, C(104, 70, 44), .2, .018); a, H = ribbon(c, a, H, c.edge - .013, .009, C(150, 122, 66)) if 'S' not in c.piece else (a, H); return (embroider(c, a, H, c.v, (c.u - np.median(c.u[c.hit])) + .0, .085, .022, (C(150, 122, 66),), C(150, 122, 66), C(104, 70, 44)) if c.piece in ('jFL', 'jFR') else (a, H))
    if part == 'trousers': return trousers(c, C(54, 46, 44), iron=.7)
    if part == 'shirt': return shirt(c, CREAM, .2)
    if part == 'hat': return straw(c, C(142, 116, 68), (.152, .184, C(96, 30, 28), C(150, 122, 60)))
    return leather(c, C(70, 44, 28))
def basket(c, part):
    if part == 'blouse': return cloth(c, C(112, 74, 88), .2)
    if part == 'skirt': a, H = cloth(c, C(52, 74, 62)); v = c.v - c.v[c.hit].min(); z = np.abs((c.u / .036) % 1 - .5) * .034; k = step(.0045, .0030, np.abs(v - .090 - z)); return mix(a, C(24, 26, 26), k), H + .0008 * k
    if part == 'apron': a, H = cloth(c, C(154, 142, 124), .5, .016); s = (c.u / .034) % 1; a = mix(a, C(116, 62, 58), .75 * step(.13, .10, np.abs(s - .5))); a = mix(a, C(116, 62, 58), .55 * step(.02, .0, np.abs(((s + .5) % 1) - .5) - .02)); v = c.v - c.v[c.hit].min(); pl = np.sin(c.u * 520) * step(.10, .09, v); return a * grey(1 + .10 * pl), H + .0015 * pl
    if part == 'shawl': a, H = cloth(c, C(116, 80, 42), .3, .004, fade=0); x, y = (c.u / .092) % 1, (c.v / .092) % 1; g = lambda t: step(.30, .28, np.abs(t - .5)); a = mix(a, C(62, 40, 30), .5 * g(x)); a = mix(a, C(62, 40, 30), .5 * g(y)); a = mix(a, C(150, 134, 100), .7 * step(.022, .012, np.abs(x - .02) * 1.)); return mix(a, C(150, 134, 100), .7 * step(.022, .012, np.abs(y - .02))), H
    return C(120, 40, 58) * grey(1 + .08 * c.n(80, 151)), 0 * c.u
def jaguar(c, part):
    if part == 'poncho':
        a, H = cloth(c, C(128, 88, 40), .2, .006, fade=0); w = np.array([4, 2, 1, 2, 7, 1, 1, 1, 5, 2, 3, 2, 5, 1, 1, 1], 'f4') * .0105; cum = np.cumsum(w); col = np.array([(132, 92, 38), (62, 36, 30), (152, 140, 112), (62, 36, 30), (124, 48, 30), (152, 140, 112), (46, 66, 74), (152, 140, 112), (132, 92, 38), (46, 66, 74), (152, 134, 92), (46, 66, 74), (124, 48, 30), (62, 36, 30), (152, 140, 112), (62, 36, 30)], 'f4'); s = np.abs(np.abs(c.u - np.median(c.u[c.hit])) + .0012 * c.n(60, 181)); g = a / a[c.hit].mean(0); k = lambda d: np.searchsorted(cum, np.abs(s + d) % cum[-1]).clip(0, len(w) - 1); a = np.mean([col[k(d)] for d in np.linspace(-.0019, .0019, 5)], 0) * np.clip(g, .6, 1.25); dia = np.abs(((c.v / .044) % 1) - .5) * 2; ins = (k(0) == 4) * step(.09, -.09, np.abs((s - cum[3]) / w[4] - .5) * 2 - dia); return mix(a, C(152, 134, 92), .85 * ins), H + .0004 * np.sin(c.v * 1500)
    if part == 'trousers': return trousers(c, C(150, 141, 122), 1.3, pocket=0)
    if part == 'shirt': return shirt(c, C(150, 141, 122), .6)
    return tin(c)
def cane(c, part):
    if part == 'trousers': return trousers(c, C(56, 53, 50), .9, fade=1.4, wear=1.5)
    if part == 'jacket': return coat(c, C(56, 53, 50), .5, .016, .90, fade=1.4, wear=1.5)
    if part == 'shirt': return shirt(c, C(152, 144, 124), .2, placket=0)
    return leather(c, C(44, 36, 32))
def crouch(c, part):
    if part == 'jacket':
        a, H = coat(c, C(44, 58, 94), .3, .016, fade=0)
        if c.piece[1:] in ('SL', 'SR'): v = c.v - c.v[c.hit].min(); a, H = ribbon(c, a, H, v - .070, .009, GOLD); a, H = ribbon(c, a, H, v - .052 - .10 * np.clip(.05 - np.abs(c.u - np.median(c.u[c.hit])), 0, 1), .006, GOLD)
        elif c.piece == 'jC': a, H = ribbon(c, a, H, c.edge - .006, .007, GOLD)
        elif c.piece == 'jF': a, H = ribbon(c, a, H, c.u - .020, .005, GOLD)
        return a, H
    if part == 'trousers': return trousers(c, C(150, 142, 124), 1.2, iron=.8)
    return leather(c, C(40, 32, 30))
def cup(c, part):
    if part == 'trousers': return trousers(c, C(92, 78, 62), .8, iron=1, fade=.6)
    if part == 'jacket': return coat(c, C(92, 78, 62), .3, .014, .885, fade=.6)
    if part == 'vest': return cloth(c, C(100, 84, 66), .3, .014, fade=.6)
    if part == 'shirt': return shirt(c, C(157, 151, 138), 0)
    if part == 'sash': a, H = cloth(c, C(132, 40, 36), 0, .002, fade=0); return mix(a, C(156, 124, 50) * grey(1 + .1 * c.n(300, 191)), step(.6, .62, np.abs(c.v / .0525)) * step(.90, .88, np.abs(c.v / .0525))), H + .0005 * step(.6, .62, np.abs(c.v / .0525))
    return C(40, 36, 44) * grey(1 + .1 * c.n(80, 192)), 0 * c.u
def seller(c, part):
    if part == 'shirt':
        a, H = shirt(c, C(140, 126, 98), .5, wear=1.4); r = np.random.default_rng(c.seed); u, v = c.u[c.hit], c.v[c.hit]
        for i in range(2 if c.piece[-1] in 'FB' else 1): a, H = patch_(c, a, H, r.uniform(np.percentile(u, 25), np.percentile(u, 75)), r.uniform(np.percentile(v, 15), np.percentile(v, 60)), r.uniform(.07, .11), r.uniform(.07, .12), (C(88, 104, 120), C(120, 76, 56), C(146, 138, 118))[(i + c.seed) % 3], r.uniform(-.2, .2))
        return a, H
    if part == 'trousers':
        a, H = trousers(c, C(130, 120, 102), 1.5, pocket=.8, wear=1.4)
        if c.piece[1] == 'F': a, H = patch_(c, a, H, np.median(c.u[c.hit]) + .01, np.percentile(c.v[c.hit], 52), .125, .150, C(96, 88, 74) if c.piece[-1] == 'L' else C(80, 92, 104), .08)
        return a, H
    if part == 'vest': return cloth(c, C(80, 66, 48), .3, .012, wear=1.5)
    if part == 'hat': return straw(c, C(128, 106, 66), (.140, .166, C(70, 60, 48), None))
    if part == 'bundle': s = noise(np.stack([c.u * 260, c.v * 9, 0 * c.u], -1), 1., 201, 2); k = step(.010, .007, np.minimum(np.abs(c.v - .15), np.abs(c.v - .34))); return mix(C(146, 118, 64) * grey(.80 + .34 * s), C(92, 70, 46), k), .0014 * s + .002 * k
    return stick(c)
def stick(c): a, H = wood(c, C(118, 86, 54), 1, .5); return a, H
def candle(c, part):
    if part in ('blouse', 'skirt'): return cloth(c, C(54, 50, 55), 1.4, .02, fade=1.2, wear=1.4)
    if part == 'shawl': a, H = cloth(c, C(50, 47, 54), .3, .003, fade=.6); e = c.edge; m = step(.095, .085, e); p, d, l = motif(c.u + c.v, e - .048, .070, .026); lace = np.maximum(np.maximum(p - d, l), step(.004, .002, np.abs(e - .012))); return a * grey(1 + .75 * lace * m - .25 * m * (1 - lace)), H + .0008 * lace * m
    if part == 'wax': k = step(.24, .245, c.u); a = C(155, 144, 116) * grey(1 + .05 * c.n(60, 211)); return mix(a, C(110, 108, 100), k), .0004 * c.n(50, 212)
def hat(c, part):
    if part == 'shirt': a, H = shirt(c, C(154, 148, 134), .3); s = (c.u / .0165) % 1; return mix(a, a * C(.48, .62, .95), .8 * step(.19, .14, np.abs(s - .5))), H
    if part == 'vest': a, H = cloth(c, C(58, 74, 60) if c.piece != 'vB' else C(62, 64, 62), .2, .012, wear=1.2); return strap(c, a, H, c.v[c.hit].min() + .085, C(52, 54, 52)) if c.piece == 'vB' else (a, H)
    if part == 'trousers': return trousers(c, C(96, 74, 54), iron=1)
    if part == 'hat': return straw(c, C(156, 136, 92), (.150, .190, C(38, 56, 96), C(152, 146, 130)))
    return leather(c, C(74, 46, 28))
MEN = dict(mother=mother, lantern=lantern, he=he, she=she, guitar=guitar_man, basket=basket, jaguar=jaguar, cane=cane, crouch=crouch, cup=cup, seller=seller, candle=candle, hat=hat)
ONE = dict(bundle=lambda c: seller(c, 'bundle'), wax=lambda c: candle(c, 'wax'), hair=hair, braid=braid, shoes=shoes, sandals=sandals, tin=tin, glass=glass, stick=stick, guitar=guitar, wicker=wicker, flowers=flowers, brass=lambda c: (C(156, 122, 52) * grey(1 + .1 * c.n(200, 221)), 0 * c.u), horn=lambda c: (C(70, 52, 38) * grey(1 + .1 * c.n(200, 222)), 0 * c.u), clay=lambda c: (mix(C(134, 78, 50), C(60, 40, 32), step(.004, .002, np.abs((c.v % .055) - .03)) * .8) * grey(1 + .09 * c.n(40, 223, 2)), .0002 * c.n(90, 224)), flame=lambda c: (C(160, 140, 84) * grey(1 + 0 * c.u), 0 * c.u))
def colour(c):
    if c.p.kind == 'skin': return flesh(c)
    if c.who.startswith('ribbon.'): return {'a': RED, 'b': GOLD, 'c': C(50, 84, 120)}[c.who[-1]] * grey(1 + .08 * c.n(90, 225)), 0 * c.u
    if c.who in ONE: return ONE[c.who](c)
    id, _, part = c.who.partition('.'); return MEN[id](c, part)
