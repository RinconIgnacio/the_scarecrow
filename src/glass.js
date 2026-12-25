import * as T from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { eyes } from './director.js';

// Rain on the windscreen of the van. Where water lies is a small picture of the glass: rain fills it, a blade empties it, a hat over it keeps it dry.
// The drops are worked out on the glass itself (wet), and bend the finished picture of the night behind them (Rain). His hands, the wheel and the mirror lie in front of it and stay sharp.
const W = 128, H = 48, X0 = -.42, WIDE = 1.64, Y0 = -.303, HIGH = .602, SLOPE = 1.065, BLADE = .55, SWEEP = 101 * Math.PI / 180, PIVOT = [-.176, .432];

const q = new T.Quaternion(), m4 = new T.Matrix4();
const NOISE = `float h(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec4 h4(vec2 p) { return vec4(h(p), h(p + 17.3), h(p + 41.9), h(p + 73.1)); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }`;

/* q: metres on the glass, y up along it. Gives back how far the look is bent (xy, as a tangent), how blurred it is (z) and how much light is left (w) */
const DROPS = `uniform sampler2D uWater; uniform float uTime, uSide, uWide; uniform vec4 uWipe; uniform vec3 uStar[3]; varying vec3 vO;
  float beside(vec2 q) { /* her side window: always wet, but for the one stroke of a palm from uWipe.xy to uWipe.zw */ float w = .62 + .3 * n(q * 9.); if (uWide < .001) return w; vec2 a = vec2(q.x - .775 * (q.y - .303) + 1.364, q.y - .303) - uWipe.xy, b = uWipe.zw - uWipe.xy; float d = length(a - b * clamp(dot(a, b) / max(dot(b, b), .00001), 0., 1.)); return w * smoothstep(uWide * .72, uWide * 1.12, d + .035 * (n(q * 46.) - .5)); }
  float water(vec2 q) { return uSide > .5 ? beside(q) : texture2D(uWater, vec2((q.x - ${X0.toFixed(3)}) / ${WIDE.toFixed(3)}, q.y / ${(HIGH * SLOPE).toFixed(4)})).r; }
  void bead(vec2 q, float size, float seed, float early, inout vec4 o) { /* one drop at most in each square, bigger the longer it has rained on it */
    vec2 c = q / size + seed, id = floor(c); vec4 r = h4(id + seed * 7.); vec2 at = .5 + (r.xy - .5) * .46; float w = water((id + at - seed) * size), big = (.13 + .25 * r.z * r.z) * smoothstep(early + .42 * r.w, early + .42 * r.w + .30, w); if (big < .02) return;
    vec2 d = fract(c) - at; d.x += .10 * (n(q * 260. + seed) - .5); d.y *= d.y > 0. ? .80 : 1.08; float l = length(d) / big; if (l > 1.) return; float lens = l * l * .55 + l * .45;
    o.xy = mix(o.xy, d / big * lens * -.52, smoothstep(1., .82, l)); o.z = mix(o.z, 3.6, smoothstep(1., .8, l)); o.w *= 1. - .62 * smoothstep(.62, 1., l); }
  void run(vec2 q, float wide, float seed, inout vec4 o) { /* a heavy one lets go, runs down in jerks and wipes its own way clean */
    float c = q.x / wide + seed, id = floor(c), r = h(vec2(id, seed)), r2 = h(vec2(id, seed + 9.)), t = uTime * (.10 + .16 * r) + r2 * 9., turn = floor(t), k = fract(t); k = k + .11 * sin(k * 18.8 + r * 6.) * (1. - k); float y = ${(HIGH * SLOPE).toFixed(3)} * (1.12 - 1.35 * k), at = .5 + .56 * (h(vec2(id, turn)) - .5) + .10 * sin(q.y * 41. + r * 30.) * n(vec2(q.y * 13., id)); float w = water(vec2((id + at - seed) * wide, max(y, .01)));
    float on = smoothstep(.55, .75, w) * step(.25, h(vec2(id + 3., turn))); if (on < .01) return; vec2 d = vec2((fract(c) - at) * wide, q.y - y); float big = .0062 + .0050 * r2, l = length(vec2(d.x, d.y * (d.y > 0. ? .55 : .95))) / big;
    float tail = smoothstep(big * .72, big * .30, abs(d.x)) * step(0., d.y) * smoothstep(.34, .0, d.y) * on * smoothstep(.1, .3, water(q)); o = mix(o, vec4(-d.x / big * .20, 0., 1.2, .92), tail * .85);
    if (l < 1.) { o.xy = vec2(d.x, d.y * .8) / big * l * -.60; o.z = 3.4; o.w = 1. - .6 * smoothstep(.6, 1., l); } }
  vec4 wet(vec2 q) { float w = water(q), film = smoothstep(.52, 1., w); vec4 o = vec4(0., 0., 0., 1.);
    if (w > .02) { /* the sheet of water between the drops, on its way down */
      vec2 e = vec2(.004, 0.), a = vec2(q.x * 26., q.y * 7. + uTime * .9), b = vec2(q.x * 61. + 4., q.y * 19. + uTime * 1.7), s = vec2(26., 7.), z = vec2(61., 19.); float n0 = n(a), n1 = n(b);
      vec2 g = vec2(n(a + e.xy * s) - n0, n(a + e.yx * s) - n0) * 5. + vec2(n(b + e.xy * z) - n1, n(b + e.yx * z) - n1) * 2.2; o.xy = g * film * vec2(.42, .30); o.z = 4.4 * film; o.w = 1. - .22 * film;
      bead(q, .0065, 3.7, .02, o); bead(q, .0130, 11.3, .06, o); bead(q, .0270, 23.9, .16, o); bead(q, .0460, 41.1, .38, o); run(q, .061, 5.3, o); run(q, .097, 13.7, o); }
    for (int i = 0; i < 3; i++) if (uStar[i].z > 0.) { /* where a claw has touched it */
      vec2 d = q - uStar[i].xy; float l = length(d), a = atan(d.y, d.x), f = float(i) * 7.3, rays = 9., s = a / 6.2832 * rays + f, id = floor(s), len = .05 + .13 * h(vec2(id, f)), c = abs(fract(s) - .5 + (h(vec2(id, f + 2.)) - .5) * .7 + .25 * (n(vec2(l * 60., id + f)) - .5)) * 6.2832 * l / rays, ring = abs(l - .017 - .012 * h(vec2(id, f + 5.))) + step(.7, h(vec2(id, f + 8.)));
      float crack = max(smoothstep(.0016, .0003, c) * smoothstep(len * uStar[i].z, len * uStar[i].z * .5, l), max(smoothstep(.0014, .0002, ring), smoothstep(.0085, .003, l) * (.5 + .5 * n(d * 900.)))) * uStar[i].z; o = mix(o, vec4(cos(a * 3. + id) * .3, sin(a * 5. + id) * .3, 4.5, 2.6), crack); }
    return o; }`;

