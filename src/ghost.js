import * as T from 'three';
import { dice, phone } from './load.js';
import { card, seeds, spark } from './kit.js';

// What he sees: nothing, until it moves. Then it glows like bone, the faster the brighter, and whoever stops goes out.
export const BONE = [1, .95, .84];
const bone = `vec3(${BONE.map(v => v.toFixed(2))})`;
const GLOW = /* glsl */`
uniform float uGain; varying float vHaste; varying vec3 vGhostN, vGhostP;
vec3 ghostly(vec3 skin) { float k = (1. - exp(-max(0., vHaste - .035) * 2.3)) * uGain, f = abs(dot(normalize(vGhostN), normalize(vGhostP))); return ${bone} * k * ((.09 + dot(skin, vec3(.62))) * (.22 + .78 * f) + pow(1. - f, 3.) * .8); }`;
const veil = (s, haste, normal, gain) => {
  s.uniforms.uGain = gain; s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vGhostN = ${normal}; vGhostP = mvPosition.xyz; vHaste = ${haste};`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GLOW).replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = ghostly(diffuseColor.rgb);');
};

/** The same cloth for the hanging ones. bent: how crows.js bends it, rags: how it keeps their torn edges. Its speed comes with every body: haste = [sway, twist, hem]. */
export function ghostCloth(real, bent, rags) {
  const m = new T.MeshBasicMaterial({ map: real.map, alphaTest: real.alphaTest, side: T.DoubleSide });
  m.onBeforeCompile = s => { bent(s); s.vertexShader = 'attribute vec3 haste; varying float vHaste; varying vec3 vGhostN, vGhostP;\n' + s.vertexShader; veil(s, 'haste.x * max(0., -position.y) + haste.y * length(position.xz) * 1.5 + haste.z * aw.x * aw.x * 1.6', 'normalMatrix * (mat3(instanceMatrix) * crow)', { value: 1 }); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', rags); };
  m.customProgramCacheKey = () => 'ghostcloth'; return m;
}

/** Everything under root, seen by him. Each bone has its own speed, so three trembling fingers are three sparks. */
export class Ghost {
  constructor(root, gain = 1) {
    this.root = root; this.parts = []; this.sets = []; this.wild = { value: 0 }; this.gain = { value: gain }; this.on = false; // wild: speed for all of it at once
    root.traverse(o => {
      if (!o.isMesh) return; const bones = o.isSkinnedMesh ? o.skeleton.bones : [o]; let s = this.sets.find(s => s.bones.length === bones.length && s.bones[0] === bones[0]);
      if (!s) this.sets.push(s = { bones, was: new Float32Array(bones.length * 9), u: { value: new Float32Array(Math.ceil(bones.length / 4) * 4) } }); this.parts.push({ o, real: o.material, ghost: this.skin(o.material, s, !!o.isSkinnedMesh) });
    });
  }
  skin(real, set, bones) {
    const m = new T.MeshBasicMaterial({ map: real.map ?? null, alphaTest: real.alphaTest, side: real.side }), n = set.u.value.length / 4;
    m.onBeforeCompile = s => { s.uniforms.uHaste = set.u; s.uniforms.uWild = this.wild; s.vertexShader = `uniform vec4 uHaste[${n}]; uniform float uWild; varying float vHaste; varying vec3 vGhostN, vGhostP; float hasteOf(float i) { int k = int(i + .5); return uHaste[k / 4][k - k / 4 * 4]; }\n` + s.vertexShader; veil(s, bones ? 'uWild + dot(skinWeight, vec4(hasteOf(skinIndex.x), hasteOf(skinIndex.y), hasteOf(skinIndex.z), hasteOf(skinIndex.w)))' : 'uWild + uHaste[0].x', bones ? 'transformedNormal' : 'normalMatrix * normal', this.gain); };
    m.customProgramCacheKey = () => `ghost${n}${bones}`; return m;
  }
  show(on) { if (on !== this.on) for (const p of this.parts) p.o.material = on ? p.ghost : p.real; this.on = on; this.fresh = true; }
  /** vx, vz: how fast the whole of it goes, when only what moves on it counts. */
  update(dt, vx = 0, vz = 0) {
    if (!dt) return; this.root.updateMatrixWorld(true); const up = 1 - Math.exp(-26 * dt), down = 1 - Math.exp(-4.2 * dt);
    for (const { bones, was, u } of this.sets) for (let i = 0, j = 0; i < bones.length; i++, j += 9) {
      const e = bones[i].matrixWorld.elements, q = .07 / (Math.hypot(e[0], e[1], e[2]) || 1), now = [e[12], e[13], e[14], e[0] * q, e[1] * q, e[2] * q, e[4] * q, e[5] * q, e[6] * q], d = now.map((v, k) => v - was[j + k]); was.set(now, j); if (this.fresh) { u.value[i] = 0; continue; }
      const speed = Math.min(9, (Math.hypot(d[0] - vx * dt, d[1], d[2] - vz * dt) + .5 * (Math.hypot(d[3], d[4], d[5]) + Math.hypot(d[6], d[7], d[8]))) / dt); u.value[i] += (speed - u.value[i]) * (speed > u.value[i] ? up : down);
    }
    this.fresh = false;
  }
}

/** What stays in the air for a moment after something moved through it. */
export class Motes {
  constructor(scene, n = phone ? 350 : 1000) {
    this.n = n; this.i = 0; this.roll = dice(77); const g = new T.BufferGeometry(); this.p = new T.BufferAttribute(new Float32Array(n * 3), 3); this.w = new T.BufferAttribute(new Float32Array(n * 4).fill(-99), 4); g.setAttribute('position', this.p); g.setAttribute('way', this.w); // way: how it drifts, and when it began
    this.o = new T.Points(g, spark(`attribute vec4 way; uniform float uTime; varying float c; void main() { float a = uTime - way.w; vec3 w = position + way.xyz * (1. - exp(-a * 1.8)) / 1.8 + vec3(sin(a * 3. + position.x * 40.), .6 * sin(a * 2. + position.z * 30.), cos(a * 2.6 + position.z * 40.)) * .035 * a; c = exp(-a * 2.1) * smoothstep(0., .05, a); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; gl_PointSize = c < .012 || v.z > -.3 ? 0. : clamp(30. / -v.z, 1.6, 8.); }`,
      `varying float c; void main() { gl_FragColor = vec4(${bone} * c * .5 * smoothstep(.5, 0., length(gl_PointCoord - .5)), 1.); }`)); this.o.frustumCulled = false; this.o.visible = false; scene.add(this.o);
  }
  puff(x, y, z, vx = 0, vy = 0, vz = 0, wide = .1, count = 1, push = .25) {
    const r = () => this.roll() - .5, now = this.o.material.uniforms.uTime.value; for (; count >= 1 || count > 0 && this.roll() < count; count--) { const i = this.i = (this.i + 1) % this.n; this.p.setXYZ(i, x + r() * wide * 2, y + r() * wide * 2, z + r() * wide * 2); this.w.setXYZW(i, vx + r() * push * 2, vy + r() * push * 2, vz + r() * push * 2, now); } this.p.needsUpdate = this.w.needsUpdate = true;
  }
}

/** The rain that comes through the roof: gaps = [x, z, width, depth], high: how high the roof is over x. To him these are the only lamps in the hall. */
export function pillars(scene, gaps, high) {
  const group = new T.Group(), roll = dice(23), of = (per, extra) => { const n = gaps.length * per, g = card(n), a = new Float32Array(n * 4), h = new Float32Array(n); for (let i = 0; i < n; i++) { const p = gaps[i / per | 0]; a.set(p, i * 4); h[i] = high(p[0]); } g.setAttribute('gap', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('high', new T.InstancedBufferAttribute(h, 1)); g.setAttribute('seed', seeds(roll, n, 4)); const m = new T.Mesh(g, spark('attribute vec4 gap, seed; attribute float high; uniform float uTime; varying vec2 u; varying float c;' + extra[0], `varying vec2 u; varying float c; uniform float uTime; void main() { ${extra[1]} gl_FragColor = vec4(${bone} * c * a, 1.); }`, {}, { side: T.DoubleSide })); m.frustumCulled = false; group.add(m); }, k = phone ? .4 : 1;
  // drops
  of(130 * k | 0, [`void main() { u = uv; float v = 6.5 + 4. * seed.w, q = uTime * v / high + seed.z * 7., t = fract(q); vec2 j = fract(seed.xy + floor(q) * vec2(.754, .569)) - .5; vec3 w = vec3(gap.x + j.x * gap.z, high * (1. - t), gap.y + j.y * gap.w), e = cameraPosition - w; float l = length(e); w += normalize(vec3(e.z, 0., -e.x)) * position.x * max(.006, l * .0021) + vec3(0., position.y * (.22 + .5 * seed.w), 0.); c = step(.02, w.y) * smoothstep(.25, .9, l) * (.25 + .75 * seed.x * seed.x); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    'float a = smoothstep(.5, .1, abs(u.x - .5)) * smoothstep(0., .5, u.y) * smoothstep(1., .92, u.y) * 1.1;']);
  // where they land
  of(46 * k | 0, [`void main() { u = uv; float q = uTime * 2.1 + seed.z * 9., t = fract(q); vec2 j = fract(seed.xy + floor(q) * vec2(.754, .569)) - .5; float s = .05 + .34 * t; c = (1. - t) * (1. - t) * .7; gl_Position = projectionMatrix * viewMatrix * vec4(gap.x + j.x * gap.z * 1.15 + position.x * s, .014, gap.y + j.y * gap.w * 1.15 + position.y * s, 1.); }`,
    'float d = length(u - .5) * 2., a = smoothstep(.22, 0., abs(d - .78)) + .25 * smoothstep(.8, 0., d);']);
  of(60 * k | 0, [`void main() { u = uv; float q = uTime * (1.9 + seed.w) + seed.z * 9., t = fract(q); vec2 j = fract(seed.xy + floor(q) * vec2(.569, .754)) - .5; vec3 w = vec3(gap.x + j.x * (gap.z * 1.1 + t * .3), .02 + (.22 + .3 * seed.w) * 4. * t * (1. - t) * .6, gap.y + j.y * (gap.w * 1.1 + t * .3)); c = (1. - t) * .9; vec4 v = viewMatrix * vec4(w, 1.); v.xy += position.xy * max(.009, -v.z * .0022); gl_Position = projectionMatrix * v; }`,
    'float a = smoothstep(.5, .1, length(u - .5));']);
  // the wet air between them
  of(1, [`void main() { u = uv; vec3 w = vec3(gap.x, 0., gap.y), e = cameraPosition - w; w += normalize(vec3(e.z, 0., -e.x)) * position.x * (max(gap.z, gap.w) + .5) + vec3(0., uv.y * high, 0.); c = .055 * smoothstep(.6, 2.2, length(e.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    'float a = pow(max(0., 1. - abs(u.x - .5) * 2.), 1.6) * (.75 + .25 * sin(u.y * 60. + uTime * 41.)) * (.55 + .45 * smoothstep(.35, 0., u.y));']);
  scene.add(group); group.visible = false; return group;
}
