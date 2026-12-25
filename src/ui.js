import { LINES, GOALS, DO, HINTS, RULE, UI } from './lines.js';

// Everything on the glass: jute, stencil and thread. Builds its own elements in #glass, so index.html and dev/words.html share them.
const $ = id => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647; // as in load.js, which would bring three.js along
const fingers = matchMedia('(pointer: coarse)').matches || /[?&]fingers/.test(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The address of a file. Online it carries a stamp, see tools/stamp.mjs. */
const file = f => `${f}${window.stamps?.[f] ? `?v=${window.stamps[f]}` : ''}`;
let seams = 0;
/** A running stitch round a piece of cloth, sewn as far as sew(el, k). */
const seam = () => { const id = `seam${seams++}`; return `<svg class="seam" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect class="sewn" pathLength="1"/></mask><rect class="holes"/><rect class="thread" mask="url(#${id})"/></svg>`; };
const sew = (el, k) => el.querySelector('.sewn').style.strokeDasharray = `${k} 2`;
/** Words with [KEYS] in them. */
const key = (el, text) => { el.replaceChildren(...text.split(/(\[[^\]]+\])/).filter(Boolean).map(t => t[0] === '[' ? Object.assign(document.createElement('kbd'), { textContent: t.slice(1, -1) }) : t)); };

$('glass').innerHTML = `
<div id="play" hidden>
  <div id="breath" aria-hidden="true"><div><i></i></div><div><i></i></div></div>
  <div id="now"><p id="goal" class="jute" role="status" hidden><svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path class="edge" d="M4 4 20 20M20 4 4 20"/><path d="M4 4 20 20M20 4 4 20"/></svg><b></b></p><p id="rule" class="dyed" hidden></p><svg class="ear" viewBox="0 0 120 16" aria-hidden="true"><path/></svg></div>
  <div id="mark" hidden aria-hidden="true"><svg class="x" viewBox="0 0 24 24"><path class="edge" d="M4 4 20 20M20 4 4 20"/><path d="M4 4 20 20M20 4 4 20"/></svg><b></b></div>
  <div id="ring" hidden><svg viewBox="0 0 80 80" aria-hidden="true"><mask id="wound"><circle class="sewn" cx="40" cy="40" r="32" pathLength="1"/></mask><circle class="pits" cx="40" cy="40" r="32" pathLength="144"/><circle class="holes" cx="40" cy="40" r="32" pathLength="144"/><g mask="url(#wound)"><circle class="edge" cx="40" cy="40" r="32" pathLength="144"/><circle class="thread" cx="40" cy="40" r="32" pathLength="144"/></g></svg><p class="dyed"></p></div>
  <p id="hint" class="jute" role="status" hidden>${seam()}<b></b></p>
  <p id="say" class="dyed" role="status" hidden></p>
  <p id="keys" class="dyed" hidden></p>
  <button id="use" class="dyed" type="button" hidden>${seam()}<b></b></button>
  <button id="still" class="jute" type="button" hidden>${seam()}<b></b></button>
  <section id="dead" role="status" hidden><h1></h1><p class="dyed"></p><p id="tally" class="dyed" hidden></p><p class="jute">${seam()}<b></b></p></section>
</div>
<div id="card" hidden><h1></h1><p class="dyed"></p></div>
<main id="menu">
  <h1></h1>
  <section id="end" class="jute" hidden><svg aria-hidden="true"></svg><h2></h2><p></p></section>
  <div id="foot">
    <div id="row"><button id="go" class="jute" type="button" disabled>${seam()}<b></b></button><button id="new" class="dyed" type="button" hidden></button><button id="shift" class="dyed" type="button"></button><button id="list" class="dyed" type="button"></button><button id="more" class="dyed" type="button"></button><button id="lang" class="dyed" type="button"></button></div>
    <p id="how" class="dyed"></p><p id="warn" class="dyed"></p>
  </div>
</main>
<p id="version">v${document.querySelector('meta[name=version]')?.content ?? ''}</p>
<dialog id="sets" class="dyed">
  <form method="dialog">${seam()}
    <h2></h2>
    <label><span data-t="volume"></span><input type="range" name="volume" min="0" max="1" step=".05"></label>
    <label><span data-t="bright"></span><input type="range" name="bright" min=".7" max="1.7" step=".05"></label>
    <label><span data-t="look"></span><input type="range" name="look" min=".3" max="2" step=".1"></label>
    <label><span data-t="invert"></span><input type="checkbox" name="invert"></label>
    <label><span data-t="flashes"></span><input type="checkbox" name="soft"></label>
    <label id="hears"><span data-t="hears"></span><input type="checkbox" name="hears"></label><p id="mic"><span></span><svg class="ear" viewBox="0 0 120 16" aria-hidden="true"><path/></svg></p>
    <button class="jute" type="submit"></button>
  </form>
</dialog>
<dialog id="parts" class="dyed">
  <form method="dialog">${seam()}
    <h2></h2>
    <ol>${Object.keys(UI.parts).map(p => `<li><button type="button" data-part="${p}"><span><img alt="" loading="lazy" width="480" height="270" src="${file(`assets/parts/${p}.webp`)}">${seam()}</span><b></b></button></li>`).join('')}</ol>
    <button class="jute" type="submit"></button>
  </form>
</dialog>`;