class Rain extends Pass {
  constructor(tan) {
    super(); this.small = new T.WebGLRenderTarget(512, 320, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false }); this.wet = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
    const vertexShader = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1., 1.); }', off = { depthTest: false, depthWrite: false, toneMapped: false };
    this.less = new T.ShaderMaterial({ vertexShader, uniforms: { t: { value: null }, e: { value: new T.Vector2() } }, fragmentShader: 'uniform sampler2D t; uniform vec2 e; varying vec2 v; void main() { gl_FragColor = vec4(min((texture2D(t, v + e).rgb + texture2D(t, v - e).rgb + texture2D(t, v + vec2(e.x, -e.y)).rgb + texture2D(t, v + vec2(-e.x, e.y)).rgb) * .25, vec3(40.)), 1.); }', ...off });
    this.bend = new T.ShaderMaterial({ vertexShader, uniforms: { t: { value: null }, small: { value: this.small.texture }, wet: { value: this.wet.texture }, k: { value: new T.Vector2() } }, // alpha under 0 in the picture is glass with nothing in front of it, see Glass
      fragmentShader: `uniform sampler2D t, small, wet; uniform vec2 k; varying vec2 v; void main() { vec4 c = texture2D(t, v); if (c.a < 0.) { vec4 o = texture2D(wet, v); vec2 u = v + o.xy * k; vec3 far = textureLod(small, clamp(u, .002, .998), o.z).rgb, near = texture2D(t, u).a < 0. ? texture2D(t, u).rgb : c.rgb; c.rgb = mix(near, far, smoothstep(.0, 1.4, o.z)) * o.w; } gl_FragColor = vec4(c.rgb, 1.); }`, ...off });
    this.quad = new FullScreenQuad(); this.tan = tan;
  }
  setSize(w, h) { this.wet.setSize(w, h); this.less.uniforms.e.value.set(.9 / 512, .9 / 320).multiplyScalar(.5); }
  render(r, to, from) {
    this.quad.material = this.less; this.less.uniforms.t.value = from.texture; r.setRenderTarget(this.small); this.quad.render(r); const y = .5 / this.tan(); this.bend.uniforms.k.value.set(y * from.height / from.width, y);
    this.quad.material = this.bend; this.bend.uniforms.t.value = from.texture; r.setRenderTarget(this.renderToScreen ? null : to); this.quad.render(r);
  }
}

