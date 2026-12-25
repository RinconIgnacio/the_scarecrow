# The plate camera of the travelling photographer: a brass lens as big as a saucer, a frame of red wood with brass at its corners, bellows, bed, stand with three legs. And the lid, the pole with the pan. Its lens looks north, to -z.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bench import *
G = .105; LY, LZ = 1.14, -4.75; front = lambda s: s.at(0, LY, LZ) # what follows is built round the front of the glass: z grows to the back
def bent(s, c=.045): # wear where hands have been
    return s
def lens():
    o = []
    # inside: a black ring that holds the glass, then steps to the front, so that nothing shines
    inner = [(.1035, .0335), (.1050, .0285), (.1062, .0262), (.1085, .0250), (.1105, .0258), (.1118, .0280), (.1118, .0200)]
    for i in range(6): r, z = .1118 + i * .00155, .0200 - i * .0098; inner += [(r + .00155, z - .0008), (r + .00155, z - .0098)]
    o.append(turn(inner, 44, 'black', wear=.25, sharp=50)); r, z = inner[-1]
    lip = [(r, z)] + [(.1312 - math.cos(a) * .0102, z - .0012 - math.sin(a) * .0078) for a in np.linspace(.12, PI - .10, 8)] + [(.1412, z + .0070)] # the rolled rim: what one sees from far away
    o.append(turn(lip, 56, 'turned', wear=.8, sharp=60)); z1 = lip[-1][1]
    body = [(.1412, z1), (.1380, z1 + .0030), (.1342, z1 + .0110), (.1338, z1 + .0175), (.1364, z1 + .0190), (.1370, z1 + .0210), (.1362, z1 + .0232), (.1334, z1 + .0250), (.1330, .0310), (.1380, .0326)]
    o.append(turn(body, 32, 'turned', wear=.2, sharp=40)); o.append(turn([(.1380, .0326), (.1385, .0334), (.1385, .0506), (.1380, .0514)], 36, 'turned', wear=.4, knurl=1)); o.append(turn([(.1380, .0514), (.1300, .0522), (.1290, .0535), (.1290, .0850), (.1310, .0862), (.1395, .0868), (.1430, .0880), (.1450, .0905), (.1445, .0935), (.1470, .0948), (.1480, .0962)], 32, 'turned', wear=.15, sharp=40))
    o.append(turn([(.1480, .0962), (.1490, .0982), (.1660, .0988), (.1682, .0994), (.1696, .1008), (.1700, .1026), (.1700, .1062)], 44, 'turned', wear=.35, sharp=40)) # the flange on the board
    for i in range(6): a = (i + .5) / 6 * TAU; o.append(screw((math.cos(a) * .1575, math.sin(a) * .1575, .0984), .0058))
    # a pinion at her left: with it he makes it sharp. A slot on top for the stops
    o += [turn([(0, 0), (.0070, .0006), (.0076, .0020), (.0076, .030)], 14, 'brass', wear=.3).at(ry=-H).at(-.128, 0, .066), turn([(0, -.0010), (.0120, -.0004), (.0146, .0012), (.0152, .0030)], 20, 'turned', wear=.7).at(ry=H).at(-.176, 0, .066), turn([(.0152, .0030), (.0152, .0130)], 20, 'turned', wear=.6, knurl=1).at(ry=H).at(-.176, 0, .066), turn([(.0152, .0130), (.0110, .0150), (.0060, .0156)], 20, 'turned', wear=.5).at(ry=H).at(-.176, 0, .066), of(box(.03, .016, .052, 'brass', 0xffffff, .002), 'brass', None, .3).at(-.136, 0, .066), of(box(.060, .014, .010, 'brass', 0xffffff, .0015), 'brass', None, .3).at(0, .132, .070), of(box(.052, .004, .0036, 'black', 0xffffff, .0004), 'black', 0x050403, 0).at(0, .1384, .070)]
    # the little eye the string of the lid is tied to, below
    o.append(of(ring(.0046, .0012, 10, 5, 'brass'), 'brass', None, .5).at(rx=0, rz=0, ry=0).at(.040, -.1375, -.004))
    return front(add(o))
