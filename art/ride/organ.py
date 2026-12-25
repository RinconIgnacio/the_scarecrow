# A barrel organ on two wheels, its pipes to the west. Nobody turns it. A wooden monkey sits on it and claps. Its middle stands at (3.6, 8.1).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from herd import *; from top import plain, framed, CREAM, RED, BLUE, GOLD, GREEN, WINE
r = np.random.default_rng(21); X0, Z0 = 3.6, 8.1; W, D, Y0, Y1 = .84, .50, .52, 1.12 # how wide (z), how deep (x)
face_ = lambda s: s.at(ry=-H) # what looks to +z looks to the west now, its right hand to the north... z of the front is -x
def body():
    o = []; f = -D / 2
    o.append(plain(of(box(D, Y1 - Y0, W, 'paint', 0xffffff, .004, 1, .3), 'paint').at(0, (Y0 + Y1) / 2, 0), RED, .5)); 
    for y, h, e in ((Y0 - .010, .030, .030), (Y1 + .008, .034, .034), (Y1 - .215, .018, .012)): o.append(plain(wood(D + e * 2, h, W + e * 2, 'paint', b=.006, uv=1.05).at(0, y, 0), GOLD, .7, True))
    pipes = []
    o.append(face_(framed(W - .10, .185, (.012, .512, .488, .738), 'paint', GOLD, .014, .022)).at(f - .002, Y0 + .150, 0)) # the picture under the pipes
    for s in (1, -1): o.append(framed(D - .10, .30, (.012, .762, .488, .988), 'paint', GOLD, .012, .020).at(ry=0 if s > 0 else PI).at(0, Y0 + .20, s * (W / 2 + .002)))
    o.append(of(box(.004, .235, W - .13, 'black', 0xffffff, 0), 'black', 0x0c0806, 0).at(f - .003, Y1 - .335 + .03, 0)) # the dark behind the pipes
    n = 13
    for i in range(n): z = (i - (n - 1) / 2) * .0525; k = abs(i - (n - 1) / 2) / ((n - 1) / 2); l = mix(.150, .245, k ** 1.3); q = mix(.0165, .0215, k); y = Y0 + .270; p = of(lathe([(.006, 0), (q * .9, .022), (q, .026), (q, l), (q * .93, l + .002), (q * .86, l - .01)], 9, 'turned', 0xffffff, 1, 40), 'turned', None, .75).at(f - .030, y, z); pipes.append(p); pipes.append(of(face(make(a_([(f - .030 - q - .0012, y + a, z + b) for a, b in ((.032, -q * .55), (.032, q * .55), (.050, q * .42), (.050, -q * .42))]), np.tile((-1., 0, 0), (4, 1)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)], 'black', 0xffffff)), 'black', 0x060403, 0))
    for y in (Y0 + .262, Y1 - .200): o.append(plain(wood(.052, .016, W - .06, 'paint', b=.003, uv=1.05).at(f - .026, y, 0), CREAM, .6, True))
    for s in (1, -1):
        for row, c in (([(.020, 0), (.026, .008), (.018, .022)], GOLD), ([(.018, .022), (.022, .12), (.018, .225)], GREEN), ([(.018, .225), (.026, .240), (.020, .25)], GOLD)): o.append(plain(of(lathe(row, 10, 'paint', 0xffffff, 1, 40), 'paint').at(f - .022, Y0 + .27, s * (W / 2 - .030)), c, .6))
    # the cart: shafts to the east, two wheels, a leg
    for s in (1, -1): o += [beam((-.30, Y0 - .045, s * .27), (.62, Y0 - .045, s * .27), .040, .045, 'plank', 0xa89078, .003, uv=1.05, wear=.6), line([(.60, Y0 - .045, s * .27), (.70, Y0 - .040, s * .27), (.86, Y0 - .02, s * .27)], [.020, .0165, .0150], 'plank', 0x8a7460, 7, wear=.7)]
    o.append(beam((.02, .300, -.50), (.02, .300, .50), .030, .030, 'iron', 0x5a5048, .002, uv=1, wear=.5)); [o.append(beam((.02, .30, s * .27), (.02, Y0 - .06, s * .27), .05, .035, 'plank', 0x9a8470, .003, uv=1.05)) for s in (1, -1)]; o.append(beam((-.27, .02, 0), (-.25, Y0 - .03, 0), .040, .040, 'plank', 0x9a8470, .004, uv=1.05, wear=.6)); o.append(beam((-.26, Y0 - .040, -.30), (-.26, Y0 - .040, .30), .035, .035, 'plank', 0x9a8470, 0, uv=1.05))
    for s in (1, -1):
        w = [of(lathe([(.270, -.014), (.296, -.014), (.296, .014), (.270, .014), (.270, -.014)], 22, 'plank', 0xffffff, 1, 30), 'plank', 0xa04030, .7), of(lathe([(.296, -.015), (.3015, -.015), (.3015, .015), (.296, .015)], 22, 'iron', 0xffffff, 1, 30), 'iron', 0x6a6058, .8), of(lathe([(0, -.040), (.024, -.038), (.040, -.022), (.042, .022), (.024, .038), (0, .040)], 12, 'plank', 0xffffff, 1, 40), 'plank', 0xa04030, .7)]
        for i in range(8): a = i / 8 * TAU + .2 * s; w.append(beam((math.sin(a) * .036, 0, math.cos(a) * .036), (math.sin(a) * .274, 0, math.cos(a) * .274), .020, .014, 'plank', 0xb09070, 0, uv=1.05, wear=.7))
        o.append(add(w).at(rx=H).at(.02, .302, s * .485))
    o.append(of(turn([(.026, .004), (.026, -.006), (.016, -.010), (.013, -.030)][::-1], 12), 'turned', None, .5).at(ry=H).at(f - .0, .70, .30)) # where the crank goes in
    pipes = dark(add(pipes), reach=.03, k=.6); pipes.C[:, 3] = np.maximum(pipes.C[:, 3], .72); return add(o), pipes