const box = $('glass'), say = $('say'), hint = $('hint'), goal = $('goal'), rule = $('rule'), ring = $('ring'), use = $('use'), still = $('still'), mark = $('mark'), keys = $('keys'), sets = $('sets'), form = sets.querySelector('form'), parts = $('parts'), ears = document.querySelectorAll('.ear');
const saved = (() => { try { return JSON.parse(localStorage.mill ?? '{}'); } catch { return {}; } })();
const set = { lang: /^es/.test(navigator.language) ? 'es' : 'en', volume: 1, bright: 1, look: 1, invert: false, flashes: calm ? .3 : 1, hears: false, ...saved }; if (fingers) set.hears = false;
const keep = () => { try { localStorage.mill = JSON.stringify(set); } catch { } };
const L = () => set.lang === 'es' ? 1 : 0, t = pair => pair[L()];

let state = 'load', loaded = 0, score = { seconds: 0, deaths: 0 }, calls = {}, whyId = null, goalId = null, hintId = null, sayId = null, useId = null, hintFor = 0, sayFor = 0, hang = false, refused = false;

/** The name of the game, every letter on its own thread. */
function letters(h, title) {
  h.setAttribute('aria-label', title); let n = 0; const odd = Math.floor(title.length * .62); // one of them has no thread and never sways
  h.replaceChildren(...title.split(' ').map(w => { const word = document.createElement('span'); word.ariaHidden = 'true'; word.append(...[...w].map(c => { const i = document.createElement('i'); if (c === '\u00a0') { i.className = 'gap'; return i; } i.dataset.c = c; i.innerHTML = `<b>${c}</b>`; i.style.setProperty('--n', n); i.style.setProperty('--drop', [.1, .02, .13, .05, .09, 0, .11, .04, .07, .12][n % 10]); if (n++ === odd) i.className = 'him'; return i; })); return word; }));
}

