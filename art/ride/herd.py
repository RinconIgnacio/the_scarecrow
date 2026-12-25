# Five wooden animals as forms (sculpt.py): each says how far a point lies outside it and what is painted there. They run to +z, the pole goes through 0. Both sides are the same. All their mouths are open
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sculpt import *
P_ = {k: real(v) for k, v in dict(coat=0xa8a49c, mane=0x1e1814, hoof=0x191512, gum=0x5e1a18, tooth=0xa8a088, tongue=0x7a2c28, eye=0x050404, white=0xa09884, red=0x8a2218, gold=0x9a7228, blue=0x1c3c54, green=0x24452c, cream=0xa09474, leather=0x3c1c10, dark=0x0c0908, horn=0x8c7e60, comb=0x92241a, beak=0x9a6c22, pink=0x9a5a50).items()}
class Form: # parts that grow together, and things that lie on them
    def __init__(s, p, fine): s.p = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1); s.d = None; s.c = None; s.fine = fine
    def _c(s, k, m): # m: where, 0..1
        if s.fine: c = P_[k] if isinstance(k, str) else k; s.c = np.where(m[:, None], c, s.c); s.w = np.where(m, 1. if k == 'coat' else .6 if k != 'eye' else .3, s.w)
    def add(s, d, k, colour=None):
        if s.d is None: s.d = d; s.c = np.tile(P_[colour or 'coat'], (len(d), 1)); s.w = np.full(len(d), 1.); return s
        colour and s._c(colour, d < s.d); s.d = join(s.d, d, k); return s
    def cut(s, d, k, colour=None): colour and s._c(colour, -d > s.d - .002); s.d = cut(s.d, d, k); return s
    def lay(s, where, t, colour, base=None, edge=.003): # a blanket, a strap: the skin itself, t thicker, where `where` < 0
        d = both((s.d if base is None else base) - t, where, edge); s._c(colour, d < s.d); s.d = np.minimum(s.d, d); return s
    def mark(s, m, colour): s._c(colour, m); return s
    def dent(s, a): s.d = s.d + a; return s
at = lambda p, c: norm(p - a_(c, float))
def limb(f, pts, rs, k, colour=None, squash=None):
    for i in range(len(pts) - 1): f.add(cone(f.p, pts[i], pts[i + 1], rs[i], rs[i + 1], squash), k, colour)
    return f
def lock(p, a, b, c, r0, r1, n=6): # a strand that bends from a over b to c, thin at its end
    a, b, c = a_(a, float), a_(b, float), a_(c, float); t = np.linspace(0, 1, n)[:, None]; q = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c; d = None
    for i in range(n - 1): e = cone(p, q[i], q[i + 1], mix(r0, r1, i / (n - 1)), mix(r0, r1, (i + 1) / (n - 1))); d = e if d is None else np.minimum(d, e)
    return d
def hoof(f, a, b, ra, rb, colour='hoof'): # and flat where it would stand
    a, b = a_(a, float), a_(b, float); d = unit(b - a); f.add(cone(f.p, a, b, ra, rb), .006, colour); q = f.p - b; return f.cut(np.maximum(rb * .42 - q @ d, norm(q) - rb * 2), .003, 'dark')
def eye(f, c, r, look=(1, .1, .3)): # a glass ball between two carved lids
    p = f.p; c = a_(c, float); f.cut(at(p, c) - r * 1.16, .004); f.add(at(p, c) - r, .0008, 'eye'); q = p - c; lid = np.abs(at(p, c) - r * 1.12) - r * .16; f.d = np.minimum(f.d, both(lid, -(np.abs(q[:, 1] + q[:, 2] * .25) - r * .50), .0015)); f.mark((np.abs(at(p, c) - r * 1.12) < r * .20) & (np.abs(q[:, 1] + q[:, 2] * .25) > r * .45) & (np.abs(q[:, 1]) < r * 1.5), 'dark'); return f
def grain(f, a=.0011): # the knife: small flat cuts
    p = f.p; f.d = f.d + a * (np.abs(murmur(p * [1, 1, .45], 38, 1)) - .3) + a * .6 * murmur(p, 90, 2); return f
