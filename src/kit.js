// What every place is built from: air that is lit by hand, one skin for walls and floors, and piles of boxes and pipes.
import * as T from 'three';
import { dice, phone } from './load.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, soft = T.MathUtils.smoothstep, UP = V(0, 1, 0), PI = Math.PI;

// First light: the sun stands low in the east and the mist burns on that side. At night the fog is far too dark for this to show.
export const SUN = V(.955, .085, -.285).normalize(), HEAT = 16 /* the first sun: it comes in so low that the ground gets a twelfth of it */, MIST = `vec3 mist(vec3 fog, vec3 way) { if (fog.g < .08) return fog; float s = max(0., dot(way, vec3(${SUN.toArray().map(v => v.toFixed(4))}))); return fog + smoothstep(.08, .2, fog.g) * (vec3(.95, .43, .14) * pow(s, 16.) + vec3(.36, .17, .07) * pow(s, 3.)); }\n`;
{ const C = T.ShaderChunk, to = (n, a, b) => { C[n] = C[n].replace(a, b); }; to('lights_pars_begin', 'max( pow( lightDistance, decayExponent ), 0.01 )', '( pow( lightDistance, decayExponent ) + .07 )'); /* a lamp has a size: whatever comes within a hand's width of one does not burn white */ to('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogWay;'); to('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogWay = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz;'); to('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogWay;\n' + MIST); to('fog_fragment', 'fogColor, fogFactor', 'mist(fogColor, normalize(vFogWay)), fogFactor'); }

// A clear sky: stars(way, cells, size of a pixel, faintest, how steeply they get rarer).
export const STARS = `vec4 hash(vec3 p) { vec4 q = fract(p.xyzx * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
        vec3 stars(vec3 n, float cells, float px, float least, float steep) { vec3 a = abs(n), p = a.x > a.y && a.x > a.z ? vec3(n.yz / a.x, n.x > 0. ? 1. : 2.) : a.y > a.z ? vec3(n.xz / a.y, 3.) : vec3(n.xy / a.z, n.z > 0. ? 4. : 5.); vec2 g = p.xy * cells, i = floor(g), f = fract(g) - .5; vec4 h = hash(vec3(i, p.z * 71. + cells)); f -= (h.xy - .5) * .7;
          float m = min(3.2, max(0., least * pow(h.z + 1e-4, -steep) - .010)), r = length(f) / cells, s = max(.0008, px * .56) * (1. + .20 * m), tw = 1. + .45 * sin(uTime * (3. + 7. * h.w) + h.x * 40.) * exp(-n.y * 5.); return mix(vec3(1., .78, .58), vec3(.70, .83, 1.), h.w) * m * tw * exp(-r * r / (s * s)); } /* three times as many for every step fainter, as it is: most cells look empty */`;

// What falls, glints or hangs in the air is lit by hand with these.
export const air = {
  uTime: { value: 0 }, uNoise: { value: null }, uFlash: { value: 0 }, uStorm: { value: .6 }, uDawn: { value: 0 }, uGloom: { value: .5 }, uBone: { value: 0 }, /* what falls glows by itself, for his eyes */ uOffice: { value: 0 },
  uTorch: { value: V() }, uTorchDir: { value: V(0, 0, -1) }, uTorchOn: { value: 0 }, uVan: { value: 0 }, uVanAt: { value: V() },
  uLampAt: { value: [V(), V(), V(), V()] }, uLampOn: { value: [new T.Color(), new T.Color(), new T.Color(), new T.Color()] },
};
export const LIT = `uniform vec3 uTorch, uTorchDir, uVanAt, uLampAt[4], uLampOn[4]; uniform float uTorchOn, uVan, uFlash, uDawn, uGloom;
vec3 lit(vec3 p) { vec3 d = p - uTorch, o; float l = length(d);
  o = vec3(1., .88, .7) * uTorchOn * smoothstep(.84, .97, dot(d / max(l, .01), uTorchDir)) * 1.6 / (1. + l * l * .06);
  for (int i = 0; i < 4; i++) { vec3 e = p - uLampAt[i]; o += uLampOn[i] / (.6 + dot(e, e)); }
  d = p - uVanAt; l = length(d); o += vec3(1., .84, .6) * uVan * smoothstep(.72, .96, dot(d / max(l, .01), vec3(0., -.04, -1.))) * 3. / (1. + l * .22);
  return o + vec3(.55, .7, 1.) * uFlash * 1.2 + vec3(.02, .03, .05) * uGloom + vec3(.3, .33, .36) * uDawn; }`;