/** Writes every word again: at the start and when the language changes. */
function words() {
  document.documentElement.lang = set.lang; document.title = t(UI.title);
  for (const h of document.querySelectorAll('h1')) letters(h, t(h.parentNode.id === 'dead' ? UI.dead : UI.title)); $('dead').querySelector('.jute b').textContent = t(fingers ? UI.back.slice(2) : UI.back); $('card').querySelector('p').textContent = t(RULE);
  $('new').textContent = t(UI.anew); $('more').textContent = t(UI.sets); $('lang').textContent = t(UI.other); $('lang').lang = set.lang === 'es' ? 'en' : 'es'; key($('how'), t(fingers ? UI.thumbs : UI.keys));
  form.querySelector('h2').textContent = t(UI.sets); form.querySelector('button').textContent = t(UI.done); for (const e of form.querySelectorAll('[data-t]')) e.textContent = t(UI[e.dataset.t]);
  $('list').textContent = parts.querySelector('h2').textContent = t(UI.list); parts.querySelector('[type=submit]').textContent = t(UI.done); for (const b of parts.querySelectorAll('[data-part]')) b.querySelector('b').textContent = t(UI.parts[b.dataset.part]);
  key(rule, t(set.hears ? UI.both : RULE)); $('mic').querySelector('span').textContent = t(refused ? UI.deaf : UI.mic); $('glass').classList.toggle('hears', set.hears); key(keys, t(hang ? UI.hangKey : UI.stillKey)); still.querySelector('b').textContent = t(hang ? UI.hang : UI.still);
  if (goalId) goal.querySelector('b').textContent = t(GOALS[goalId]); if (hintId) hintText(); if (whyId) hintText($('dead').querySelector('p'), whyId); if (sayId) say.textContent = t(LINES[sayId]); if (useId) useText(); menuText();
}
const hintText = (el = hint.querySelector('b'), id = hintId) => { const h = HINTS[id]; key(el, fingers && h[2] ? h[2 + L()] : t(h)); };
const useText = () => { key(ring.querySelector('p'), `${t(UI.hold)} ${t(DO[useId])}`); use.querySelector('b').textContent = t(DO[useId]); };
/** The last chapter ends in one of two ways, and the big button leads to the other */
const twoEnds = () => state === 'end' && score.said !== undefined;
function menuText() {
  const go = $('go'), other = twoEnds(); go.querySelector('b').textContent = other ? t(UI.ways[+score.said]) : state === 'load' ? `${t(UI.load)} ${loaded * 100 | 0}%` : t(UI[state === 'fail' ? 'ready' : state === 'ready' && ui.left ? 'pause' : state] ?? UI.ready); $('new').hidden = !other && (state !== 'ready' || !ui.left); $('list').hidden = $('shift').hidden = state === 'load' || state === 'fail'; $('shift').textContent = t(UI.shift) + (ui.best ? `: ${ui.best}` : ''); go.disabled = state === 'load' || state === 'fail'; sew(go, state === 'load' ? loaded : 1);
  document.querySelector('#menu').dataset.state = state ?? ''; $('end').hidden = state !== 'end'; document.querySelector('#menu h1').hidden = state === 'end'; $('warn').hidden = state === 'end' && (set.hears || fingers); $('how').hidden = state === 'end'; $('warn').textContent = state === 'fail' ? t(UI.fail) : state === 'end' ? t(UI.dare) : state === 'pause' && goalId ? `${t(UI.now)} ${t(GOALS[goalId])}` : t(UI.warn);
  if (state === 'end') { const n = score.deaths; $('end').querySelector('h2').textContent = n ? UI.deaths[L()](n) : t(UI.none); $('end').querySelector('p').textContent = UI.minutes[L()](Math.max(1, Math.round(score.seconds / 60))); wound(n); }
}
/** The last picture: a tear in the cloth, closed with one stitch for every time he killed her. Untouched: whole cloth. */
function wound(n) {
  const svg = $('end').querySelector('svg'), d = dice(11), show = Math.min(n, 12), w = 600, step = Math.min(92, 520 / Math.max(1, show)), x0 = w / 2 - step * (show - 1) / 2; svg.toggleAttribute('hidden', !n); if (!n) return; svg.setAttribute('viewBox', '0 0 600 150');
  const half = step * (show - 1) / 2 + 60; let up = '', down = ''; for (let i = 0; i <= 10; i++) { const x = w / 2 - half + half * 2 * i / 10, o = Math.sin(Math.PI * i / 10) * (7 + d() * 5); up += `${i ? 'L' : 'M'}${x} ${75 - o}`; down = `L${x} ${75 + o * .8}${down}`; }
  let s = `<path class="tear" d="${up}${down}Z"/>`; for (let i = 0; i < show; i++) { const x = x0 + step * i, a = (d() - .5) * 22, y = 26 + d() * 12, z = 124 - d() * 12; s += `<g style="--i:${i}"><circle cx="${x + a}" cy="${y}" r="6"/><circle cx="${x - a}" cy="${z}" r="6"/><path d="M${x + a} ${y}Q${x + 5} 75 ${x - a} ${z}"/><path class="shine" d="M${x + a - 2} ${y + 4}Q${x + 2} 75 ${x - a - 2} ${z - 4}"/></g>`; }
  svg.innerHTML = s;
}

let shut = -1; const pull = k => { k = Math.round(k * 500) / 500; if (k !== shut) $('breath').style.setProperty('--in', shut = k); };

const show = (el, on) => { if (el.hidden === on) el.hidden = !on; };
const again = el => { el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); };

