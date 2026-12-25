import { file, tries } from './load.js';

const COUNTS = { step: 6, grit: 6, cloth: 4, inhale: 2, exhale: 2, gasp: 2, mangasp: 2, manbreath: 3, claw: 6, creak: 5, sniff: 3, rasp: 3, hiss: 2, growl: 3, wing: 3, knuckle: 3, tap: 3, coat: 3, rope: 5, bump: 3, rustle: 3, thunder: 4, shutter: 3, pane: 2,
  snap: 2, stab: 2, thud: 2, haul: 2, nails: 2, choke: 2,
  relay: 3, flap: 3, plug: 2, hose: 2, vandoor: 2, speaker: 2, wiper: 2,
  dingoff: 2, crush: 2, slow: 2, tik: 3, star: 2, bonnet: 2, dead: 2, springs: 2, chime: 4, hazard: 2, rock: 3, rear: 2, post: 3,
  leaf: 6, stalk: 3, husk: 3, burst: 2, thread: 2, wire: 2,
  racket: 4, bounce: 2, flicker: 2, heavy: 4, ringtap: 4, whisper: 4,
  powder: 2, plank: 2, rattle: 3, pops: 4, mask: 2, lifted: 3, feels: 3, kidin: 2, kidout: 2, kidgasp: 2,
  pat: 3, rag: 2, strand: 3, cotton: 4 };
export const SHOTS = [...Object.entries(COUNTS).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => n + i)),
  'heart', 'shriek', 'wingopen', 'scrape', 'doorjam', 'latch', 'hinge', 'lever', 'poweron', 'poweroff', 'button', 'tick', 'gate', 'shutterup', 'metal', 'box', 'sew', 'drop', 'sting', 'smash', 'last', 'fallair', 'lift', 'crunch',
  'relayoff', 'moth', 'sag', 'nozzleoff', 'strawfall', 'starter', 'hammer', 'train',
  'pull', 'bar', 'barup', 'knob', 'cough', 'horn', 'cooling', 'cut', 'ropefall', 'rearshut', 'rearstick', 'buckle', 'hookup', 'runs',
  'windoff', 'windon', 'dragged', 'garrote', 'padlock', 'unlock', 'chainfall', 'gateopen',
  'clap', 'tubeoff', 'tubeon', 'newon', 'fuse', 'tubeburst', 'cartonknock', 'cartondown', 'cartontear', 'chimegrab', 'chimecrush', 'brim', 'ringfall', 'ringspin', 'clawring', 'please', 'cushion', 'wrapped', 'slipper',
  'lid', 'ball', 'upsteps', 'hush', 'laugh', 'applause', 'lampfalls', 'undercloth', 'caught', 'boylaugh', 'boyno', 'blows', 'tray',
  'ringoff', 'pickup', 'hangup', 'fanjam', 'plugdrop', 'dawnbird',
  'hishum0', 'hishum1', 'hishum2', 'hishum3', 'hishum4', 'tock', 'tockdull', 'tockwood', 'tocklast', 'knocktwo', 'knockone', 'snip', 'palmseat', 'bite', 'bobbin', 'rip', 'hoist', 'shearsfall', 'oldshout'];
export const LOOPS = ['rain', 'rainout', 'wind', 'gale', 'building', 'motor', 'lamps', 'near', 'breath', 'hisbreath', 'dread', 'sewing',
  'blower', 'drums', 'engine', 'driving', 'gravel', 'crickets', 'humming', 'radio', 'bell', 'rainvan',
  'felt', 'keys', 'shake', 'wagons', 'bing', 'lull',
  'corn', 'cornnear', 'wade', 'rush', 'fan',
  'tennis', 'tube', 'chimes', 'porchswing', 'donbreath', 'ringroll',
  'organ', 'fair', 'ride', 'pinwheel', 'kidbreath', 'arc', 'redroom',
  'phonebell', 'line',
  'shaft', 'carding', 'chord0', 'chord1', 'birds'];
