// The maize field at night: thirty thousand plants that one wind goes through, a moon behind quick clouds, the gate, the van, and a scarecrow on a tall post.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GAP, HAND, HEAD, POST, RING, SPOT, TRACK, TURNED, VAN, Wind, inCorn, plants, tall } from './corn-map.js';
import { Gate } from './gate.js';
import { PI, V, air, baked, card, clamp, lerp, noise, seeds, spark } from './kit.js';
import { dice, phone } from './load.js';
import { World } from './world.js';

export const MOON = V(-.352, .285, -.891).normalize(); const COLD = new T.Color(.62, .74, 1), GLIM = V(36, 3.2, -178), STIRS = 8; // the moon stands behind the scarecrow when she comes through the fence. GLIM: the lamp over the door of the mill
const plain = (a, n = a.itemSize) => { const f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) f[i * n + k] = a.getComponent(i, k); return new T.BufferAttribute(f, n); };

// ---------- how a plant moves ----------------------------------------------------------------------------------------------------------
const SWAY = /* glsl */`
uniform float uTime, uGo; uniform sampler2D uNoise; uniform vec4 uWind, uFrom, uStir[${STIRS}], uPart; uniform vec2 uYou; uniform float uOpen, uLane;
float gust(vec2 p) { float k = clamp((uWind.z - dot(p - uFrom.xy, uFrom.zw) / uWind.w + .5) / .9, 0., 1.); return mix(uWind.x, uWind.y, k * k * (3. - 2. * k)); }
/* root: where it stands. h: how high up, 0..1. Gives how far that is pushed, and in z how hard the wind is on it */
vec3 pushed(vec2 root, float h) {
  float g = gust(root), n = textureLod(uNoise, root * .017 - uFrom.zw * uGo * .062, 0.).r, m = textureLod(uNoise, root * .071 - uFrom.zw * uGo * .115, 0.).g, w = g * (.16 + 1.15 * n * n + .30 * m), run = dot(root, uFrom.zw) * .5 - uGo * 3.1 + n * 6.;
  vec2 o = uFrom.zw * w * (.62 + .30 * sin(run)) + vec2(-uFrom.w, uFrom.z) * w * .15 * sin(run * 1.6 + root.x * 3.), d = root - uYou; float l = length(d);
  o += d / max(l, .02) * smoothstep(1., .12, l) * .55;
  for (int i = 0; i < ${STIRS}; i++) { vec4 s = uStir[i]; if (s.w < .01) continue; d = root - s.xy; l = length(d); float k = smoothstep(s.z, .1, l) * s.w; w += k * 1.7; o += (d / max(l, .1) * .50 + .30 * vec2(sin(uTime * 21. + root.x * 5.), cos(uTime * 17. + root.y * 7.))) * k; }
  if (uOpen > .01) { d = root - uPart.xy; float on = dot(d, uPart.zw), by = dot(d, vec2(-uPart.w, uPart.z)); o += vec2(-uPart.w, uPart.z) * (by < 0. ? -1. : 1.) * uOpen * smoothstep(-.5, -.1, on) * smoothstep(1.6, 1.1, on) * max(0., .62 - abs(by)); } /* two hands draw them aside like a curtain */
  return vec3(o * h * h, w); }
/* every leaf for itself. loose: how far out on the leaf */
vec3 flutters(vec3 p, vec2 root, float loose, float w) { float t = uTime, a = p.y * 9. + root.x * 7.; float k = loose * min(w, 1.3) * .075; for (int i = 0; i < ${STIRS}; i++) k += loose * smoothstep(uStir[i].z, .1, length(root - uStir[i].xy)) * uStir[i].w * .05; return vec3(sin(t * 13. + a), .8 * sin(t * 17. + a * 1.3 + root.y * 5.), sin(t * 11. + a * .8 + 2.)) * k; }`;
const PLACE = /* glsl */`
#ifdef USE_INSTANCING
  vec2 root = instanceMatrix[3].xz; vec3 push = pushed(root, transformed.y / ${HEAD.toFixed(1)}); transformed += transpose(mat3(instanceMatrix)) * vec3(push.x, 0., push.y) + flutters(transformed, root, loose, push.z); transformed.y -= dot(push.xy, push.xy) * .42;
#else
  vec2 root = vec2(0.); vec3 push = vec3(0.);
#endif`;