export const ui = {
  set, fingers,
  /** What the thumbs do on the two buttons. dx, dy: how far the thumb has slid on STILL, so you can look round while you hold. Read them and put them back to 0. */
  press: { still: false, use: false, dx: 0, dy: 0 }, get sign() { return hintId; },
  start(on) { calls = on; },
  load(k) { loaded = clamp(k); if (state === 'load') menuText(); },
  menu(next, result) {
    state = next; if (result) score = result; $('menu').classList.toggle('off', !next); show($('play'), !next); for (const d of [sets, parts]) if (d.open) d.close(); this.press.still = this.press.use = false; if (next) { menuText(); if (!$('go').disabled) $('go').focus({ preventScroll: true }); } else document.activeElement?.blur?.();
  },
  fail() { this.menu('fail'); },
  goal(id) { if (id === goalId) return; goalId = id; show(goal, !!id); if (id) { goal.querySelector('b').textContent = t(GOALS[id]); again(goal); } },
  rule(on) { if (on && rule.hidden) again(rule); show(rule, !!on); },
  hint(id, seconds = 6) { hintId = id; hintFor = seconds; show(hint, !!id); still.classList.toggle('call', id === 'still' || id === 'far' || id === 'hang' || id === 'next'); if (id) { hint.dataset.id = id; hintText(); again(hint); } },
  get speaking() { return !!sayId; },
  say(id) { sayId = id; show(say, !!id); if (!id) return 0; say.textContent = t(LINES[id]); return sayFor = LINES[id][2]; },
  use(id, k = 0) {
    if (id !== useId) { useId = id; ring.dataset.id = id ?? ''; show(ring, !!id); show(use, fingers && !!id); if (id) useText(); else this.press.use = false; } if (!id) return;
    ring.querySelector('.sewn').style.strokeDasharray = `${k} 2`; if (fingers) sew(use, k); ring.classList.toggle('on', k > 0);
  },
  still({ show: on, known = on, held = false, breath = 1, hang: bar = false }) {
    if (fingers) { show(still, !!known); still.classList.toggle('away', !on); if (!known) this.press.still = false; } else show(keys, !!on); /* a thumb that stays on it through a scene still counts afterwards */ if (bar !== hang) { hang = bar; still.classList.toggle('bar', !!bar); keys.classList.toggle('bar', !!bar); const k = bar === 'sit' ? 'sit' : bar ? 'hang' : 'still'; key(keys, t(UI[k + 'Key'])); still.querySelector('b').textContent = t(UI[k]); }
    still.classList.toggle('held', held); keys.classList.toggle('held', held); $('breath').classList.toggle('on', held); if (held) { pull(1 - breath); $('breath').classList.toggle('low', breath < .3); if (fingers) sew(still, breath); } else if (fingers) sew(still, 1);
  },
  mark(x, y, side = '', metres = 0) { show(mark, x !== null); if (x === null) return; mark.style.transform = `translate(${x | 0}px, ${y | 0}px)`; mark.dataset.side = side || ''; const far = `${Math.round(metres)} ${t(UI.metres)}`, b = mark.lastElementChild; if (b.textContent !== far) b.textContent = far; b.hidden = metres < 2; },
  /** He has killed her. why: the hint that would have saved her. Everything else on the glass steps back. */
  dying() { $('play').classList.add('dead'); }, dead(why, tally) { whyId = why; show($('tally'), !!tally); if (tally) $('tally').textContent = UI.tally[L()](...tally); show($('dead'), !!why); $('play').classList.toggle('dead', !!why); if (why) hintText($('dead').querySelector('p'), why); },
  /** Whether the browser gave us the microphone. */
  hears(ok) { refused = !ok; form.hears.checked = set.hears = ok; keep(); words(); },
  /** The thread that trembles with whatever the microphone hears. Red: so does he. */
  ear(level, loud, time) { let d = 'M0 8'; for (let i = 1; i <= 30; i++) d += `L${i * 4} ${(8 + 7 * level * Math.sin(Math.PI * i / 30) * Math.sin(i * 1.7 + time * 41)).toFixed(1)}`; for (const e of ears) { e.querySelector('path').setAttribute('d', d); e.classList.toggle('loud', loud); } },
  /** The name of the game on black, between two parts of it. */
  card(on) { $('card').hidden = !on; },
  /** Once a frame, with the game's own time: hints and lines run out, and wait while the game is paused. */
  update(dt) { if (hintId && (hintFor -= dt) <= 0) this.hint(null); if (sayId && (sayFor -= dt) <= 0) this.say(null); },
};

$('go').addEventListener('click', () => calls[twoEnds() ? 'onother' : { ready: 'onplay', pause: 'onresume', end: 'onagain' }[state]]?.());
$('new').addEventListener('click', () => calls.onagain());
$('list').addEventListener('click', () => parts.showModal());
$('shift').addEventListener('click', () => calls.onpart('shift'));
for (const b of parts.querySelectorAll('[data-part]')) b.addEventListener('click', () => calls.onpart(b.dataset.part));
$('lang').addEventListener('click', () => { set.lang = set.lang === 'es' ? 'en' : 'es'; keep(); words(); });
$('more').addEventListener('click', () => { for (const k of ['volume', 'bright', 'look']) form[k].value = set[k]; form.invert.checked = set.invert; form.soft.checked = set.flashes < 1; form.hears.checked = set.hears; sets.showModal(); });
form.addEventListener('input', () => { set.volume = +form.volume.value; set.bright = +form.bright.value; set.look = +form.look.value; set.invert = form.invert.checked; set.flashes = form.soft.checked ? .3 : 1; if (form.hears.checked !== set.hears) { set.hears = form.hears.checked; refused = false; words(); calls.onhears(set.hears); } keep(); });
for (const [el, name] of [[still, 'still'], [use, 'use']]) {
  let x = 0, y = 0; const up = () => { ui.press[name] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } x = e.clientX; y = e.clientY; ui.press[name] = true; el.classList.add('down'); });
  el.addEventListener('pointermove', e => { if (!ui.press[name]) return; ui.press.dx += e.clientX - x; ui.press.dy += e.clientY - y; x = e.clientX; y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up); el.addEventListener('contextmenu', e => e.preventDefault());
}
box.classList.toggle('fingers', fingers); words();