const WIDE = new Set(['rain', 'rainout', 'wind', 'gale', 'building', 'lamps', 'dread', 'crickets', 'rainvan', 'felt', 'shake', 'lull', 'corn', 'cornnear', 'fair', 'chord0', 'chord1', 'birds']); // mono files: a second reader half a loop later fills the other ear
// Echo of each room. first: ms to the first walls. fall: seconds to -60 dB. dark: Hz left at the start and at the end. ring: Hz that hang on in sheet metal. level: against the dry sound
const ROOMS = {
  office: { first: [4, 7, 9, 13], fall: .32, dark: [4200, 1500], level: .4 },
  hall: { first: [19, 31, 42, 58, 77, 91], fall: 2.3, dark: [2600, 420], level: 1.1 },
  plant: { first: [6, 11, 14, 19, 26], fall: 1.15, dark: [9500, 3600], ring: [311, 547, 893, 1417, 2203], level: 1 },
  loft: { first: [3, 5, 8, 12], fall: .42, dark: [2400, 800], level: .4 },
  yard: { first: [88, 131], fall: .9, dark: [1500, 380], level: .3 },
};

export class Sound {
  constructor() {
    const c = this.ctx = new AudioContext(); this.buffers = {}; this.periods = {}; this.live = new Set(); this.heads = new Set(); this.last = {}; this.missing = new Set(); this.waiting = 0; this.me = [0, 1.62, 0, 0, -1]; this.cover = null;
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // an iPhone with its ring switch off stays silent otherwise
    this.master = c.createGain(); this.duck = c.createGain(); const limit = c.createDynamicsCompressor(); limit.threshold.value = -8; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .18;
    const back = this.out = c.createGain(); back.gain.value = .7; this.master.connect(limit).connect(back).connect(c.destination); // a compressor turns itself up: undo that, or the sting breaks
    this.duck.connect(this.master);
    this.wet = c.createGain(); this.rooms = {};
    for (const k in ROOMS) { const g = c.createGain(), v = c.createConvolver(); v.normalize = false; v.buffer = echo(c, ROOMS[k]); g.gain.value = 0; this.wet.connect(g).connect(v).connect(this.duck); this.rooms[k] = g; }
    this.room('yard', .01);
  }
  async load() {
    const get = (f, as) => tries(async () => { const r = await fetch(file(`snd/${f}`)); if (!r.ok) throw Error(r.status); return r[as](); });
    await get('loops.json', 'json').then(p => { this.periods = p; }).catch(e => console.warn('sound: loops.json', e));
    await Promise.all([...SHOTS, ...LOOPS].map(async name => { try { this.buffers[name] = await this.ctx.decodeAudioData(await get(`${name}.mp3`, 'arrayBuffer')); } catch (e) { this.missing.add(name); console.warn(`sound: ${name} is missing`, e); } }));
  }
  /** Which echo you hear. Only what is fed into it fades, so the last sound of the old room dies away behind you. */
  room(name, t = .5) { for (const k in this.rooms) this.rooms[k].gain.setTargetAtTime(k === name ? 1 : 0, this.ctx.currentTime, t / 3); }
  chain({ at, vol = 1, wet = at ? .5 : 0, near = 2, muffle = 0, over = false }) {
    const c = this.ctx, gain = c.createGain(), out = over ? this.master : this.duck; gain.gain.value = vol; let node = gain, head = null;
    if (muffle || at) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = muffle || 18000; node.connect(f); node = f; if (at) head = { f, muffle, pans: [] }; }
    const pan = (model, roll) => { const p = c.createPanner(); p.panningModel = model; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = roll; node.connect(p); head.pans.push(p); return p; };
    if (at) pan('HRTF', 1.1).connect(out); else node.connect(out);
    if (wet) { const w = c.createGain(); w.gain.value = wet; (at ? pan('equalpower', .25) : node).connect(w).connect(this.wet); } // the room fades slower than the thing itself: far away is mostly echo
    if (head) { this.place(head, at); this.tone(head, true); this.heads.add(head); }
    return { gain, head };
  }
  place(head, p) { const [x, y, z] = head.p = Array.isArray(p) ? p : [p.x, p.y ?? 1.2, p.z]; for (const n of head.pans) if (n.positionX) { n.positionX.value = x; n.positionY.value = y; n.positionZ.value = z; } else n.setPosition(x, y, z); }
  // Far is dull, and so is what comes from behind: that and the echo are how you know where he is with your eyes shut.
  tone(head, now) {
    const [x, y, z, fx, fz] = this.me, dx = head.p[0] - x, dy = head.p[1] - y, dz = head.p[2] - z, d = Math.hypot(dx, dy, dz) || 1e-3, back = Math.max(0, -(dx * fx + dz * fz) / d) * Math.min(1, d);
    const hz = Math.min(head.muffle || 18000, 18000 / (1 + (d / 7) ** 1.5) * (1 - .45 * back)); if (now) head.f.frequency.value = hz; else if (Math.abs(hz / head.hz - 1) > .04) head.f.frequency.setTargetAtTime(hz, this.ctx.currentTime, .05); else return; head.hz = hz;
  }
  play(name, o = {}) {
    const c = this.ctx, buffer = this.buffers[name]; if (!buffer) return this.lack(name);
    if (c.state === 'running') this.waiting = 0; else if (++this.waiting > 4) return; // a phone that has not woken up yet must not get everything at once
    const s = c.createBufferSource(); s.buffer = buffer; s.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() - .5) * (o.vary ?? .06));
    const { gain, head } = this.chain(o); s.connect(gain); s.start(c.currentTime + (o.delay ?? 0), o.from ?? 0); this.live.add(s); s.onended = () => { this.live.delete(s); this.heads.delete(head); };
    /* what can still be done to it while it plays: break it off softly, and move it */ s.fade = (t = .06) => { gain.gain.setTargetAtTime(0, c.currentTime, t / 3); s.stop(c.currentTime + t * 2); }; s.at = (p, muffle = 0) => { if (head) { head.muffle = muffle; this.place(head, p); } }; return s;
  }
  /** One of count, never the same twice running. */
  any(name, count, o) { let i = Math.random() * count | 0; if (i === this.last[name]) i = (i + 1) % count; this.last[name] = i; return this.play(name + i, o); }
  loop(name, o = {}) {
    const c = this.ctx, buffer = this.buffers[name] ?? (this.lack(name), c.createBuffer(1, c.sampleRate, c.sampleRate)), period = this.buffers[name] && this.periods[name] || buffer.duration - .2, { gain, head } = this.chain({ ...o, vol: 0 });
    const read = from => { const s = c.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + period; s.playbackRate.value = o.rate ?? 1; s.start(0, .1 + from % 1 * period); this.live.add(s); return s; };
    const from = o.random ? Math.random() : 0, all = [read(from)];
    if (WIDE.has(name) && !o.at) { const two = c.createChannelMerger(2); all.push(read(from + .5)); all.forEach((s, i) => s.connect(two, 0, i)); two.connect(gain); } else all[0].connect(gain);
    const h = { vol: -1, set(v, t = .4) { if (Math.abs(v - h.vol) < .004) return h; h.vol = v; gain.gain.setTargetAtTime(v, c.currentTime, Math.max(.004, t / 3)); return h; },
      at: p => { if (head) this.place(head, p); return h; }, muffle(hz) { if (head) head.muffle = hz; return h; }, rate(r, t = .3) { for (const s of all) s.playbackRate.setTargetAtTime(r, c.currentTime, t / 3); return h; },
      stop: (t = .2) => { h.set(0, t); for (const s of all) { s.stop(c.currentTime + t * 2 + .05); this.live.delete(s); } this.heads.delete(head); } };
    return h.set(o.vol ?? 1, o.fade ?? .5);
  }
  lack(name) { if (!this.missing.has(name)) { this.missing.add(name); console.warn(`sound: no ${name}`); } }
  hush(level, t = .1) { this.duck.gain.setTargetAtTime(level, this.ctx.currentTime, t / 3); }
  /** Wool over her head: 0 is as if it were not there, 1 is a blanket. What is played `over` does not go through it. */
  wool(k, t = .3) {
    const c = this.ctx, now = c.currentTime; if (k < .01) k = 0; if (k === (this.cover?.k ?? 0)) return;
    if (!this.cover) { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = -3; this.duck.disconnect(); this.duck.connect(f).connect(g).connect(this.master); this.cover = { f, g }; }
    const { f, g } = Object.assign(this.cover, { k, gone: k ? Infinity : now + t * 2.5 }); f.detune.setTargetAtTime(-5186 * k, now, t / 3); g.gain.setTargetAtTime(1 - .2 * k, now, t / 3); // 5186 cents: from 18000 Hz down to 900, and as evenly back up
  }
  bare() { if (!this.cover) return; this.duck.disconnect(); this.cover.g.disconnect(); this.duck.connect(this.master); this.cover = null; }
  silence() { for (const s of this.live) try { s.stop(); } catch { } this.live.clear(); this.heads.clear(); this.hush(1, .01); this.bare(); }
  ears(camera) {
    const l = this.ctx.listener, e = camera.matrixWorld.elements, t = this.ctx.currentTime, flat = Math.hypot(e[8], e[10]) || 1; this.me = [e[12], e[13], e[14], -e[8] / flat, -e[10] / flat]; for (const h of this.heads) this.tone(h); if (t > this.cover?.gone) this.bare(); // at 0 nothing stands in the way of the sound
    if (!l.positionX) { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); return; }
    for (const [k, v] of [['positionX', e[12]], ['positionY', e[13]], ['positionZ', e[14]], ['forwardX', -e[8]], ['forwardY', -e[9]], ['forwardZ', -e[10]], ['upX', e[4]], ['upY', e[5]], ['upZ', e[6]]]) l[k].setTargetAtTime(v, t, .015);
  }
}
/** A room as two seconds of falling noise after its first few walls. level is measured against the dry sound. */
function echo(c, { first, fall, dark: [d0, d1], ring = [], level }) {
  const r = c.sampleRate, n = (first[0] / 1000 + fall) * r | 0, ir = c.createBuffer(2, n, r); let seed = 5; const dice = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  for (const ch of [0, 1]) {
    const d = ir.getChannelData(ch), i0 = first[0] / 1000 * r | 0; let y = 0, z = 0, sum = 0;
    for (let i = i0; i < n; i++) { // z: a room does not boom with his heel, so its lowest notes stay out
      const t = (i - i0) / r, u = t / fall, env = Math.exp(-6.9 * u) * Math.min(1, .25 + t * 60) * (1 - u); y += (1 - Math.exp(-2 * Math.PI * d0 * (d1 / d0) ** Math.min(1, u * 2) / r)) * (dice() - y); z += .02 * (y - z);
      let v = y - z; for (const f of ring) v += .06 * Math.sin(2 * Math.PI * f * (1 + ch * .004) * t); d[i] = v * env; sum += env * env / 3;
    }
    first.forEach((ms, i) => { const at = (ms * (1 + ch * .07 * (i % 2 ? 1 : -1))) / 1000 * r | 0, k = 2 * Math.PI * d0 / r; for (let j = 0; j < 90 && at + j < n; j++) d[at + j] += (i % 2 ? -1 : 1) * .8 ** i * Math.sqrt(sum) * .4 * k * Math.exp(-j * k); });
    const g = level / Math.sqrt(sum); for (let i = 0; i < n; i++) d[i] *= g;
  }
  return ir;
}