def board(): # it carries the lens: one piece of figured wood, let into the frame
    n, h = 48, .1845; g = np.arange(n + 1) / n * TAU + PI / 4; u = np.stack([np.cos(g), np.sin(g)], 1); e = 1 / np.maximum(np.abs(u[:, 0]), np.abs(u[:, 1])); R = []
    for k in (0, .07, .18, .42, 1): r = .1660 + 0 * e; q = r + (h * e - r) * k; R.append(np.concatenate([u * q[:, None], np.full((n + 1, 1), .1062)], 1))
    P = np.concatenate(R); m = n + 1; F = [t for i in range(len(R) - 1) for j in range(n) for a in [i * m + j] for t in ((a, a + 1, a + m + 1), (a, a + m + 1, a + m))]; s = make(P, np.tile((0., 0, -1), (len(P), 1)), P[:, :2], F, 'veneer', 0xffffff); s.U = (P[:, :2] * [1, -1] + [.2085, .30]) / .42; return front(of(face(s), 'veneer', 0xffffff, .1))
OUTER = .226; RIM = .325
def frames():
    o = [stile([(.0005, .134), (0, .1015), (.0006, .0998), (.0024, .0985), (.0285, .0985), (.0300, .0990), (.0308, .1002), (.0318, .1016), (.0340, .1026), (.0368, .1030), (.0386, .1036), (.0394, .1048), (.0394, .1062)], OUTER, n=5)] # what the lens board sits in, moulded on its inner edge
    L_ = [(0, 0), (.066, 0), (.0695, .0020), (.0705, .0058), (.0695, .0096), (.066, .0116), (.0165, .0116), (.0130, .0128), (.0116, .0165), (.0116, .066), (.0096, .0695), (.0058, .0705), (.0020, .0695), (0, .066)]
    for i in range(4): p = flat(L_, .0014, 'brass', b=.0004, wear=.45).at(-OUTER + .0085, -OUTER + .0085, .0979); q = [screw((-OUTER + .0085 + x, -OUTER + .0085 + y, .0974), .0042) for x, y in ((.0062, .0062), (.036, .0058), (.0640, .0058), (.0058, .036), (.0058, .0640))]; o.append(add([p, *q]).at(rz=i * H))
    for s in (1, -1): # turn-buttons that hold the board
        o += [flat(round_poly(.046, .013, .0060, 5), .0014, 'brass', b=.0004, wear=.4).at(0, s * (OUTER - .0165), .0979), screw((-.0175, s * (OUTER - .0165), .0974), .0036), screw((.0175, s * (OUTER - .0165), .0974), .0036), flat([(x, y * (1 - .25 * (x > 0))) for x, y in round_poly(.034, .0090, .0044, 5)], .0024, 'brass', b=.0007, wear=.8).at(rz=-s * H + .16 * s).at(.0006, s * (OUTER - .0255), .0960), screw((0, s * (OUTER - .0185), .0948), .0046)]
    # the big frame behind, where the plate goes in
    o.append(stile([(.036, .700), (.018, .655), (.017, .622), (.0005, .6165), (0, .604), (.0008, .6018), (.0030, .600), (.0440, .600), (.0462, .6012), (.0480, .604), (.0480, .640)], RIM, n=5)); o.append(stile([(0, .742), (0, .7025), (.002, .7005), (.03, .7005)], RIM - .040, n=2, col=0xc0a898)) # behind the groove for its string the cloth lies over it, and no corner may come through
    for i in range(4): p = flat([(x * 1.25, y * 1.25) for x, y in L_], .0014, 'brass', b=.0004, wear=.3).at(-RIM + .010, -RIM + .010, .5994); q = [screw((-RIM + .010 + x, -RIM + .010 + y, .5989), .0048) for x, y in ((.008, .008), (.046, .007), (.007, .046), (.080, .007), (.007, .080))]; o.append(add([p, *q]).at(rz=i * H))
    o.append(of(box(.56, .56, .004, 'black', 0xffffff, .0005), 'black', 0x14110e, 0).at(0, 0, .738)) # the back is shut
    return front(add(o))
