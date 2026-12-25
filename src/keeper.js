import { Watch } from './watch.js';
import { BEAT, BOBBINS, CHAIRS, EMPTY, ERRANDS, HE, NODES, Needle, SEATS, SINGERS, SOFT, NOISE, UPRIGHT, counts, map, ways } from './work-map.js';

// How he keeps his workshop. He sews, and he gets up because something has to be done: stuff a sleeve, look at the road, count his choir. No graphics, no dice from outside: tested in tests/keeper.test.mjs.
// Five rules, and she can read every one of them. He cannot leave anything crooked. The number has to be right. He hums only while the work goes well. He never runs unless somebody runs. He never looks twice at what he has counted, but he remembers.
const { hypot, atan2, sin, cos, min, max, abs, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), turn = (a, b) => atan2(sin(b - a), cos(b - a));
export const EYES = 14, NEAR = 1.35, STARES = 5, UP = .8, KNOB = 1.1, LONG = 30, LANDS = .18; // how far he sees, how far he reaches, how long he looks at a figure that belongs somewhere else, how long he takes to get up and to open a door, how long he hunts at most, how long his claw hangs over a head before it comes down
/** Where he stands when the number is right. */
const GLAD = { chairs: [12, 4.4, PI / 2], choir: [-1.2, 7.88, 0] };
/** Where he stands for each head he counts: [id, x, z, which way he looks]. */
export const ROWS = {
  table: counts.table.map(id => { const [x, z, yaw] = SEATS[id]; return [id, x - sin(yaw) * .62, z - cos(yaw) * .62, yaw]; }), // behind their backs
  chairs: CHAIRS.map(([id, x, z]) => [id, x - .66, z, PI / 2]),
  choir: [...SINGERS.back.map((x, i) => ['b' + i, x, 'f' + i]), ].flatMap(([b, x], i) => { const f = ['f0', 'f1', 'f2', 'gap', 'f3'][i]; return [[f, x, 7.95, 0], [b, x, 7.95, 0]]; }), // from the front: one below, one above, from west to east
};
/** What he gets up for when she is in that room. */
const PAST = { table: ['cotton', 'choir', 'chairs'], cotton: ['cotton', 'grand'], gallery: ['chairs'], choir: ['choir', 'grand'], press: ['grand'] };

export class Keeper extends Watch {
  constructor() { super(['Tn'], 0, ways); this.needle = new Needle(); this.sharp = false; this.fresh(); this.sits(); }
  /** What he has learned, all of it forgotten. */
  fresh() { this.used = {}; this.thrown = 0; this.hid = null; this.list = null; this.last = null; this.trips = 0; this.press = 0; this.away_ = 0; this.sewn = 0; this.chase = 0; this.doors = {}; this.carries = null; this.min = 22; this.rests = 0; this.free = true; this.misses = false; /* the count of the table stops at her empty chair */ this.brisk = 0; this.rounds = 0; this.known = this.spot = null; this.again = false; this.hangs = 0; this.slip = 0; this.slack ??= .35; /* so long she may let go right in front of him */ this.grace = 0; /* so long after a song nothing counts yet: she has to hear that it is over */ return this; }
  /** At his needle, as if he had never got up. */
  sits() { this.put(...HE, PI); this.state = 'sews'; this.needle.put(true).goes([[6.4, 2.4], [9.6, 2.4], [6.4, 2.4]]); this.sewn = 0; this.list = null; this.gaze = 0; return this; }
  /** Somewhere else, with something to do. */
  stands(x, z, yaw, state = 'waits') { this.put(x, z, yaw); this.state = state; this.needle.put(false); this.needle.plan = null; this.stay = 0; this.spot = null; return this; }
  get hums() { return this.state === 'sews' && this.needle.on || this.state === 'stuffs' || this.state === 'content' && this.t < 3.2; }
  /** While needle or drum run he sees nothing. When the needle stops he lifts his head and listens. */
  get blind() { return this.hums || this.grace > 0 || this.state === 'sews' && !this.needle.listens; }
  sees(me, d = this.far(me)) {
    if (this.blind || me.under && d > 1.1) return 0; const count = this.state === 'counts', far = count ? 5 : this.state === 'sews' ? 3.4 : EYES, side = abs(turn(this.yaw + this.gaze, atan2(me.x - this.x, me.z - this.z))); if (d > far || side > (count ? .62 : 1.45) && (d > NEAR || count) && this.state !== 'sews' || !this.open(me)) return 0; return clamp(1.25 - d / far, .2, 1) * (side > .9 ? .5 : 1);
  }
  open(me) { return map.clear(this.x, this.z, me.x, me.z, me.low && this.far(me) > 1.3 ? .945 : 1.6); }
  /** How far he hears it. Half as far over his own needle. */
  hears(me, d) { if (me.moves < 1 || me.low) return false; const n = me.room === 'cotton' ? SOFT : NOISE; return d < (me.moves > 1 ? n.run : n.walk) * (this.hums ? .5 : 1); }

