"""Grey look at what he wears before anything is painted: art/b.sh teo/see.py -- out.jpg x,y,z  tx,ty,tz  lens  [name ...]. Reads out/<name>-3.npz"""
import sys, os; ME = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ME + '/..']
from kit import *
import numpy as np
O = ME + '/out/'; a = sys.argv[sys.argv.index('--') + 1:]; reset(); b = np.load(O + 'body.npz'); m = np.load(O + 'man.npz'); obj('skin', m['v'], m['F'].tolist(), None, material('s', color=(.32, .17, .10), rough=.5)); eye, to = (tuple(map(float, k.split(','))) for k in a[1:3])
for n, c in (('jacket', (.13, .15, .18)), ('trousers', (.2, .17, .13)), ('hood', (.3, .3, .29))): obj(n, np.load(f'{O}{n}-3.npz')['P'], np.load(f'{O}{n}0.npz')['G3'].tolist(), None, material(n, color=c, rough=.85))
q = np.load(O + 'body-trousers.npz'); obj('boots', q['v'], [f for f in q['F'].tolist() if q['v'][f][:, 2].max() < .16], None, material('b', color=(.05, .04, .035), rough=.5))
shot(a[0], eye, to, (560, 560), float(a[3]), ((eye[0] - 1.2, eye[1] * .8, 1.0), 40 * (abs(eye[0]) + abs(eye[1]))), fill=.12, samples=12)
