"""Her picture, taken with the same camera as the seven others: art/b.sh ines/shoot.py -- 7 [size] [samples]. Writes folk/out/face7.png"""
import os, re; HERE = os.path.dirname(os.path.abspath(__file__)); F = os.path.abspath(HERE + '/../folk/portraits.py'); s = open(F).read()
def add(name, value):
    global s; s, k = re.subn(r"(\b%s = \[.*?)\]\[n\]" % name, lambda m: m.group(1) + ', ' + value + '][n]', s, 1); assert k == 1, name
add('HAIR', '(.028, .017, .012)'); add('TONE', '(.56, .37, .26)'); add('COAT', "'strip'"); add('CLOTH', '((.05, .055, .065), (.40, .25, .08))'); add('CAP', '(.40, .25, .08)')
s = s.replace('][n]', '][min(n, 6)]'); [s := s.replace(a + '][min(n, 6)]', a + '][n]') for a in ('(.028, .017, .012)', '(.56, .37, .26)', "'strip'", '((.05, .055, .065), (.40, .25, .08))', '(.40, .25, .08)')]
exec(compile(s, F, 'exec'), {'__file__': F, '__name__': '__main__'})
