// node dev/sound-check.mjs: every sound BUILD.md, CORN.md, HOUSE.md and FAIR.md promise is there, decodes, has a sane length and peak, starts on time, ends in silence, and every loop closes.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

globalThis.matchMedia = () => ({ matches: false }); // load.js asks at import
const { SHOTS, LOOPS } = await import('../src/sound.js');

const at = p => new URL(p, import.meta.url), RATE = 44100, bad = [], check = (ok, ...why) => { if (!ok) bad.push(why.join(' ')); };
const db = v => 20 * Math.log10(v + 1e-9), rms = (x, a, n) => { let s = 0; for (let i = a; i < a + n; i++) s += x[i] * x[i]; return Math.sqrt(s / n); };
const decode = n => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', at(`../assets/snd/${n}.mp3`).pathname, '-f', 'f32le', '-'], { maxBuffer: 1e9 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
// The list as BUILD.md has it, so that nobody can drop a name by editing the class
const page = fs.readFileSync(at('../BUILD.md'), 'utf8'), names = line => [...line.matchAll(/`([a-z]+)(\d)?(?:-(\d))?`/g)].flatMap(([, n, a, b]) => a === undefined ? [n] : Array.from({ length: (b ?? a) - a + 1 }, (_, i) => n + (+a + i)));
// CORN.md, HOUSE.md and FAIR.md have them in two tables: `leaf0` .. `leaf5`, or `burst0` `burst1`, or a name alone
const [maize, house, fair] = ['CORN', 'HOUSE', 'FAIR'].map(f => fs.readFileSync(at(`../${f}.md`), 'utf8').match(/^## Lane sound[^]*?(?=^## |$(?![^]))/m)[0].split('| Loops |').map(t => [...t.matchAll(/^\| (`.*?`) \|/gm)].flatMap(([, c]) => { const l = [...c.matchAll(/`([a-z]+\d?)`/g)].map(m => m[1]), [a, b] = l.map(n => +n.at(-1)); return c.includes('..') ? Array.from({ length: b - a + 1 }, (_, i) => l[0].slice(0, -1) + (a + i)) : l; })));
// The workshop has no table of its own: this is the order it was built to (lane 4 of the plan), and home's six
const shop = ['pat0 pat1 pat2 rag0 rag1 strand0 strand1 strand2 cotton0 cotton1 cotton2 cotton3 hishum0 hishum1 hishum2 hishum3 hishum4 tock tockdull tockwood tocklast knocktwo knockone snip palmseat bite bobbin rip hoist shearsfall oldshout', 'shaft carding chord0 chord1 birds'].map(l => l.split(' ')), home = [['ringoff', 'pickup', 'hangup', 'fanjam', 'plugdrop', 'dawnbird'], ['phonebell', 'line', 'fan']];
fair[0].push('plank0', 'plank1'); // his step on the photographer's boards: src/fair.js asks for it, FAIR.md has no line for it
const once = [...new Set([...names(page.match(/^- once: .*/m)[0]), ...maize[0], ...house[0], ...fair[0], ...home[0], ...shop[0]])], round = [...new Set([...names(page.match(/^- loops: .*/m)[0]), ...maize[1], ...house[1], ...fair[1], ...home[1], ...shop[1]])];
check(String([...once].sort()) === String([...SHOTS].sort()), 'SHOTS and the four pages differ', once.filter(n => !SHOTS.includes(n)), SHOTS.filter(n => !once.includes(n)));
check(String([...round].sort()) === String([...LOOPS].sort()), 'LOOPS and the four pages differ');

const LONG = { mangasp: [.3, 1.4], manbreath: [.5, 1.1], step: [.2, .5], grit: [.2, .5], cloth: [.3, .9], inhale: [.4, 1.2], exhale: [.4, 1.2], gasp: [.3, 1.2], heart: [.3, .8], claw: [.5, 1.1], creak: [.8, 2.5], sniff: [.4, 1.4], rasp: [2.4, 4], hiss: [.8, 2], growl: [1.4, 3.2], shriek: [1.2, 2.2], wing: [.5, 1.1], wingopen: [1, 2], knuckle: [.4, 1.2], tap: [.1, .5], scrape: [1.2, 2.4], coat: [.6, 1.4], rope: [.8, 2], bump: [.3, .8], rustle: [.3, .9], thunder: [4, 9], pane: [.6, 1.6], smash: [2, 4.5],
  doorjam: [.8, 2], latch: [.4, 1], hinge: [1.4, 2.6], lever: [.6, 1.5], poweron: [2, 4], poweroff: [1.5, 3.5], button: [.15, .5], tick: [.1, .4], gate: [1.5, 3], shutter: [1.3, 2.2], shutterup: [3, 6], metal: [1, 2.5], box: [.25, .8], sew: [.6, 1.3], drop: [1.8, 3], sting: [.8, 1.8],
  snap: [.2, .5], stab: [.3, .5], thud: [.7, 1.1], haul: [2, 3], nails: [1, 1.4], choke: [1.2, 1.6], last: [1.5, 2.1], fallair: [1.5, 2.1], lift: [1, 1.4], crunch: [.8, 1.2],
  relay: [.15, .6], relayoff: [.15, .5], moth: [.6, 1.3], flap: [.3, .7], sag: [2.7, 3.2], plug: [.1, .5], nozzleoff: [.15, .5], hose: [.6, 1.2], strawfall: [.8, 1.4], starter: [2.5, 3.4], vandoor: [.35, 1], speaker: [.3, .7], hammer: [2, 3], train: [8.5, 9.2], wiper: [.5, 1],
  dingoff: [.25, .35], pull: [1.2, 1.5], crush: [.7, .9], bar: [3.2, 3.6], barup: [2.8, 3.2], knob: [.1, .15], slow: [1.4, 1.8], tik: [.1, .2], star: [.4, .6], bonnet: [.8, 1], cough: [1.6, 2], dead: [.3, .5], springs: [.8, 1.2], horn: [3.7, 4.3], cooling: [2.7, 3.3], chime: [.4, .65],
  hazard: [.08, .25], rock: [.7, 1], cut: [1.4, 1.8], ropefall: [.4, .65], rear: [1.2, 2], rearshut: [.6, 1.2], rearstick: [.5, 1.1], buckle: [.15, .45], post: [.25, .4], hookup: [1.6, 2], runs: [1.2, 1.6],
  leaf: [.25, .5], stalk: [.4, .7], husk: [1, 1.61], burst: [1, 1.2], windoff: [2.6, 3.2], windon: [3.9, 4.1], dragged: [2.1, 2.3], thread: [.85, .95], garrote: [.4, .6], padlock: [.75, .85], unlock: [.3, .5], chainfall: [1.5, 1.7], gateopen: [4, 4.4], wire: [1.1, 1.4],
  racket: [.2, .3], bounce: [.15, .25], clap: [2.8, 3.2], flicker: [.8, .9], tubeoff: [1, 1.2], tubeon: [.6, .8], newon: [1.3, 1.5], fuse: [1.7, 1.9], tubeburst: [1.1, 1.3], cartonknock: [1.4, 1.6], cartondown: [.5, .7], cartontear: [.9, 1.1], chimegrab: [.7, .9], chimecrush: [.9, 1.1], brim: [.8, 1], heavy: [1, 1.45],
  ringtap: [.06, .12], ringfall: [1.1, 1.3], ringspin: [1.7, 1.9], clawring: [.35, .45], whisper: [1, 2], please: [.9, 1.1], cushion: [1.5, 1.7], wrapped: [1.3, 1.5], slipper: [.25, .35],
  powder: [1.1, 1.3], lid: [.35, .45], ball: [.45, .55], upsteps: [3.3, 3.7], plank: [.9, 1], hush: [1.4, 1.6], laugh: [1.9, 2.1], applause: [2.4, 2.6], rattle: [.12, .18], pops: [.5, .7], mask: [.7, .9], lifted: [.6, .8], lampfalls: [1.3, 1.5], undercloth: [1.5, 1.7], caught: [1.7, 1.9], feels: [.8, 1], boylaugh: [1.3, 1.5], boyno: [.4, .6], blows: [1.1, 1.3], kidin: [.4, 1.2], kidout: [.4, 1.2], kidgasp: [.3, 1.2], tray: [.9, 1.1],
  ringoff: [.1, 3], pickup: [.1, 3], hangup: [.1, 3], fanjam: [.5, 3], plugdrop: [.1, 1], dawnbird: [1, 3],
  hishum: [3.19, 3.21], hishum4: [1.4, 1.45], tock: [.3, .4], tockdull: [.45, .55], tockwood: [.3, .4], tocklast: [.55, .65], knocktwo: [.7, 1.1], knockone: [.4, .5], snip: [.25, .35], pat: [.13, .2], palmseat: [.45, .55], bite: [.3, .45], rag: [.55, .65], bobbin: [1.55, 1.65], rip: [1.55, 1.65], strand: [1, 1.2], hoist: [5.4, 5.6], shearsfall: [2.1, 2.3], cotton: [.35, .45], oldshout: [2.5, 2.7] };
const FRAME = /^(relay|plug|nozzleoff|hose|vandoor|speaker|hammer|snap|stab|thud|crunch|lift|claw|step|grit|tap|bump|thunder0|doorjam|lever|button|box|tick|latch|metal|knuckle|shutter\d|poweron|poweroff|drop|sew|sting|heart|dingoff|crush|knob|tik|star|bonnet|dead|hazard|post|buckle|rearshut|tock|knock|snip|pat|bite|strand|hoist)/; // must land on a picture
let bytes = 0;
for (const n of once) {
  const file = at(`../assets/snd/${n}.mp3`); if (!fs.existsSync(file)) { check(0, n, 'is not there'); continue; } bytes += fs.statSync(file).size;
  const x = decode(n), s = x.length / RATE, [lo, hi] = LONG[n] ?? LONG[n.replace(/\d$/, '')], peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  check(s >= lo && s <= hi, n, 'is', s.toFixed(2), 's long, not', lo, '-', hi); check(peak < 1 && db(peak) > -26, n, 'peaks at', db(peak).toFixed(1), 'dB');
  const on = x.findIndex(v => Math.abs(v) > peak * .1) / RATE * 1000; if (FRAME.test(n)) check(on < 10, n, 'starts', on.toFixed(1), 'ms late');
  if ([...maize[0], ...house[0], ...fair[0]].includes(n) && n !== 'windon') check(on < 15, n, 'starts', on.toFixed(1), 'ms late'); // that one comes from far away
  const quiet = { windoff: .2, fuse: .1 }[n] * RATE | 0; if (quiet) check(db(rms(x, x.length - quiet, quiet)) < -80, n, 'does not end in nothing');
  check(Math.abs(x[0]) < .05 && Math.max(...x.slice(-40).map(Math.abs)) < .01, n, 'clicks at an end');
}
const periods = JSON.parse(fs.readFileSync(at('../assets/snd/loops.json')));
for (const n of round) {
  const file = at(`../assets/snd/${n}.mp3`), p = periods[n]; if (!fs.existsSync(file) || !p) { check(0, n, 'is not there'); continue; } bytes += fs.statSync(file).size;
  const x = decode(n), a = .1 * RATE | 0, P = Math.round(p * RATE), w = .08 * RATE | 0, peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); check(p >= ({ rush: 3, ringroll: 2, pinwheel: 1.99, phonebell: 1.99, fan: 3.9, shaft: 3.08, carding: 2.4 }[n] ?? 5) && x.length / RATE > p + .25, n, 'is too short'); check(peak < 1 && db(peak) > -36, n, 'peaks at', db(peak).toFixed(1), 'dB');
  let s = 0, u = 1e-12, v = 1e-12, jump = 0; for (let i = -w; i < w; i++) { s += x[a + i] * x[a + P + i]; u += x[a + i] ** 2; v += x[a + P + i] ** 2; }
  if (db(Math.sqrt(u / w / 2)) > -60) check(s / Math.sqrt(u * v) > .85, n, 'is not the same on both sides of its seam:', (s / Math.sqrt(u * v)).toFixed(3));
  for (let i = 1; i < x.length; i++) jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); check(Math.abs(x[a] - x[a + P - 1]) <= jump, n, 'clicks at its seam');
  // the crossfade itself, at the start of the period: no hole and no bulge against the rest
  if (!/breath|sewing|humming|bing|chimes|porchswing|organ|redroom|birds/.test(n)) { const h = .25 * RATE | 0, e = []; for (let i = 0; i + h < x.length; i += h) e.push(db(rms(x, i, h))); const m = [...e].sort((q, r) => q - r)[e.length >> 1]; e.forEach((q, i) => check(Math.abs(q - m) < 9, n, 'jumps to', q.toFixed(1), 'dB from', m.toFixed(1), 'at', i * .25, 's')); }
  // no leaf in the wind that sticks out so far that one waits for it to come round again
  if (/^corn/.test(n)) { const h = .02 * RATE | 0, e = []; for (let i = 0; i + h < P; i += h) e.push(db(rms(x, i, h))); const o = e.map((q, i) => q - e.slice(Math.max(0, i - 25), i + 26).sort((r, t) => r - t)[25]).filter(q => q > 0).sort((q, r) => r - q); check(o[0] - o[9] < 3, n, 'has one flap', (o[0] - o[9]).toFixed(1), 'dB over the tenth loudest'); }
}
const field = maize.flat().reduce((s, n) => s + (fs.statSync(at(`../assets/snd/${n}.mp3`), { throwIfNoEntry: false })?.size ?? 0), 0); check(field < 7e5, 'the cornfield', (field / 1e3).toFixed(0), 'KB'); // CORN.md: under 700
const rooms = house.flat().reduce((s, n) => s + (fs.statSync(at(`../assets/snd/${n}.mp3`), { throwIfNoEntry: false })?.size ?? 0), 0); check(rooms < 6.5e5, 'the house', (rooms / 1e3).toFixed(0), 'KB'); // HOUSE.md: under 650
const cellar = shop.flat().reduce((s, n) => s + (fs.statSync(at(`../assets/snd/${n}.mp3`), { throwIfNoEntry: false })?.size ?? 0), 0); check(cellar < 9e5, 'the workshop', (cellar / 1e3).toFixed(0), 'KB');
const square = fair.flat().reduce((s, n) => s + (fs.statSync(at(`../assets/snd/${n}.mp3`), { throwIfNoEntry: false })?.size ?? 0), 0); check(square < 6.5e5, 'the fair', (square / 1e3).toFixed(0), 'KB'); // FAIR.md: under 650
check(bytes < 9e6, 'together', (bytes / 1e6).toFixed(1), 'MB');
for (const b of bad) console.log('BAD', b); console.log(`${once.length} sounds, ${round.length} loops, ${(bytes / 1024).toFixed(0)} KB, ${bad.length} bad`); process.exit(bad.length ? 1 : 0);