let one; /** There is one van and it has one windscreen, whichever part she drives through. */
export const windscreen = (renderer, cab, camera) => one ??= new Glass(renderer, cab, camera);
class Glass {
  constructor(renderer, cab, camera) {
    this.renderer = renderer; this.cab = cab; this.camera = camera; this.rain = 1; this.was = 0; this.shed = 0; /* the van shakes, and it all runs off: how far down from the top, 0 to 1 */ this.hat = { x: 0, y: 0, r: .17, k: 0 }; this.stars = [0, 1, 2].map(() => new T.Vector3()); /* a stroke across her side window: z and y of both ends as seen from her eye, and how wide */ this.stroke = { value: new T.Vector4() }; this.wide = { value: 0 }; this.w = new Float32Array(W * H).fill(.8); this.r = this.w.map(() => .6 + .8 * Math.random());
    const px = this.px = new Uint8Array(W * H), map = this.map = new T.DataTexture(px, W, H, T.RedFormat); map.minFilter = map.magFilter = T.LinearFilter; map.unpackAlignment = 1; this.time = { value: 0 };
    // every square of the glass knows how far each blade is from it, and at which angle that blade crosses it
    this.at = PIVOT.map(p => { const a = new Float32Array(W * H).fill(-1); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + (i + .5) / W * WIDE - p, y = (j + .5) / H * HIGH * SLOPE, r = Math.hypot(x, y), t = Math.atan2(y, x); if (r < BLADE && r > .05 && t > 0 && t < SWEEP) a[j * W + i] = t; } return a; });
    const body = side => new T.ShaderMaterial({ uniforms: { uWater: { value: map }, uTime: this.time, uSide: { value: side }, uWipe: this.stroke, uWide: this.wide, uStar: { value: this.stars } }, side: T.DoubleSide, vertexShader: 'varying vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${NOISE}\n${DROPS}\nvoid main() { gl_FragColor = wet(uSide > .5 ? vec2(vO.z + vO.x * 3.1, vO.y - ${Y0}) : vec2(vO.x, (vO.y - ${Y0}) * ${SLOPE})); }` });
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.film = [[cab.parts.glass, 0], [cab.parts.pane, 1]].map(([m, s]) => { const o = new T.Mesh(m.geometry, body(s)); o.frustumCulled = false; o.matrixAutoUpdate = false; this.scene.add(o); return o; });
    // The same two panes in the world: they only write -1 into the alpha of the picture, where nothing hides them. Haze and glow add to it, so nothing else gets under 0
    const mask = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0., 0., 0., -1.); }' });
    this.mask = this.film.map(f => { const o = new T.Mesh(f.geometry, mask); o.frustumCulled = false; o.renderOrder = 9; o.visible = false; cab.g.add(o); return o; });
    const n = 110, g = new T.BufferGeometry(), at = [-.5, -.42, .46, -.5, .3, .24, -.16, .56], pts = [], rgba = [], ix = []; for (const [k, a] of [[1, .95], [.86, .5], [.84, .16]]) for (let i = 0; i < 8; i += 2) { pts.push(at[i] * k, at[i + 1] * k, 0); rgba.push(1, 1, 1, a); } for (const o of [0, 4]) for (let i = 0; i < 4; i++) { const a = o + i, b = o + (i + 1) % 4; ix.push(a, b, b + 4, a, b + 4, a + 4); } ix.push(8, 9, 10, 8, 10, 11);
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4)); g.setIndex(ix); g.computeVertexNormals(); this.flying = null; this.bits = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xa9bcc0, roughness: .16, metalness: .55, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.8 }), n); this.bits.frustumCulled = false; this.bits.renderOrder = 10; this.bits.visible = false; cab.g.add(this.bits); // the same splinters as in the window of the mill
    this.pass = new Rain(() => Math.tan(camera.fov * Math.PI / 360)); this.pass.enabled = false; eyes.composer.insertPass(this.pass, 1);
  }
  /** Rain on it from now on, or a dry clean glass. full: how much water lies on it already, 0 to 1 */
  on(yes, full) { this.pass.enabled = yes; for (const m of this.mask) m.visible = yes; this.cab.parts.glass.visible = true; /* whole again */ this.bits.visible = false; this.flying = null; if (!yes) return; this.was = this.cab.wipers * SWEEP; this.hat.k = this.shed = this.wide.value = 0; for (const s of this.stars) s.z = 0; if (full !== undefined) this.w.fill(full); }
  /** How much water lies where she looks: x and y on the glass, 0 clear, 1 nothing to be seen. */
  water(x, y) { const i = Math.round((x - X0) / WIDE * W), j = Math.round((y - Y0) / HIGH * H); return this.w[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))]; }
  /** A claw touches the glass: the n-th star. */
  star(n, x, y) { this.stars[n].set(x, (y - Y0) * SLOPE, .001); }
  update(dt) {
    this.time.value += dt; const { w, r, px, hat } = this, now = this.cab.wipers * SWEEP, a = Math.min(now, this.was) - .02, b = Math.max(now, this.was) + .02, moves = Math.abs(now - this.was) > 1e-4, [A, B] = this.at, fill = this.rain * .62 * dt; this.was = now; for (const s of this.stars) if (s.z > 0) s.z = Math.min(1, s.z + dt * 9);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      let v = w[k] + fill * r[k]; if (hat.k > 0) { const dx = X0 + (i + .5) / W * WIDE - hat.x, dy = Y0 + (j + .5) / H * HIGH - hat.y, d = Math.hypot(dx, dy * 1.15) / hat.r; if (d < 1.15) v = w[k] + (d > 1 ? fill * .4 : -hat.k * dt * (.30 - .12 * d) * r[k]); }
      if (moves && (A[k] > a && A[k] < b || B[k] > a && B[k] < b)) v = .02 * r[k]; if (this.shed && 1 - (j + .5) / H < this.shed * (.7 + .45 * r[k])) v = Math.min(v, w[k] - dt * 2.6 * r[k]); w[k] = v = v < 0 ? 0 : v > 1 ? 1 : v; px[k] = v * 255;
    } this.map.needsUpdate = true; if (this.flying) this.flies(dt);
  }
  /** It bursts, into the van and into her face. */
  smash() {
    this.on(false); this.cab.parts.glass.visible = false; this.bits.visible = true; const at = this.cab.parts.glass.geometry.attributes.position, m = (a, b) => a + (b - a) * Math.random();
    this.flying = Array.from({ length: this.bits.count }, (_, i) => { const p = new T.Vector3().fromBufferAttribute(at, Math.random() * at.count | 0), big = i % 4 ? m(.012, .045) : m(.05, .13); p.x = p.x * .55 + m(-.12, .12); return { p, v: new T.Vector3(m(-1.3, 1.3), m(-.6, 1.8), m(.8, 5.2)), q: new T.Quaternion().setFromEuler(new T.Euler(m(0, 6), m(0, 6), m(0, 6))), axis: new T.Vector3(m(-1, 1), m(-1, 1), m(-1, 1)).normalize(), spin: m(4, 19), size: new T.Vector3(big * m(.6, 1.3), big * m(.8, 1.9), 1) }; }); this.flies(.001);
  }
  flies(dt) { this.flying.forEach((b, i) => { b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); b.q.premultiply(q.setFromAxisAngle(b.axis, b.spin * dt)); this.bits.setMatrixAt(i, m4.compose(b.p, b.q, b.size)); }); this.bits.instanceMatrix.needsUpdate = true; if (this.flying.every(b => b.p.y < -2)) { this.flying = null; this.bits.visible = false; } }
  /** Once a frame, after the van has its place. */
  draw() { if (!this.pass.enabled) return; const r = this.renderer, was = r.getRenderTarget(); for (const o of this.film) o.matrixWorld.copy(this.cab.g.matrixWorld); r.setRenderTarget(this.pass.wet); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.camera); r.setRenderTarget(was); }
}