def saddle(f, body, z0=-.17, z1=.13, y=.0, top=.15, colours=('blue', 'red', 'gold'), low=-.085):
    p = f.p; mid = (z0 + z1) / 2; h = (z1 - z0) / 2; sc = .016 * np.abs(np.sin((p[:, 2] - mid) * PI / .062)); wh = np.maximum(np.abs(p[:, 2] - mid) - h - .035, low + sc - p[:, 1]); f.lay(wh, .0075, colours[0], body); edge = np.maximum(np.abs(p[:, 2] - mid) - h - .035, low + sc - p[:, 1]); f.mark((np.abs(edge + .012) < .0045) & (np.abs(body - .0075) < .004), colours[2]); f.mark((edge < -.028) & (np.abs(body - .0075) < .004) & (norm(np.stack([((p[:, 2] - mid) / .062 % 1 - .5) * .062, p[:, 1] - low - .050], 1)) < .010), 'cream')
    f.lay(np.abs(p[:, 2] - mid - .02) - .017, .0065, 'leather', body) # girth
    seat = both(ell(p, (0, top - .005, mid), (.112, .10, h * .98)), -(p[:, 1] - top + .085), .01); s2 = join(both(body - .017, np.maximum(np.abs(p[:, 2] - mid) - h * .82, .035 - p[:, 1] + .02), .008), ell(p, (0, top + .028, z0 + .030), (.088, .038, .026)), .03); s2 = join(s2, ell(p, (0, top + .024, z1 - .022), (.040, .034, .022)), .025); f._c(colours[1], s2 < f.d); f.d = join(f.d, s2, .004); return f
