// The match on the old man's television: a small grey picture drawn anew for every frame, and the tube it is seen on.
import * as T from 'three';
import { NET } from './house-map.js';
import { soft } from './kit.js';
import { dice } from './load.js';

const W = 256, H = 192, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;
/** Half courts to points of the picture. d: −1 the far line, 1 the near one */
const across = (x, d) => W / 2 + x * (90 + 17 * d), down = d => 122 + 26 * d, UP = 62;

export class Tennis {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d'); this.tex = new T.CanvasTexture(this.c); this.tex.generateMipmaps = false; this.tex.minFilter = this.tex.magFilter = T.LinearFilter; this.trail = []; this.lane = [0, 0]; this.stands = this.crowd();
  }
  /** What does not move: the stands with their two hundred heads, the grass, the lines. */
  crowd() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), r = dice(41); c.width = W; c.height = H; g.fillStyle = grey(30); g.fillRect(0, 0, W, H); for (let y = 6; y < 74; y += 8) { g.fillStyle = grey(20 + y * .25); g.fillRect(0, y + 5, W, 3); for (let x = -3 + r() * 6; x < W; x += 6 + r() * 3) { const v = 62 + r() * 58; g.fillStyle = grey(v * .55); g.fillRect(x - 2.6, y + 1.5, 5.4, 6); g.fillStyle = grey(v); g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } }
    g.fillStyle = grey(52); g.fillRect(0, 76, W, 14); g.fillStyle = grey(74); g.fillRect(0, 77, W, 1.5); const f = g.createLinearGradient(0, 88, 0, H); f.addColorStop(0, grey(66)); f.addColorStop(1, grey(100)); g.fillStyle = f; g.fillRect(0, 88, W, H - 88); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,20,20' : '220,220,220'},.05)`; g.fillRect(r() * W, 88 + r() * (H - 88), 3 + r() * 9, 1); }
    g.strokeStyle = grey(226); g.lineWidth = 1.7; const line = (...p) => { g.beginPath(); p.forEach(([x, d], i) => g[i ? 'lineTo' : 'moveTo'](across(x, d), down(d))); g.stroke(); }; line([-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]); line([-.53, -.76], [-.53, .76]); line([.53, -.76], [.53, .76]); line([-1, -.76], [1, -.76]); line([-1, .76], [1, .76]); line([-.53, 0], [.53, 0]); return c;
  }
  /** One of the two. s: which end, −1 left. hit: 0..1 the stroke, 0 waits */
  player(g, s, d, hit, t, dress) {
    const x = across(s * 1.04, d), y = down(d) + 3, k = 1.24 + .2 * d, hop = Math.abs(Math.sin(t * 6.2 + s)) * 2.2 * (1 - hit), f = -s, limb = (w, v, ...p) => { g.strokeStyle = grey(v); g.lineWidth = w * k; g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * f * k, y - hop - b * k)); g.stroke(); }; g.lineCap = g.lineJoin = 'round';
    g.fillStyle = 'rgba(12,12,12,.55)'; g.beginPath(); g.ellipse(x, y + 1, 13 * k, 3.4 * k, 0, 0, 7); g.fill(); const step = 4 * ease(hit), a = -1.9 + 3.5 * ease(hit), hx = 4 + Math.cos(a) * 11, hy = 31 + Math.sin(a) * 9, rx = hx + Math.cos(a + .2) * 11, ry = hy + Math.sin(a + .2) * 9;
    limb(3.6, 128, [0, 20], [-5 - step, 10], [-7 - step, 0]); limb(3.6, 150, [0, 20], [5 + step, 11], [6 + step * 1.6, 0]); limb(2.6, 222, [-7 - step, 0], [-3 - step, 0]); limb(2.6, 222, [6 + step * 1.6, 0], [10 + step * 1.6, 0]); if (dress) { g.fillStyle = grey(232); g.beginPath(); g.moveTo(x - 4 * k, y - hop - 27 * k); g.lineTo(x + 4 * k, y - hop - 27 * k); g.lineTo(x + 8 * k, y - hop - 15 * k); g.lineTo(x - 8 * k, y - hop - 15 * k); g.fill(); } else limb(8.4, 224, [-1.2, 20], [1.2, 20]);
    limb(9, 236, [0, 24], [1 + step * .4, 33]); limb(2.8, 150, [2, 34], [8, 30], [hx * .9, hy]); limb(2.8, 128, [-2, 34], [-7, 28], [-3 + step, 25]); g.fillStyle = grey(158); g.beginPath(); g.arc(x + (1.6 + step * .4) * f * k, y - hop - 41.5 * k, 4 * k, 0, 7); g.fill(); g.fillStyle = grey(48); g.beginPath(); g.arc(x + (.8 + step * .4) * f * k, y - hop - 43 * k, 4.1 * k, dress ? 2.2 : 2.9, dress ? 6.9 : 6.5); g.fill();
    limb(1.6, 214, [hx * .9, hy], [rx, ry]); g.strokeStyle = grey(232); g.lineWidth = 1.5 * k; g.beginPath(); g.ellipse(x + (rx + Math.cos(a) * 5.4) * f * k, y - hop - (ry + Math.sin(a) * 5.4) * k, 6 * k, 4.4 * k, -a * f, 0, 7); g.stroke();
  }
  /** m: the Match. t: seconds */
  draw(m, t) {
    const { g } = this, k = m.k, want = (n => Math.sin(n * 2.399) * .55)(m.n), was = (n => Math.sin(n * 2.399) * .55)(m.n - 1), d = was + (want - was) * k, i = m.side < 0 ? 0 : 1; this.lane[i] += (want * .5 - this.lane[i]) * .04; this.lane[1 - i] += (want - this.lane[1 - i]) * .07; g.drawImage(this.stands, 0, 0);
    // everybody up there turns his head with the ball: the whole stand gets lighter on the one side
    g.fillStyle = `rgba(255,255,255,${(.045 + .03 * m.x).toFixed(3)})`; g.fillRect(0, 2, W / 2, 72); g.fillStyle = `rgba(255,255,255,${(.045 - .03 * m.x).toFixed(3)})`; g.fillRect(W / 2, 2, W / 2, 72);
    g.fillStyle = grey(58); g.fillRect(W / 2 - 1.6, 58, 3.2, 40); g.fillRect(W / 2 - 7, 66, 14, 2.2); g.fillStyle = grey(34); g.beginPath(); g.arc(W / 2, 53, 3.4, 0, 7); g.fill(); g.fillRect(W / 2 - 7.5, 49.6, 15, 1.8); g.fillRect(W / 2 - 4, 46, 8, 4); g.fillRect(W / 2 - 4, 56, 8, 10); // the umpire on the high chair, in a hat, and that head does not turn
    const top = d => [across(0, d), down(d) - NET * UP]; const [ax, ay] = top(-1.08), [bx, by] = top(1.08); g.fillStyle = 'rgba(24,24,24,.5)'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx + 1, by); g.lineTo(bx + 1, down(1.08)); g.lineTo(ax, down(-1.08)); g.fill(); g.strokeStyle = grey(238); g.lineWidth = 2.4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.strokeStyle = grey(30); g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by - 1); g.lineTo(bx, down(1.08) + 1); g.moveTo(ax, ay - 1); g.lineTo(ax, down(-1.08)); g.stroke();
    const swing = s => clamp((s === m.side ? k * 2.6 + .5 : (k - .84) / .32), 0, 1), back = s => (s === m.side && k > .3 ? 1 - clamp((k - .3) / .25) : 1) * swing(s); this.player(g, -1, this.lane[0], back(-1), t, true); this.player(g, 1, this.lane[1], back(1), t, false);
    const x = across(m.x * 1.0, d), y = down(d), b = y - m.y * UP; g.fillStyle = 'rgba(16,16,16,.5)'; g.beginPath(); g.ellipse(x, y + 1, 4.4, 1.8, 0, 0, 7); g.fill(); const q = this.trail; q.unshift([x, b]); q.length = Math.min(q.length, 6); for (let j = q.length - 1; j >= 0; j--) { if (Math.abs(q[j][0] - x) > 40) continue; g.fillStyle = `rgba(255,255,255,${j ? .34 - j * .05 : 1})`; g.beginPath(); g.arc(q[j][0], q[j][1], 4.3 - j * .4, 0, 7); g.fill(); } this.tex.needsUpdate = true;
  }
}