def bellows():
    n = 13; z0, z1, h0, h1 = .133, .603, .192, .286; R = []; r = np.random.default_rng(9); zs = np.linspace(0, 1, n + 1); zs[1:-1] += r.normal(0, .006, n - 1)
    def loop(z, h, c, sag): # a square with its corners cut, a little fallen in
        k = [(-h + c, -h), (-h * .33, -h + .002), (h * .33, -h + .002), (h - c, -h), (h, -h + c), (h - .002, -h * .33), (h - .002, h * .33), (h, h - c), (h - c, h), (h * .33, h - .003), (-h * .33, h - .003), (-h + c, h), (-h, h - c), (-h + .002, h * .33), (-h + .002, -h * .33), (-h, -h + c)]
        return [(x, y - sag * (.5 + .5 * (y < 0)), z) for x, y in k]
    for i in range(n + 1):
        t = zs[i]; h = mix(h0, h1, t) + .0125 + r.normal(0, .0011); z = mix(z0, z1, t); sag = .013 * math.sin(t * PI) + r.normal(0, .0007)
        R += [loop(z - .0019, h - .0007, .026, sag), loop(z, h + .0003, .026, sag), loop(z + .0019, h - .0007, .026, sag)]
        if i < n: t2 = (zs[i] + zs[i + 1]) / 2; R.append(loop(mix(z0, z1, t2), mix(h0, h1, t2) - .0135, .033, sag))
    return front(outward(rings(R, 'leather', 0xc8a088, 1 / .46), (0, 0, .35)))
def bed():
    o = [wood(.40, .024, .80, col=0xe8dcd4, b=.004).at(0, -.302, .36)]; y = -.2815
    for s in (-1, 1):
        o += [wood(.044, .018, .80, col=0xf4e8e0, b=.002).at(s * .150, y, .36), of(box(.010, .004, .70, 'brass', 0xffffff, .0004), 'turned', None, .5).at(s * .150, y + .0105, .36)]; o[-1].C[:, 5] = 1; o[-1].U = o[-1].U[:, ::-1]
        o += [flat(round_poly(.050, .020, .004, 3), .0014, 'brass', b=.0004, wear=.6).at(s * .172, -.302, -.0405), screw((s * .188, -.302, -.0410), .0040), screw((s * .156, -.302, -.0410), .0040)]
        # what holds the front upright: a slotted bar and a nut on either side
        o += [flat([(x, z) for x, z in round_poly(.020, .30, .0095, 4)], .0022, 'brass', b=.0005, wear=.5, holes=[round_poly(.0065, .13, .0030, 3)]).at(ry=H).at(rx=.62).at(s * (OUTER + .006), -.135, .190)]
        o += [turn([(0, 0), (.0110, .0006), (.0126, .0022), (.0126, .0100), (.0105, .0118), (.0060, .0122), (.0058, .020)], 16, 'turned', wear=.7).at(ry=-s * H).at(s * (OUTER + .0300), -.026, .112), turn([(0, 0), (.0080, .0006), (.0092, .0018), (.0092, .0080), (.0050, .0090)], 12, 'turned', wear=.6).at(ry=-s * H).at(s * (OUTER + .0175), -.255, .270)]
        o += [wood(.030, .046, .050, col=0xe0d0c8).at(s * .196, -.253, .118)] # its feet
        o += [turn([(0, 0), (.0190, .0007), (.0212, .0024), (.0220, .0044)], 20, 'turned', wear=.8).at(ry=-s * H).at(s * .246, -.302, .240), turn([(.0220, .0044), (.0220, .0140)], 20, 'turned', wear=.7, knurl=1).at(ry=-s * H).at(s * .246, -.302, .240), turn([(.0220, .0140), (.0180, .0165), (.0070, .0172), (.0066, .046)], 20, 'turned', wear=.4).at(ry=-s * H).at(s * .246, -.302, .240)] # and what he moves it with
        o += [beam((s * .150, -.272, .54), (s * .318, .06, .640), .018, .0025, 'brass', b=.0005, uv=1)]
    o += [wood(.44, .036, .040, col=0xf0e4dc, b=.003).at(0, -.2520, .118), of(box(.36, .0012, .014, 'brass', 0xffffff, .0003), 'brass', None, .4).at(0, -.2335, .1105)]
    return front(add(o))
