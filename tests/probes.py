"""Run in-page scripts against a bundle of the working tree, in ego lite (how to: tests/README.md).
  tests/probes.sh [name-filter ...] [-j N] [--out FILE]    every probe in tests/probes/ that matches
  tests/probe.sh <script> [0|1|both]                       one script's whole output (a probe, checks.js, pacing.js)
The script is pasted over the game's final frame() call as tests/playtest.py does, the page is served from
memory by this process on a port of its own, and tests/run-page.js opens it in a tab of one ego lite task space.
"""
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote
import argparse
import json
import os
import re
import signal
import subprocess
import sys
import tempfile
import threading
import time

from playtest import bundle, marker

here = Path(__file__).resolve().parent
probes = here / 'probes'
# Top of <head>: note a script error while the page loads (the pasted script then never ran) for run-page.js,
# which otherwise waits out the whole time limit.
HOOK = '<script>addEventListener("error",e=>{if(document.readyState!="complete")window.pageError=e.message+" ("+e.filename.split("/").pop()+":"+e.lineno+")"})</script>'
# A touchscreen laptop: the fine pointer of a desktop plus touch events, which no CDP emulation gives.
FINETOUCH = '<script>window.ontouchstart=null;Object.defineProperty(Navigator.prototype,"maxTouchPoints",{get:()=>10,configurable:true})</script>'
AFTER_MODELS = (b'assetsReady.then(()=>C.detailReady).then(()=>{\n', b'\n}).catch(e=>{window.pageError=String(e&&e.stack||e).split("\\n")[0]});')
BROKE = re.compile(r'(PROBE ERROR|THROW|ERROR|\w*Error)\b')
runs, children, stop = {}, set(), threading.Event()


def table(name):
    """Rows of a tab-separated file in tests/probes/, without its header, comments and blank lines."""
    lines = [l for l in (probes / name).read_text(encoding='utf8').splitlines() if l.strip() and not l.startswith('#')]
    return [l.split('\t') for l in lines[1:]]


def plan(script, modes=None):
    """The runs of one script: its rows in RUN.tsv, or one desktop run; `modes` (0, 1 or both) overrides them."""
    rows = [r + [''] * 6 for r in table('RUN.tsv') if r[0] == script.stem]
    if modes:
        rows = [['', m] + [''] * 4 for m in {'0': ['desktop'], '1': ['touch'], 'both': ['desktop', 'touch']}[modes]]
    out = []
    for _, mode, w, h, solo, limit in (r[:6] for r in rows or [[''] * 6]):
        run = dict(script=script, mode=mode or 'desktop', w=int(w or 1280), h=int(h or 720), solo=solo == '1', timeout=int(limit or 180))
        run['id'] = script.stem + (f"@{run['mode']}-{run['w']}x{run['h']}" if rows else '')
        out.append(run)
    return out


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        run = runs.get(unquote(self.path.partition('?')[0].strip('/')))
        if not run:
            return self.send_error(404)
        start, middle, end = self.server.parts
        # Archived routes have probes with chapter indices from before the diner.
        if run['script'].stem in ('night', 'opening'):
            start = start.replace(b' data-journey', b'')
        # The probe runs once the actor models are in, as a player can only press Play then.
        body = [start, (HOOK + (FINETOUCH if run['mode'] == 'finetouch' else '')).encode(), middle, AFTER_MODELS[0], run['script'].read_bytes(), AFTER_MODELS[1], end]
        self.send_response(200)
        for header in (('Content-Type', 'text/html; charset=utf-8'), ('Content-Length', sum(map(len, body))), ('Cache-Control', 'no-store')):
            self.send_header(*header)
        self.end_headers()
        for part in body:
            self.wfile.write(part)

    def log_message(self, *args):
        pass