def pole(f, y0, y1): p = f.p; f.mark((norm(p[:, [0, 2]]) < .026), 'dark'); return f
def horse(p, fine=False):
    f = Form(p, fine); p = f.p; body = join(join(ell(p, (0, 0, 0), (.122, .148, .33)), ell(p, (0, .015, .255), (.112, .155, .145)), .09), ell(p, (0, .040, -.275), (.126, .152, .165)), .09); f.add(body, 0)
    limb(f, [(0, .07, .315), (0, .25, .425), (0, .425, .455)], [.128, .088, .064], .07, squash=((1, 0, 0), .74)) # neck
    f.add(cone(p, (0, .455, .465), (0, .315, .640), .060, .042, ((1, 0, 0), .80)), .035); f.add(ell(p, (.018, .395, .515), (.032, .062, .052)), .03) # skull, cheek
    f.add(ell(p, (0, .318, .662), (.034, .034, .040)), .02); jaw = cone(p, (0, .365, .515), (0, .232, .612), .036, .021, ((1, 0, 0), .86)); f.add(jaw, .018); f.add(ell(p, (0, .222, .620), (.023, .017, .024)), .012)
    n = unit(a_([0, -.62, .78])); m = a_([0, .272, .652]); w = (p - m) @ n; u = (p - m) @ unit(a_([0, .78, .62])); f.cut(np.maximum(ell(p, (0, .275, .648), (.0235, .062, .024), turned(-38, 0, 0)), p[:, 0] - .024), .006, 'gum') # the open mouth
    for i in range(3): f.add(ell(p, (.006 + i * .0075, .2915 - i * .0015, .668 - i * .010), (.0042, .0105, .0055)), .0015, 'tooth'); f.add(ell(p, (.005 + i * .0065, .2445 + i * .002, .628 - i * .011), (.0038, .0095, .005)), .0015, 'tooth')
    f.add(ell(p, (0, .252, .606), (.012, .008, .034), turned(-38, 0, 0)), .004, 'tongue'); f.cut(ell(p, (.021, .330, .690), (.008, .012, .010)), .006, 'dark'); f.dent(-.004 * np.exp(-(at(p, (.024, .333, .686)) - .015) ** 2 / .005 ** 2))
    eye(f, (.0455, .428, .548), .0165); f.add(ell(p, (.040, .452, .548), (.014, .008, .024), turned(-35, 0, 0)), .012)
    ear = cone(p, (.030, .500, .462), (.040, .590, .425), .021, .006, ((0, -.35, .9), .55)); f.add(ear, .012); f.cut(cone(p, (.034, .520, .468), (.041, .575, .440), .010, .003), .004, 'dark')
    for i in range(8): t = i / 7; a = (.004, mix(.525, .215, t), mix(.425, .295, t)); f.add(lock(p, a, (.062 + .014 * t, a[1] - .005, a[2] - .010 - .02 * t), (.070 + .022 * t, a[1] - .095, a[2] + .012 - .04 * t), .024, .006), .007, 'mane') # mane, to both sides
    f.add(lock(p, (0, .520, .468), (.012, .545, .520), (.020, .470, .560), .019, .005), .006, 'mane')
    for k, (x, z) in enumerate(((0, 0), (.022, .012), (.014, -.022))): f.add(lock(p, (x * .3, .135, -.415 + z * .3), (x * 1.3, .175, -.575 + z), (x * 1.8, -.235 + k * .03, -.605 + z * 1.6), .034, .010, 8), .012, 'mane') # tail
    limb(f, [(.070, -.045, .245), (.078, -.235, .395), (.078, -.365, .285), (.078, -.405, .262)], [.074, .038, .025, .027], .022); hoof(f, (.078, -.405, .262), (.078, -.448, .236), .026, .037)
    f.add(ell(p, (.078, -.237, .398), (.030, .032, .030)), .016); limb(f, [(.072, .010, -.265), (.080, -.205, -.245), (.082, -.330, -.435), (.082, -.455, -.500)], [.112, .064, .033, .025], .03); f.add(ell(p, (.082, -.322, -.448), (.022, .036, .026)), .014); hoof(f, (.082, -.455, -.500), (.082, -.505, -.518), .025, .038)
    f.dent(-.004 * np.exp(-((p[:, 1] - .02) / .03) ** 2) * np.exp(-((p[:, 2] - .30) / .09) ** 2) * (p[:, 0] > .05)); saddle(f, body, colours=('blue', 'red', 'gold'))
    q = p - a_([0, .10, .33]); br = np.abs(q @ unit(a_([0, .62, -.78])) + .02) - .013; f.lay(np.maximum(br, np.abs(p[:, 1] - .06) - .24), .006, 'red'); nk = p @ unit(a_([0, .84, -.55])); hd = (p - a_([0, .345, .60])) @ unit(a_([0, -.62, .78])); f.lay(np.maximum(np.abs(hd) - .0065, .24 - p[:, 1]), .0035, 'red'); f.lay(np.maximum(np.maximum(np.abs((p - a_([0, .47, .475])) @ unit(a_([0, .25, .97]))) - .006, .34 - p[:, 1]), -.0 - p[:, 1]), .0035, 'red'); f.add(ell(p, (.040, .345, .600), (.007, .011, .011)), .001, 'gold'); f.add(ell(p, (0, .055, .405), (.022, .022, .012)), .002, 'gold')
    return grain(f)
def trunk(p): return join(join(ell(p, (0, -.005, -.02), (.148, .168, .33)), ell(p, (0, .045, .20), (.142, .195, .175)), .10), ell(p, (0, .025, -.27), (.138, .160, .160)), .09)
def wreath(n=13): # places round the bull's neck, evenly, on his skin: where, along, across, out
    skin = lambda q: join(join(join(trunk(q), ell(q, (0, .205, .185), (.060, .055, .11)), .07), cone(q, (0, .070, .300), (0, .115, .440), .140, .098, ((1, 0, 0), .82)), .07), lock(q, (0, -.02, .42), (0, -.14, .38), (0, -.17, .24), .030, .016), .05); a = np.linspace(0, PI, 97); c = np.stack([.150 * np.sin(a), .050 + .170 * np.cos(a), .350 - .050 * np.cos(a)], 1)
    for go in (12, 4):
        for _ in range(go): c = c - skin(c)[:, None] * unit(slope(skin, c)) * [1, 1, .4]
        if go == 12: s = np.r_[0, np.cumsum(norm(np.diff(c, axis=0)))]; c = np.stack([np.interp(np.linspace(0, s[-1], n), s, c[:, k]) for k in range(3)], 1)
    o = unit(slope(skin, c)); t = np.gradient(c, axis=0); t[[0, -1]] *= [1, 0, 0]; t = unit(t - o * (t * o).sum(1)[:, None]); return list(zip(c, t, np.cross(o, t), o))