  /** me: { x, z, room, yaw, moves, still, low, under, seat: which empty place she is in, or null, gasp }. loud: { x, z, far, kind, from } */
  step(dt, me, { loud = null } = {}) {
    this.events = []; this.her = me; this.t += dt; this.time += dt; this.grace -= dt; const d = this.far(me), s = this.state, n = this.needle.step(dt); if (s === 'catch') return this.events; if (n && s === 'sews') this.events.push(n === 'go' ? 'sews' : 'stops'); if (!this.free) return this.events; const sees = this.sees(me, d), moves = me.moves || (me.still || d > 2 ? 0 : .3);
    // Eyes and ears. Holding still where a figure belongs she is nobody at all
    this.alert = clamp(this.alert + (moves && sees ? dt * sees * moves * 1.75 * this.keen : -dt * .3)); if (moves && sees) { this.mark = { x: me.x, z: me.z }; if (me.seat) this.sat = this.time; this.saw = this.time; } this.lead(dt, me);
    if (this.hears(me, d) && s !== 'hunt' && s !== 'notice') { this.ear += dt * (me.moves > 1 ? 1.6 : 1.1); if (this.ear > .45) { this.ear = 0; loud ??= { x: me.x, z: me.z, far: 99, kind: me.moves > 1 ? 'ran' : 'steps' }; } } else this.ear = max(0, this.ear - dt * .4);
    if (me.gasp && d < 7 && !this.blind) this.alert = 1; if (loud && d < 99 && hypot(loud.x - this.x, loud.z - this.z) < loud.far * (this.hums ? .5 : 1)) this.told(loud);
    // He has her: she moved within his reach, or under his eyes
    const felt = d < NEAR && moves && (sees || d < .7 && !this.blind) && !['carries', 'rises'].includes(s); if (felt && !this.slip) this.events.push('slips'); this.slip = felt ? this.slip + dt * (moves >= 1 ? 4 : me.still ? .35 /* she holds the key again and only settles */ : 1) : max(0, this.slip - dt * .6);
    if (felt && this.slip > this.slack || this.state === 'stares' && this.close && this.t > .35 && (moves || me.gasp) && d < 2.2) return this.gets('caught');
    if (this.alert >= 1 && !['hunt', 'notice', 'carries', 'rises', 'sews'].includes(this.state)) this.notes();
    // How long he has been about her. When it has been enough he goes back to his needle
    this.press = clamp(this.press + dt * (s === 'hunt' ? .10 : s === 'sews' ? -.02 : d < 7 ? .045 : d < 12 ? .02 : -.008)); this.away_ = d < 7 && s !== 'sews' ? 0 : this.away_ + dt; if (this.press >= 1 && ['errand', 'search', 'heeds', 'counts'].includes(this.state)) { this.rests = this.min; this.quits(); }
    this[this.state]?.(dt, me, d); return this.events;
  }
  be(state) { this.state = state; this.t = 0; this.events?.push(state); return this; }
  gets(why) { this.why = this.why_ ?? why; this.be('catch'); return this.events; }
  /** Where she was going when he saw her last: he aims a little ahead of her. */
  lead(dt, me) { if (this.was_) { const k = 1 - Math.exp(-6 * dt); this.vx_ = (this.vx_ ?? 0) + ((me.x - this.was_[0]) / dt - (this.vx_ ?? 0)) * k; this.vz_ = (this.vz_ ?? 0) + ((me.z - this.was_[1]) / dt - (this.vz_ ?? 0)) * k; } this.was_ = [me.x, me.z]; }
  /** Something makes a noise. What he does about it depends on how often he has fallen for it. */
  told(l) {
    if (['hunt', 'notice', 'carries', 'catch'].includes(this.state)) return; const up = this.state === 'sews'; this.why_ = l.kind === 'ran' ? 'ran' : null; if (l.kind === 'bobbin') { this.thrown++; this.item = l.item; if (this.thrown === 1) return this.rise('fetch', { x: l.x, z: l.z }, up); if (this.thrown === 2) { this.why_ = 'whence'; this.half = { x: (l.x + this.x) / 2, z: (l.z + this.z) / 2 }; this.item = null; return this.rise('halfway', { x: l.from.x, z: l.from.z }, up); } this.why_ = 'whence'; this.item = null; return this.rise('search', { x: this.her.x, z: this.her.z }, up); }
    if (l.kind === 'strand') this.quick = true; this.rise('search', { x: l.x, z: l.z }, up);
  }
  rise(then, mark, up) { this.mark = mark; this.then = then; if (up) { this.needle.sews(false); this.needle.plan = null; this.be('rises'); } else { this.v = 0; this.be('heeds'); } }
  rises() { const k = clamp(this.t / UP); this.z = HE[1] + (UPRIGHT[1] - HE[1]) * k; this.yaw = PI; if (k === 1) this.be(this.then ?? 'errand'); }
  /** He has heard something and turns his head to it first. */
  heeds(dt) { const ok = this.mark ? this.face(dt, this.mark.x, this.mark.z, 3) : true; if (ok && this.t > .7 || this.t > 1.6) this.be(this.then ?? 'search'); }

