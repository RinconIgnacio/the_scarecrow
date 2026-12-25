# The farmhouse: its front, the porch, the hall and the living room, and all that moves in them. In the workshop of the props lane: art/b.sh farm/build.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop2 import *
import outside as A, inside as B
def solid(x, z, w, d, y0, y1): return box(w, y1 - y0, d, 'gloss', 0, .02).at(x, (y0 + y1) / 2, z) # stands for things of the other lanes: they shade the floor, no more
(bo, bo_ao, tr), po, le, (ha, ha_), (ro, ro_) = A.front(), A.porch(), A.leaf(), B.hall(), B.room(); tr = add([tr, A.sash()]); fr = add([bo, tr]); shut = le.at(.48, 0, -.16); board = B.sideboard().at(-1.36, 0, -5.15, ry=-H); lamp = B.lamp().at(-6.93, 0, -.56, ry=.6); di, sh, ru = B.dishes(), B.sheet(), B.rug([]); stuff = add([board, lamp, di, sh])
def thin(s, near): b = s.copy(); b.N = -b.N; return np.maximum(shade_(s, near, .20), shade_(b, near, .20)) # paper is seen from both sides
others = [solid(-3.95, -3.12, .74, .74, .13, .46), solid(-3.95, -2.80, .70, .16, .40, 1.1), solid(-4.55, -7.05, 1.1, .5, .05, .55), solid(-6.83, -4.9, .62, 1.2, .02, 1.1), solid(-4.0, -4.0, .5, .3, .0, .12)]
write('front', fr, ao=np.concatenate([bo_ao, shade_(tr, [fr, po, shut], .40)])); write('porch', po, .45, [po, fr, shut]); write('leaf', le, .10); write('hall', add([ha, ha_]), ao=np.concatenate([shade_(ha, [ha, ha_], .45), thin(ha_, [ha, ha_])])); write('room', add([ro, ro_]), ao=np.concatenate([shade_(ro, [ro, ro_, sh, board, *others], .55), thin(ro_, [ro, ro_])])); write('rug', ru, .16, [ru, di, sh, *others]); write('stuff', stuff, .26, [stuff, ro, ru])
for n, s, reach in (('swing', A.swing(), .16), ('bell', A.bell(), .06), ('disc', A.disc(), .06), ('pipe', A.pipe_(), .05), ('clapper', A.clapper(), .05), ('lump', A.lump_(), .05), ('peg', A.peg(), .03), ('bars', A.bars(), .05)): write(n, s, reach)
pa, mid = A.panes(); write('panes', pa, ao=mid); done()