WREATH = wreath()
def bull(p, fine=False):
    f = Form(p, fine); p = f.p; body = trunk(p); f.add(body, 0); f.add(ell(p, (0, .205, .185), (.060, .055, .11)), .07)
    limb(f, [(0, .070, .300), (0, .115, .440)], [.140, .098], .07, squash=((1, 0, 0), .82)); f.add(lock(p, (0, -.02, .42), (0, -.14, .38), (0, -.17, .24), .030, .016), .05) # dewlap
    f.add(cone(p, (0, .175, .475), (0, .020, .650), .084, .055, ((1, 0, 0), .86)), .04); f.add(ell(p, (0, .008, .672), (.050, .040, .036)), .02); f.add(cone(p, (0, .055, .490), (0, -.075, .610), .046, .030, ((1, 0, 0), .92)), .02)
    f.cut(ell(p, (0, -.040, .655), (.036, .062, .021), turned(-42, 0, 0)), .008, 'gum')
    for i in range(4): f.add(ell(p, (.005 + i * .0088, -.0675 + i * .0015, .640 - i * .008), (.0046, .010, .0055)), .0015, 'tooth'); f.add(ell(p, (.006 + i * .009, -.020 - i * .001, .672 - i * .009), (.0046, .0085, .0055)), .0015, 'tooth')
    f.add(lock(p, (0, -.055, .585), (0, -.055, .640), (.006, -.095, .672), .017, .010), .005, 'tongue'); f.cut(ell(p, (.024, .018, .700), (.010, .013, .012)), .006, 'dark'); f.add(np.abs(norm(np.stack([norm(np.stack([p[:, 0], p[:, 1] + .008], 1)) - .021, p[:, 2] - .706], 1))) - .0038, .001, 'gold')
    eye(f, (.066, .148, .535), .0175); f.add(ell(p, (.060, .172, .530), (.020, .010, .028), turned(-30, 0, 0)), .014); f.add(cone(p, (.075, .190, .455), (.165, .165, .440), .022, .008, ((0, .5, .85), .5)), .012)
    f.add(lock(p, (.045, .240, .470), (.170, .225, .470), (.180, .345, .540), .029, .005, 9), .008, 'horn')
    for i in range(6): a = i / 6 * TAU; f.add(ell(p, (.018 + .016 * math.cos(a), .245 + .012 * math.sin(a), .520 - .018 * math.sin(a)), (.013, .013, .013)), .006, 'mane')
    limb(f, [(.085, -.05, .220), (.092, -.245, .330), (.090, -.385, .420)], [.090, .046, .034], .03); hoof(f, (.090, -.385, .420), (.090, -.430, .445), .032, .045); f.add(ell(p, (.092, -.250, .336), (.036, .038, .036)), .02)
    limb(f, [(.080, .0, -.255), (.092, -.215, -.215), (.092, -.320, -.375), (.092, -.440, -.430)], [.115, .070, .040, .032], .03); hoof(f, (.092, -.440, -.430), (.092, -.488, -.440), .032, .045)
    f.add(lock(p, (0, .165, -.395), (0, .300, -.520), (0, .245, -.620), .020, .014, 7), .012)
    for a in (-.6, 0, .6): f.add(lock(p, (0, .245, -.615), (.012, .240 + .03 * a, -.665), (.004, .200 + .07 * a, -.735), .021, .005), .008, 'mane')
    saddle(f, body, -.185, .085, top=.165, colours=('green', 'red', 'gold'), low=-.075)
    for i, (c, a, b, n) in enumerate(WREATH): # flowers with a heart and five petals, and two leaves between one and the next
        q = p - c; x, y = q @ a, q @ b; own = a_([a, b, n])
        if i % 2 == 0:
            for e in (1, -1): f.add(ell(p, c + b * .024 * e, (.0095, .022, .0050), own), .002, 'green')
            f.mark((norm(q) < .05) & (np.abs(x) < .0016) & (np.abs(np.abs(y) - .024) < .017), 'cream'); continue
        r = norm(np.stack([x, y], 1)); leaf = np.abs(np.cos(np.arctan2(y, x) * 2.5)); f.add(ell(p, c + n * .002, (.0285, .0285, .0125), own) + .005 * (1 - leaf) ** 2 * soft(.006, .022, r), .002, ('red', 'cream', 'gold')[i // 2 % 3])
        f.mark((norm(q) < .033) & (r > .009) & (leaf < .17), 'leather'); f.add(at(p, c + n * .0105) - .0085, .001, ('gold', 'red', 'red')[i // 2 % 3])
    return grain(f)
def rooster(p, fine=False):
    f = Form(p, fine); p = f.p; body = join(ell(p, (0, -.01, .02), (.128, .160, .27)), ell(p, (0, .05, .17), (.105, .16, .13)), .10); f.add(body, 0)
    limb(f, [(0, .10, .200), (0, .270, .285), (0, .395, .300)], [.125, .078, .056], .08, squash=((1, 0, 0), .84)); f.add(ell(p, (0, .430, .318), (.047, .055, .060)), .03)
    t = np.clip((.330 - p[:, 1]) / .215, -.3, 1.4); q = np.stack([p[:, 0], p[:, 2] - mix(.292, .215, t)], 1); an = (np.arctan2(q[:, 0], q[:, 1]) - .05) / (PI * .96) * 3.5; cape = (norm(q) < mix(.060, .125, t) * 1.3 + .012) & (p[:, 1] < .372); lift = np.zeros(len(p))
    for r_ in range(4, -1, -1): # each row lies on the one below it: tip, edge, quill
        u = an - .5 * (r_ % 2); du = np.abs(u - np.round(u)) * 2; v = (p[:, 1] - .330 + .05375 * r_ + .092) / .092; e = np.sqrt(np.clip(v / .55, 0, 1)) - du; k = cape & (v > 0) & (e > 0); lift = np.where(k, .0024 * (1 - np.clip(v, 0, 1)), lift)
        f.mark(k, 'gold' if r_ % 2 else 'red'); f.mark(k & (e < .17) & (v < 1), 'leather' if r_ % 2 else 'cream'); f.mark(k & (du < .075) & (v > .24), 'leather' if r_ % 2 else 'gold')
    for r_ in range(5): # feathers on the neck: rows of pointed tiles
        t = r_ / 4; n = 4
        for i in range(n): a = (i + .5 * (r_ % 2)) / (n - .5) * PI * .96 + .05; y = mix(.330, .115, t); R = mix(.060, .125, t); zc = mix(.292, .215, t); s_, c_ = math.sin(a), math.cos(a); f.add(lock(p, (s_ * R * .84, y, zc + c_ * R), (s_ * R * .95, y - .045, zc + c_ * R * 1.08 - .012), (s_ * R * 1.00, y - .085, zc + c_ * R * 1.12 - .028), .024, .005, 4), .006)
    f.dent(-lift); f.add(cone(p, (0, .432, .365), (0, .420, .455), .026, .005, ((0, 1, 0), .8)), .008, 'beak'); f.add(cone(p, (0, .402, .355), (0, .368, .425), .020, .005, ((0, 1, 0), .7)), .008, 'beak'); f.cut(ell(p, (0, .398, .410), (.018, .015, .045), turned(12, 0, 0)), .003, 'gum'); f.add(cone(p, (0, .392, .365), (0, .392, .415), .008, .003), .002, 'tongue')
    for i, (y, z, h) in enumerate(((.475, .365, .045), (.485, .335, .062), (.485, .300, .066), (.475, .265, .055), (.455, .240, .040))): f.add(cone(p, (0, y, z), (0, y + h, z - .020), .021, .009, ((1, 0, 0), .55)), .010, 'comb')
    f.add(lock(p, (.014, .385, .350), (.024, .345, .365), (.018, .300, .360), .019, .012), .006, 'comb'); eye(f, (.040, .440, .345), .0145); f.add(ell(p, (.034, .425, .318), (.018, .022, .020)), .006, 'comb')
    wing = both(ell(p, (.128, .015, -.01), (.040, .105, .200), turned(12, 0, 0)), -(p[:, 0] - .07), .01); f.add(wing, .01, 'gold') # wings lie on his sides
    for r_ in range(3):
        for i in range(7): z = .15 - i * .046 - r_ * .018; y = .078 - r_ * .050 - i * .008; f.add(lock(p, (.128 + .012 * r_, y, z), (.150 + .006 * r_, y - .014, z - .045), (.148, y - .034, z - .098 - .02 * r_), .024, .009, 4), .005, ('red', 'green', 'blue')[r_])
    for i, (up, back, w) in enumerate(((.400, -.250, .034), (.350, -.365, .034), (.270, -.455, .032), (.165, -.500, .030), (.060, -.480, .026))): # the tail: long feathers that bow over
        x = .012 + .018 * (i % 2); f.add(lock(p, (x * .4, .085 - i * .010, -.190), (x, .13 + up * .75, back * .62 - .06), (x * 1.5, up * .78, back - .085), .034, .010, 9), .006, ('green', 'blue', 'green', 'red', 'gold')[i])
    limb(f, [(.060, -.110, .015), (.070, -.245, .060)], [.075, .038], .03); limb(f, [(.070, -.245, .060), (.072, -.440, .010)], [.026, .021], .010, 'beak')
    for a, l in ((.0, .100), (.55, .090), (-.55, .090), (PI, .050)): f.add(cone(p, (.072, -.455, .010), (.072 + math.sin(a) * l * .55, -.478, .010 + math.cos(a) * l), .020, .009), .008, 'beak')
    f.add(cone(p, (.072, -.385, .005), (.070, -.395, -.050), .012, .004), .004, 'beak'); saddle(f, body, -.115, .075, top=.142, colours=('red', 'blue', 'gold'), low=-.02); return grain(f)
def pig(p, fine=False):
    f = Form(p, fine); p = f.p; body = join(join(ell(p, (0, -.02, -.03), (.158, .172, .33)), ell(p, (0, .0, .20), (.146, .165, .15)), .10), ell(p, (0, .005, -.26), (.150, .165, .15)), .09); f.add(body, 0)
    f.add(cone(p, (0, .055, .310), (0, .050, .440), .128, .098, ((1, 0, 0), .92)), .06); f.add(cone(p, (0, .055, .450), (0, .030, .585), .080, .052, ((1, 0, 0), .94)), .035); snout = cone(p, (0, .038, .575), (0, .040, .615), .047, .050, ((1, 0, 0), 1.)); f.add(np.maximum(snout, (p - a_([0, .040, .632])) @ unit(a_([0, .12, .99]))), .008, 'pink')
    f.cut(ell(p, (.018, .044, .640), (.010, .014, .016)), .005, 'dark'); f.add(cone(p, (0, -.035, .450), (0, -.075, .565), .050, .028, ((1, 0, 0), 1.05)), .02); f.cut(ell(p, (0, -.026, .580), (.036, .022, .072), turned(16, 0, 0)), .007, 'gum'); f.add(ell(p, (0, -.045, .555), (.018, .010, .050), turned(16, 0, 0)), .004, 'tongue')
    f.add(lock(p, (.030, -.050, .560), (.043, -.040, .580), (.044, -.005, .588), .009, .003), .003, 'tooth'); [f.add(ell(p, (.006 + i * .009, -.013, .608 - i * .004), (.0044, .008, .005)), .0015, 'tooth') for i in range(3)]
    eye(f, (.072, .088, .478), .0150); f.add(ell(p, (.066, .112, .470), (.018, .010, .024), turned(-25, 0, 0)), .012); f.add(lock(p, (.060, .150, .400), (.110, .200, .420), (.125, .105, .490), .046, .010, 6) * 1. + .012, .012) # ears that hang over his eyes
    a = np.linspace(0, 1, 16); q = [(.030 * math.cos(t * 2.3 * TAU + 1.57) * (1 - .3 * t), .085 + .030 * math.sin(t * 2.3 * TAU + 1.57) * (1 - .3 * t) + .02 * t, -.400 - .075 * t) for t in a]
    for i in range(15): f.d = join(f.d, cone(np.stack([p[:, 0], p[:, 1], p[:, 2]], 1), (abs(q[i][0]), *q[i][1:]), (abs(q[i + 1][0]), *q[i + 1][1:]), .013, .012), .004)
    limb(f, [(.090, -.070, .215), (.095, -.240, .315), (.093, -.335, .395)], [.080, .042, .030], .03); hoof(f, (.093, -.335, .395), (.093, -.375, .420), .028, .037); limb(f, [(.085, -.03, -.235), (.095, -.215, -.235), (.095, -.320, -.375)], [.120, .062, .034], .03); hoof(f, (.095, -.320, -.375), (.095, -.365, -.400), .030, .038)
    for x in (.093, .095): f.cut(np.maximum(np.abs(p[:, 0] - x) - .0025, p[:, 1] + .345), .002)
    for i in range(7): f.dent(.0022 * np.exp(-((p[:, 2] - .345 - i * .016 + .10 * (p[:, 1] - .05) ** 2 * 8) / .0035) ** 2) * (p[:, 2] < .46) * soft(-.14, -.09, p[:, 1]))
    saddle(f, body, -.18, .105, top=.150, colours=('red', 'green', 'gold'), low=-.085); f.lay(np.maximum(np.abs((p - a_([0, .05, .345])) @ unit(a_([0, .22, .97]))) - .013, -.125 - p[:, 1]), .007, 'blue'); f.add(at(p, (0, -.095, .345)) - .024, .002, 'gold'); return grain(f)
def hare(p, fine=False):
    f = Form(p, fine); p = f.p; body = join(join(ell(p, (0, .010, -.02), (.112, .138, .29)), ell(p, (0, -.005, .20), (.100, .125, .13)), .09), ell(p, (0, .040, -.230), (.135, .165, .165)), .09); f.add(body, 0)
    limb(f, [(0, .055, .260), (0, .175, .350)], [.112, .076], .06, squash=((1, 0, 0), .84)); f.add(ell(p, (0, .225, .400), (.066, .070, .084)), .04); f.add(cone(p, (0, .205, .440), (0, .185, .500), .050, .032, ((1, 0, 0), .92)), .025); f.add(ell(p, (.026, .180, .490), (.026, .024, .026)), .012); f.add(ell(p, (0, .203, .523), (.013, .010, .010)), .003, 'pink')
    f.add(ell(p, (0, .118, .458), (.030, .020, .038)), .014); f.cut(ell(p, (0, .148, .492), (.024, .026, .040), turned(-14, 0, 0)), .006, 'gum'); f.add(ell(p, (.0065, .160, .518), (.0062, .021, .006)), .001, 'tooth'); f.add(ell(p, (.005, .134, .494), (.0048, .011, .005)), .001, 'tooth'); f.add(ell(p, (0, .134, .470), (.012, .006, .026)), .003, 'tongue')
    eye(f, (.054, .240, .425), .0175); f.add(ell(p, (.048, .266, .420), (.016, .010, .024)), .012); f.add(lock(p, (.026, .275, .365), (.040, .430, .330), (.060, .560, .235), .031, .016, 8), .012); f.cut(lock(p, (.034, .310, .385), (.050, .440, .352), (.068, .545, .258), .015, .008, 8), .005, 'pink')
    limb(f, [(.068, -.040, .195), (.074, -.200, .300), (.072, -.290, .420), (.072, -.300, .480)], [.070, .034, .026, .027], .025); limb(f, [(.084, .020, -.215), (.098, -.175, -.110), (.094, -.285, -.330)], [.130, .074, .032], .035); limb(f, [(.094, -.285, -.330), (.094, -.395, -.500), (.094, -.400, -.545)], [.032, .030, .028], .02)
    for x, y, z, dz in ((.072, -.305, .500, .03), (.094, -.410, -.560, -.02)):
        for i in (-1, 1): f.cut(np.maximum(np.abs(p[:, 0] - x - i * .010) - .0022, np.abs(p[:, 2] - z) - .035), .003)
    f.add(ell(p, (0, .125, -.405), (.040, .050, .045)), .015, 'white'); f.mark((ell(p, (0, .0, .285), (.075, .12, .10)) < 0) & (p[:, 1] < .06), 'white'); saddle(f, body, -.135, .095, top=.142, colours=('green', 'red', 'gold'), low=-.070)
    f.lay(np.maximum(np.abs((p - a_([0, .085, .285])) @ unit(a_([0, .55, .83]))) - .016, -.10 - p[:, 1]), .008, 'red'); f.add(lock(p, (.0, -.030, .375), (.050, -.015, .400), (.060, -.055, .392), .020, .012), .004, 'red'); f.add(at(p, (0, -.030, .385)) - .017, .002, 'gold'); return grain(f)
HERD = dict(horse=horse, bull=bull, rooster=rooster, pig=pig, hare=hare); BOX = dict(horse=((-.16, -.56, -.70), (.16, .62, .74)), bull=((-.24, -.54, -.78), (.24, .40, .74)), rooster=((-.20, -.51, -.66), (.20, .58, .49)), pig=((-.20, -.42, -.52), (.20, .24, .67)), hare=((-.17, -.45, -.61), (.17, .62, .56)))
def paint(f): return f.c, f.w
if __name__ == '__main__': # a quick look: straight from the side, from before and from half above
    pics = []
    for name in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else HERD) or HERD:
        g = HERD[name]; row = []
        for yaw, pitch in ((90, 0), (35, -12)):
            R = turned(0, yaw, 0) if not pitch else turned(0, yaw, 0) @ turned(pitch, 0, 0); W, H_ = 380, 340; s = 1.45 / W; u, v = np.meshgrid((np.arange(W) - W / 2) * s, (H_ * .52 - np.arange(H_)) * s); M = turned(0, 0, 0); cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw)); cx, sx = math.cos(math.radians(pitch)), math.sin(math.radians(pitch)); right = a_([cy, 0, -sy]); fw = a_([-sy * cx, sx, -cy * cx]); up = np.cross(right, fw); up = up if up[1] > 0 else -up; o = u.reshape(-1, 1) * right + v.reshape(-1, 1) * up - fw * 1.2; t = np.zeros(len(o)); live = np.arange(len(o))
            for _ in range(56):
                d = g(o[live] + fw * t[live][:, None]).d; t[live] += d * .8; live = live[(np.abs(d) > .0012) & (t[live] < 2.5)]
                if not len(live): break
            hit = t < 2.4; q = o[hit] + fw * t[hit][:, None]; n = unit(slope(lambda x: g(x).d, q, .0012)); F = g(q, True); L_ = unit(a_([.5, .8, .6]) @ np.stack([right, up, -fw])); lit = np.maximum(0, n @ L_) * .9 + .12 + .25 * np.maximum(0, n @ unit(-right * .8 + up * .1 - fw * .2)); im = np.full((W * H_, 3), .02); im[hit] = F.c * lit[:, None] * 1.5; row.append((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype('u1').reshape(H_, W, 3))
        pics.append(np.concatenate(row, 1)); print(name, round(time.time() - T0, 1), flush=True)
    np.save(OUT + 'herd.npy', np.concatenate(pics, 0)) # python -c "from PIL import Image; ..." makes a picture of it
