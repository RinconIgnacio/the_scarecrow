// The whole game in plain node, without a picture and without a sound: a pretend page, a pretend graphics card, pretend loudspeakers. Everything else is the real thing, models included.
//   import { boot } from './headless.mjs'; const game = await boot('part=station&at=2');
// What it cannot see: shaders, colours, and whether it is any good.
import { resolveObjectURL } from 'node:buffer';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT = join(import.meta.dirname, '..'), complaints = [];
const at = f => pathToFileURL(join(ROOT, f)).href, REAL = at('vendor/three/three.module.js');
const THREE = `import * as R from '${REAL}'; export * from '${REAL}'; const none = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : none, apply: () => none });
export class WebGLRenderer { constructor({ canvas }) { Object.assign(this, { domElement: canvas, shadowMap: {}, info: { render: { calls: 0, triangles: 0 }, memory: {}, programs: [], reset() {} }, capabilities: { getMaxAnisotropy: () => 8, isWebGL2: true, maxTextures: 16, maxSamples: 4 }, extensions: { has: () => true, get: () => ({}) }, state: none, target: null, autoClear: true, ratio: 1, w: 1280, h: 720, n: 0, toneMapping: 0, outputColorSpace: 'srgb', xr: { enabled: false } }); }
  setPixelRatio(r) { this.ratio = r; } getPixelRatio() { return this.ratio; } setSize(w, h) { this.w = w; this.h = h; } getSize(v) { return v.set(this.w, this.h); } getDrawingBufferSize(v) { return v.set(this.w, this.h); } getContext() { return none; } getRenderTarget() { return this.target; } setRenderTarget(t) { this.target = t; } setViewport() {} setScissor() {} setScissorTest() {} getClearColor(c) { return c; } getClearAlpha() { return 1; } setClearColor() {} setClearAlpha() {} clear() {} clearDepth() {} compile() {} initTexture() {} copyTextureToTexture() {} dispose() {} getClearDepth() { return 1; }
  readRenderTargetPixels(t, x, y, w, h, b) { b.fill(0); }
  render(s, c) { if (s.matrixWorldAutoUpdate !== false) s.updateMatrixWorld(); if (!c.parent && c.matrixWorldAutoUpdate !== false) c.updateMatrixWorld(); if (this.n++ % 40) return; s.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isLine) o.onBeforeRender(this, s, c, o.geometry, o.material, null); }); } }
export class PMREMGenerator { fromScene() { return { texture: new R.Texture(), dispose() {} }; } fromEquirectangular() { return this.fromScene(); } compileEquirectangularShader() {} dispose() {} }`;
registerHooks({
  resolve(what, from, next) { if (what === 'three') return { url: 'stub:three', format: 'module', shortCircuit: true }; if (what.startsWith('three/addons/')) return { url: at('vendor/three/addons/' + what.slice(13)), format: 'module', shortCircuit: true }; return next(what, from); },
  load(url, from, next) { return url === 'stub:three' ? { format: 'module', source: THREE, shortCircuit: true } : next(url, from); },
});

// ---- a page ----
const bus = new EventTarget(), ids = new Map(), HIDDEN = new Set(['play', 'goal', 'rule', 'mark', 'ring', 'hint', 'say', 'keys', 'use', 'still', 'dead', 'card', 'end']);
const pen = () => new Proxy({ canvas: null }, { get: (o, k) => k in o ? o[k] : k === 'createImageData' || k === 'getImageData' ? (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() { } }) : () => { }, set: (o, k, v) => { o[k] = v; return true; } });
class Element_ extends EventTarget {
  constructor(tag = 'div') { super(); Object.assign(this, { tagName: tag, hidden: false, dataset: {}, kids: new Map(), text: '', width: 300, height: 150, clientWidth: 1280, clientHeight: 720, offsetWidth: 1, disabled: false, attributes: {} }); const on = new Set(); this.classList = { add: (...c) => c.forEach(x => on.add(x)), remove: (...c) => c.forEach(x => on.delete(x)), toggle: (c, k = !on.has(c)) => (k ? on.add(c) : on.delete(c), k), contains: c => on.has(c) }; this.style = { setProperty(k, v) { this[k] = v; } }; }
  get textContent() { return this.text + [...this.kids.values()].map(k => typeof k === 'string' ? k : k.textContent).join(''); } set textContent(v) { this.text = String(v); this.kids.clear(); } get innerHTML() { return ''; } set innerHTML(v) { this.text = ''; this.kids.clear(); }
  querySelector(s) { return this.kids.get(s) ?? this.kids.set(s, new Element_(s)).get(s); } querySelectorAll() { return []; } get lastElementChild() { return this.querySelector('b'); } get parentNode() { return this.up ??= new Element_(); } replaceChildren(...k) { this.text = ''; this.kids = new Map(k.map((e, i) => [i, e])); } append(...k) { k.forEach(e => this.kids.set(this.kids.size, e)); } appendChild(e) { this.append(e); return e; } removeChild() { } remove() { }
  setAttribute(k, v) { this.attributes[k] = v; } getAttribute(k) { return this.attributes[k] ?? null; } removeAttribute(k) { delete this.attributes[k]; } toggleAttribute() { } focus() { } blur() { } getContext(kind) { return kind === '2d' ? this.pen ??= pen() : null; } getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; } requestPointerLock() { return Promise.resolve(); } toDataURL() { return ''; } showModal() { } close() { } setPointerCapture() { }
}
class Image_ extends Element_ { constructor() { super('img'); this.width = this.height = this.naturalWidth = this.naturalHeight = 256; this.complete = false; } set src(v) { this.url = v; const f = String(v).split('?')[0]; queueMicrotask(() => { const ok = /^(blob|data):/.test(f) || existsSync(join(ROOT, f)); if (!ok) complaints.push(`no picture ${f}`); this.complete = true; this.dispatchEvent(new Event(ok ? 'load' : 'error')); }); } get src() { return this.url; } }
const element = id => ids.get(id) ?? (() => { const e = new Element_(id === 'view' ? 'canvas' : 'div'); e.id = id; e.hidden = HIDDEN.has(id); ids.set(id, e); return e; })();
const make = tag => /^img$/i.test(tag) ? new Image_() : new Element_(tag);