/** A picture tube. Without a picture it is a dark green glass that mirrors the room. */
function tube(tex) {
  const u = { uPic: { value: tex }, uTime: { value: 0 }, uOn: { value: 1 }, uFold: { value: 0 }, uMess: { value: 0 }, uRoll: { value: 0 }, uGain: { value: 1 }, uWhite: { value: 0 } }; // uFold: 0 whole, .5 a line, 1 a dot. uMess: 0..1 torn to pieces. uWhite: the new one has more blue and more light in it
  const m = new T.MeshStandardMaterial({ color: 0x0b0f0d, roughness: .14, metalness: 0, envMapIntensity: 1.2 }); m.userData.u = u; m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
    uniform sampler2D uPic; uniform float uTime, uOn, uFold, uMess, uRoll, uGain, uWhite; float dust(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    vec3 shown(vec2 at) { vec2 q = at * 2. - 1.; float sy = max(.007, 1. - smoothstep(0., .5, uFold)), sx = max(.02, 1. - smoothstep(.42, .95, uFold)); vec2 p = q / vec2(sx, sy); float edge = smoothstep(1.02, .94, max(abs(p.x), abs(p.y))), n = floor(at.y * 208.), tick = floor(uTime * 24.);
      vec2 w = p * .5 + .5; w.y = fract(w.y + uRoll); w.x += .0016 * sin(w.y * 31. + uTime * 2.6) + uMess * (.11 * (dust(vec2(n, tick)) - .5) + .05 * sin(w.y * 9. + uTime * 23.)); float g = texture2D(uPic, w).r * .87 + texture2D(uPic, w - vec2(.021, 0.)).r * .13;
      g = mix(g, dust(vec2(floor(at.x * 260.) + tick * 7., n + tick)), .05 + .55 * uMess); g *= (.80 + .20 * sin(at.y * 208. * 6.2832) * smoothstep(.62, .25, fwidth(at.y * 208.))) * (1. - .22 * smoothstep(.12, 0., abs(fract(at.y - uTime * .11) - .5))); g *= 1. - .42 * dot(q * q, vec2(.5, .5));
      return mix(vec3(.80, .93, 1.06), vec3(.86, .97, 1.16), uWhite) * pow(max(g, 0.), 1.5) * edge * uGain * uOn * (1. + 5. * smoothstep(.1, .5, uFold)) * (1. + 1.4 * uWhite); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += shown(vUv) * 1.55;')
    .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_SPOT_LIGHTS > 0 )', 'reflectedLight.directSpecular *= .06;\n#if ( NUM_SPOT_LIGHTS > 0 )')); /* the lamps that stand for what walls throw back are no lamps in a mirror */ }; m.customProgramCacheKey = () => 'tube'; return m;
}

/** One picture tube: on and off as tubes do it, with a line, a dot and a glow that stays. */
export class Glass {
  constructor(mesh, tex, white) { const m = mesh.material = tube(tex); this.u = m.userData.u; this.u.uWhite.value = white; this.on = true; this.dot = false; this.fold = this.mess = this.roll = this.k = this.up = 0; this.gain = 1; } // mess: 0..1 torn to pieces. dot: the last dot stays. k: how much light comes out of it now
  put(on) { this.on = on; this.dot = false; this.fold = on ? 0 : 1.6; this.mess = this.roll = 0; this.up = 1; return this; }
  step(dt, t) {
    const { u } = this; this.fold = clamp(this.fold + (this.on ? -dt / .16 : dt / .55), 0, this.dot ? 1 : 1.6); this.up = this.on ? Math.min(1, this.up + dt / .5) : 0; this.roll = this.mess > .25 ? (this.roll + dt * 1.9 * this.mess) % 1 : this.roll > .02 && this.roll < .98 ? (this.roll + dt * 2.2) % 1 : 0;
    const wild = this.mess * (.5 + .5 * Math.sin(t * 71) * Math.sin(t * 23.7)), burns = 1 - soft(this.fold, .05, .5); u.uTime.value = t; u.uFold.value = this.fold; u.uMess.value = this.mess; u.uRoll.value = this.roll; u.uOn.value = 1 - soft(this.fold, 1.05, 1.6); u.uGain.value = this.gain * (1 + .8 * (1 - this.up)) * (1 - .55 * wild);
    this.k = this.gain * burns * (1 - .72 * wild) * (.86 + .07 * Math.sin(t * 37) * Math.sin(t * 11.3) + .05 * Math.sin(t * 7.1)) + (burns ? 0 : .03 * u.uOn.value);
  }
}
