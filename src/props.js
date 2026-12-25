// Everything the player uses, and what is left in the rooms. Built by art/props, one sheet of surfaces for all of it: a room is one draw call.
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { BOXES, DOOR, GLASS, MIRROR, SPOT, open } from './layout.js';
import { dice, phone } from './load.js';

const LAYERS = 32, BELT = 14, UV = 24, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; };

// The sheets become two texture arrays: colour + how much of the tint it takes, and bumps x, bumps y, roughness, metal.
function arrays(tex) {
  const n = phone ? 256 : 512, size = n * n * 4, A = new Uint8Array(size * LAYERS), B = new Uint8Array(size * LAYERS), [colour, bump, rest] = ['p-all', 'p-all_n', 'p-all_r'].map(k => tex[k].image);
  canvas(n, n, g => {
    for (let i = 0; i < LAYERS; i++) {
      const read = im => { const s = im.width / 8; g.drawImage(im, i % 8 * s, (i >> 3) * s, s, s, 0, 0, n, n); return g.getImageData(0, 0, n, n).data; }, r = read(rest), a = read(colour), b = read(bump), o = i * size;
      A.set(a, o); B.set(b, o); for (let k = 0; k < size; k += 4) { A[o + k + 3] = r[k]; B[o + k + 3] = r[k + 1]; }
    }
  });
  return [A, B].map((data, i) => { const t = new T.DataArrayTexture(data, n, n, LAYERS); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = phone ? 2 : 6; if (!i) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; });
}
function surface(tex, belt) {
  const [uA, uB] = arrays(tex), m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uA: { value: uA }, uB: { value: uB }, uBelt: belt });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBelt; varying vec2 vAt; flat varying int vLay;')
      .replace('#include <color_vertex>', `#include <color_vertex>\n vColor.rgb *= vColor.rgb; vLay = int(color.a * 255. + .5); vAt = uv * ${UV}.; if (vLay == ${BELT}) vAt.y += uBelt;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uA, uB; varying vec2 vAt; flat varying int vLay;
      mat3 skinFrame(vec3 p, vec3 n, vec2 uv) { vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv); vec3 e = cross(b, n), f = cross(n, a), t = e * c.x + f * d.x, u = e * c.y + f * d.y; float k = max(dot(t, t), dot(u, u)); k = k == 0. ? 0. : inversesqrt(k); return mat3(t * k, u * k, n); }`)
      .replace('#include <map_fragment>', 'vec4 skA = texture(uA, vec3(vAt, vLay)), skB = texture(uB, vec3(vAt, vLay)); diffuseColor.rgb *= skA.rgb * mix(vec3(max(vColor.r, max(vColor.g, vColor.b))), vColor.rgb, skA.a);')
      .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = skB.b;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = skB.a;')
      .replace('#include <normal_fragment_maps>', 'vec2 skN = skB.xy * 2. - 1.; normal = normalize(skinFrame(-vViewPosition, normal, vAt) * vec3(skN.x, -skN.y, sqrt(max(.05, 1. - dot(skN, skN)))));');
  };
  return m;
}