  // ---------- his work ----------
  sews(dt, me) {
    this.sewn += dt; this.yaw = PI; if (this.rests > 0) { this.rests -= dt; return; } if (this.sewn < 22 && !(this.away_ > 45 && this.sewn > 8) || this.needle.on) return; // always at the end of a phrase
    const list = PAST[me.room] ?? PAST.table, k = list.find(k => k !== this.last) ?? list[0]; this.sets(k); this.needle.plan = null; this.be('rises'); this.then = 'errand';
  }
  sets(k) { this.last = k; this.trips++; this.list = ERRANDS[k].map(e => Array.isArray(e) ? e : [e, 0]); this.at = 1; this.name = k; this.stay = 0; }
  errand(dt, me, d) {
    if (!this.list) return this.quits(); if (this.stay > 0) { this.stays(dt); if (this.stay <= 0) this.at++; return; } const e = this.list[this.at]; if (!e) return this.quits(); const [x, z] = NODES[e[0]]; if (this.odd(me, d)) return; if (!this.to(dt, x, z, this.brisk || .95, .35)) return;
    if (e[0] === 'Cm' && e[1]) return this.counting('choir'); if (e[0] === 'Gw2') return this.counting('chairs'); if (this.at === this.list.length - 1) { if (this.trips % 3 === 0) return this.counting('table'); return this.quits(); } if (e[0] === 'Nw') { this.stay = 0; this.at++; return this.be('stuffs'); } if (e[1]) { this.stay = e[1]; this.events.push('rests'); return; } this.at++;
  }
  /** At the bench he turns the drum with one hand and stuffs with the other. It hangs on the same shaft: the lamps come up, he hums. */
  stuffs(dt) { this.face(dt, -5.9, -8.2, 4); if (this.t > 6.4) { this.grace = .85; this.be(this.rounds-- > 0 ? 'listens' : 'errand'); } }
  /** Between two sleeves he stands there and listens, and his head goes round, once to the one side, once to the other. */
  listens(dt, me, d) { this.v = 0; const k = clamp((this.t - .3) / 1.5); this.gaze = 1.3 * sin(PI * k) * (this.side ? -1 : 1); if (this.t > 2) { this.gaze = 0; this.side = !this.side; this.be('stuffs'); } }
  /** He has something to do here, at a place of its own if the story says so. */
  stays(dt) { this.stay -= dt; if (this.spot) this.steps(dt, ...this.spot); else this.v = max(0, this.v - dt * 4); if (this.stay <= 0) this.spot = null; }
  quits() { this.spot = null; this.list = null; this.mark = null; this.alert = min(this.alert, .2); this.then = null; this.be('home'); }
  home(dt, me, d) { if (this.odd(me, d)) return; if (this.to(dt, UPRIGHT[0], UPRIGHT[1], 1.3, .15)) { const off = turn(this.yaw, PI); this.yaw += clamp(off, -4 * dt, 4 * dt); if (abs(off) < .08) { const p = this.press, r = this.rests; this.sits(); this.press = p; this.rests = r; this.needle.t = 0; this.events.push('sits'); } } }