export class Corn {
  static needs = { models: ['k-maize', 'c-driver', 'w-van', 'w-straw', 'w-grass', ...Gate.needs.models], tex: ['k-maize', 'k-maize_n', 'c-driver', 'c-driver_n', 'c-driver_r', 'c-wood', 'c-wood_n', 'c-wood_r', 's-dirt', 's-dirt_n', ...Gate.needs.tex] };
  constructor(renderer, assets) {
    const { models, tex } = assets; Object.assign(this, { renderer, models, tex, time: 0, storm: 0, dawn: 0, gloom: .5, flashK: 0, moon: .7, moonK: .7, lamps: 1, hazard: 0, blink: 0, stirs: [], stirAt: 0, wind: new Wind() }); air.uNoise.value ??= noise();
    const s = this.scene = new T.Scene(); this.fog = s.fog = new T.FogExp2(0x0a1019, .0135); s.background = new T.Color(0x04070c); World.prototype.lights.call(this);
    // The mill's own lamps, in other places: the lightning is the moon here, the first two of the pool blink on the van, the third is the lamp of the mill
    const m = this.boltLight; m.color.copy(COLD); m.position.copy(MOON).multiplyScalar(40); m.shadow.mapSize.set(16, 16); this.sky.color.set(0x7f9ccc); this.sky.groundColor.set(0x0b0d10); this.pool.forEach((p, i) => { p.color.set(i < 2 ? 0xff8a1e : 0xffb060); p.distance = 9; });
    this.u = { ...air, uGo: { value: 0 }, uWind: { value: new T.Vector4(1, 1, 99, 19) }, uFrom: { value: new T.Vector4(0, 0, .36, .93) }, uYou: { value: new T.Vector2(0, 99) }, uStir: { value: Array.from({ length: STIRS }, () => new T.Vector4()) }, uPart: { value: new T.Vector4(0, 0, 0, 1) }, uOpen: { value: 0 }, uClear: { value: .2 }, uLane: { value: 0 }, uMoon: { value: MOON }, uMoonK: { value: .7 }, uBolt: { value: new T.Vector2(.8, -.6) }, uSeen: { value: V() }, uDrift: { value: V() }, uLamps: { value: 1 } };
    this.dome(); this.ground(); this.crops(); this.litter(); this.scarecrow(); this.car(); this.far(); this.chaff(); this.puffs(); this.string(); this.gate = new Gate(assets); this.gate.g.position.set(0, 0, 37); s.add(this.gate.g, this.gate.fence);
    this.pm = new T.PMREMGenerator(renderer); this.own = new Set(s.children);
  }
  beam() { return World.prototype.beam.call(this); }
  flash(k = 1) { this.flashK = Math.max(this.flashK, k); }
  /** What the sky alone would give back to something that shines. */
  reflections() { const s = new T.Scene(), d = this.sky_.clone(); s.add(d); this.scene.environment = this.pm.fromScene(s, 0, .1, 400, { size: 128 }).texture; this.scene.environmentIntensity = .7; this.pm.dispose(); }

