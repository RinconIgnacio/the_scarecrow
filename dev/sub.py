"""sub(file, (old, new), ...): every old text has to stand there exactly once, or nothing is written."""
def sub(f, *pairs):
    s = open(f).read()
    for a, b in pairs:
        n = s.count(a)
        assert n == 1, (f, a[:110], n); s = s.replace(a, b)
    open(f, 'w').write(s)