  // ---------- the number has to be right ----------
  counting(group) { this.group = group; this.row = null; this.n = this.c = this.hangs = 0; this.again = this.found = false; this.be('counts'); }
  counts(dt, me) {
    this.row ??= ROWS[this.group].filter(([id]) => !(id in EMPTY) || id === me.seat || this.misses); const r = this.row[this.n]; if (!r) return this.counted(me); const [id, x, z, yaw] = r; this.c += dt; if (id in EMPTY && id !== me.seat && !this.misses) { this.n++; return; } this.hangs = this.steps(dt, x, z, yaw) ? this.hangs + dt : 0; if (this.hangs < LANDS && this.t < 12 || this.c < BEAT) return; if (this.misses && id in EMPTY && id !== me.seat) { this.v = 0; return this.be('gone'); } this.c = this.hangs = 0; this.n++; this.t = 0; const mine = id === me.seat; this.on = id; this.events.push(mine ? 'dull' : 'tock'); if (mine) this.found = true;
  }
  /** From one to the next he goes sideways, his face stays with them. Farther than that he walks, round whatever stands there. */
  steps(dt, x, z, yaw) { const l = hypot(x - this.x, z - this.z); if (l > 1.4) { this.to(dt, x, z, 2.2, .3); return false; } this.yaw += clamp(turn(this.yaw, yaw), -7 * dt, 7 * dt); if (l < .02) { this.v = 0; return true; } const k = min(l, dt * clamp(l * 3.4, .35, 1.7)); [this.x, this.z] = ways.walk(this.x, this.z, this.x + (x - this.x) / l * k, this.z + (z - this.z) / l * k); this.v = k / dt; return l < .3; }
  /** All in order. Or one more than there was, and he remembers where. */
  counted() {
    const g = this.group; if (this.found) {
      this.found = false; if (!this.again) this.used[g] = (this.used[g] ?? 0) + 1; if (this.used[g] > 1) { this.events.push('knows'); return this.be('turns'); }
      if (g === 'choir' && !this.again) { this.again = true; const i = this.row.findIndex(r => r[0] in EMPTY); this.row = this.row.slice(i - 1, i + 2); this.n = this.c = 0; this.events.push('wrong'); return; } // that note was wrong. He goes back and plays the three of them once more
      this.events.push('right'); return this.be(g === 'choir' ? 'chins' : 'content');
    } this.events.push('all'); this.goes(g);
  }
  /** The number is right: one phrase of his song, and as long as he hums she may breathe. */
  content(dt) { const p = GLAD[this.group]; if (p) this.steps(dt, ...p); else this.v = 0; if (this.t > 3.2) { this.grace = .7; this.goes(this.group); } }
  /** One claw lifts her chin, as one sets a picture straight. */
  chins(dt) { this.steps(dt, ...GLAD.choir); if (this.t > 1.9) this.be('content'); }
  goes(g) { if (g === 'chairs') { this.stay = 7.6; this.spot = GLAD.chairs; this.be('errand'); this.events.push('road'); return; } if (this.list) { this.at++; return this.be('errand'); } this.quits(); }
  /** He has counted her for the second time. He goes, stops, and comes back: her last chance to slip away. */
  turns(dt, me, d) { if (this.t < 1.2) { const a = this.yaw; this.to(dt, this.x + sin(a + 1.2) * .6, this.z + cos(a + 1.2) * .6, .9, .1, 2); return; } this.v = 0; if (this.t < 2.5) return; if (!me.seat) return this.be('search'), this.mark ??= { x: me.x, z: me.z }; this.face(dt, me.x, me.z, 3); if (this.to(dt, me.x, me.z, 1.4, .95, 1.6)) { this.why_ = 'twice'; this.gets('twice'); } }
  /** A figure where none belongs: he cannot leave it like that. */
  odd(me, d) { if (me.moves || !me.still || me.seat || me.under || d > 4 || !this.open(me) || abs(turn(this.yaw + this.gaze, atan2(me.x - this.x, me.z - this.z))) > 1.45) return false; this.stand = this.before(me); this.close = false; this.be('stares'); return true; }
  stares(dt, me) { if (me.seat || me.under) return this.quits(); if (!this.close) { if (!this.to(dt, this.stand.x, this.stand.z, 1.4, .1, 1.6) && this.t < 5) return; this.close = true; this.t = 0; this.events.push('lean'); } this.face(dt, me.x, me.z, 3.5); if (this.t > STARES) { this.close = false; this.be('carries'); this.events.push('putback'); } }
  /** The story shows how he puts her back in her chair. */
  carries() { this.v = 0; }