  // ---------- the plants ----------------------------------------------------------------------------------------------------------------
  /** One material for leaves near and far. flat: the far ones, a picture on two crossed cards */
  leaves(o, flat = false) {
    const m = new T.MeshStandardMaterial({ roughness: .82, side: T.DoubleSide, ...o }), u = this.u;
    m.customProgramCacheKey = () => 'maize' + (flat ? ' flat' : ''); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SWAY}\n${flat ? 'const float loose = .5;' : 'attribute float loose;'} varying vec4 vLeaf; varying float vBeam;`)
        .replace('#include <shadowmap_vertex>', 'if (dot(transformedNormal, mvPosition.xyz) > 0.) transformedNormal = -transformedNormal; /* or a leaf that shows her its back stands in its own shadow */\n#include <shadowmap_vertex>').replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}\n { float h = position.y / ${HEAD.toFixed(1)}, id = fract(sin(dot(root, vec2(12.9898, 78.233))) * 43758.5453); vLeaf = vec4(mix(.035, 1., smoothstep(.22, 1.02, h + smoothstep(2.6, 0., 36.3 - root.y) * .4)), push.z, id, h); vBeam = mix(exp(-max(0., 36. - root.y) / 6.5), exp(-max(0., abs(root.x) - 2.8) / 1.3), uLane) /* the first rows take most of the light: from the front, or from the track while she drives between them */ * mix(1., .35, smoothstep(.9, .3, h)); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLeaf; varying float vBeam; uniform vec3 uMoon; uniform float uMoonK, uFlash, uClear;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n if (length(vViewPosition) < uClear * (.85 + .25 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))))) discard; /* nothing hangs in her eyes */\n diffuseColor.rgb *= mix(vec3(.72, .74, .78), vec3(1.16, 1.06, .90), vLeaf.z);')
        .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= vLeaf.x * vLeaf.x * .65;').replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight );\n#if UNROLLED_LOOP_INDEX == 1\n directLight.color *= vBeam;\n#else\n directLight.color *= dot(vViewPosition, vViewPosition) / (dot(vViewPosition, vViewPosition) + 4.5); /* her own torch does not burn the leaves before her face */\n#endif'))
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= vLeaf.x; reflectedLight.indirectSpecular *= vLeaf.x * .5; reflectedLight.directSpecular *= .5;
          { /* thin dry leaves with the moon behind them, and where the wind lays them over they show their pale side */ float back = pow(max(0., dot(-geometryViewDir, normalize(mat3(viewMatrix) * uMoon))), 3.), up = vLeaf.x * vLeaf.x; reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.62, .74, 1.) * uMoonK * up * (.80 * back + .16 * smoothstep(.25, 1.2, vLeaf.y) + 2.6 * smoothstep(1.3, 2.5, vLeaf.y)); }`);
    };
    const depth = new T.MeshDepthMaterial(); depth.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SWAY}\nattribute float loose;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`); }; depth.customProgramCacheKey = () => 'maize depth'; m.depth = depth; return m;
  }
  crops() {
    const { tex } = this, shape = n => { const o = this.models['k-maize'].scene.getObjectByName(n), g = new T.BufferGeometry(), a = o.geometry.attributes; o.updateMatrixWorld(true); g.setAttribute('position', plain(a.position, 3).applyMatrix4(o.matrixWorld)); g.setAttribute('normal', plain(a.normal, 3)); g.setAttribute('uv', plain(a.uv, 2)); g.setAttribute('loose', plain(a.color, 1)); g.setIndex(o.geometry.index); return g; };
    tex['k-maize'].anisotropy = tex['k-maize_n'].anisotropy = 4; const leaf = this.leaf = this.leaves({ map: tex['k-maize'], normalMap: tex['k-maize_n'], normalScale: new T.Vector2(1.2, 1.2) }); this.shape = shape;
    const near = phone ? 0 : 3.4, three = l => ['a', 'b', 'c'].map(k => { // two plants in one: this one is seen, and the next simpler one throws its shadow
      if (l > 1) return [shape(k + l), leaf]; const one = shape(k + l), two = shape(k + (l + 1)), g = mergeGeometries([one, two]); g.seen = [0, one.index.count]; g.shade = [one.index.count, two.index.count]; g.setDrawRange(...g.seen); return [g, leaf]; });
    this.levels = [{ to: near, parts: three(0), most: 46, shadow: true }, { to: phone ? 5 : 9.5, parts: three(1), most: 330, shadow: !phone }, { to: phone ? 14 : 27, parts: three(2), most: 2300 }, { to: 150, parts: [this.picture(shape('a1'))], most: 34000 }];
    for (const l of this.levels) l.meshes = l.parts.map(([g, m]) => { const e = new T.InstancedMesh(g, m, l.most); e.frustumCulled = false; e.castShadow = !!l.shadow; e.receiveShadow = true; e.customDepthMaterial = m.depth; e.count = 0; e.instanceMatrix.setUsage(T.DynamicDrawUsage); if (g.shade) { e.onBeforeShadow = () => g.setDrawRange(...g.shade); e.onAfterShadow = () => g.setDrawRange(...g.seen); } this.scene.add(e); return e; });
    const cell = this.cell = 4, all = this.cells = new Map(), o = new T.Object3D(); for (const p of plants(dice(5))) {
      const k = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`; let c = all.get(k); if (!c) all.set(k, c = { x: (Math.floor(p.x / cell) + .5) * cell, z: (Math.floor(p.z / cell) + .5) * cell, kinds: [[], [], []] });
      o.position.set(p.x, 0, p.z); o.rotation.set(p.lean, p.turn, p.lean * .7); o.scale.setScalar(p.tall); o.updateMatrix(); c.kinds[p.kind].push(...o.matrix.elements);
    } for (const c of all.values()) { c.kinds = c.kinds.map(k => new Float32Array(k)); c.all = new Float32Array(c.kinds.reduce((n, k) => n + k.length, 0)); let at = 0; for (const k of c.kinds) { c.all.set(k, at); at += k.length; } }
  }
  /** A real plant on two crossed cards, for the thousands nobody can tell apart. */
  picture(g) {
    const r = this.renderer, rt = new T.WebGLRenderTarget(192, 384, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, type: T.HalfFloatType }), s = new T.Scene(), cam = new T.OrthographicCamera(-.55, .55, 2.2, 0, -3, 3), was = r.getClearAlpha(), old = r.getClearColor(new T.Color()); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: this.tex['k-maize'], side: T.DoubleSide })));
    r.setClearColor(0x6a5b38, 0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.setRenderTarget(null); r.setClearColor(old, was); const one = new T.PlaneGeometry(1.1, 2.2, 1, 4).translate(0, 1.1, 0), two = mergeGeometries([one, one.clone().rotateY(PI / 2)]), n = two.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * .6, .75, n.getZ(i) * .6);
    return [two, this.leaves({ map: rt.texture, alphaTest: .3 }, true)];
  }
  /** The plants she can see, each as good as she needs it. dir: where she looks. wide: the cosine of half of all she sees */
  sows(eye, dir, wide) {
    const L = this.levels, put = (l, k, data, i) => { const m = L[l].meshes[k]; if (m.count >= L[l].most) return; const a = m.instanceMatrix.array, o = m.count++ * 16; for (let j = 0; j < 16; j++) a[o + j] = data[i + j]; }; for (const l of L) for (const m of l.meshes) m.count = 0;
    for (const c of this.cells.values()) {
      const dx = c.x - eye.x, dz = c.z - eye.z, d = Math.hypot(dx, dz); if (d > 3.5 && dx * dir.x + dz * dir.z < d * wide - 3.2 || d > L[3].to) continue;
      if (d < L[1].to + 3) { c.kinds.forEach((data, k) => { for (let i = 0; i < data.length; i += 16) { const x = data[i + 12] - eye.x, z = data[i + 14] - eye.z, e = Math.hypot(x, z); if (x * dir.x + z * dir.z > e * wide - 1) put(e < L[0].to ? 0 : e < L[1].to ? 1 : 2, k, data, i); } }); continue; }
      const far = d > L[2].to, list = far ? [c.all] : c.kinds; list.forEach((data, k) => { const l = L[far ? 3 : 2], m = l.meshes[k], n = Math.min(data.length / 16, l.most - m.count); if (n > 0) { m.instanceMatrix.array.set(n * 16 === data.length ? data : data.subarray(0, n * 16), m.count * 16); m.count += n; } });
    }
    for (const l of L) for (const m of l.meshes) { m.visible = m.count > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; }
  }

  // ---------- the land ------------------------------------------------------------------------------------------------------------------
  dome() {
    const e = this.sky_ = new T.Mesh(new T.SphereGeometry(250, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main() { d = position; vec4 q = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }', fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform vec3 uMoon; uniform vec2 uBolt; uniform float uGo, uTime, uMoonK, uFlash; varying vec3 d; const vec3 M = vec3(.66, .78, 1.);
      void main() { vec3 v = normalize(d); float h = v.y, m = dot(v, uMoon), a = atan(v.x, -v.z); vec2 q = v.xz / (max(h, 0.) + .16), go = vec2(.36, .93) * (uTime * .4 + uGo);
        float n = texture2D(uNoise, q * .041 - go * .0042).r * .58 + texture2D(uNoise, q * .12 - go * .0088 + .3).g * .28 + texture2D(uNoise, q * .36 - go * .015).b * .14, c = smoothstep(.34, .70, n), near = exp((m - 1.) * 26.), wide = exp((m - 1.) * 5.);
        vec3 o = mix(vec3(.0040, .0056, .0098), vec3(.0135, .0185, .0270), exp(-max(h, 0.) * 5.)); o += M * uMoonK * (wide * .020 + near * .055 + exp((m - 1.) * 700.) * .22) * (1. - .55 * c);
        vec3 cloud = mix(vec3(.0050, .0064, .0092), vec3(.0170, .0215, .0300), 1. - c * .7) + M * uMoonK * (wide * .030 + near * .16) * pow(1. - c, 1.6); o = mix(o, cloud, smoothstep(.0, .55, c) * .92);
        vec3 e = mat3(viewMatrix) * v, at = mat3(viewMatrix) * uMoon; float disc = e.z < -.02 && at.z < -.02 ? length(e.xy / e.z - at.xy / at.z) : 9.; /* round wherever it stands in the picture */ vec2 face = e.xy / e.z - at.xy / at.z; o += M * smoothstep(.0282, .0258, disc) * (.42 + .62 * smoothstep(.36, .60, texture2D(uNoise, face * 3.1 + .21).r * .7 + texture2D(uNoise, face * 11. + .4).g * .3)) * (1. - .45 * disc * disc / .0008) * 1.3 * uMoonK * uMoonK * (1. - .75 * c); o += vec3(.55, .66, 1.) * uFlash * (.05 + .30 * exp(-max(h, 0.) * 7.) * (.4 + n) * smoothstep(-.6, .8, dot(normalize(v.xz), uBolt)));
        float land = texture2D(uNoise, vec2(a * .8, .7)).g * .022 + texture2D(uNoise, vec2(a * 6., .4)).b * .008; o = mix(vec3(.0021, .0028, .0040) + vec3(.0062, .0086, .0125) * uMoonK * .5, o, smoothstep(-.001, .0025, h - land)); gl_FragColor = vec4(o, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); e.renderOrder = -9; e.frustumCulled = false; this.scene.add(e);
  }
  ground() {
    const { tex } = this, g = new T.PlaneGeometry(220, 220, 220, 220).rotateX(-PI / 2).translate(-6, 0, -20), p = g.attributes.position, c = new Float32Array(p.count * 3), wave = (x, z) => .5 + .25 * Math.sin(x * .9 + 1.7 * Math.sin(z * .43)) + .25 * Math.sin(z * 1.3 + x * .37);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), corn = inCorn(x, z), k = (corn ? .34 : .62) + .16 * wave(x, z), rut = Math.exp(-((Math.abs(Math.abs(x) - .75) / .3) ** 2)) * (Math.abs(x) < TRACK ? 1 : 0); p.setY(i, corn ? .03 * Math.sin(x / .82 * 6.283) : -.05 * rut + .02 * wave(x * 2, z * 2)); c.set([k * (1 - .35 * rut), k * .93 * (1 - .35 * rut), k * .82 * (1 - .3 * rut)], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
    const own = (t, n) => { const o = t.clone(); o.wrapS = o.wrapT = T.RepeatWrapping; o.repeat.set(n, n); o.anisotropy = 8; o.needsUpdate = true; return o; }, e = new T.Mesh(g, new T.MeshStandardMaterial({ map: own(tex['s-dirt'], 100), normalMap: own(tex['s-dirt_n'], 100), normalScale: new T.Vector2(1.6, 1.6), vertexColors: true, roughness: 1 })); e.receiveShadow = true; this.scene.add(e);
  }
  /** What lies about: trodden stalks in the ring and in the gap, stumps, straw, dead grass along the fence. */
  litter() {
    const roll = dice(19), o = new T.Object3D(), many = (g, m, list, cast = false) => { const e = new T.InstancedMesh(g, m, list.length); list.forEach(([x, z, turn, k = 1, y = .02, tip = 0], i) => { o.position.set(x, y, z); o.rotation.set(tip, turn, 0); o.scale.setScalar(k); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.receiveShadow = true; e.castShadow = cast; e.customDepthMaterial = m.depth; e.frustumCulled = false; this.scene.add(e); return e; };
    const ring = Array.from({ length: 170 }, () => { const a = roll() * 6.283, r = .7 + (RING - .5) * Math.sqrt(roll()); return [POST[0] + Math.sin(a) * r, POST[1] + Math.cos(a) * r, a + .5 + (roll() - .5) * .7, .8 + roll() * .5, .02 + roll() * .06]; }), gap = Array.from({ length: 34 }, () => [GAP[0] + (roll() - .5) * 2.6, GAP[1] + .6 - roll() * 2.6, 1.57 + (roll() - .5) * 1.4, .7 + roll() * .4, .02 + roll() * .04]);
    const still = this.leaf.clone(); still.onBeforeCompile = () => { }; still.customProgramCacheKey = () => ''; for (const i of [0, 1]) many(this.shape('lie' + i), still, [...ring, ...gap].filter((_, k) => k % 2 === i)); many(this.shape('stub'), still, Array.from({ length: 90 }, () => { const a = roll() * 6.283, r = RING * Math.sqrt(roll()); return [POST[0] + Math.sin(a) * r, POST[1] + Math.cos(a) * r, roll() * 6, .8 + roll() * .7, 0]; }));
    const dry = n => { const b = baked(this.models[n])[0], m = b.material.clone(); m.color.multiplyScalar(.7); return [b.geometry, m]; }, edge = Array.from({ length: 420 }, () => { const side = roll() < .5 ? -1 : 1, z = 47 - roll() * 60; return z > 37 ? [side * (1.7 + roll() * 7), z, roll() * 6, .7 + roll() * 1.3] : [side * (1.5 + roll() * 1.3), z, roll() * 6, .7 + roll() * 1.2]; }).filter(([x, z]) => Math.abs(x - VAN[0]) > 1.3 || z < 41); many(...dry('w-grass'), edge); many(...dry('w-straw'), Array.from({ length: 260 }, (_, i) => i % 3 ? [POST[0] + (roll() - .5) * 6, POST[1] + (roll() - .5) * 6, roll() * 6, 1 + roll()] : [(roll() - .5) * 14, 36 + roll() * 9, roll() * 6, .8 + roll()]));
  }

  // ---------- things --------------------------------------------------------------------------------------------------------------------
  scarecrow() { // the good body of a driver from the yard, on a post twice as high
    const { tex } = this, g = this.crow = new T.Group(), o = this.models['c-driver'].scene.getObjectByName('near0'), b = new T.BufferGeometry(), a = o.geometry.attributes, u = this.u; o.updateMatrix(); b.setIndex(o.geometry.index); b.setAttribute('position', plain(a.position, 3).applyMatrix4(o.matrix)); b.setAttribute('normal', plain(a.normal, 3)); b.setAttribute('uv', plain(a.uv, 2)); b.setAttribute('aw', plain(a.color, 4));
    const wood = new T.MeshStandardMaterial({ map: tex['c-wood'], normalMap: tex['c-wood_n'], roughnessMap: tex['c-wood_r'], color: 0x8d877c }), cloth = new T.MeshStandardMaterial({ map: tex['c-driver'], normalMap: tex['c-driver_n'], roughnessMap: tex['c-driver_r'], alphaTest: .5, side: T.DoubleSide }), blows = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aw; uniform float uTime; uniform vec4 uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float w = mix(uWind.x, uWind.y, smoothstep(-.4, .5, uWind.z)), h = aw.x * aw.x; transformed += w * h * vec3(.10 * sin(uTime * 6.1 + position.y * 5.), 0., .20 + .13 * sin(uTime * 4.7 + position.y * 4. + position.x * 7.)); }`); };
    cloth.onBeforeCompile = blows; cloth.customProgramCacheKey = () => 'blown'; const body = this.straw = new T.Mesh(b, cloth); body.castShadow = body.receiveShadow = true; body.customDepthMaterial = new T.MeshDepthMaterial({ alphaTest: .5, map: tex['c-driver'] }); body.position.y = 4.18; /* its hook: the bar is 1.12 below that */
    const stick = (w, h, d, x, y, z) => { const e = new T.BoxGeometry(w, h, d), uv = e.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * h * .7); return e.translate(x, y, z); }, post = new T.Mesh(mergeGeometries([stick(.12, 3.9, .12, 0, 1.45, -.13), stick(1.9, .08, .08, 0, 3.05, -.05)]), wood); post.castShadow = post.receiveShadow = true; g.add(post, body); g.position.set(POST[0], 0, POST[1]); g.rotation.y = TURNED; this.scene.add(g); const rail = this.second = new T.Mesh(mergeGeometries([stick(.11, 2.7, .11, 0, 1.05, -.21), stick(2.5, .075, .075, 0, 1.99, -.13)]), wood); rail.castShadow = rail.receiveShadow = true; rail.visible = false; this.scene.add(rail); const long = HAND[1] - SPOT.key[1] - .1, c = this.cord = new T.Group(), jute = new T.Mesh(new T.CylinderGeometry(.0022, .0022, long, 5).translate(0, -long / 2, 0), new T.MeshStandardMaterial({ color: 0xb89a68, roughness: 1 })); c.long = long; c.add(jute); c.position.set(...HAND); this.scene.add(c);
  }
  /** The key hangs from the hand of straw, or somebody has taken it. */
  steady = 0; // 1: her hand is on it, and it swings no more
  nudge = 0; // 1: somebody has just touched the string
  /** A lower post further on, for whoever hangs there. Without numbers there never was one. */
  stake(x, z, yaw = 0) { const o = this.second; if (o.visible = x !== undefined) { o.position.set(x, 0, z); o.rotation.y = yaw; } }
  hangs(on) { const { key } = this.gate; this.steady = 0; if (on) { this.gate.sits(false); this.cord.add(key); key.position.set(0, -this.cord.long, 0); key.rotation.set(0, 0, 0); } else key.removeFromParent(); }
  car() { // her van from outside: a dark box behind two lamps, and the orange ones that go on and off
    const g = this.van_ = new T.Group(), body = this.models['w-van'].scene.clone(), disc = (r, c, x, y, z) => { const e = new T.Mesh(new T.CircleGeometry(r, 20), new T.MeshBasicMaterial({ color: c, fog: false })); e.position.set(x, y, z); g.add(e); return e; }; body.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); o.material.color.setRGB(.42, .40, .38); o.material.roughness = .5; }); g.add(body);
    this.eyes = [-.72, .72].map(x => disc(.11, new T.Color(24, 20, 14), x, .93, 2.30)); this.winks = [-.72, .72].map(x => disc(.05, new T.Color(0, 0, 0), x, .66, 2.28)); g.rotation.y = PI; this.scene.add(g); this.head.angle = .55; this.head.color.set(0xfff0d8); this.vanAt(...VAN);
  }
  /** The van with its nose to the north, and its light. out: she sees it from outside */
  vanAt(x, z, out = true) { this.van_.visible = out; this.van_.position.set(x, 0, z); this.head.position.set(x, .84, z - 2.7); this.head.target.position.set(x - (out ? 1.2 : 0), .55, z - 24.4); this.head.target.updateMatrixWorld(); air.uVanAt.value.copy(this.head.position); this.u.uLane.value = out ? 0 : 1; this.pool.forEach((p, i) => { if (i < 2) p.position.set(x + (i ? 1.1 : -1.1), .75, z - 3); }); }
  far() { // the mill, black before a black sky, and the lamp over its door
    const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), roof = i => { const s = new T.CylinderGeometry(0, 6.2, 4.2, 4, 1).rotateY(PI / 4).scale(1, 1, 1.4); return s.translate(-18 + i * 8.6, 10.2, 0); }, e = new T.Mesh(mergeGeometries([box(48, 8.4, 22, 0, 0, 0), box(3, 27, 3, 17, 0, 6), box(6, 14, 6, -26, 0, 2), ...[0, 1, 2, 3, 4].map(roof)].map(q => q.toNonIndexed())), new T.MeshBasicMaterial({ color: 0x030508 })); e.position.set(GLIM.x - 4, 0, GLIM.z - 12); this.scene.add(e);
    const l = this.glim = new T.Mesh(card(1), spark('uniform vec3 uAt; varying vec2 v; void main() { v = uv * 2. - 1.; vec4 p = viewMatrix * vec4(uAt, 1.); p.xy += v * 5.5; gl_Position = projectionMatrix * p; }', 'varying vec2 v; void main() { float r = length(v); gl_FragColor = vec4(vec3(1., .68, .34) * (exp(-r * r * 900.) * 3. + exp(-r * r * 60.) * .30 + exp(-r * 6.) * .10) * smoothstep(1., .5, r), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { uAt: { value: GLIM } })); l.frustumCulled = false; this.scene.add(l);
  }
  /** Torn bits of leaf that fly while it blows and sink when it stops. */
  chaff() {
    const n = phone ? 160 : 420, g = card(n); g.setAttribute('seed', seeds(dice(77), n, 4)); const m = new T.Mesh(g, spark(/* glsl */`attribute vec4 seed; uniform vec3 uDrift, uSeen, uTorch, uTorchDir, uMoon, uVanAt; uniform float uTime, uTorchOn, uMoonK, uFlash, uVan; uniform vec4 uWind; varying vec2 v; varying vec3 vC;
      void main() { v = uv * 2. - 1.; vec3 box = vec3(17., 5., 17.), w = mod(seed.xyz * box + uDrift * (.7 + .6 * seed.w) + vec3(sin(uTime * 1.3 + seed.w * 40.), sin(uTime * 1.9 + seed.x * 30.) * .5, cos(uTime * 1.1 + seed.z * 50.)) * .4 * uWind.y - uSeen, box) - box * .5 + uSeen; w.y = mod(seed.y * 4. + uDrift.y * (.6 + .8 * seed.w), 4.) + .05;
        vec3 e = w - uTorch; float l = length(e), a = .35 + abs(sin(uTime * (3. + 5. * seed.w) * (.25 + uWind.y) + seed.x * 9.)); vC = vec3(1., .74, .44) * uTorchOn * smoothstep(.84, .97, dot(e / max(l, .01), uTorchDir)) * .62 / (1. + l * l * .06) + vec3(.62, .74, 1.) * (uMoonK * .022 * smoothstep(.6, 2.2, w.y) + uFlash * .2); e = w - uVanAt; l = length(e); vC += vec3(1., .82, .55) * uVan * smoothstep(.80, .97, -e.z / max(l, .01)) * .5 / (1. + l * .16); l = length(w - uSeen); vC *= smoothstep(.9, 2.4, l) * smoothstep(8.5, 5., l) * step(seed.w, .35 + .65 * max(uWind.y, .5));
        vec4 p = viewMatrix * vec4(w, 1.); float t = seed.x * 6.28 + uTime * (1. + 3. * seed.z) * (.1 + uWind.y); vec2 q = vec2(v.x * .017 * (.5 + seed.w), v.y * .005 * a) * (1. + seed.z); p.xy += mat2(cos(t), sin(t), -sin(t), cos(t)) * q; gl_Position = projectionMatrix * p; }`,
      'varying vec2 v; varying vec3 vC; void main() { float r = abs(v.y + .5 * sin(v.x * 2.4)) + v.x * v.x * .8; if (r > 1. || dot(vC, vec3(1.)) < .004) discard; gl_FragColor = vec4(vC * smoothstep(1., .5, r), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { uDrift: this.u.uDrift, uSeen: this.u.uSeen, uMoon: this.u.uMoon, uMoonK: this.u.uMoonK, uWind: this.u.uWind })); m.frustumCulled = false; m.renderOrder = 3; this.scene.add(m);
  }
  /** What flies up where something big goes through: two dozen handfuls of dust and torn leaf, in the moon. */
  puffs() {
    const n = 24, m = 5, g = card(n * m), who = new Float32Array(n * m); for (let i = 0; i < n * m; i++) who[i] = i / m | 0; g.setAttribute('who', new T.InstancedBufferAttribute(who, 1)); g.setAttribute('seed', seeds(dice(78), n * m, 4)); this.dust = Array.from({ length: n }, () => ({ p: V(), v: V(), t: 9 })); this.dustAt = 0; this.u.uDust = { value: this.dust.map(() => new T.Vector4()) };
    const e = new T.Mesh(g, spark(/* glsl */`attribute float who; attribute vec4 seed; uniform vec4 uDust[24]; uniform vec3 uTorch, uTorchDir; uniform float uTime, uMoonK, uTorchOn; varying vec2 v; varying vec3 vC;
      void main() { v = uv * 2. - 1.; vec4 d = uDust[int(who + .5)]; float t = d.w; vec3 w = d.xyz + (seed.xyz - .5) * vec3(.7, .5, .7) * (.5 + t); vec3 e = w - uTorch; float l = length(e); vC = (vec3(.62, .74, 1.) * uMoonK * .08 * smoothstep(1.4, 3.4, distance(w, cameraPosition)) + vec3(1., .86, .62) * uTorchOn * smoothstep(.84, .97, dot(e / max(l, .01), uTorchDir)) * .8 / (1. + l * l * .1)) * smoothstep(1.7, .5, t) * step(t, 1.7) * smoothstep(.7, 1.8, distance(w, cameraPosition)); vec4 p = viewMatrix * vec4(w, 1.); float a = seed.w * 6.28 + uTime * (2. + 6. * seed.x); vec2 q = vec2(v.x * .030 * (.5 + seed.w), v.y * .008 * (.4 + abs(sin(a * 1.7)))); p.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q; gl_Position = projectionMatrix * p; }`,
      'varying vec2 v; varying vec3 vC; void main() { float r = abs(v.y + .5 * sin(v.x * 2.4)) + v.x * v.x * .8; if (r > 1. || dot(vC, vec3(1.)) < .004) discard; gl_FragColor = vec4(vC * smoothstep(1., .5, r), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { uDust: this.u.uDust, uMoonK: this.u.uMoonK })); e.frustumCulled = false; e.renderOrder = 3; this.scene.add(e);
  }
  puff(x, z, k) { const d = this.dust[this.dustAt = (this.dustAt + 1) % this.dust.length], r = () => Math.random() - .5; d.p.set(x + r() * .8, tall(x, z) * HEAD * (.8 + .3 * Math.random()), z + r() * .8); d.v.set(r() * .8, (.55 + Math.random() * .55) * k, r() * .8); d.t = 0; }
  /** His thread. world.thread(a, b, slack): from one point to the other, hanging through by so much. Without points: put away */
  string() { const n = 18, e = this.line = new T.InstancedMesh(new T.CylinderGeometry(.0022, .0022, 1, 6, 1, true), new T.MeshStandardMaterial({ color: 0x8a6c42, roughness: .8 }), n); e.frustumCulled = false; e.visible = false; this.scene.add(e); }
  thread(a, b, slack = 0) {
    const e = this.line; e.visible = !!a; if (!a) return; const n = e.count, o = this.o_ ??= new T.Object3D(), p = this.p_ ??= V(), q = this.q_ ??= V(), up = this.up_ ??= V(0, 1, 0), at = (k, v) => { v.lerpVectors(a, b, k); v.y -= slack * 4 * k * (1 - k); return v; }; for (let i = 0; i < n; i++) { at(i / n, p); at((i + 1) / n, q); o.position.copy(p).lerp(q, .5); const l = p.distanceTo(q); o.quaternion.setFromUnitVectors(up, q.sub(p).normalize()); o.scale.set(1, l * 1.04, 1); o.updateMatrix(); e.setMatrixAt(i, o.matrix); } e.instanceMatrix.needsUpdate = true;
  }

  // ---------- every picture -------------------------------------------------------------------------------------------------------------
  /** Something big moves the plants at x, z. k: how hard. Behind it they swing out. */
  parts(x, z, yaw, k) { this.u.uPart.value.set(x, z, Math.sin(yaw), Math.cos(yaw)); this.u.uOpen.value = k; }
  stir(x, z, k = 1, wide = 1.25) { const s = this.stirs; s[0] ??= { x, z, wide, k }; Object.assign(s[0], { x, z, wide, k: Math.max(k, s[0].k) }); if (this.time > this.stirAt) { this.stirAt = this.time + .22; s.splice(1, 0, { x, z, wide: wide * 1.15, k: k * .8 }); s.length = Math.min(s.length, STIRS); } if (k > .35 && this.time > (this.puffAt ?? 0)) { this.puffAt = this.time + .07; this.puff(x, z, clamp(k, .5, 1.2)); } }
  update(dt, camera) {
    const { u, wind } = this, w = wind; this.time += dt; air.uTime.value = this.time; wind.step(dt); const here = camera ? camera.position : V(), g = this.gust = w.at(here.x, here.z);
    u.uGo.value += dt * (.12 + .88 * g); u.uWind.value.set(w.a, w.b, w.t, w.pace); u.uFrom.value.set(w.x, w.z, ...w.way); const drift = u.uDrift.value; drift.x += w.way[0] * g * 5.2 * dt; drift.z += w.way[1] * g * 5.2 * dt; drift.y -= dt * (.10 + .34 * (1 - g)); u.uSeen.value.copy(here); u.uYou.value.set(here.x, here.z);
    this.stirs.forEach((s, i) => { s.k *= Math.exp(-(i ? 1.7 : 5) * dt); }); u.uStir.value.forEach((v, i) => { const s = this.stirs[i]; s ? v.set(s.x, s.z, s.wide, s.k) : v.set(0, 0, 0, 0); });
    this.dust.forEach((d, i) => { d.t += dt; d.v.multiplyScalar(Math.exp(-1.6 * dt)); d.v.y -= .9 * dt; d.v.x += w.way[0] * g * 5 * dt; d.v.z += w.way[1] * g * 5 * dt; d.p.addScaledVector(d.v, dt); u.uDust.value[i].set(d.p.x, d.p.y, d.p.z, d.t); });
    this.moonK += (this.moon - this.moonK) * (1 - Math.exp(-1.1 * dt)); u.uMoonK.value = this.moonK; this.flashK *= Math.exp(-6 * dt); const f = this.flashK * (.7 + .3 * Math.sin(this.time * 47)); air.uFlash.value = f; this.boltLight.intensity = 1.5 * this.moonK; this.sky.intensity = .16 + .22 * this.moonK + 1.5 * f;
    this.head.intensity = 19 * this.lamps; air.uVan.value = this.lamps; for (const e of this.eyes) e.material.color.setRGB(.05 + 24 * this.lamps, .05 + 20 * this.lamps, .05 + 14 * this.lamps); const b = this.blink * this.hazard; for (const e of this.winks) e.material.color.setRGB(14 * b + .02, 5.4 * b + .01, .5 * b); this.pool[0].intensity = this.pool[1].intensity = 5 * b; this.pool[2].intensity = this.pool[3].intensity = 0;
    const t = this.torch; air.uTorch.value.copy(t.position); air.uTorchDir.value.copy(t.target.position).sub(t.position).normalize(); air.uTorchOn.value = Math.min(1.2, t.intensity / 48); this.straw.rotation.y = .05 * Math.sin(this.time * 1.7) * g; this.straw.rotation.x = .03 * g * Math.sin(this.time * 2.3); { const s = g * (1 - this.steady), n = this.nudge *= Math.exp(-.5 * dt); this.cord.rotation.set(.10 * s * Math.sin(this.time * 2.1) + .05 * s + .30 * n * Math.sin(this.time * 3.2), 0, .13 * s * Math.sin(this.time * 1.63 + 1) + .12 * n * Math.cos(this.time * 3.2)); }
    if (camera) { const d = camera.getWorldDirection(this.dir_ ??= V()), l = Math.hypot(d.x, d.z) || 1, wide = Math.abs(d.y) > .55 ? -1 : Math.cos(Math.atan(Math.tan(camera.fov * PI / 360) * Math.hypot(1, camera.aspect)) + .07); this.sows(here, d.set(d.x / l, 0, d.z / l), wide); } this.gate.wind = w.at(0, 37); this.gate.update(dt);
  }
}