def crank(): # round its own axis, x
    o = [line([(.02, 0, 0), (-.085, 0, 0)], .0085, 'iron', 0x7a7068, 7, wear=.7), beam((-.080, -.016, 0), (-.080, .130, 0), .018, .008, 'iron', 0x7a7068, .002, uv=1, wear=.8), line([(-.076, .118, 0), (-.180, .118, 0)], .006, 'iron', 0x7a7068, 6), of(lathe([(0, 0), (.014, .002), (.019, .02), (.021, .05), (.017, .078), (.012, .084), (0, .085)], 10, 'veneer', 0xffffff, 1, 60), 'veneer', 0xc0a890, .8, 1 / .42).at(rz=H).at(-.092, .118, 0)]; return dark(add(o), reach=.04)
# ---- the monkey: he looks to +z until he is put on the organ
P_.update(fur=real(0x4a2e1c), face=real(0x9a7450)); FUR, FACE = 'fur', 'face'
def monkey(p, fine=False):
    f = Form(p, fine); p = f.p; f.add(ell(p, (0, .100, -.010), (.066, .092, .056)), 0, FUR); f.add(ell(p, (0, .045, .0), (.072, .050, .062)), .03, FUR); limb(f, [(.045, .035, .030), (.072, .050, .110), (.066, .010, .158)], [.032, .023, .017], .012, FUR); f.add(ell(p, (.066, .008, .182), (.018, .011, .030)), .008, FACE); f.add(cone(p, (0, .170, -.004), (0, .205, .006), .032, .030), .02, FUR)
    f.add(ell(p, (0, .252, .010), (.060, .058, .056)), .012, FUR); f.add(ell(p, (.022, .268, .050), (.024, .024, .018)), .008, FACE); f.add(ell(p, (0, .232, .058), (.038, .030, .034)), .010, FACE); f.cut(ell(p, (0, .222, .090), (.026, .0115, .022), turned(8, 0, 0)), .004, 'gum')
    for i in range(3): f.add(ell(p, (.0055 + i * .0075, .2300, .0850 - i * .003), (.0036, .0050, .004)), .001, 'tooth'); f.add(ell(p, (.0055 + i * .0075, .2155, .0830 - i * .003), (.0034, .0045, .004)), .001, 'tooth')
    f.cut(ell(p, (.006, .249, .0935), (.0035, .003, .005)), .002, 'dark'); eye(f, (.0215, .2700, .0660), .0095); f.add(ell(p, (.0215, .2835, .064), (.0145, .0045, .008)), .004, FUR); f.add(ell(p, (.068, .255, .0), (.024, .028, .009), turned(0, -25, 0)), .006, FACE); f.cut(ell(p, (.070, .255, .010), (.014, .018, .006), turned(0, -25, 0)), .003, 'gum')
    f.add(np.maximum(ell(p, (0, .287, .0), (.093, .0085, .090)), -p[:, 1] + .27), .002, 'cream'); f.add(np.maximum(ell(p, (0, .292, .0), (.052, .046, .052)), .288 - p[:, 1]), .004, 'cream'); f.lay(np.maximum(np.abs(p[:, 1] - .299) - .007, ell(p, (0, .30, 0), (.058, .05, .058)) - .004), .0025, 'red', ell(p, (0, .292, .0), (.052, .046, .052))) # a straw hat with a ribbon
    vest = np.maximum(np.maximum(np.abs(p[:, 1] - .115) - .060, ell(p, (0, .10, -.01), (.080, .11, .072))), .012 - np.where(p[:, 2] > 0, p[:, 0], 1.) + .10 * np.maximum(0, p[:, 1] - .10)); f.lay(vest, .0045, 'blue'); [f.add(at(p, (.022 + .004 * i, .135 - i * .028, .050 + .004 * i)) - .0058, .001, 'gold') for i in range(3)]
    for i in range(5): t = i / 4; f.d = np.minimum(f.d, cone(p, (0, .03 + .05 * t * t, -.055 - .03 * t), (0, .03 + .05 * (t + .25) ** 2, -.055 - .03 * (t + .25)), .009, .008)); f.mark(p[:, 2] < -.064, FUR)
    f.dent(.0012 * np.sin(p[:, 1] * 260 + 6 * murmur(p, 30, 1)) * (p[:, 2] < .03) * (p[:, 1] < .28)); return grain(f, .0006)