// ---- loudspeakers ----
const param = () => ({ value: 0, setTargetAtTime() { }, setValueAtTime() { }, linearRampToValueAtTime() { }, exponentialRampToValueAtTime() { }, cancelScheduledValues() { } });
class Audio_ { constructor() { this.currentTime = 0; this.sampleRate = 6000; this.state = 'running'; this.destination = {}; const p = {}; this.listener = new Proxy(p, { get: (o, k) => o[k] ??= param() }); } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } createBuffer(c, n, r) { const d = Array.from({ length: c }, () => new Float32Array(n)); return { duration: n / r, length: n, sampleRate: r, numberOfChannels: c, getChannelData: i => d[i] }; } decodeAudioData() { return Promise.resolve({ duration: 2, getChannelData: () => new Float32Array(8) }); } }
for (const k of ['Gain', 'BiquadFilter', 'Panner', 'Convolver', 'DynamicsCompressor', 'BufferSource', 'ChannelMerger', 'ChannelSplitter', 'Oscillator', 'WaveShaper', 'Delay', 'StereoPanner', 'Analyser']) Audio_.prototype['create' + k] = () => { const own = {}; return new Proxy(own, { get: (o, n) => n in o ? o[n] : n === 'connect' ? to => to : ['start', 'stop', 'disconnect', 'setPosition', 'setOrientation', 'addEventListener'].includes(n) ? () => { } : o[n] = param() }); };

export async function boot(query = '', { lang = 'en' } = {}) {
  const G = globalThis, put = o => { for (const k in o) Object.defineProperty(G, k, { value: o[k], writable: true, configurable: true }); };
  put({ window: G, self: G, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, location: { search: '?' + query, href: 'http://localhost/', hostname: 'localhost' }, localStorage: JSON.parse(process.env.STORE ?? '{}') /* what the browser has kept */, matchMedia: () => ({ matches: false, addEventListener() { } }), requestAnimationFrame: () => 0, cancelAnimationFrame() { }, addEventListener: bus.addEventListener.bind(bus), removeEventListener: bus.removeEventListener.bind(bus), dispatchEvent: bus.dispatchEvent.bind(bus),
    KeyboardEvent: class extends Event { constructor(t, o) { super(t); this.code = o.code; this.key = o.key; this.repeat = !!o.repeat; } }, ProgressEvent: class extends Event { }, Image: Image_, HTMLCanvasElement: Element_, HTMLImageElement: Image_, AudioContext: Audio_, ImageData: class { constructor(d, w, h) { Object.assign(this, { data: d, width: w, height: h }); } }, createImageBitmap: async bytes => ({ width: 256, height: 256, bytes, close() { } }),
    Request: class { constructor(u) { this.url = String(u); } }, fetch: async r => { const u = r.url ?? String(r), f = join(ROOT, u.replace(/^http:\/\/localhost\//, '').split('?')[0]); if (u.startsWith('blob:')) return new Response(resolveObjectURL(u)); if (!existsSync(f)) { complaints.push(`no file ${u}`); return new Response('', { status: 404 }); } return new Response(/\.mp3$/.test(f) ? new Uint8Array(4) : readFileSync(f)); } });
  Object.defineProperty(G, 'navigator', { value: { language: lang, userAgent: 'node', maxTouchPoints: 0 }, configurable: true });
  const doc = Object.assign(new EventTarget(), { getElementById: element, createElement: make, createElementNS: (_, t) => make(t), querySelector: s => /version/.test(s) ? { content: 'node' } : element(s.replace(/^#/, '')), querySelectorAll: () => [], documentElement: new Element_(), body: new Element_(), activeElement: null, hidden: false, pointerLockElement: null, title: '' }); put({ document: doc });
  for (const k of ['warn', 'error']) { const was = console[k]; console[k] = (...a) => { const s = a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 700); if (!/Multiple instances of Three|KHR_|EXT_/.test(s)) complaints.push(s); }; console[k].was = was; }
  await import('../src/main.js'); const g = G.game, tick = g.tick; g.hand();
  g.tick = dt => { const r = tick(dt); for (const [who, o] of [['her eyes', g.camera], ['her right hand', g.her?.lens], ['he', g.him?.g]]) if (o && Number.isNaN(o.matrixWorld.elements[12] + o.matrixWorld.elements[0])) complaints.push(`${who}: nowhere, in ${g.D.place?.id} ${g.D.chapter}`); return r; }; // one number that is none, and in the picture everything near her is black
  return g;
}