  // ---------- he looks for her ----------
  notes() { this.be('notice'); this.hid = null; }
  notice(dt) { this.v = max(0, this.v - dt * 6); if (this.mark) this.face(dt, this.mark.x, this.mark.z, 6); if (this.t > .85) { this.chase = 0; this.be('hunt'); } }
  hunt(dt, me, d) {
    this.chase += dt; if (me.seat && d < 1.2 && this.time - (this.sat ?? -99) < 9) return this.gets(this.why_ = 'sawsit'); const sees = me.moves && this.sees(me, d); if (sees) this.lost = 0; else this.lost = (this.lost ?? 0) + dt; if (me.still && !me.seat && !me.under && d < 3 && this.open(me)) { this.stand = this.before(me); this.close = false; return this.be('stares'); }
    if (sees) this.mark = { x: me.x + clamp(this.vx_ ?? 0, -4, 4) * min(1.2, d / 6), z: me.z + clamp(this.vz_ ?? 0, -4, 4) * min(1.2, d / 6) }; if (!this.mark) return this.be('search'); const there = this.to(dt, this.mark.x, this.mark.z, me.moves > 1 ? 4.9 : 3.4, .8); if (this.chase > LONG || there && this.lost > .4 || this.lost > 5) { this.hid = this.mark; this.alert = .3; this.be('search'); }
  }
  /** To where it came from. Then to where she hid the last time, and only there. Then he counts. */
  search(dt, me, d) {
    if (this.odd(me, d)) return; if (!this.mark) { const g = { table: 'table', choir: 'choir', gallery: 'chairs' }[ways.roomAt(this.x, this.z)]; if (g && !this.list && this.seek !== g) { this.seek = g; return this.counting(g); } this.seek = null; return this.quits(); }
    const top = this.quick ? 2.6 : 1.6; if (this.stay > 0) { this.stays(dt); this.gaze = this.stay < 1.8 ? 1.1 * sin((1.8 - this.stay) * 3.6) : 0; if (this.stay <= 0) { this.gaze = 0; const old = this.known; this.known = null; this.mark = old && hypot(old.x - this.x, old.z - this.z) < 9 ? old : null; } return; } if (this.to(dt, this.mark.x, this.mark.z, top, .7) || this.t > 20) { this.quick = false; this.stay = 1.8; this.t = 0; this.known ??= this.hid; this.hid = null; this.events.push('peers'); }
  }
  // ---------- a bobbin on the floor ----------
  fetch(dt, me, d) { if (this.stay > 0) { this.stay -= dt; this.v = 0; if (this.stay <= 0) { this.carries_ = this.item; this.be('returns'); } return; } if (!this.mark) return this.quits(); if (this.to(dt, this.mark.x, this.mark.z, 1.35, .45)) { this.stay = 1.5; this.events.push('picks'); } }
  returns(dt) { const p = BOBBINS[this.item ?? 0]; if (this.stay > 0) { this.stay -= dt; this.v = 0; if (this.stay <= 0) { this.item = null; if (this.list) this.be('errand'); else this.quits(); } return; } if (this.to(dt, p[0], p[2], 1.2, .85) || this.t > 20) { this.stay = 1; this.events.push('places'); } }
  /** Half way there he stops, and turns to where it was thrown from. */
  halfway(dt) { if (this.half) { if (!this.to(dt, this.half.x, this.half.z, 1.35, .4) && this.t < 6) return; this.half = null; this.t = 0; this.v = 0; this.events.push('knows'); return; } this.v = 0; this.face(dt, this.mark.x, this.mark.z, 2.5); if (this.t > 1.2) this.be('search'); }
  /** Shut doors cost him a moment. He never leaves one open behind him. */
  to(dt, x, z, top, stop, quick) {
    for (const k in ways.DOOR) { const e = ways.DOOR[k], cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, dist = hypot(cx - this.x, cz - this.z); if (dist < .95 && map.open[k] === false && ways.open[k] && this.toward(cx, cz, x, z)) { this.v = 0; this.knob = (this.knob ?? 0) + dt; if (this.knob > (top > 2 ? .5 : KNOB)) { this.knob = 0; this.events.push('door'); this.door = k; this.doors[k] = 1; map.open[k] = true; } return false; } if (this.doors[k] && dist > 1.5) { delete this.doors[k]; this.door = k; map.open[k] = false; this.events.push('shuts'); } }
    return super.to(dt, x, z, top, stop, quick);
  }
  /** The way is looked for five times a second. That is as often as he changes his mind. */
  corner(x, z) { const o = this.turn_; if (o && o.x === x && o.z === z && this.time - o.at < .2 && hypot(o.n[0] - this.x, o.n[1] - this.z) > .25) return o.n; const n = super.corner(x, z); this.turn_ = { x, z, at: this.time, n }; return n; }
  toward(cx, cz, x, z) { const [a, b] = this.corner(x, z), l = hypot(a - this.x, b - this.z) || 1; return ((cx - this.x) * (a - this.x) + (cz - this.z) * (b - this.z)) / l > .15 && hypot(x - this.x, z - this.z) > .8; }
}