def arm(p, fine=False): # from the shoulder at 0 to a hand like a small board; it claps towards -x
    f = Form(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1), fine); f.p = p; f.add(ell(p, (0, 0, 0), (.022, .024, .022)), 0, 'blue'); f.add(cone(p, (0, 0, 0), (.022, -.030, .045), .019, .015), .006, FUR); f.add(cone(p, (.022, -.030, .045), (.010, -.010, .105), .015, .011), .006, FUR); f.add(ell(p, (.002, .006, .140), (.0085, .026, .034)), .004, FACE)
    for i in range(4): f.add(cone(p, (.002, .020 - i * .011, .160), (.001, .024 - i * .013, .190 - .004 * abs(i - 1.5)), .0062, .0050), .002, FACE)
    f.add(cone(p, (.004, .022, .122), (-.004, .044, .142), .0065, .005), .003, FACE); return grain(f, .0005)
def cast(g, lo, hi, h, n): # painted by its corners
    s = carve(lambda p: g(p).d, lo, hi, h, n, 'gloss'); f = g(s.P, True); s.C[:, :3] = f.c; s.C[:, 4] = np.where(f.w < .45, 1., .35); s.K[:] = L['gloss']; s.C[:, 5] = np.where(f.w < .45, 1., 0.); s.U = np.stack([s.P[:, 0] + s.P[:, 2], s.P[:, 1]], 1) * 2.2 + 1; return s
SEAT = (.02, Y1 + .022, .06)
if __name__ == '__main__':
    m = cast(monkey, (-.10, -.012, -.11), (.10, .345, .22), .0042, 1500).at(ry=-H).at(*SEAT); b, pipes = body(); write('organ', add([dark(add([b, m]), [b, m, pipes], reach=.07, k=1.1, floor=0), pipes]).at(X0, 0, Z0)); write('crank', crank()); a = cast(arm, (-.03, -.06, -.03), (.05, .06, .21), .0036, 260); write('arm', dark(a, reach=.03)); close('organ')