HEAD = a_([0, .800, LZ + .345]); FEET = [a_([-.44, 0, -4.86]), a_([.44, 0, -4.86]), a_([0, 0, -3.965])]
def stand():
    o = [of(lathe([(0, -.022), (.055, -.022), (.060, -.018), (.100, -.010), (.104, -.004), (.104, .010), (.098, .016), (0, .016)], 28, 'veneer', 0xffffff, 1, 40), 'veneer', 0xb09a90, .2, 1 / .42).at(*HEAD), of(lathe([(.100, .0005), (.1052, .001), (.1052, .008), (.100, .0085)], 28, 'turned'), 'turned', None, .5).at(*HEAD), of(lathe([(0, -.056), (.012, -.056), (.016, -.050), (.016, -.034), (.010, -.030), (.010, -.020)], 12, 'turned'), 'turned', None, .6).at(*HEAD)]
    for i, f in enumerate(FEET):
        d = f - HEAD; d[1] = 0; d /= np.linalg.norm(d); side = np.cross(Y, d); top = HEAD + d * .086 + Y * -.022; run = f - top; l = np.linalg.norm(run); at = lambda t, s=0.: top + run * t + side * s
        o += [of(box(.060, .034, .020, 'brass', 0xffffff, .002), 'brass', None, .4).at(ry=math.atan2(d[0], d[2])).at(*(top + Y * .006)), line([at(0, -.036) + Y * .004, at(0, .036) + Y * .004], .0052, 'brass', sides=8, wear=.5)]
        for s in (-1, 1): o.append(beam(at(-.012, s * .0255), at(.60, s * .0135), .0125, .024, 'veneer', 0xd8c8c0, .0022, uv=1 / .42))
        o.append(beam(at(.42), at(.965), .0135, .021, 'veneer', 0xc8b8b0, .002)); c = at(.585); o += [beam(at(.565), at(.605), .046, .030, 'brass', b=.0015, uv=1, wear=.5), beam(at(.425), at(.447), .034, .027, 'brass', b=.0012, uv=1, wear=.3)]; n = np.cross(side, run / l); o.append(turn([(0, 0), (.0085, .0006), (.0100, .0020), (.0100, .0085), (.0050, .0095), (.0048, .020)], 12, 'turned', wear=.7).at(ry=math.atan2(d[0], d[2]) + PI).at(*(c + d * .034)))
        o.append(tube([at(.955), at(.972), at(.996)], [.0115, .0100, .0030], 9, 'iron', 0xffffff, 1)); o[-1] = of(o[-1], 'iron', 0x6a625a, .4)
    return add(o)