export const spark = (vertexShader, fragmentShader, extra = {}, o = {}) => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...air, ...extra }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o });

/** n flat cards of one metre for spark() to place, and k random numbers for each of them. */
export const card = n => { const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n; return g; };
export const seeds = (roll, n, k) => { const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) a[i] = roll(); return new T.InstancedBufferAttribute(a, k); };

// Four soft cloud pictures in one, seamless.
export function noise(n = 256) {
  const out = new Uint8Array(n * n * 4), roll = dice(11);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n); let lo = 9, hi = -9;
    for (let o = 0, cells = 4, amp = 1; o < 6; o++, cells *= 2, amp *= .55) {
      const g = Float32Array.from({ length: cells * cells }, roll);
      for (let y = 0; y < n; y++) { const v = y / n * cells, j = v | 0, b = (v - j) ** 2 * (3 - 2 * (v - j)), r0 = j * cells, r1 = (j + 1) % cells * cells;
        for (let x = 0; x < n; x++) { const u = x / n * cells, i = u | 0, a = (u - i) ** 2 * (3 - 2 * (u - i)), k = (i + 1) % cells; f[y * n + x] += amp * lerp(lerp(g[r0 + i], g[r0 + k], a), lerp(g[r1 + i], g[r1 + k], a), b); } }
    }
    for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < f.length; i++) out[i * 4 + c] = 255 * clamp((f[i] - lo) / (hi - lo) * 1.3 - .15, 0, 1);
  }
  const t = new T.DataTexture(out, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// The second, fine layer that every wall and floor gets from close by. Red: grit, pits and hairlines, for stone and plaster. Green: fibres, along u, for wood.
export function fine(n = 512) {
  const out = new Uint8Array(n * n * 4), roll = dice(29), layer = (cu, cv, amp, f) => { const g = Float32Array.from({ length: cu * cv }, roll); for (let y = 0; y < n; y++) { const v = y / n * cv, j = v | 0, b = (v - j) ** 2 * (3 - 2 * (v - j)), r0 = j * cu, r1 = (j + 1) % cv * cu; for (let x = 0; x < n; x++) { const u = x / n * cu, i = u | 0, a = (u - i) ** 2 * (3 - 2 * (u - i)), k = (i + 1) % cu; f[y * n + x] += amp * lerp(lerp(g[r0 + i], g[r0 + k], a), lerp(g[r1 + i], g[r1 + k], a), b); } } };
  const grit = new Float32Array(n * n), wood = new Float32Array(n * n); for (const [c, a] of [[6, .5], [14, .55], [37, .6], [90, .7], [200, .75]]) layer(c, c, a, grit); for (const [a, b, k] of [[2, 14, .6], [3, 46, .8], [5, 118, 1], [11, 240, .9], [60, 200, .35]]) layer(a, b, k, wood);
  const even = f => { let lo = 9, hi = -9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < f.length; i++) f[i] = clamp((f[i] - lo) / (hi - lo) * 1.5 - .25, 0, 1); }; even(grit); even(wood);
  const dig = (f, x, y, r, k, sx = 1) => { for (let b = -Math.ceil(r); b <= r; b++) for (let a = -Math.ceil(r * sx); a <= r * sx; a++) { const d = Math.hypot(a / sx, b) / r; if (d < 1) { const i = ((y + b + n) % n | 0) * n + ((x + a + n) % n | 0); f[i] *= 1 - k * (1 - d * d); } } };
  for (let i = 0; i < 1300; i++) dig(grit, roll() * n | 0, roll() * n | 0, 1 + 4.5 * roll() ** 4, .75); for (let i = 0; i < 9; i++) { let x = roll() * n, y = roll() * n, w = roll() * 6.28; for (let s = 0; s < 260; s++) { dig(grit, x | 0, y | 0, 1.2, .8); w += (roll() - .5) * .55; x += Math.cos(w); y += Math.sin(w); } }
  for (let i = 0; i < 150; i++) dig(wood, roll() * n | 0, roll() * n | 0, 1 + roll() * 1.4, .8, 18 + roll() * 60);
  for (let i = 0; i < n * n; i++) { out[i * 4] = 255 * grit[i]; out[i * 4 + 1] = 255 * wood[i]; out[i * 4 + 3] = 255; }
  const t = new T.DataTexture(out, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const WOOD = new Set(['planks', 'boards', 'dark']);

// ---- Skin: one material for everything built. It breaks the tiling, climbs damp up the walls, wears the floors and fills the puddles. ----
const SKIN = `
uniform sampler2D uNoise, uOrm, uPaint, uFine; uniform vec3 uGrain; uniform vec4 uRoom; uniform vec3 uTint, uLimeTint, uEye; uniform vec2 uShift; uniform float uSize, uHigh, uDamp, uRun, uLime, uBand, uSat, uTime, uStorm, uBump, uGrime, uDry;
varying vec3 vAt, vWay; vec2 gA, gB, gW, gX, gY, gRing; float gM, gWet, gPool, gShade, gFlat, gNear; vec2 gFine; vec4 gOrm;
vec4 two(sampler2D t) {
#ifdef PHONE
  return texture2D(t, gW);
#endif
  return mix(textureGrad(t, gW + gA, gX, gY), textureGrad(t, gW + gB, gX, gY), gM); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 rain(vec2 p) { vec2 o = vec2(0.); for (int i = 0; i < 3; i++) { p = p * 1.13 + 7.7; vec2 c = floor(p), f = fract(p) - .5; float r = hash(c), t = fract(uTime * 1.1 + r * 7.); f -= (vec2(hash(c + 3.1), hash(c + 5.7)) - .5) * .5; float d = length(f), w = d - t * .42; o += f / max(d, .01) * sin(w * 70.) * smoothstep(.07, 0., abs(w)) * (1. - t); } return o; }`;
const SKIN_MAP = `
  gW = vMapUv / uSize; gX = dFdx(gW); gY = dFdy(gW); vec3 way = normalize(vWay); vec2 at = vMapUv + way.xz * 5.3;
  vec4 n1 = texture2D(uNoise, at * .047), n2 = texture2D(uNoise, at * .21 + .5), n3 = texture2D(uNoise, at * 1.1);
  { float k = n1.a * 7., i = floor(k); gA = sin(vec2(3., 7.) * i) * uShift; gB = sin(vec2(3., 7.) * (i + 1.)) * uShift; gM = smoothstep(.25, .75, k - i); }
  vec3 c = two(map).rgb;
  #ifdef RAINED
    { vec3 fine = texture2D(map, vMapUv * 1.37 + .3).rgb; c = mix(c, fine, .5); c *= .55 + 1.5 * dot(fine, vec3(.6)); }
  #endif
  gOrm = two(uOrm); float lum = dot(c, vec3(.3, .5, .2)); c = mix(vec3(lum), c, uSat) * uTint; c *= mix(.6, 1.3, n2.r) * mix(.8, 1.15, n1.g);
  gWet = gPool = gFlat = 0.; gShade = 1.; gRing = vec2(0.);
  #if defined(WALL) || defined(FLOOR)
    vec3 d = min(abs(vec3(vAt.x - uRoom.x, vAt.y, vAt.z - uRoom.y)), abs(vec3(uRoom.z - vAt.x, uHigh - vAt.y, uRoom.w - vAt.z))) + abs(way) * 9.;
    gShade = mix(.3, 1., smoothstep(0., .85, min(d.x, min(d.y, d.z)) + (n2.g - .5) * .3));
  #endif
  #ifdef WALL
    float y = vAt.y, rise = uDamp * (.2 + 1.5 * n1.r), damp = 1. - smoothstep(rise * .5, rise, y + (n2.g - .5) * 1.1);
    float limed = uLime * smoothstep(.42, .5, n1.b * .5 + n2.b * .34 + n3.b * .16 + clamp((y - 1.9) * .09, -.2, .12) - damp * .16);
    c = mix(c, uLimeTint * (.45 + 1.5 * lum) * mix(.72, 1.1, n2.r), limed * .86); gFlat = limed * .5;
    if (uBand > 0.) { float paint = step(y, uBand + .012 * n3.r) * smoothstep(.3, .36, n2.a * .55 + n3.g * .45 + n1.g * .1); c = mix(c, vec3(.045, .075, .062) * (.6 + 1.4 * lum), paint * .92); c = mix(c, vec3(.02), smoothstep(.022, .012, abs(y - uBand - .01)) * .8); gFlat = max(gFlat, paint * .55); gOrm.g = mix(gOrm.g, .42, paint); }
    float run = smoothstep(.5, .8, texture2D(uNoise, vec2(at.x * .37, y * .021)).g + (n3.r - .5) * .12) * smoothstep(-.1, .5, y / uHigh + n2.b * .6 - .3) * uRun;
    c = mix(c, c * vec3(.34, .36, .3), damp); c += vec3(.05, .052, .045) * smoothstep(0., .4, damp) * smoothstep(.9, .4, damp) * n3.g * 1.4;
    c = mix(c, vec3(.028, .045, .02), damp * smoothstep(.5, .8, n2.a) * smoothstep(1.6, .1, y) * .75);
    c = mix(c, c * vec3(.26, .24, .2), run); gWet = max(damp * .75, run * .95) * (1. - uDry);
  #endif
  #ifdef FLOOR
    #ifdef RAINED
    #define WORN 1.02
    #else
    #define WORN 1.28
    #endif
    vec4 p = texture2D(uPaint, (vAt.xz - uRoom.xy) / (uRoom.zw - uRoom.xy)); float worn = smoothstep(.12, .75, p.g + (n2.r - .5) * .45 + (n3.r - .5) * .2);
    c = mix(mix(c, vec3(lum) * vec3(.95, .88, .76), .45) * .62, c * WORN, worn); gOrm.g *= mix(1.05, .72, worn);
    float dirt = clamp(p.r * 1.15 + (n2.b - .5) * .5 * p.r + max(0., n1.g - .62), 0., 1.); c *= mix(vec3(1.), vec3(.13, .115, .1), dirt);
    gPool = smoothstep(.42, .62, p.b + (n2.g - .5) * .55 + (n3.g - .5) * .12 - lum * .18); gWet = max(gPool, smoothstep(.12, .5, p.b + (n2.g - .5) * .4) * .8) * (1. - uDry);
    c *= mix(1., .42, gWet);
    #ifdef RAINED
      gRing = rain(vAt.xz * 2.6) * uStorm * gWet * smoothstep(16., 3., distance(vAt, uEye));
    #endif
  #endif
  gFine = vec2(0.); gNear = smoothstep(4., .7, distance(vAt, cameraPosition)) * uGrain.z;
#ifndef PHONE
  if (gNear > 0.) { vec2 f = (uGrain.y > .5 ? vMapUv.yx : vMapUv) * 2.3, fx = (uGrain.y > .5 ? gX.yx : gX) * uSize * 2.3, fy = (uGrain.y > .5 ? gY.yx : gY) * uSize * 2.3; vec4 k = vec4(1. - uGrain.x, uGrain.x, 0., 0.); float h = dot(textureGrad(uFine, f, fx, fy), k), hx = dot(textureGrad(uFine, f + vec2(.00195, 0.), fx, fy), k), hy = dot(textureGrad(uFine, f + vec2(0., .00195), fx, fy), k);
    gFine = vec2(h - hx, h - hy) * 1.15 * gNear; if (uGrain.y > .5) gFine = gFine.yx; c *= 1. + (h - .55) * 1.05 * gNear * (1. - gPool); gOrm.g *= 1. + (.5 - h) * .35 * gNear; }
#endif
  c *= mix(1., gOrm.r, .75) * mix(1., gShade, .8) * mix(1., .35, uGrime * smoothstep(.35, .8, n2.b));
  diffuseColor.rgb *= c;`;
const REFLECT = `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			{ vec3 a = (vec3(uRoom.x, -.2, uRoom.y) - vAt) / reflectVec, b = (vec3(uRoom.z, uHigh, uRoom.w) - vAt) / reflectVec, m = max(a, b); reflectVec = normalize(vAt + reflectVec * max(0., min(min(m.x, m.y), m.z)) - uMid); }`;

export const skins = [];
export function skin(tex, o) {
  const m = new T.MeshStandardMaterial({ map: tex[`w-${o.tex}`], normalMap: tex[`w-${o.tex}_n`] ?? tex['w-brick_n'], roughness: o.rough ?? 1, metalness: o.metal ?? 0, side: o.side ?? T.FrontSide });
  const r = o.room ?? { x0: -99, x1: 99, z0: -99, z1: 99, h: 99 };
  m.userData.u = {
    uNoise: air.uNoise, uFine: air.uFine ??= { value: phone ? air.uNoise.value : fine() }, uGrain: { value: V(+WOOD.has(o.tex), +(o.shift?.[0] === 0), o.fine ?? 1) }, uTime: air.uTime, uStorm: air.uStorm, uOrm: { value: tex[`w-${o.tex}_r`] ?? tex['w-concrete_r'] }, uPaint: { value: o.paint ?? air.uNoise.value }, uRoom: { value: new T.Vector4(r.x0, r.z0, r.x1, r.z1) }, uMid: { value: V((r.x0 + r.x1) / 2, Math.min(3, r.h / 2), (r.z0 + r.z1) / 2) }, uEye: air.uEye ??= { value: V() },
    uTint: { value: new T.Color().setRGB(...(o.tint ?? [1, 1, 1])) }, uLimeTint: { value: new T.Color().setRGB(...(o.limeTint ?? [.3, .33, .3])) }, uShift: { value: new T.Vector2(...(o.shift ?? [1, 1])) },
    uSize: { value: o.size }, uHigh: { value: o.high ?? r.h }, uDamp: { value: o.damp ?? 0 }, uRun: { value: o.run ?? 0 }, uLime: { value: o.lime ?? 0 }, uBand: { value: o.band ?? 0 }, uSat: { value: o.sat ?? 1 }, uBump: { value: o.bump ?? 1 }, uGrime: { value: o.grime ?? 0 }, uDry: { value: o.dry ?? 0 },
  };
  const kind = o.kind ?? 'PLAIN';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vWay;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 a = vec4(transformed, 1.); vec3 w = objectNormal;
      #ifdef USE_INSTANCING
        a = instanceMatrix * a; w = mat3(instanceMatrix) * w;
      #endif
      vAt = (modelMatrix * a).xyz; vWay = mat3(modelMatrix) * w; }`);
    s.fragmentShader = `#define ${kind}\n${phone ? '#define PHONE\n' : ''}${o.rained ? '#define RAINED\n' : ''}` + s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uMid;' + SKIN).replace('#include <map_fragment>', SKIN_MAP)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(clamp(roughness * gOrm.g, .05, 1.), .3, gWet * .8); roughnessFactor = mix(roughnessFactor, .045, gPool);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * gOrm.b;')
      .replace('#include <normal_fragment_maps>', `vec3 mapN = two(normalMap).xyz * 2. - 1.; 
#ifdef RAINED
mapN.xy += (texture2D(normalMap, vMapUv * 1.37 + .3).xy * 2. - 1.) * 1.1;
#endif
mapN.xy *= uBump * (1. - gPool * .96) * (1. - gFlat); mapN.xy += gRing * .28 + gFine * (1. - gPool); normal = normalize(tbn * mapN);`)
      .replace('#include <aomap_fragment>', '{ float o = gOrm.r * gShade; reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= mix(o * o, 1., gPool); }')
      .replace('#include <envmap_physical_pars_fragment>', o.room ? T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', REFLECT) : '#include <envmap_physical_pars_fragment>');
  };
  m.customProgramCacheKey = () => `skin ${kind} ${!!o.room} ${!!o.rained}`; skins.push(m); return m;
}

// ---- Building blocks -------------------------------------------------------------------------------------------------
export class Pile { // triangles of one material, in metres, with the picture laid on in metres too
  p = []; n = []; t = []; i = []; roll = dice(23);
  constructor(grain = 'u') { this.grain = grain; }
  quad(a, b, c, d, n, ta, tb, tc, td) {
    const k = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    this.p.push(...a, ...b, ...c, ...d); this.n.push(...n, ...n, ...n, ...n); this.t.push(...ta, ...tb, ...tc, ...td); this.i.push(...(s > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
  }
  /** A flat wall across an axis ('x' = it stands at x) or a floor ('y'), looking towards face, with square holes [a0, a1, b0, b1]. */
  sheet(axis, at, face, a0, a1, b0, b1, holes = [], turn = false) {
    const as = [a0, a1], bs = [b0, b1]; for (const h of holes) { as.push(h[0], h[1]); bs.push(h[2], h[3]); }
    const cut = (l, lo, hi) => [...new Set(l.map(v => clamp(v, lo, hi)))].sort((x, y) => x - y), A = cut(as, a0, a1), B = cut(bs, b0, b1);
    const P = (a, b) => axis === 'x' ? [at, b, a] : axis === 'z' ? [a, b, at] : [a, at, b], N = axis === 'x' ? [face, 0, 0] : axis === 'z' ? [0, 0, face] : [0, face, 0], t = (a, b) => turn ? [b, a] : [a, b];
    for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j + 1 < B.length; j++) {
      const ma = (A[i] + A[i + 1]) / 2, mb = (B[j] + B[j + 1]) / 2; if (holes.some(h => ma > h[0] && ma < h[1] && mb > h[2] && mb < h[3])) continue;
      this.quad(P(A[i], B[j]), P(A[i + 1], B[j]), P(A[i + 1], B[j + 1]), P(A[i], B[j + 1]), N, t(A[i], B[j]), t(A[i + 1], B[j]), t(A[i + 1], B[j + 1]), t(A[i], B[j + 1]));
    }
  }
  /** A block. Its grain runs along its longest side. q turns it about its middle. */
  box(x, y, z, w, h, d, q) {
    const s = [w / 2, h / 2, d / 2], o = [this.roll() * 9, this.roll() * 9], v = V(); const put = (a) => { v.set(...a); if (q) v.applyQuaternion(q); return [v.x + x, v.y + y, v.z + z]; };
    for (let ax = 0; ax < 3; ax++) for (const f of [-1, 1]) {
      let a = (ax + 1) % 3, b = (ax + 2) % 3; if (s[b] > s[a]) [a, b] = [b, a]; if (s[a] < .004) continue;
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const e = [0, 0, 0]; e[ax] = f * s[ax]; e[a] = i * s[a]; e[b] = j * s[b]; return e; }), n = V(); n.setComponent(ax, f); if (q) n.applyQuaternion(q);
      this.quad(...c.map(put), [n.x, n.y, n.z], ...c.map(e => { const t = [e[a] + o[0], e[b] + o[1] + ax * .37]; return this.grain === 'v' ? [t[1], t[0]] : t; }));
    }
  }
  /** A beam from a to b, w wide and h high. */
  bar(a, b, w, h = w) {
    const d = V(...b).sub(V(...a)), l = d.length(); d.normalize(); const side = Math.abs(d.y) > .99 ? V(0, 0, 1) : V().crossVectors(d, UP).normalize(), up = V().crossVectors(side, d);
    this.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, l, h, w, new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(d, up, side)));
  }
  add(g, m, su = 1, sv = 1) { // any other geometry
    const k = this.p.length / 3, { position: p, normal: n, uv } = g.attributes, v = V(), nm = m && new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.t.push(uv.getX(i) * su, uv.getY(i) * sv); }
    const flip = m && m.determinant() < 0; for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i) + k, b = g.index.getX(i + 1) + k, c = g.index.getX(i + 2) + k; this.i.push(a, flip ? c : b, flip ? b : c); }
  }
  /** A pipe through points, rounded at the corners. collars: a flange at each end and corner. */
  pipe(points, r, collars = false, bend = r * 2.4, sides = 10) {
    const path = new T.CurvePath(), at = points.map(p => V(...p)); let from = at[0]; let len = 0;
    for (let i = 1; i < at.length; i++) {
      if (i + 1 < at.length) { const a = at[i].clone().sub(at[i - 1]).normalize(), b = at[i + 1].clone().sub(at[i]).normalize(), s = at[i].clone().addScaledVector(a, -bend), e = at[i].clone().addScaledVector(b, bend); path.add(new T.LineCurve3(from, s)); path.add(new T.QuadraticBezierCurve3(s, at[i], e)); if (collars) { this.collar(s, a, r); this.collar(e, b, r); } from = e; }
      else path.add(new T.LineCurve3(from, at[i]));
    }
    for (const c of path.curves) { const l = c.getLength(); this.add(new T.TubeGeometry(c, c.isLineCurve3 ? 1 : 5, r, sides), null, l, r * 6.28); len += l; }
    if (collars) { this.collar(at[0].clone().addScaledVector(at[1].clone().sub(at[0]).normalize(), .02), at[1].clone().sub(at[0]).normalize(), r); }
  }
  collar(p, d, r) { this.add(new T.CylinderGeometry(r * 1.55, r * 1.55, r * .42, 12), new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(UP, d), V(1, 1, 1)), r * 6, .1); }
  geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i); return g; }
}
// Undo the packed transform of a loaded model, so it can be instanced in metres.
export function baked(gltf) {
  const out = []; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const g = new T.BufferGeometry(), a = o.geometry.attributes;
    for (const n of ['position', 'normal', 'uv']) if (a[n]) { const s = a[n], f = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let k = 0; k < s.itemSize; k++) f[i * s.itemSize + k] = s.getComponent(i, k); g.setAttribute(n, new T.BufferAttribute(f, s.itemSize)); }
    g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); out.push({ geometry: g, material: o.material });
  });
  return out;
}