// Old silver: brown where it has come off, a crack from one corner that does not quite line up.
const SILVER = {
  name: 'Silver', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uSpots: { value: null } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vP;\nvoid main() { vUv = textureMatrix * vec4(position, 1.); vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse, uSpots; varying vec4 vUv; varying vec2 vP;
    void main() { vec4 s = texture2D(uSpots, vP); vec2 u = vUv.xy / vUv.w + (s.gb - .5) * .030; vec3 c = texture2D(tDiffuse, u).rgb * .6 + (texture2D(tDiffuse, u + vec2(.0011, .0005)).rgb + texture2D(tDiffuse, u - vec2(.0009, .0007)).rgb) * .2;
      float gone = s.r; c = c * color * 1.2 * mix(1., .10, gone) + vec3(.007, .006, .0045) * (.25 + gone); c = mix(c, c * .2 + vec3(.016, .018, .018), (1. - s.a) * .85); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
function spots(roll) { // r: where the silver is gone, g and b: which way this piece of glass leans, a: 0 in a crack
  const W = 512, H = 896, at = [.86 * W, .23 * H], sheet = draw => { const c = canvas(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); draw(g); }); return c.getContext('2d').getImageData(0, 0, W, H).data; };
  const gone = sheet(f => {
    for (let i = 0; i < 900; i++) { const e = roll(), side = roll() * 4 | 0, d = roll() ** 3 * .30, x = side === 0 ? d : side === 1 ? 1 - d : e, y = side === 2 ? d * .6 : side === 3 ? 1 - d * .6 : side < 2 ? e : roll(), r = 4 + roll() ** 4 * 68 * (1 - d * 2.4), g = f.createRadialGradient(x * W, y * H, 0, x * W, y * H, r); g.addColorStop(0, `rgba(255,255,255,${.12 + roll() * .30})`); g.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = g; f.fillRect(x * W - r, y * H - r, r * 2, r * 2); }
    for (let i = 0; i < 260; i++) { f.fillStyle = `rgba(255,255,255,${.2 + roll() * .6})`; f.beginPath(); f.arc(roll() * W, roll() * H, .8 + roll() ** 5 * 6, 0, 7); f.fill(); }
  });
  const rays = [.35, 1.62, 2.18, 2.86, 3.9, 5.2], lean = rays.map(() => [roll() - .5, roll() - .5]), crack = sheet(f => { // down and to the left from a blow near the top corner
    f.strokeStyle = '#fff'; f.lineJoin = 'bevel';
    const run = (x, y, a, n, w) => { f.beginPath(); f.moveTo(x, y); for (let i = 0; i < n; i++) { const l = 18 + roll() * 46, b = a + (roll() - .5) * .10; x += Math.cos(b) * l; y += Math.sin(b) * l; f.lineTo(x, y); if (w > 1.4 && roll() < .16) { f.lineWidth = w; f.stroke(); run(x, y, a + (roll() < .5 ? -1 : 1) * (.35 + roll() * .5), 3 + roll() * 4 | 0, 1); f.beginPath(); f.moveTo(x, y); } } f.lineWidth = w; f.stroke(); };
    for (const a of rays) run(...at, a, 40, 1.7); for (const r of [14, 30]) { f.beginPath(); rays.forEach((a, i) => f[i ? 'lineTo' : 'moveTo'](at[0] + Math.cos(a) * r * (1 + roll() * .5), at[1] + Math.sin(a) * r * (1 + roll() * .5))); f.closePath(); f.lineWidth = 1; f.stroke(); }
  });
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, a = (Math.atan2(y - at[1], x - at[0]) + 2 * PI) % (2 * PI), p = lean[rays.filter(r => r < a).length % rays.length]; out[o] = gone[i]; out[o + 1] = 127 + 120 * p[0]; out[o + 2] = 127 + 120 * p[1]; out[o + 3] = 255 - crack[i]; }
  const t = new T.DataTexture(out, W, H); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

const VIEW = new T.Frustum(), PV = new T.Matrix4(), HOLE = Object.fromEntries(Object.entries({ ...DOOR, glass: { ...GLASS, z0: 16, z1: 16.3, h: GLASS.y1 } }).map(([k, d]) => [k, new T.Box3(V(d.x0, 0, d.z0), V(d.x1, d.h, d.z1))]));

export class Props {
  static needs = { models: ['p-all'], tex: ['p-all', 'p-all_n', 'p-all_r', 'p-glass_r'] };
  needle = V(15.27, .935, -10.05); // the needle of the machine that sews; hang the lamp .8 above
  grip = V(); // where a hand holds the crank while it turns in its socket
  constructor(scene, assets, renderer) {
    const roll = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77); this.k = { motor: 0, sewing: 0, lever: 0 }; this.t = 0; this.turn = { belt: 0, fly: 0, sew: 0 };
    const belt = this.belt = { value: 0 }, skin = this.skin = surface(assets.tex, belt), root = this.group = new T.Group(); scene.add(root); this.m = {};
    for (const o of [...assets.models['p-all'].scene.children]) { // still things stay where they are, moving things hang in a group that turns
      const g = this.m[o.name] = new T.Group(), p = o.userData.pivot; o.material = skin; o.castShadow = o.receiveShadow = true; g.position.fromArray(p); g.add(o); root.add(g); g.matrixAutoUpdate = o.matrixAutoUpdate = false; o.updateMatrix(); g.updateMatrix();
    }
    const m = this.m; for (const k of ['sack']) m[k].rotation.y = PI; m.button.rotation.y = PI; m.lever.rotation.order = 'YXZ'; m.lever.rotation.y = PI / 2; for (const k of ['fly', 'rotor']) { m[k].rotation.order = 'YXZ'; m[k].rotation.y = -PI / 2; }
    { const c = m.box.children[0].geometry.attributes.color.array; for (let i = 0; i < c.length; i++) if (i % 4 < 3) c[i] *= .66; } // the parcel stands right in front of her torch
    { // five toothed rollers over the drum, one call
      const o = m.worker.children[0], w = this.workers = new T.InstancedMesh(o.geometry, skin, 5); this.base = o.matrix.clone(); w.castShadow = w.receiveShadow = true; w.frustumCulled = false; root.remove(m.worker); root.add(w);
      this.arc = [22, 56, 90, 124, 158].map(a => a * PI / 180).map(a => V(4 + Math.cos(a) * .735, .85 + Math.sin(a) * .735, -1.5));
    }
    this.mirror_(renderer, roll); this.glass_(assets.tex['p-glass_r']); this.glow_(); this.shade_();
    this.box('hand'); this.sack(true); this.mirror(false); this.lever(0); this.button(0); this.handle('wall'); this.crank(0); this.update(0);
  }

  // ---- the parts the story moves
  /** On the counter, in her arms, or on the floor at [x, y, z]. */
  box(where) { const b = this.m.box; this.counter ??= b.position.toArray(); b.visible = where === 'counter' || Array.isArray(where); b.position.fromArray(Array.isArray(where) ? where : this.counter); this.set('box'); }
  sack(on) { this.m.sack.visible = on; this.set('sack'); }
  mirror(on) { this.silver.visible = on; this.dull.visible = !on; }
  lever(k) { this.k.lever = k; this.m.lever.rotation.x = -.95 + 1.9 * k; this.set('lever'); }
  button(k) { this.m.button.position.z = 15.915 + .016 * k; this.set('button'); }
  handle(where) { const g = this.m.crank; g.visible = !!where; this.where = where; if (where === 'socket') { g.position.fromArray(SPOT.socket).z = 15.82; g.rotation.set(0, PI, 0); this.crank(this.turns ?? 0); } else { g.position.set(20.93, 1.35, SPOT.handle[2]); g.rotation.set(0, -PI / 2, 0); this.set('crank'); } }
  crank(turns) { this.turns = turns; if (this.where === 'socket') { const a = this.m.crank.rotation.z = turns * 2 * PI; this.set('crank'); this.grip.set(SPOT.socket[0] + Math.sin(a) * .30, SPOT.socket[1] + Math.cos(a) * .30, 15.71); } }
  motor(k) { this.k.motor = k; }
  sewing(k) { this.k.sewing = k; }
  set(k) { this.m[k].updateMatrix(); this.m[k].matrixWorldNeedsUpdate = true; }

  // A room behind a wall is not drawn: only the one she is in and those whose door or window is in the picture
  rooms(camera) {
    camera.updateMatrixWorld(); const { x, z } = camera.position, m = this.m, here = z > 21 || x > 5 && z > 16.3 ? 'out' : z > 16.3 ? 'office' : z < 16 && Math.abs(x) < 12 ? 'hall' : x < -12.3 ? 'plant' : x > 12.3 ? 'loft' : null, see = k => VIEW.intersectsBox(HOLE[k]);
    VIEW.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const hall = !here || here === 'hall' || here === 'out' || (here === 'office' ? this.silver.visible || see('hall') || see('glass') : see(here)), plant = !here || here === 'plant' || hall && see('plant'), loft = !here || here === 'loft' || hall && see('loft') && (here !== 'office' || open.loft);
    m.office.visible = !here || here === 'office' || here === 'out' || here === 'hall' && (see('hall') || see('glass')); m.hall.visible = m.drum.visible = m.doffer.visible = m.shaft.visible = m.presswheel.visible = this.workers.visible = hall; m.plant.visible = m.fly.visible = m.rotor.visible = plant; m.loft.visible = m.tread.visible = m.hand.visible = m.needle.visible = m.pedal.visible = loft;
  }
  update(dt, camera) {
    if (camera) this.rooms(camera); if (this.flying) this.fly_(dt);
    const { m, k, turn } = this; this.t += dt; turn.fly += dt * 1.9 * k.motor; turn.sew += dt * 11 * k.sewing; this.belt.value = -turn.fly * .7 / .8 % 1;
    const spin = (n, a, ax = 'z') => { m[n].rotation[ax] = a; this.set(n); }, run = turn.fly * .7; // metres of belt gone by
    if (k.motor || !dt) {
      spin('fly', turn.fly); spin('rotor', run / .10); spin('shaft', run / .27); spin('presswheel', run / .29); spin('drum', run / .34); spin('doffer', -run / .5);
      const q = this.q ??= new T.Matrix4(), w = this.workers; this.arc.forEach((p, i) => w.setMatrixAt(i, q.makeRotationZ(-run / .16 + i).setPosition(p).multiply(this.base))); w.instanceMatrix.needsUpdate = true;
    }
    if (k.sewing || !dt) { spin('tread', turn.sew, 'x'); spin('hand', turn.sew * 2.13, 'x'); m.needle.position.y = .935 + .014 * Math.cos(turn.sew * 2.13); this.set('needle'); spin('pedal', .16 * Math.sin(turn.sew), 'x'); }
    const on = k.lever > .5, beat = .72 + .28 * Math.sin(this.t * 3.1), c = this.pilot.geometry.attributes.color; // the small lamps that say: here
    c.setXYZ(0, on ? .25 : beat * 1.5, on ? .55 : beat * .10, on ? .12 : beat * .04); const b = on ? beat : 0; c.setXYZ(1, b * 1.5, b * .10, b * .04); c.needsUpdate = true;
  }

  mirror_(renderer, roll) {
    const w = MIRROR.x1 - MIRROR.x0, h = MIRROR.y1 - MIRROR.y0, g = new T.PlaneGeometry(w, h), size = renderer.getDrawingBufferSize(new T.Vector2()), uSpots = spots(roll);
    const s = this.silver = new Reflector(g, { textureWidth: Math.max(256, size.x / (phone ? 2 : 1) | 0), textureHeight: Math.max(256, size.y / (phone ? 2 : 1) | 0), clipBias: .002, color: 0xc2c4b4, multisample: phone ? 0 : 4, shader: SILVER }); s.material.uniforms.uSpots.value = uSpots;
    const d = this.dull = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x1b2022, roughness: .22, metalness: .55 }));
    for (const o of [s, d]) { o.position.set((MIRROR.x0 + MIRROR.x1) / 2, (MIRROR.y0 + MIRROR.y1) / 2, MIRROR.z - .004); o.rotation.y = PI; this.group.add(o); }
  }

  // One pane: wire in the glass, dirt, his breath, his hand, and what is left after he has been through it. Lit from both sides, so lightning in the hall shows the breath.
  glass_(map) {
    const w = GLASS.x1 - GLASS.x0, h = GLASS.y1 - GLASS.y0, u = this.pane = { uFog: { value: 0 }, uHand: { value: 0 }, uCrack: { value: 0 }, uHole: { value: 0 }, uPic: { value: map } }, m = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vAt = position.xy + vec2(${(GLASS.x0 + GLASS.x1) / 2}, ${(GLASS.y0 + GLASS.y1) / 2});`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uFog, uHand, uCrack, uHole; uniform sampler2D uPic; varying vec2 vAt;
float luck(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Cracks run out from where he hit it, with shorter ones across. x: metres to the nearest crack, y: how far out this splinter begins, z: its own number, w: how far its crack runs
vec4 web(vec2 p) {
  float r = length(p), t = atan(p.y, p.x), a = t / 6.28319 + .5; a += .05 * sin(t * 2. + 1.) + .021 * sin(t * 5. + 4.) + .009 * sin(t * 11.); // no two the same width, and none of them quite straight
  float s = a * 15. + .5 * abs(fract(r * 3.1 + .8 * sin(t * 3.)) - .5) + .22 * abs(fract(r * 8.7 + 1.7 * sin(t * 4. + 2.)) - .5), i = mod(floor(s), 15.), f = fract(s), off = luck(i + 1.) * 1.9, q = 2.3 * log2(1. + r * cos((f - .5) * .42) * 8.) + off, j = floor(q), g = fract(q), n = luck(i * 7.3 + j * 3.7);
  float across = min(f, 1. - f) * 6.28319 / 15. * r, along = n > .52 ? min(g, 1. - g) * (1. + r * 8.) * .0377 : 1.; return vec4(min(across, along), (exp2(max(0., j - off) / 2.3) - 1.) / 8., n, luck(mod(floor(s + .5), 15.) + 40.));
}`)
        .replace('#include <map_fragment>', `vec2 q = vAt * 25.; q = vec2(q.x + q.y, q.x - q.y) * .7071; vec2 fw = fwidth(q), l = abs(fract(q) - .5); float wire = max(smoothstep(.5 - .030 - fw.x, .5 - .008, l.x), smoothstep(.5 - .030 - fw.y, .5 - .008, l.y)) * mix(1., .35, smoothstep(.25, .8, max(fw.x, fw.y)));
          vec3 a = texture2D(uPic, vec2(vAt.x * .25, vAt.y * .5)).rgb, a2 = texture2D(uPic, vec2(vAt.x * .11 + .3, vAt.y * .23)).rgb; float edge = min(min(vAt.x - ${GLASS.x0.toFixed(2)}, ${GLASS.x1.toFixed(2)} - vAt.x), min(vAt.y - ${GLASS.y0.toFixed(2)}, ${GLASS.y1.toFixed(2)} - vAt.y));
          vec2 hp = (vAt - vec2(1.70, 1.80)) / vec2(.36, .40) + .5; float hand = all(greaterThan(hp, vec2(0.))) && all(lessThan(hp, vec2(1.))) ? texture2D(uPic, vec2(.5 + hp.x * .5, hp.y)).g : 0.; hand *= uHand;
          float r = length((vAt - vec2(1.42, 1.76)) * vec2(1., 1.2)) + (a2.r - .75) * .42, fog = uFog * smoothstep(.12 + .52 * uFog, .0, r) * (.62 + .38 * a.r); fog *= 1. - .93 * hand;
          float dirt = a.b * .16 + .30 * smoothstep(.16, 0., edge) * a2.b * 1.6, grease = hand * .34 * (1. - uFog * .8); vec3 c = mix(vec3(.20, .19, .16), vec3(.40, .43, .45), clamp((fog + grease) / (fog + grease + dirt + .02), 0., 1.));
          diffuseColor = vec4(mix(c, vec3(.05, .05, .045), wire * (1. - fog * .6)), clamp(max(max(fog * .86, dirt), max(grease, wire * .62)), 0., 1.));
          if (uCrack > 0. && abs(vAt.x - 1.4) < .585) { // only the pane in the middle
            vec2 p = vAt - vec2(1.50, 1.66); float rr = length(p), thin = fwidth(rr); vec4 w = web(p); float gone = uHole * (.7 + .42 * luck(w.z * 91.));
            if (w.y < gone) { if (wire < .5 || w.y < gone * .74 || w.z < .45) discard; } // a few ends of wire stay
            float far = uCrack * (.25 + .85 * w.w), crack = smoothstep(.0005 + thin * .95, .0001, w.x) * smoothstep(far, far * .5, rr), frost = smoothstep(far * .5, 0., rr) * (.02 + .13 * w.z) + smoothstep(.035, 0., rr) * .4 * uCrack;
            diffuseColor = mix(diffuseColor, vec4(.44, .48, .50, .92), clamp(crack * .8 + frost, 0., 1.));
          }`)
        .replace('#include <lights_lambert_pars_fragment>', T.ShaderChunk.lights_lambert_pars_fragment.replace('saturate( dot( geometryNormal, directLight.direction ) )', '( .25 + .75 * abs( dot( geometryNormal, directLight.direction ) ) )'));
    };
    const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set((GLASS.x0 + GLASS.x1) / 2, (GLASS.y0 + GLASS.y1) / 2, GLASS.z); p.receiveShadow = false; p.renderOrder = 2; this.group.add(p);
    // Splinters: one shape, a hundred and thirty sizes
    const N = phone ? 70 : 130, g = new T.BufferGeometry(), at = [-.5, -.42, .46, -.5, .3, .24, -.16, .56], pts = [], rgba = [], ix = []; for (const [k, a] of [[1, .95], [.86, .5], [.84, .16]]) for (let i = 0; i < 8; i += 2) { pts.push(at[i] * k, at[i + 1] * k, 0); rgba.push(1, 1, 1, a); } for (const o of [0, 4]) for (let i = 0; i < 4; i++) { const a = o + i, b = o + (i + 1) % 4; ix.push(a, b, b + 4, a, b + 4, a + 4); } ix.push(8, 9, 10, 8, 10, 11); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4)); g.setIndex(ix); g.computeVertexNormals(); // bright along the break, clear inside
    const bits = this.bits = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xa9bcc0, roughness: .16, metalness: .55, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.8 }), N); bits.frustumCulled = false; bits.renderOrder = 3; bits.visible = false; this.group.add(bits); this.flying = null;
    this.glass = { mesh: p, fog(k) { u.uFog.value = k; }, hand(k) { u.uHand.value = k; }, crack(k) { u.uCrack.value = k; }, whole: () => { u.uCrack.value = u.uHole.value = 0; bits.visible = false; this.flying = null; }, get gone() { return u.uHole.value > 0; }, smash: () => this.smash_() };
  }
  /** He comes through: most of the glass flies into the office, some of it falls on his side. */
  smash_() {
    this.pane.uCrack.value = 1; this.pane.uHole.value = .66; this.bits.visible = true; const r = dice(23), m = (a, b) => a + (b - a) * r();
    this.flying = Array.from({ length: this.bits.count }, (_, i) => { const a = m(0, PI * 2), d = Math.sqrt(r()) * .56, x = Math.cos(a) * d, y = Math.sin(a) * d, big = i % 5 ? m(.018, .06) : m(.07, .17), back = r() < .2 ? -.5 : 1; return { p: V(1.5 + x, 1.66 + y, GLASS.z + .02), v: V(x * m(1.5, 4.5) + m(-.5, .5), y * m(1, 3) + m(-.2, 1.9), m(1.2, 5.6) * back), q: new T.Quaternion().setFromEuler(new T.Euler(m(0, 6), m(0, 6), m(0, 6))), axis: V(m(-1, 1), m(-1, 1), m(-1, 1)).normalize(), spin: m(4, 19), size: V(big * m(.6, 1.3), big * m(.8, 1.9), 1), down: false }; }); this.fly_(.001);
  }
  fly_(dt) {
    let on = false; const m = new T.Matrix4(), q = new T.Quaternion(); this.flying.forEach((b, i) => {
      if (!b.down) { on = true; b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); b.q.premultiply(q.setFromAxisAngle(b.axis, b.spin * dt)); if (b.p.y < GLASS.y0 && b.p.z > 15.98 && b.p.z < 16.34) b.p.z = b.p.z > GLASS.z ? 16.35 : 15.97; if (b.p.y < .006) { b.p.y = .004 + i * .00002; if (b.v.y < -1.6) { b.v.y *= -.22; b.v.x *= .5; b.v.z *= .5; } else { b.down = true; b.q.setFromEuler(new T.Euler(-PI / 2, 0, b.spin)); } } }
      this.bits.setMatrixAt(i, m.compose(b.p, b.q, b.size)); }); this.bits.instanceMatrix.needsUpdate = true; if (!on) this.flying = null;
  }

  // Pilot lamps at the lever and the door button
  glow_() {
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-20.89, 1.40, -1.82, 6.45, 1.512, 15.89], 3)).setAttribute('color', new T.Float32BufferAttribute(new Float32Array(6), 3)).setAttribute('size', new T.Float32BufferAttribute([.26, .16], 1));
    const air = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
    this.pilot = new T.Points(g, new T.ShaderMaterial({ ...air, vertexShader: 'attribute vec3 color; attribute float size; varying vec3 vC; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); p.xyz += normalize(-p.xyz) * .03; vC = color; gl_Position = projectionMatrix * p; gl_PointSize = size * projectionMatrix[1][1] * 540. / max(.3, -p.z); }',
      fragmentShader: 'varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float s = 1. - r; gl_FragColor = vec4(vC * (s * s * s * .35 + smoothstep(.13, .06, r) * 1.6), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' })); this.pilot.frustumCulled = false;
    this.group.add(this.pilot);
  }

  // The dark under heavy things, one mesh of soft patches
  shade_() {
    const P = [], C = [], I = [], S = [-1, -.62, .62, 1], add = (x, z, w, d, k = .8, s = .35, y = .008) => { const hx = w / 2, hz = d / 2, o = P.length / 3, X = [-hx - s, -hx + .08, hx - .08, hx + s], Z = [-hz - s, -hz + .08, hz - .08, hz + s]; for (const j of [0, 1, 2, 3]) for (const i of [0, 1, 2, 3]) { P.push(x + X[i], y, z + Z[j]); C.push(0, 0, 0, i % 3 && j % 3 ? k : 0); } for (const j of [0, 1, 2]) for (const i of [0, 1, 2]) { const a = o + j * 4 + i; i === j || i + j === 2 && i !== 1 ? (i === j ? I.push(a, a + 4, a + 5, a, a + 5, a + 1) : I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)) : I.push(a, a + 4, a + 5, a, a + 5, a + 1); } };
    for (const k in BOXES) if (k !== 'van') { const [x, z, w, d] = BOXES[k]; add(x, z, w, d, k === 'bench' ? .55 : .82, .4, k === 'boiler' || k === 'generator' ? .128 : .008); }
    for (const [x, z, w, d] of [[1.4, 16.45, 2.3, .2], [-11.85, 6.625, .3, 2.4], [-11.85, 10.375, .3, 2.4], [11.85, 2.875, .3, 2.4], [-6.2, 15.85, 2, .3], [-9.4, 15.85, 1.3, .3], [1.8, -13.85, 1.6, .28], [-3.8, -13.85, 1.2, .25], [6.4, -13.7, .6, .5], [-12.47, .95, .3, 2.4], [12.45, -9.35, .3, 2.4], [4.68, 20.62, .3, .3]]) add(x, z, w, d, .7, .22);
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(P, 3)).setAttribute('color', new T.Float32BufferAttribute(C, 4)).setIndex(I), m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = -1; this.group.add(m);
  }
}
