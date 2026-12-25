"""Ines as the eighth courier, in the uniform of the seventh. Everything but the light, as folk/out/courier7.npz.   python art/ines/shape.py"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../folk', HERE + '/../her', HERE + '/..']
import couriers as C
E = C.E
while len(C.WHO) < 7: raise SystemExit('the seven are gone')
C.WHO.append(dict(year=2024, tall=1.65, sex='female', age=.10, race=(.30, .60, .10), weight=.42, seed=23, cap='ball', coat='strip', hair='tail', grey=0, beard=None, look=(0, 0), turn=.06, tilt=-.03, folds=.10, tone=(.56, .37, .26),
    more={'head/head-oval': .4, 'cheek/*-cheek-bones-incr': .35, 'eyes/*-eye-scale-incr': .2, 'eyes/*-eye-corner2-up': .15, 'mouth/mouth-lowerlip-volume-incr': .35, 'nose/nose-scale-horiz-incr': .15, 'chin/chin-width-decr': .2, E + 'mouth-corner-puller': .18}))
print(C.build(7))