def ego(script, limit):
    """Run one script in ego lite's Node and return what it printed. Killing the CLI does not stop the script."""
    child = subprocess.Popen(['ego-browser', 'nodejs'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    children.add(child)
    try:
        return child.communicate(script, timeout=limit)[0]
    except subprocess.TimeoutExpired:
        return ''
    finally:
        child.kill()
        children.discard(child)


def judge(run, waivers):
    """Open the run's page and count its PASS and FAIL lines; a thrown error or no output is never a pass."""
    if stop.is_set():
        return dict(run, text='', passed=0, lost=[], waived=[], status='ERROR not run')
    # Each run gets an origin of its own (http://<n>.localhost), so no two share localStorage.
    env = dict(SPACE=run['space'], url=f"http://r{run['n']}.localhost:{run['port']}/{quote(run['id'])}", **{k: run[k] for k in ('mode', 'w', 'h', 'timeout')})
    if run['script'].name in ('opening.js', 'night.js'):
        env['url'] += '?' + run['script'].stem + '=1'
    answer = re.search(r'^@@RUN (.*)$', ego(f'const env = {json.dumps(env)};\n' + (here / 'run-page.js').read_text(encoding='utf8'), run['timeout'] + 90), re.M)
    got = json.loads(answer[1]) if answer else {'error': 'ego lite gave no answer'}
    text = got.get('text', '')
    fails = [l[5:] for l in text.splitlines() if l.startswith('FAIL ')]
    waived = [(l, why) for l in fails for probe, part, why in waivers if probe == run['script'].stem and part in l]
    lost = [l for l in fails if l not in [w[0] for w in waived]]
    broke = got.get('error') or next((l for l in text.splitlines() if BROKE.match(l)), '') or ('' if text.strip() else 'empty output')
    status = 'ERROR ' + broke[:160] if broke else 'FAIL' if lost else 'ok'
    return dict(run, text=text, passed=sum(l.startswith('PASS ') for l in text.splitlines()), lost=lost, waived=waived, status=status)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('filters', nargs='*', help='run the probes whose name contains any of these (all when none)')
    ap.add_argument('-j', type=int, default=4, help='pages open at once (default 4)')
    ap.add_argument('--out', type=Path, help='also write the table here, tab-separated')
    ap.add_argument('--show', nargs='+', metavar=('SCRIPT', 'MODE'), help='print one script\'s output; MODE is 0 (desktop), 1 (touch) or both')
    args = ap.parse_args()
    if args.show:
        script = next((p for p in (Path(args.show[0]), probes / args.show[0], probes / (args.show[0] + '.js')) if p.is_file()), None)
        if not script or len(args.show) > 2 or args.show[1:] not in ([], ['0'], ['1'], ['both']):
            ap.error('usage: tests/probe.sh <script> [0|1|both]')
        todo = plan(script.resolve(), *args.show[1:])
    else:
        todo = [r for p in sorted(probes.glob('*.js')) if not args.filters or any(f in p.stem for f in args.filters) for r in plan(p)]
        if not todo:
            ap.error('no probe matches ' + ' '.join(args.filters))
    waivers = table('WAIVERS.tsv')
    with tempfile.TemporaryDirectory() as tmp:
        head, rest = bundle(Path(tmp) / 'bundle.html').split('<head>', 1)
    middle, end = rest.split(marker)
    server = ThreadingHTTPServer(('127.0.0.1', 0), Page)
    server.parts = [(head + '<head>').encode(), middle.encode(), ('\n}' + end).encode()]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    space = f'scarecrow probes {os.getpid()} {int(time.time())}'
    for n, run in enumerate(todo):
        runs[run['id']] = run
        run.update(n=n, space=space, port=server.server_port)
    for sig in (signal.SIGTERM, signal.SIGHUP):
        signal.signal(sig, lambda *a: sys.exit(143))  # so the finally below runs
    wide = max(len(r['id']) for r in todo)
    rows, started = [], time.time()

    def report(r):
        rows.append(r)
        if args.show:
            print(f"[{r['mode']} {r['w']}x{r['h']}] " + (r['text'] or r['status']), flush=True)
        else:
            print(f"{r['id']:<{wide}}  {r['passed']:>4}  {len(r['lost']):>4}  {len(r['waived']):>6}  {r['status']}", flush=True)

    if not args.show:
        print(f"{'name':<{wide}}  pass  fail  waived  status")
    pool = ThreadPoolExecutor(args.j)
    try:
        opened = ego(f'await createTaskSpace({json.dumps(space)})', 60)
        if space not in opened:
            sys.exit('ego lite did not open a task space: ' + opened.strip())
        for r in pool.map(lambda r: judge(r, waivers), [r for r in todo if not r['solo']]):
            report(r)
        for r in todo:
            if r['solo']:
                report(judge(r, waivers))
    finally:
        # Closing the task space closes every tab a run still has open, also after Ctrl-C or kill.
        stop.set()
        for child in list(children):
            child.kill()
        pool.shutdown(cancel_futures=True)
        ego(f'await (await useTaskSpace({json.dumps(space)})).finish({{ keep: [] }})', 60)
        server.shutdown()
    bad = [r for r in rows if r['status'] != 'ok']
    total = ['total', sum(r['passed'] for r in rows), sum(len(r['lost']) for r in rows), sum(len(r['waived']) for r in rows),
             f"{len(rows) - len(bad)} of {len(rows)} ok, {sum(r['status'] == 'FAIL' for r in rows)} FAIL, {sum(r['status'].startswith('ERROR') for r in rows)} ERROR"]
    waived = [f"waived\t{r['id']}\t{line}\t{why}" for r in rows for line, why in r['waived']]
    if not args.show:
        print(f"{total[0]:<{wide}}  {total[1]:>4}  {total[2]:>4}  {total[3]:>6}  {total[4]}", *waived, sep='\n', flush=True)
        print(f'{time.time() - started:.0f} s', file=sys.stderr)
    if args.out:
        lines = [['name', 'pass', 'fail', 'waived', 'status']] + [[r['id'], r['passed'], len(r['lost']), len(r['waived']), r['status']] for r in rows] + [total]
        args.out.write_text('\n'.join(['\t'.join(map(str, l)) for l in lines] + waived) + '\n', encoding='utf8')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
