import { MathUtils } from 'three';
import { D, camera, canvas, carried, cut, draw, eyes, her, him, hint, move, play, player, prepare, renderer, sound, tick } from './director.js';
import { kill } from './kill.js';
import { corn } from './corn.js';
import { crossing } from './crossing.js';
import { mill } from './mill.js';
import { his } from './his.js';
import { home } from './home.js';
import { work } from './work.js';
import { house } from './house.js';
import { phone } from './load.js';
import { back } from './back.js';
import { fair } from './fair.js';
import { road } from './road.js';
import { sender } from './sender.js';
import { ninth } from './ninth.js';
import { station } from './station.js';
import { shift } from './shift.js';
import { hears } from './hears.js';
import { ui } from './ui.js';

// The page around the story: loading, the menu, the pause, the size of the picture. What happens in the story is in director.js and in one file for each place.
const { clamp, lerp } = MathUtils, asked = new URLSearchParams(location.search), PARTS = { his, house, road, station, crossing, corn, mill, work, ninth, back, fair, sender, home, shift }, test = asked.has('part') || asked.has('at'); // ?part=his, ?at=3: begin in the middle, for a test
const beginning = { part: PARTS[asked.get('part')] ? asked.get('part') : asked.has('at') ? 'mill' : 'his', at: +asked.get('at') || 0 }; let from = beginning, was = '';
if (!test) try { const left = JSON.parse(localStorage.millAt ?? 'null'); if (PARTS[left?.part] && left.part !== 'his') { from = left; ui.left = true; } } catch { } // where she was when the page was closed
/** Every new scene is a place to come back to. */
function remember() { const now = D.state === 'end' ? 'end' : D.place.id + D.chapter; if (test || D.place.id === 'shift' || now === was) return; was = now; try { if (now === 'end') delete localStorage.millAt; else localStorage.millAt = JSON.stringify({ part: D.place.id, at: D.chapter, deaths: D.deaths, seconds: Math.round(D.played) }); } catch { } }
ninth.then = back; // the way back leads through places that lead here. The ring closes in this line, because modules cannot load in a circle
let ratio = Math.min(devicePixelRatio, phone ? 1.25 : 1.5), last = 0, slow = 0, manual = false, unlocked = false; // unlocked: the browser kept the mouse, a click on the picture gives it to her

function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); eyes.size(w, h, ratio); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(.05, real); last = now; if (manual || document.hidden) return; sound.master.gain.value = ui.set.volume; if (ui.set.hears) { hears.step(dt); ui.ear(hears.level, hears.loud, now / 1000); } if (D.state === 'play' || D.state === 'end') { tick(dt); remember(); } else if (D.state === 'ready') menuView(dt); else if (D.state !== 'pause' || eyes.u.bright.value === ui.set.bright) return; /* paused, but she is setting how bright it is */ eyes.u.bright.value = ui.set.bright; draw(dt);
  if (real < .2) slow = lerp(slow, real, .03); if (slow > .024 && ratio > .6 && D.time > 6) { ratio *= .85; slow = .016; size(); } // a slow machine gets a softer picture, never a slower game
}
function menuView(dt) { D.time += dt; eyes.u.black.value = 0; D.place.menu(D.time); if ((D.flashNext -= dt) < 0) { D.flashNext = 9; D.world.flash(.6 * ui.set.flashes); } her.arms.visible = false; D.place.draw(dt); }
async function enter(again) {
  if (D.state === 'move') return;
  if (ui.set.hears) listens(true); sound.ctx.resume(); if (!ui.fingers && !manual) for (let i = D.state === 'pause' ? 5 : 1; i--;) try { await canvas.requestPointerLock(); break; } catch { if (i) await new Promise(r => setTimeout(r, 350)); } /* for a second after ESC the browser says no */
  if (again || D.state === 'ready') { const place = PARTS[from.part]; D.deaths = from.deaths ?? 0; D.played = from.seconds ?? 0; D.met = D.hung = D.tries = 0; D.stuck = null; D.last = null; D.state = 'move'; if (!place.warmed) { ui.menu('load'); await prepare(place, k => ui.load(k * .8)); await move(place, k => ui.load(.8 + .2 * Math.min(1, k))); } else await move(place); play(clamp(from.at, 0, place.scenes.length - 1)); } D.state = 'play'; ui.menu(null); if (!ui.fingers && !manual && !document.pointerLockElement) { unlocked = true; hint('click', 1e9); }
}
/** To the beginning of any part, from the menu or out of the middle of another one. */
const jump = part => { from = { part, at: 0 }; return enter(true).catch(e => { ui.fail(); throw e; }); };
function pause() { if (D.state !== 'play' || manual) return; D.state = 'pause'; sound.ctx.suspend(); player.let(); ui.mark(null); ui.menu('pause'); }

ui.start({ onplay: () => enter(true), onresume: () => enter(false), onagain: () => { from = beginning; return enter(true); }, onother: () => { from = { part: 'home', at: 5, deaths: D.deaths, seconds: D.played }; return enter(true); }, onpart: jump, onhears: listens });
/** The microphone, on her word. A browser asks her only once, but it wants to be asked each time the page is new. */
async function listens(on) { if (!on) return hears.close(); sound.ctx.resume(); ui.hears(await hears.open(sound.ctx)); }
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { if (unlocked) { unlocked = false; hint(null); } } else if (!ui.fingers) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
await prepare(mill, k => ui.load(k * .8)).then(() => prepare(his)).then(() => prepare(PARTS[from.part])).catch(e => { ui.fail(); throw e; }); size(); addEventListener('resize', () => { size(); if (D.state === 'pause') draw(0); });
await move(mill, k => ui.load(.84 + .14 * Math.min(1, k))); await move(his); if (from !== beginning) await move(PARTS[from.part]); await move(mill); D.state = 'ready'; ui.load(1); ui.menu('ready'); requestAnimationFrame(frame);

// For the scripted play-through in dev/: the same tick, by hand
window.game = {
  D, PARTS, move, player, him, her, eyes, sound, camera, renderer, ui, tick, play, enter, jump, draw, cut, kill, carried, say: ui.say.bind(ui), get world() { return D.world; }, get props() { return D.place.props; }, get crows() { return D.place.crows; }, get open() { return D.place.map.open; },
  get watch() { return D.watch; }, get state() { return D.state; }, get deaths() { return D.deaths; }, get focus() { return D.focus; }, get chapter() { return D.chapter; }, get goal() { return D.goalId; }, get cutting() { return D.cutting; }, get time() { return D.played; }, hand(on = true) { manual = on; },
};
