import { map as mill } from './layout.js';

// What he knows and what he does about it. No graphics and no dice from outside: tested in tests/.
// He only sees what moves. Whoever holds still is a scarecrow to him, wherever they stand.
const { hypot, atan2, sin, cos, min, max, abs, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), turn = (a, b) => atan2(sin(b - a), cos(b - a));
export const SEE = 17, ARM = 1.35, SWING = .2, WARN = .9, ROUTES = {
  cross: ['M1', 'W1', 'W2', 'M2', 'E2', 'E1'], // between the office and the plant room
  lit: ['W3', 'W2', 'W1', 'W0', 'M0', 'E0', 'E1', 'E2', 'E3', 'M3'],
  crank: ['M3', 'W3', 'W4', 'M4', 'E4', 'E3'], // far from the loading door, until it makes a noise
};

/** Which of his ways it is, see kill.js. above: he hangs over her. behind: he comes from her back. runs: she is on her feet and moving. hung: she is on a bar. last: how he did it the last time, never twice the same if there is a choice. */
export const howItEnds = ({ above, behind, runs, hung, last }) => { const ways = above ? ['up'] : behind && runs ? ['drag', 'neck'] : hung ? ['gut', 'neck'] : ['neck', 'gut']; return ways.find(k => k !== last) ?? ways[0]; };