def camera(): s = add([lens(), board(), frames(), bellows(), bed(), stand()]); return dark(s, reach=.10, floor=0)
def lid(): # pasteboard and brass once, leather over it, worn pale at the edge. Round its own middle, looking to -z; it sits over the rim
    R = .1465; face_ = [(0, -.0052), (.006, -.0052), (.0085, -.0040), (.050, -.0038), (.0535, -.0060), (.0575, -.0062), (.0610, -.0040), (.108, -.0030), (.1115, -.0052), (.1155, -.0054), (.1190, -.0030), (.134, -.0016), (.1410, .0002), (.1450, .0034), (R, .0080), (R, .0290), (.1455, .0305), (.1435, .0300), (.1430, .0100), (0, .0100)]
    s = of(lathe(face_, 36, 'leather', 0xffffff, 1, 50), 'leather', 0xe0b48c, .45).at(rx=H); s.U = s.P[:, :2] / .40 + .8; e = [of(ring(.0062, .0014, 10, 4, 'brass'), 'brass', None, .6).at(rx=H).at(0, .1525, .016), of(box(.016, .010, .003, 'brass', 0xffffff, .0008), 'brass', None, .5).at(0, .1455, .0065)]; return dark(add([s, *e]), reach=.03)
def pole(): # a pan of tin on a rod, a ridge of powder in it, black from all the evenings before
    x, y, z = .95, 2.15, -4.3; o = [line([(x, .06, z), (x, 1.05, z)], .0100, 'iron', 0x7a7068, 9), line([(x, 1.0, z), (x, y - .03, z)], .0070, 'iron', 0x7a7068, 9), of(lathe([(.0125, 0), (.0160, .006), (.0160, .022), (.0125, .028)], 14, 'turned'), 'turned', None, .5).at(x, 1.02, z), of(lathe([(.010, 0), (.0165, .012), (.0185, .05), (.0160, .09), (.0180, .12), (.0120, .135), (.0080, .14)], 14, 'veneer', 0xffffff, 1, 60), 'veneer', 0xa08c80, .4, 1 / .42).at(x, y - .172, z)]
    for a in (.5, .5 + TAU / 3, .5 + TAU * 2 / 3): o.append(line(curve([(x, .26, z), (x + math.cos(a) * .06, .20, z + math.sin(a) * .06), (x + math.cos(a) * .17, .05, z + math.sin(a) * .17), (x + math.cos(a) * .22, .008, z + math.sin(a) * .22)], 6), .0075, 'iron', 0x6a6058, 6))
    w, d, h = .17, .062, .021; prof = [(-d, h), (-d, .0035), (-d + .004, 0), (d - .004, 0), (d, .0035), (d, h * 2.6), (d - .0014, h * 2.6), (d - .0014, .0045), (d - .005, .0016), (-d + .005, .0016), (-d + .0014, .0045), (-d + .0014, h)]
    xs = np.linspace(-w, w, 6); R = [[(x + u, y + q, z + p) for p, q in prof] for u in xs]; s = rings(R, 'iron', 0x4c4640, 1, .15); o.append(s.smooth()); o += [of(box(.0016, h * 1.6, d * 2, 'iron', 0xffffff, .0004), 'iron', 0x4c4640, .15).at(x + sg * w, y + h * .8, z) for sg in (-1, 1)]
    P = grid(lambda u, v: a_([x + (u - .5) * .30, y + .002 + .012 * math.sin(v * PI) ** .8 * (math.sin(u * PI) ** .4) * (1 + .3 * math.sin(u * 31) * math.sin(u * 13 + 1)), z + (v - .5) * .058]), 18, 4, 'powder'); P = outward(P, (x, y - .05, z)); o.append(of(P, 'powder', 0x9a968c))
    o += [line([(x + .150, y + .004, z + .058), (x + .150, y + .050, z + .050), (x + .120, y + .058, z + .010), (x + .118, y + .022, z)], .0018, 'iron', 0x8a7a60, 5), line(curve([(x + .150, y, z + .06), (x + .120, y - .12, z + .06), (x + .03, y - .25, z + .02), (x + .012, y - .60, z + .012), (x + .02, y - 1.2, z + .015), (x + .012, .3, z)], 14), .0028, 'cloth', 0x3a2a1e, 4)]
    return dark(add(o), reach=.08)
if __name__ == '__main__':
    write('camera', camera()); write('lid', lid()); write('pole', pole()); close('camera')