export class Watch {
  constructor(route = 'cross', at = 0, map = mill) { this.map = map; this.her = { x: 99, z: 99 }; this.keen = this.pace = 1; this.looks = 7.4; this.mild = 0; /* how many slips he lets go before he takes her */ this.back = 0; /* 1: when he goes he looks back once, only to frighten her. 2: and whoever moves then has been seen */ this.seed = 5; this.own = new Map(); this.time = 0; this.sharp = false; /* where he hunts for long: his eyes go where his head goes, he hears steps, he remembers where she stood, he neither loses her nor stays on her heels */ this.go(route, at); }
  go(route, at = 0) { this.route = ROUTES[route] ?? route; this.at = at; const [x, z] = this.map.NODE[this.route[at]]; return this.put(x, z); }
  put(x, z, yaw = 0) { Object.assign(this, { x, z, yaw, v: 0, state: 'patrol', t: 0, alert: 0, mark: null, stand: null, body: null, rest: 0, spare: 0, close: false, slips: 0, numb: 0, glanced: false, left: -99, gaze: 0, aim: 0, dwell: 0, ear: 0, knows: [], went: -99, press: 0, lone: 0 }); return this; }
  dice() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; }
  be(state) { this.state = state; this.t = 0; this.events.push(state); }
  far(p) { return hypot(p.x - this.x, p.z - this.z); }

  /** One step. me: { x, z, yaw, moves (0 to 2: nothing, walking, running), still (holding her breath), gasp, hung }. bodies: crows.list. loud: { x, z } or null. Gives back what happened. */
  step(dt, me, bodies = [], { loud = null, busy = false } = {}) {
    this.events = []; this.her = me; this.t += dt; this.time += dt; this.spare = max(0, this.spare - dt); const d = this.far(me), sees = this.state !== 'glance' ? this.sees(me, d) : this.back > 1 && this.t > WARN ? this.sees(me, d, atan2(me.x - this.x, me.z - this.z)) : 0, moves = me.moves || (me.still || d > 4.5 ? 0 : .22); // up close he sees her breathe
    // What he brushes against himself does not surprise him
    for (const b of bodies) if (b.floor && hypot(b.x - this.x, b.z - this.z) < 1.7) this.own.set(b, this.time);
    if (this.sharp) this.senses(dt, me, d); if (me.gasp && d < 7) this.alert = 1; if (me.moves > 1 && d < 9) this.alert += dt * .9 * this.keen;
    this.alert = clamp(this.alert + (moves && sees ? dt * sees * moves * 2.1 * this.keen : -dt * .28)); if (moves && (sees || d < 2.2) || me.gasp && d < 7) this.mark = { x: me.x, z: me.z };
    const near = d < ARM, act = { patrol: this.patrol, look: this.look, hunt: this.hunt, search: this.search, inspect: this.inspect, calm: this.calm, carry: this.carry, leave: this.leave, glance: this.glance }[this.state]; if (!act) return this.events;

    // Move within his reach, or while he is looking you in the face, and he has you
    this.numb = max(0, this.numb - dt); if (!this.numb && (near && me.moves && (sees || d < .8) && this.state !== 'carry' || this.state === 'inspect' && (moves || me.gasp) && this.t > .35 && d < 2.4)) { if (this.slips >= this.mild) { this.be('catch'); return this.events; } this.slips++; this.numb = .7; this.events.push('doubt'); }
    if (this.state === 'inspect' && this.close && d >= 2.4 && me.moves && sees) { this.close = false; this.alert = 1; this.be('notice'); this.state = 'hunt'; return this.events; } // the rail has carried her off: he has to come again
    if (['patrol', 'look', 'search', 'calm', 'leave', 'glance'].includes(this.state) && this.alert >= 1) { this.be('notice'); this.state = 'hunt'; }
    else if (this.state === 'patrol' && this.alert > .38) this.be('look');
    else if (loud && ['patrol', 'calm', 'look', 'leave', 'glance'].includes(this.state)) { this.mark = { x: loud.x, z: loud.z }; this.be('search'); }
    else if (['leave', 'patrol'].includes(this.state) && this.turns(me, d)) { this.glanced = true; this.was = this.state; this.be('glance'); }
    else if (this.state === 'patrol' && !busy) { const b = this.swinging(bodies); if (b) { this.body = b; this.be('calm'); } }
    act.call(this, dt, me, d, bodies); return this.events;
  }
  /** His head goes from side to side as he walks, and wider when he stands. She reads it from his hat. And he hears: running from far off, steps close behind him, never someone on her haunches. */
  senses(dt, me, d) {
    const free = this.state === 'patrol' || this.state === 'leave' || this.state === 'search'; if (!free) this.aim = 0; else if ((this.dwell -= dt) < 0) { const r = this.dice(), wide = this.v < .2 ? 1.25 : .95; this.aim = r < .28 ? 0 : (r < .64 ? wide : -wide) * (.55 + .45 * this.dice()); this.dwell = .9 + this.dice() * 1.1; if (abs(this.aim - this.gaze) > 1.1) this.events.push('neck'); }
    this.gaze += clamp(this.aim - this.gaze, -dt * (free ? 1.9 : 7), dt * (free ? 1.9 : 7));
    const noise = me.moves > 1 ? 1.5 - d / 11 : me.moves === 1 ? .9 - d / 3.6 : 0; this.ear = clamp(this.ear + (noise > 0 ? noise * dt : -dt * .3)); if (this.ear >= 1 && free) { this.ear = 0; this.mark = { x: me.x, z: me.z }; this.be('look'); }
    this.press = max(0, this.press + (d < 7 ? dt / 18 : -dt / 40)); this.lone = d > 10 ? this.lone + dt : 0; if (this.press > 1 && (this.state === 'patrol' || this.state === 'calm')) { this.press = 0; this.mark = this.body = null; this.close = false; this.be('leave'); }
  }
  /** 0..1: how well he would see something move where you are. yaw: which way his eyes look, if that is not where his feet point. */
  sees(me, d = this.far(me), yaw = this.yaw + (this.sharp ? this.gaze : 0)) {
    if (d > SEE) return 0; const side = abs(turn(yaw, atan2(me.x - this.x, me.z - this.z))) + (this.sharp ? .2 : 0); if (side > 1.45 && d > 1.6) return 0; if (!this.open(me)) return 0;
    return clamp(1.2 - d / SEE) * (side > .9 ? .5 : 1) * .55 ** this.map.crosses(this.x, this.z, me.x, me.z);
  }
  /** Nothing between them that hides her. On her haunches she is hidden by whatever is higher than her head, until he is near enough to look over it. */
  open(me) { return this.map.clear(this.x, this.z, me.x, me.z, me.low && hypot(me.x - this.x, me.z - this.z) > 1.7 ? .95 : 1.6); }
  swinging(bodies) { let best = null, far = 13; for (const b of bodies) { if (!b.floor || b.kind !== 'body' || b.swing < SWING || this.time - (this.own.get(b) ?? -99) < 9) continue; const d = hypot(b.x - this.x, b.z - this.z); if (d < far) { far = d; best = b; } } return best; }

  /** Past her and never through her, on the side that is nearer and from where he can go on. */
  past(x, z) {
    const h = this.her, l = hypot(x - this.x, z - this.z) || 1, ux = (x - this.x) / l, uz = (z - this.z) / l, hx = h.x - this.x, hz = h.z - this.z, ahead = hx * ux + hz * uz, side = hx * uz - hz * ux; if (ahead < 0 || ahead > l + .4 || ahead > 3 || abs(side) > .9) return [x, z];
    let some = null; for (const s of side > 0 ? [-1.2, 1.2] : [1.2, -1.2]) { const a = h.x + uz * s, b = h.z - ux * s; if (!this.map.clear(this.x, this.z, a, b, 0, .28)) continue; if (this.map.clear(a, b, x, z, 0, .28)) return [a, b]; some ??= [a, b]; } return some ?? [x, z];
  }
  /** The next corner on the way. Between two ways that are equally long he stays with the one he is on. */
  corner(x, z) {
    const n = this.map.next(this.x, this.z, x, z), o = this.via, dx = o && o.n[0] - this.x, dz = o && o.n[1] - this.z;
    if (o && hypot(o.x - x, o.z - z) < 1 && dx * (n[0] - this.x) + dz * (n[1] - this.z) < 0 && hypot(dx, dz) > .3 && this.map.clear(this.x, this.z, ...o.n, 0, .28)) return o.n; this.via = { n, x, z }; return n;
  }
  // Walk towards a point, round the walls, turning like something heavy
  to(dt, x, z, top, stop = .12, quick = 1) {
    const left = hypot(x - this.x, z - this.z); if (left < stop) { this.v = max(0, this.v - dt * 5); return true; }
    const way0 = quick > 1 ? [x, z] : this.corner(x, z), [nx, nz] = hypot(x - this.her.x, z - this.her.z) < .95 ? way0 : this.past(...way0), way = atan2(nx - this.x, nz - this.z), off = turn(this.yaw, way), rate = (top > 2 ? 6.5 : 2.5) * quick; this.yaw += clamp(off, -rate * dt, rate * dt);
    const want = top * this.pace * clamp(1.15 - abs(off) * 1.1, 0, 1) * clamp(left / (top > 2 ? 1.1 : .5), .3, 1); this.v += clamp(want - this.v, -dt * 7, dt * (top > 2 ? 6 : 1.6)); const k = min(this.v * dt, left), dir = abs(off) < 1 ? way : this.yaw;
    const [a, b] = this.map.walk(this.x, this.z, this.x + sin(dir) * k, this.z + cos(dir) * k); if (hypot(a - this.x, b - this.z) < max(k * .2, dt * .1)) /* also when he has given up walking */ this.stuck = (this.stuck ?? 0) + dt; else this.stuck = 0; this.x = a; this.z = b; if (this.stuck < 1.5) return false; this.stuck = 0; return true;
  }
  face(dt, x, z, rate = 3) { const off = turn(this.yaw, atan2(x - this.x, z - this.z)); this.yaw += clamp(off, -rate * dt, rate * dt); this.v = max(0, this.v - dt * 6); return abs(off) < .12; }

  // Round and round, stopping now and then to look one of them in the face
  patrol(dt, me, d, bodies) {
    if (this.rest > 0) { this.rest -= dt; if (this.stand) this.face(dt, this.stand.x, this.stand.z, 1.8); else this.v = max(0, this.v - dt * 4); if (this.rest <= 0) this.stand = null; return; }
    const [x, z] = this.map.NODE[this.route[this.at]]; if (!this.to(dt, x, z, .95, .35)) return; this.at = (this.at + 1) % this.route.length; if (this.sharp && this.lone > 22) this.at = this.route.map((k, i) => [abs(hypot(this.map.NODE[k][0] - me.x, this.map.NODE[k][1] - me.z) - 6), i]).sort((a, b) => a[0] - b[0])[0][1]; /* he feels where she is, never exactly */
    if (this.dice() < .45) { this.stand = bodies.filter(b => b.floor && b.kind === 'body').map(b => [hypot(b.x - this.x, b.z - this.z), b]).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null; this.rest = 2.2 + this.dice() * 1.6; this.events.push('check'); }
  }
  // Something, over there. He stops and waits for it to move again
  look(dt, me) { if (this.mark && this.t > .3) this.face(dt, this.mark.x, this.mark.z, 2.6); else this.v = max(0, this.v - dt * 5); if (this.t > 1.7) { if (this.mark) this.be('search'); else this.be('patrol'); } }
  // He goes and sees for himself
  search(dt, me, d) {
    if (!this.mark) return this.be('patrol'); if (this.meets(me, d)) return; const up = this.spare > 0 && me.still && d < 3.2 && this.open(me) ? this.before(me) : null, p = up ?? this.mark; // he has only just looked at her: he walks up to her face once more, and on
    if (this.to(dt, p.x, p.z, 1.5, up ? .12 : .9) || this.t > 24) { const old = this.sharp && !up && this.time - this.went > 25 && this.knows.find(k => hypot(k.x - p.x, k.z - p.z) > 1.5 && this.far(k) < 9); if (old) { this.went = this.time; this.mark = { ...old }; this.t = 0; return; } /* where she stood the last time */ this.v = 0; this.rest = 1.6; this.stand = up && { x: me.x, z: me.z }; this.mark = null; this.alert = min(this.alert, .2); this.be('patrol'); this.events.push('check'); if (up) this.events.push('stands'); }
  }
  hunt(dt, me, d) {
    if (this.t < .85) { if (this.mark && this.t > .22) this.face(dt, this.mark.x, this.mark.z, 6); else this.v = max(0, this.v - dt * 6); return; } /* his head is there first */ if (!this.mark) return this.be('patrol');
    if (this.meets(me, d)) return; if (this.spare > 0 && me.still && d < 3.2) return this.be('search'); if (me.moves && this.sees(me, d)) this.mark = { x: me.x, z: me.z };
    if (this.to(dt, this.mark.x, this.mark.z, me.moves ? 4.7 : 3.3, .9) || this.t > 16) { this.mark = null; this.alert = .2; this.rest = 2.4; this.be('patrol'); this.events.push('check'); }
  }
  // Close to somebody who holds still: he has to look
  meets(me, d) { if (me.moves || !me.still && d > 1.6 || this.spare > 0 || d > 2.3 || !this.open(me)) return false; this.stand = this.before(me); this.glanced = false; this.be('inspect'); return true; }
  /** The place right before your face. If something is in the way, the nearest one to it. */
  before(me, r = 1.06) { for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) { const x = me.x + sin(me.yaw + a) * r, z = me.z + cos(me.yaw + a) * r; if (this.map.free(x, z, .3) && this.map.clear(me.x, me.z, x, z, .5)) return { x, z }; } return { x: this.x, z: this.z }; }
  inspect(dt, me) {
    if (!this.close) { const there = this.to(dt, this.stand.x, this.stand.z, 1.5, .1, 1.6) || this.t > 5; if (!there) return; this.close = true; this.t = 0; this.events.push('lean'); }
    this.face(dt, me.x, me.z, 3.5); const same = this.sharp ? this.knows.filter(k => hypot(k.x - me.x, k.z - me.z) < 1.6).length : 0; if (this.t < min(10, this.looks * (1 + .35 * same))) return; if (this.sharp) this.knows = [{ x: me.x, z: me.z }, ...this.knows].slice(0, 4); this.close = false; this.alert = 0; this.mark = null; this.spare = 12; this.slips = 0; if (me.hung) { this.be('leave'); this.events.push('pass'); } else this.be('carry');
  }
  // Someone fell off their bar. The story shows how he puts them back and then says leave
  carry() { this.v = 0; }
  // Off to the point on his round that is furthest from you
  leave(dt, me) { if (this.t < dt * 1.5) { this.left = this.time; let best = 0, far = -1; this.route.forEach((k, i) => { const e = hypot(this.map.NODE[k][0] - me.x, this.map.NODE[k][1] - me.z); if (e > far) { far = e; best = i; } }); this.at = best; } const [x, z] = this.map.NODE[this.route[this.at]]; if (this.to(dt, x, z, 1.15, .4) || this.t > 9) this.be('patrol'); }
  /** Soon after he has let her be, a few steps away, and where she can see his back. */
  turns(me, d) { const on = this.time - this.left; return this.back && !this.glanced && !(this.rest > 0) && on > 1.9 && on < 16 && d > 2.6 && d < 8 && abs(turn(me.yaw, atan2(this.x - me.x, this.z - me.z))) < .8 && this.map.crosses(this.x, this.z, me.x, me.z) < 2 && this.open(me); }
  // His neck cracks. Then his head comes round over his back, and he looks at her once more
  glance() { this.v = 0; if (this.t > WARN + 1.8) { this.state = this.was; this.t = 1; this.events.push('on'); } }
  // One of his own is swinging. That will not do
  calm(dt) {
    const b = this.body; if (!this.close) { const a = atan2(this.x - b.x, this.z - b.z), x = b.x + sin(a) * .95, z = b.z + cos(a) * .95; if (!this.to(dt, x, z, 1.35, .2) && this.t < 12) return; this.close = true; this.t = 0; this.events.push('hand'); }
    this.face(dt, b.x, b.z, 3); this.own.set(b, this.time); if (this.t > 3.6) { this.close = false; this.body = null; this.be('patrol'); }
  }
}
