import * as T from 'three';
import { spark } from './kit.js';

// Him. There is not one recorded clip in here. His feet are planted on the boards and stay where they are put,
// his hips follow his feet, and coat, wings, hat and cheeks follow late, each with its own weight.
const { clamp, lerp } = T.MathUtils, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, ease = k => k * k * (3 - 2 * k), Q = () => new T.Quaternion();
export const SIZE = 1.06; // 2.4 m to the top of his hat
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), HANDS = ['L', 'R'], SIDE = { L: -1, R: 1 }, FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
const wave = (t, a, b = 0) => Math.sin(t * a + b) * Math.sin(t * a * .618 + b * 2.3); // never quite repeats

// ---- Poses. Degrees and metres. A letter alone sets both sides, with L or R only one ------------------------------------
// hips: up fwd side tip turn lean · spine: bend twist tilt · neck: crane · head: nod look cock · face: jaw snarl tongue
// arm: f forward, o out, t twist, e elbow, w wrist, r wrist roll, u shoulder up, c fingers closed 0..1, s fingers spread · wings: fold wide wrap beat
const REST = { up: -.05, fwd: 0, side: 0, tip: 0, turn: 0, lean: 0, bend: 0, twist: 0, tilt: 0, crane: 0, nod: 0, look: 0, cock: 0, jaw: 0, snarl: 0, tongue: 0, f: 0, o: 0, t: 0, e: 0, w: 0, r: 0, u: 0, c: 0, s: 0, fold: 0, wide: 0, wrap: 0, beat: 0, watch: 1, four: 0, knee: 0 };
export const POSE = {
  stand: { up: -.07, bend: 9, crane: 14, nod: -8, f: 4, o: -10, e: 16, w: -8, c: .12, fold: .8, u: -3 },
  stalk: { up: -.13, bend: 17, crane: 20, nod: -14, f: 10, o: -8, e: 30, w: -20, c: .05, s: .35, fold: .72, u: 3 },
  seek: { up: -.1, bend: 6, crane: 10, nod: 0, f: 58, o: -2, e: 66, w: -18, c: -.02, s: .8, fold: .85, u: 4, watch: 0 }, // seen from inside: his own two hands before him
  hang: { up: 0, bend: 5, crane: 24, nod: 34, cock: 7, o: 61, f: 2, e: 3, w: 6, r: 38, c: .95, fold: 1, u: 11, watch: 0 },
  crow: { up: -.03, bend: 5, crane: 24, nod: 34, cock: 7, o: 58, f: 2, e: 4, w: 6, r: 38, c: .95, fold: 1, u: 11, watch: 0 }, // a scarecrow on his own two feet, for whoever drives by
  hug: { up: -.07, bend: 14, crane: 20, nod: 4, cock: 20, f: 66, o: 4, e: 52, w: 14, c: .35, s: .7, fold: .1, wrap: 1, u: 10, watch: 0 },
  notice: { up: -.17, bend: 13, crane: 24, nod: -10, f: 16, o: 2, e: 38, w: -26, c: -.3, s: 1, fold: .45, u: 10, jaw: .22, snarl: .7 },
  hunt: { up: -.24, bend: 32, crane: 30, nod: -34, f: 30, o: 4, e: 44, w: -34, c: -.1, s: .8, fold: .3, u: 8, jaw: .35, snarl: .8 },
  lean: { up: -.13, bend: 30, crane: 32, nod: -20, f: 2, o: -12, e: 20, w: -10, c: .1, fold: .8, u: 4, jaw: .06 },
  take: { up: -.1, bend: 24, crane: 28, nod: -14, f: 74, o: -6, e: 34, w: 24, c: .02, s: 1, fold: .2, wide: .3, u: 14, jaw: 1, snarl: 1, tongue: .5 },
  carry: { up: -.05, bend: -4, crane: 12, nod: -4, f: 14, o: -6, e: 58, w: 10, c: .5, fold: .8, u: 4 },
  wide: { up: -.1, bend: 2, crane: 16, nod: -4, f: 6, o: 34, e: 24, w: -20, c: -.2, s: 1, fold: 0, wide: 1, u: 14, jaw: .3, snarl: .5 },
  rage: { up: -.12, bend: -14, crane: -6, nod: -24, f: 26, o: 52, e: 40, w: -20, c: -.3, s: 1, fold: 0, wide: .8, u: 18, jaw: 1, snarl: 1, tongue: .3 },
  sleep: { up: 0, bend: 44, crane: 26, nod: 34, f: 46, o: -20, e: 112, w: 20, c: .7, fold: .2, wrap: 1, u: 10, watch: 0 },
  lower: { up: 0, bend: -8, crane: -4, nod: -6, f: 12, o: 6, e: 14, w: -4, c: -.1, s: .6, fold: .5, wrap: .25, jaw: .1, u: 0 },
  squat: { up: -.71, fwd: -.16, tip: 21, bend: 31, crane: 30, nod: -12, f: 40, o: 9, e: 64, w: 12, c: .2, s: .5, fold: .85, u: 8, knee: 1 }, // before the television
  hook: { up: -.05, bend: 6, crane: 24, nod: 34, o: -12, fold: 1, watch: 0 }, // a coat with a hat, among other coats
  sit: { up: -.46, fwd: -.40, tip: -4, bend: 22, crane: 26, nod: -6, f: 22, o: -4, e: 52, c: .2, s: .5, u: 8, knee: .25, fold: .95, watch: 0 }, // on the edge of a bed
  crawl: { up: -.42, tip: 64, bend: 14, crane: -16, nod: -50, f: 40, o: 0, e: 10, c: -.35, s: 1, fold: .5, jaw: .5, snarl: 1, u: 14, four: 1 },
};
const both = p => { const o = {}; for (const k in p) if ('foterwucs'.includes(k)) for (const S of HANDS) o[k + S] = p[k + S] ?? p[k]; else o[k] = p[k]; return o; };
const pose = p => both({ ...REST, ...p });
const DEAD = new Set(['jaw', 'snarl']); // the face is quicker than the rest

// ---- What he does over time: [seconds, change, how fast], or a cue for the ears: [seconds, 'name', loudness] ---------------
const ACTS = {
  // The scarecrow that lifts its head
  wake: { base: 'hang', len: 6.6, then: 'stand', keys: [[.3, 'rope', .7], [.5, { nod: 8, crane: 18, cock: 4 }, 1.6], [1.1, 'creak', .8], [2, { cock: -24 }, 16], [2, 'knuckle', 1], [2.7, { cock: -8, nod: -6, watch: 1 }, 5], [3, { cR: -.35, sR: 1 }, 7], [3, 'knuckle', .9], [3.5, { cL: -.35, sL: 1 }, 7], [3.5, 'knuckle', .9],
    [4.2, { o: 8, f: 10, e: 24, u: 2, r: 0, w: -10, bend: 22, up: -.16, c: .1, hung: 0 }, 2.6], [4.3, 'coat', .7], [4.9, 'claw', 1], [5.3, { fold: .25, wide: .25, bend: 4, up: -.04, crane: 10 }, 5], [5.3, 'wing', .8], [6.1, { fold: .8, wide: 0 }, 4]] },
  // Back on his bar, and he is one of them again
  settle_in: { base: 'stand', len: 4, then: 'hang', keys: [[0, { fold: 1, nod: 10 }, 3], [.6, { o: 61, f: 2, e: 3, r: 38, u: 11, bend: 5, c: -.2, w: 6 }, 2.4], [1.7, 'rope', 1], [1.9, { c: .95, s: 0 }, 6], [2.4, { nod: 34, crane: 24, cock: 7, watch: 0, hung: 1 }, 2]] },
  // Something moved
  notice: { base: 'notice', len: 1.5, then: 'hunt', keys: [[0, 'hiss', .8], [.05, { cock: 0 }, 30], [.3, { cock: 14 }, 22], [.32, 'knuckle', .8], [.8, { cock: -6, jaw: .4 }, 12]] },
  // Face to face. He smells the sack, puts your sleeve right, listens for a breath
  inspect: { base: 'lean', len: 7.4, then: 'stand', keys: [[0, 'creak', .6], [.9, { cock: 16 }, 3], [1.5, 'sniff', .9], [1.5, { nod: -26 }, 14], [1.75, { nod: -18 }, 10], [1.95, { nod: -26 }, 14], [2.2, { nod: -20 }, 8], [2.6, { cock: -20 }, 2.4], [3.2, { reach: 1 }, 3], [3.6, 'rustle', .6], [4, 'rasp', 1], [4.1, { jaw: .5, tongue: 1 }, 3], [5.1, { reach: 0, tongue: 0 }, 3], [5.6, { jaw: .04, cock: 4 }, 5], [6.4, 'creak', .5], [6.6, { bend: 12, crane: 14, up: -.08 }, 2.6]] },
  // One of his own is swinging: he calms it
  calm: { base: 'stand', len: 3.6, then: 'stand', keys: [[.1, { reach: 1, cock: 10 }, 4], [.7, 'bump', .5], [1.4, { cock: -12, crane: 26 }, 3], [2.6, { reach: 0, cock: 0 }, 3], [2.7, 'creak', .4]] },
  // At the glass
  glass: { base: 'lean', len: 9, then: 'lean', keys: [[.3, { reach: 1, cR: -.05, sR: 1 }, 2.6], [.95, 'tap', .5], [1.15, 'tap', .7], [1.35, 'tap', .6], [2.4, { cock: 22 }, 2], [3.4, 'hisbreath', .8], [4.6, { cock: -16 }, 2], [5.8, 'scrape', .5], [6, { slide: 1 }, 1.3], [7.6, { reach: 0, slide: 0, cock: 0, jaw: 0 }, 3]] },
  // Head back, both fists up, and through the window
  smash: { base: 'lean', len: 3, then: 'take', keys: [[0, 'hiss', 1.2], [0, { bend: -8, crane: 4, nod: -4, f: 132, o: 18, e: 96, w: -30, u: 18, c: .85, fold: .2, wide: .6, jaw: .55, snarl: 1, up: -.03 }, 13], [.4, { bend: 46, crane: 30, nod: -20, f: 94, o: 2, e: 8, w: 8, c: -.25, s: 1, u: 12, jaw: 1, tongue: .5, up: -.12 }, 34], [.46, 'shriek', 1]] },
  take: { base: 'take', len: 1.2, then: 'take', keys: [[0, 'shriek', 1], [.02, { reach: 0 }, 30]] },
  drop: { base: 'lower', len: 1.2, then: 'lower', keys: [[0, 'shriek', 1], [0, { jaw: 1, snarl: 1, tongue: .5, f: 112, o: 10, e: 30, w: -10, s: 1, c: -.2, fold: .1, wide: .5, drop: 1 }, 18]] },
  // Out of the sky
  land: { base: 'wide', len: 3.4, then: 'wide', keys: [[0, { up: -.42, bend: 40, f: 20, o: 20, crane: 34, nod: -30 }, 24], [0, 'claw', 1.4], [0, 'wingopen', 1], [1.1, { up: -.1, bend: 2, f: 6, o: 34, crane: 16, nod: -4 }, 2.2], [1.3, 'creak', .8], [2.6, { fold: .1, wide: .9 }, 3]] },
  rage: { base: 'rage', len: 4, then: 'hunt', keys: [[0, 'shriek', 1], [.7, { twist: 38, cock: 18 }, 9], [1.2, { twist: -42, cock: -20 }, 10], [1.3, 'wing', 1], [1.8, { twist: 24, bend: 26, nod: -30 }, 8], [2.5, { twist: -20, bend: -10, nod: -30 }, 8], [2.6, 'growl', 1], [3.3, { twist: 0 }, 6]] },
  // Wrapped up and head down. Then the wings open, and he comes down like a spider
  lower: { base: 'sleep', len: 5, then: 'lower', keys: [[0, { wrap: .55, c: -.3, s: 1 }, 3], [.1, 'wing', .8], [.9, { nod: 0, crane: 0, watch: 1 }, 3], [1, 'creak', 1], [1.3, { bend: -8, crane: -4, nod: -6, f: 12, o: 6, e: 14, w: -4, wrap: .25, fold: .5, drop: 1 }, 1.1], [2.4, 'rope', .8], [3.6, { cock: 18, jaw: .3 }, 2.2], [3.7, 'rasp', 1]] },
  curl: { base: 'lower', len: 3, then: 'sleep', keys: [[0, { drop: 0, ...POSE.sleep }, 1.6], [.3, 'creak', .7], [1.2, 'wing', .6]] },
  // He dresses you as one of them
  crown: { base: 'lean', len: 3.2, then: 'lean', keys: [[0, { f: 58, o: 6, e: 46, w: 10, s: .6, cock: 10 }, 3], [.2, { reach: 1 }, 5], [.7, 'rustle', 1], [1.5, { cock: -8 }, 3], [2, { reach: 0 }, 5], [2.3, 'rustle', 1]] },
};

/** Old leather, seen close. The pictures of his coat have two millimetres to a point, and his sleeve is often at arm's length. From three metres on nothing changes. often: how many times the grain goes across the picture. light: no paint lighter than that, his hat had a white seam */
const worn = (s, grain, often, deep, dark, light) => {
  s.uniforms.uGrain = { value: grain }; const swap = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, b); };
  swap('#include <common>', '#include <common>\nuniform sampler2D uGrain; varying vec3 vRest;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
  swap('#include <map_fragment>', `#include <map_fragment>\nfloat close = 1. - smoothstep(.9, 3., length(vViewPosition)), even = 1.; vec2 gu = vMapUv * ${often}.;
{ /* where his picture is pulled long, as on the crown of his hat, the grain lies on his body instead and the light paint is only leather */ vec3 px = dFdx(vRest), py = dFdy(vRest), rn = abs(cross(px, py)); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float a = dot(px, px), b = dot(px, py), c = dot(py, py), d = dot(ux, ux), e = dot(ux, uy), f = dot(uy, uy), t = a * f + c * d - 2. * b * e; even = smoothstep(.2, .6, 4. * (a * c - b * b) * (d * f - e * e) / max(t * t, 1e-30)); vec2 ru = rn.y > max(rn.x, rn.z) ? vRest.xz : rn.x > rn.z ? vRest.zy : vRest.xy; if (even < .5) gu = ru * ${often}. * .39; diffuseColor.rgb *= min(1., ${light} / max(dot(diffuseColor.rgb, vec3(.3, .6, .1)), 1e-4)); }
 float g0 = texture2D(uGrain, gu).r; diffuseColor.rgb *= max(.12, 1. + close * (g0 - .5) * (${dark} + dot(diffuseColor.rgb, vec3(${dark} * 3.))));`);
  swap('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy = mapN.xy * normalScale - close * ${deep} * (vec2(texture2D(uGrain, gu + vec2(1. / 512., 0.)).r, texture2D(uGrain, gu + vec2(0., 1. / 512.)).r) - g0);`));
};

export class Him {
  static needs = { models: ['him'], tex: ['him-grain_r'] };
  constructor(scene, assets) {
    const g = this.g = new T.Group(), m = this.m = assets.models.him.scene, b = this.b = {}; g.add(m); g.visible = false; scene.add(g); m.scale.setScalar(SIZE);
    this.glow = { value: 0 }; this.mats = [];
    m.traverse(o => {
      if (o.isBone) b[o.name] = o;
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const mat = o.material; mat.envMapIntensity = .6; if (mat.name === 'mouth') mat.color.multiplyScalar(.5); /* wet, and it lies in the dark */ else mat.roughness = 1.35; this.mats.push(mat); // dry cloth and dry skin
      const grain = assets.tex['him-grain_r']; if (mat.name === 'cloth') mat.onBeforeCompile = s => worn(s, grain, 15, '3.4', '1.5', 'mix(.03, vRest.y > .8 ? .075 : 1., even)');
      if (mat.name === 'skin') mat.onBeforeCompile = s => { worn(s, grain, 10, '1.4', '.6', '1.'); s.uniforms.uGlow = this.glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat eye = max(0., texture2D(roughnessMap, vRoughnessMapUv).b * 1.25 - .25); totalEmissiveRadiance += vec3(.86, .93, .8) * eye * (.05 + uGlow * 2.4);'); };
    });
    this.at0 = {}; for (const k in b) this.at0[k] = b[k].position.clone(); // every bone's rest turn is none at all, so only places need keeping
    const place = k => { const p = V(); for (let o = b[k]; o?.isBone; o = o.parent) p.add(this.at0[o.name]); return p; }; this.place = {}; for (const k in b) this.place[k] = place(k);
    this.now = pose(POSE.stand); this.now.reach = this.now.slide = this.now.hung = this.now.drop = 0; this.goal = { ...this.now }; this.vel = {}; this.rate = {}; for (const k in this.now) { this.vel[k] = 0; this.rate[k] = 6; }
    this.tone = .78; this.x = this.z = this.y = this.yaw = 0; this.vx = this.vz = this.vyaw = 0; this.time = 0; this.seed = 1; this.flip = 0; this.mode = 'stand'; this.playing = null; this.target = null; this.hand = null; this.face = null; this.foot = null; /* { S, to, pitch }: this one stays where it is told, on a treadle for instance */ this.shine = 0; this.calm = 0; this.wind = 0; this.turnRate = 6; this.quick = 0; /* seconds his neck is as fast as a bird's */ this.pant = 0; /* 1: he has been running */ this.solid = null; /* (x, z, y, far): is there something to touch? far: only what is worth stretching his arm for */ this.rub = { L: { k: 0, r: 0, to: V(), turn: Q(), n: V() }, R: { k: 0, r: 0, to: V(), turn: Q(), n: V() } }; this.swing = { L: [0, 0], R: [0, 0] }; this.scraped = 0; this.scan = 0; /* degrees: where he turns his head on his round, his shoulders go with it a little */
    this.on = () => { }; // (name, place, loudness) for the ears
    // From far off his eyes are smaller than a point of the picture. They still have to be seen
    const tall = { value: 720 }, far = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-.05, .106, .13, .05, .106, .13], 3)), spark('uniform float uGlow, uTall; varying float k; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); float d = length(p.xyz); k = uGlow * smoothstep(4.5, 9., d) * exp(-d * .022) * smoothstep(.1, .55, dot(normalize(mat3(modelViewMatrix) * vec3(0., 0., 1.)), -p.xyz / d)); gl_PointSize = uTall * .026; gl_Position = projectionMatrix * p; }',
      'varying float k; void main() { vec2 v = gl_PointCoord * 2. - 1.; float r = dot(v, v); if (k < .003 || r > 1.) discard; gl_FragColor = vec4(vec3(.86, .93, .8) * k * (1.5 * exp(-r * 60.) + .10 * exp(-r * 7.) * (1. - r)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { uGlow: this.glow, uTall: tall })); far.frustumCulled = false; far.onBeforeRender = r => { tall.value = r.getRenderTarget()?.height ?? r.domElement.height; }; b.Head.add(far);
    this.feet = HANDS.map(S => ({ S, side: SIDE[S], x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 1, len: .5, fx: 0, fz: 0, fyaw: 0, tx: 0, tz: 0, tyaw: 0, rest: 0, high: .1 })); this.paws = HANDS.map(S => ({ S, side: SIDE[S], x: 0, y: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, t: 1, len: .3 })); this.last = 0;
    this.q = { hips: Q(), chest: Q() }; this.hip = { y: 1, side: 0, v: 0, sv: 0 }; this.bob = 0; this.gait = { every: .8, stance: 1, fly: 0 }; this.offs = { x: 0, y: 0, z: 0 }; this.tick = { at: 2, k: 0, to: 0 }; this.lag = { hat: [0, 0, 0, 0], flap: [0, 0, 0, 0], wing: [0, 0] };
    this.coat = Array.from({ length: 11 }, (_, c) => Array.from({ length: 6 }, (_, j) => { const p = j < 5 ? this.place[`Coat${c}_${j}`].clone() : this.place[`Coat${c}_4`].clone().add(V(0, -.16, 0)); return { r: p, p: p.clone(), o: p.clone(), len: 0 }; }));
    for (const c of this.coat) for (let j = 1; j < 6; j++) c[j].len = c[j].r.distanceTo(c[j - 1].r) * SIZE; this.left = 0; this.gone = true;
  }
  show(on = true) { if (on && !this.g.visible) this.gone = true; this.g.visible = on; return this; }
  /** Put him somewhere at once, feet and coat and all. */
  at(x, z, yaw = this.yaw, y = 0) {
    Object.assign(this, { x, z, yaw, y, px: x, pz: z, pyaw: yaw, vx: 0, vz: 0, vyaw: 0 }); const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const f of this.feet) { const a = f.side * (.2 + .1 * this.now.knee) * SIZE, d = f.side * .05; Object.assign(f, { x: x + c * a + s * d, z: z - s * a + c * d, y: 0, yaw, pitch: 0, t: 1, rest: 9 }); } for (const p of this.paws) Object.assign(p, { x: x + c * p.side * .22 + s * .85, z: z - s * p.side * .22 + c * .85, y: 0, t: 1 }); this.gone = true; return this;
  }
  /** The pose he keeps when nothing else is going on. */
  be(mode, rate = 5, now = false) { this.mode = mode; this.playing = null; this.want(pose(POSE[mode]), rate); this.want({ reach: 0, slide: 0, hung: mode === 'hang' ? 1 : 0, drop: mode === 'lower' ? 1 : 0 }, rate); if (now) { Object.assign(this.now, this.goal); for (const k in this.vel) this.vel[k] = 0; this.gone = true; } return this; }
  want(p, rate = 5) { for (const k in p) { this.goal[k] = p[k]; this.rate[k] = DEAD.has(k) ? rate * 1.6 : rate; } return this; }
  /** Start one of the ACTS. Gives back how long it takes. */
  act(name, rate = 5, base = ACTS[name].base) { const a = ACTS[name]; this.want(pose(POSE[base]), rate); this.want({ reach: 0, slide: 0, drop: base === 'lower' ? 1 : 0, hung: base === 'hang' ? 1 : 0 }, rate); this.playing = { a, name, t: 0, i: 0 }; return a.len; }
  get busy() { return this.playing?.name ?? null; }

  update(dt) {
    if (!this.g.visible || !dt) return; this.time += dt; const t = this.time, n = this.now, b = this.b;
    if (this.playing) { // the act goes on
      const p = this.playing; p.t += dt; while (p.i < p.a.keys.length && p.a.keys[p.i][0] <= p.t) { const [, k, r] = p.a.keys[p.i++]; if (typeof k === 'string') this.on(k, this.where(k), r); else this.want(both(k), r); }
      if (p.t >= p.a.len) { this.playing = null; const then = p.a.then; this.mode = then; this.want(pose(POSE[then]), 3); this.want({ reach: 0, slide: 0, hung: then === 'hang' ? 1 : 0, drop: then === 'lower' ? 1 : 0 }, 3); }
    }
    for (const k in n) { const w = this.rate[k], e = Math.exp(-w * dt), d = n[k] - this.goal[k], v = this.vel[k] + w * d; n[k] = this.goal[k] + (d + v * dt) * e; this.vel[k] = (this.vel[k] - w * v * dt) * e; } // smooth, never past the mark
    this.tone += ((this.mode === 'hang' && this.calm > .5 ? .36 : .78) - this.tone) * (1 - Math.exp(-1.5 * dt)); for (const m of this.mats) m.color.setScalar(this.tone); // among the others he is as dark as they are
    this.glow.value += (this.shine - this.glow.value) * (1 - Math.exp(-(this.shine > this.glow.value ? 9 : 2.5) * dt));

    // How fast is he really going?
    if (this.gone) { this.px = this.x; this.pz = this.z; this.pyaw = this.yaw; } const e = 1 - Math.exp(-10 * dt);
    this.vx += ((this.x - this.px) / dt - this.vx) * e; this.vz += ((this.z - this.pz) / dt - this.vz) * e; const dy = Math.atan2(Math.sin(this.yaw - this.pyaw), Math.cos(this.yaw - this.pyaw)) / dt; this.vyaw += (dy - this.vyaw) * e; this.px = this.x; this.pz = this.z; this.pyaw = this.yaw;
    const sp = this.speed = Math.hypot(this.vx, this.vz), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), walks = this.y < .02 && n.hung < .5 && this.flip < .5;
    if (walks) this.walk(dt, sp, sin, cos);

    // Hips over the feet
    const L = this.feet[0], R = this.feet[1], off = f => (f.x - this.x) * sin + (f.z - this.z) * cos, across = f => (f.x - this.x) * cos - (f.z - this.z) * sin, ol = walks ? off(L) : 0, or = walks ? off(R) : 0, live = 1 - this.calm;
    const lean = walks ? (L.t < 1 ? 1 : R.t < 1 ? -1 : 0) * .05 * clamp(sp * 1.5, .35, 1) + (across(L) + across(R)) * .25 : 0; this.hip.sv += ((lean - this.hip.side) * 60 - this.hip.sv * 13) * dt; this.hip.side += this.hip.sv * dt;
    this.pant += ((sp > 2.2 ? 1 : 0) - this.pant) * (1 - Math.exp(-dt * (sp > 2.2 ? 1.2 : .28))); this.lung = (this.lung ?? 0) + dt * (1.35 + 3.6 * this.pant); const breath = Math.sin(this.lung) * live * (1 + 1.9 * this.pant), tick = this.twitch(dt) * live; let high = 1.03 + n.up, most = 9, bob = 0; const run = walks ? clamp((sp - 1.4) / 2.6, 0, 1) : 0;
    if (walks) { // walking he is highest over the leg he stands on; running he sinks into it and is highest in the air
      const { stance, fly } = this.gait, [near, far] = L.t < R.t ? [L, R] : [R, L], up = near.t < 1 ? near.t : 0, air = near.t < 1 && far.t < 1 ? Math.sin(Math.PI * clamp(near.t * near.len / Math.max(.02, fly), 0, 1)) * Math.min(.05, 1.2 * fly * fly) : 0, down = far.t >= 1 ? -Math.sin(Math.PI * clamp(far.rest / stance, 0, 1)) * .05 : 0;
      this.bob += (clamp(sp, 0, 1) * (1 - n.knee) - this.bob) * (1 - Math.exp(-6 * dt)); bob = lerp((Math.sin(Math.PI * up) - .4) * .05, air + down, clamp((run - .15) / .3, 0, 1)) * this.bob; high += .07 * run;
    } else this.bob = 0;
    if (walks) for (const f of this.feet) { if (f.t < 1) continue; const up = Math.sin(f.pitch), flat = Math.cos(f.pitch), z = (.16 + .115 * up - .16 * flat) * SIZE, w = f.side * .1 * SIZE, d = Math.hypot(f.x + Math.sin(f.yaw) * z - this.x - cos * w, f.z + Math.cos(f.yaw) * z - this.z + sin * w) / SIZE; most = Math.min(most, Math.sqrt(Math.max(.2, .889 ** 2 - d * d)) + .115 * flat + .16 * up - .012); } high = Math.min(high, most); // never on stilts
    this.hip.v += ((high - this.hip.y) * 190 - this.hip.v * 25) * dt; this.hip.y = this.gone ? high : this.hip.y + this.hip.v * dt; const roost = this.flip, hipY = Math.min(this.hip.y + bob, Math.max(most, this.hip.y - .03));
    const stride = clamp((ol - or) * 1.1, -1, 1), hips = b.Hips; hips.position.set(n.side + this.hip.side + this.offs.x, hipY + breath * .004, this.at0.Hips.z + n.fwd + this.offs.z + clamp(sp * .02, 0, .08));
    const late = walks && !this.face ? clamp(this.vyaw * .17, -.55, .55) / D : 0; /* a turn goes through him from the top: head, shoulders, hips, and the feet come last */ euler(hips, n.tip + clamp(sp * 1.6, 0, 7) + this.hip.v * -2.2, n.turn + stride * 11 - late, n.lean - this.hip.side * 60 - clamp(this.vyaw * sp * 1.4, -7, 7));
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(0, this.yaw, 0); this.m.position.set(0, 0, 0); this.m.rotation.set(0, 0, 0);
    if (roost) { this.m.rotation.z = Math.PI; b.Hips.position.y = 1.03 - (1 - n.drop) * .62; b.Hips.position.x = 0; } // head down: feet on the beam, the rest below it
    // A spine is three small bends, not one
    const bend = n.bend + breath * 1.1 + this.offs.y, scan = n.watch > .5 && !this.target ? this.scan : 0, tw = n.twist - stride * 15 + late * 1.15 + scan * .3 + wave(t, .7) * 2 * live, ti = n.tilt + this.hip.side * 55 + wave(t, .5, 2) * 1.6 * live;
    euler(b.Spine1, bend * .3, tw * .3, ti * .3); euler(b.Spine2, bend * .35, tw * .35, ti * .35); euler(b.Chest, bend * .35, tw * .35, ti * .35);
    this.m.updateWorldMatrix(true, false); for (const k of ['Root', 'Hips', 'Spine1', 'Spine2', 'Chest']) b[k].updateWorldMatrix(false, false); b.Hips.getWorldQuaternion(this.q.hips); b.Chest.getWorldQuaternion(this.q.chest);

    // Head: he looks at what he is after, neck first
    let ly = n.look + late * 1.3 + scan * .75, lp = n.nod; if (this.target && n.watch > .01) { const h = q3.setFromMatrixPosition(b.Chest.matrixWorld).addScaledVector(v1.set(0, 1, 0).applyQuaternion(this.q.chest), .5 * SIZE), d = v2.copy(this.target).sub(h).applyQuaternion(qa.copy(this.q.chest).invert()); const wy = clamp(Math.atan2(d.x, d.z) / D, -78, 78), wp = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)) / D, -62, 58); ly = lerp(ly, wy, n.watch); lp = lerp(lp, wp - n.crane + (n.nod + 14) * .35, n.watch); }
    const hd = this.headAt ??= { y: 0, p: 0, vy: 0, vp: 0 }, fast = this.quick > 0 ? 15 : this.turnRate, kh = fast ** 2, ch = fast * 1.7; this.quick = Math.max(0, this.quick - dt); hd.vy += ((ly - hd.y) * kh - hd.vy * ch) * dt; hd.vp += ((lp - hd.p) * kh - hd.vp * ch) * dt; hd.y += hd.vy * dt; hd.p += hd.vp * dt; if (this.gone) { hd.y = ly; hd.p = lp; hd.vy = hd.vp = 0; }
    const ck = n.cock + tick * 13 + wave(t, .43, 5) * 2 * live; euler(b.Neck1, n.crane * .75 + hd.p * .12, hd.y * .2, ck * .15); euler(b.Neck2, n.crane * .25 + hd.p * .28, hd.y * .32, ck * .3); euler(b.Head, hd.p * .6 - tick * 3, hd.y * .48, ck * .55);
    euler(b.Jaw, n.jaw * 36 + Math.max(0, breath) * 1.2 * (1 - n.jaw), wave(t, 3.1) * n.jaw * 2.5); for (const S of HANDS) { const s = SIDE[S]; euler(b['Brow_' + S], 0, 0, s * n.snarl * -9); b['Brow_' + S].position.copy(this.at0['Brow_' + S]).add(v1.set(0, -.004 * n.snarl, .002 * n.snarl)); b['Lip_' + S].position.copy(this.at0['Lip_' + S]).add(v1.set(0, .009 * Math.max(n.snarl, n.jaw * .5), 0)); }
    // The tongue comes out over his teeth: its root turns up as far as the jaw drops, only the tip hangs
    [4 - 34 * n.jaw, 14, 48].forEach((a, i) => { const o = b['Tongue' + (i + 1)]; o.position.copy(this.at0['Tongue' + (i + 1)]); o.position.z += n.tongue * (i ? .022 : .05); if (!i) o.position.y += n.tongue * .012; euler(o, n.tongue * (a + wave(t, 5, i) * 3 * i), n.tongue * wave(t, 3.3, i * 2) * 7); });

    // Things that hang from his head
    const l = this.lag, sway = -hd.vy * .004 - this.vyaw * .5, dip = -hd.vp * .004 + this.hip.v * .5; spring(l.hat, 0, sway, 0, 260, 11, dt); spring(l.hat, 2, dip, 0, 260, 11, dt); euler(b.Hat, clamp(l.hat[2] * 9, -7, 7), 0, clamp(l.hat[0] * 7, -7, 7));
    spring(l.flap, 0, sway * 2.4, 0, 90, 6, dt); spring(l.flap, 2, dip * 2.4 + wave(t, 1.9) * .02, 0, 90, 6, dt); for (const S of HANDS) { euler(b['FlapA_' + S], clamp(l.flap[2] * 40, -20, 30) - hd.p * .35, 0, clamp(l.flap[0] * 40, -24, 24) - ck * .3); euler(b['FlapB_' + S], clamp(l.flap[2] * 60, -26, 34) - hd.p * .2, 0, clamp(l.flap[0] * 60, -30, 30) - ck * .25); }

    // Arms swing against the legs. A hand can be sent to a place in the world
    for (const [S, foot] of [['L', or], ['R', ol]]) {
      const s = SIDE[S], own = this.swing[S]; if (this.gone) own[0] = own[1] = 0; spring(own, 0, 0, walks ? clamp(foot, -.6, .6) * 46 * (this.mode === 'crawl' || this.mode === 'carry' ? 0 : 1) - this.vyaw * s * 5 : 0, 70, 8.5, dt); /* heavy arms: they go on when he stops */ const swing = own[0], cl = b['Clav_' + S], arm = b['Arm_' + S], fore = b['Fore_' + S], hand = b['Hand_' + S];
      euler(cl, 0, 0, s * (n['u' + S] + breath * 1.2)); const ax = this.axis?.[S] ?? ((this.axis ??= {})[S] = { arm: this.place['Fore_' + S].clone().sub(this.place['Arm_' + S]).normalize(), fore: this.place['Hand_' + S].clone().sub(this.place['Fore_' + S]).normalize() }); ax.bend ??= ax.arm.clone().cross(Z).normalize();
      arm.quaternion.setFromAxisAngle(X, -(n['f' + S] + swing) * D).multiply(qa.setFromAxisAngle(Z, s * (n['o' + S] + wave(t, .61, s) * 1.5 * live) * D)).multiply(qa.setFromAxisAngle(ax.arm, s * n['t' + S] * D));
      fore.quaternion.setFromAxisAngle(ax.bend, (n['e' + S] + Math.max(0, swing) * .45) * D); euler(hand, n['w' + S] + wave(t, .9, s * 2) * 3 * live - clamp(own[1] * .05, -12, 12), 0, -s * n['r' + S]);
      const h = this.hand?.[S] ?? this.rubs(S, s, dt, sp, sin, cos), k = h ? h.k ?? n.reach : 0; if (h && k > .002) {
        cl.updateWorldMatrix(false, false); const from = v3.setFromMatrixPosition(arm.matrixWorld.multiplyMatrices(cl.matrixWorld, arm.matrix)); qb.copy(arm.quaternion); qc.copy(fore.quaternion); cl.getWorldQuaternion(qp);
        limb(qp, from, .305 * SIZE, .316 * SIZE, ax.arm, ax.fore, h.to, v2.set(s * .5, -.75, -.6).applyQuaternion(this.q.chest), v1.set(0, 0, -1), arm.quaternion, fore.quaternion); blend(arm.quaternion, qb, ease(clamp(k, 0, 1))); blend(fore.quaternion, qc, ease(clamp(k, 0, 1)));
        if (h.turn) { qa.copy(qp).multiply(arm.quaternion).multiply(fore.quaternion).invert().multiply(h.turn); hand.quaternion.slerp(qa, ease(clamp(k, 0, 1))); }
      }
      if (n.four > .02 && walks) { const p = this.paws[s < 0 ? 0 : 1], k4 = ease(clamp(n.four, 0, 1)); cl.updateWorldMatrix(false, false); const from = v3.setFromMatrixPosition(arm.matrixWorld.multiplyMatrices(cl.matrixWorld, arm.matrix)); qb.copy(arm.quaternion); qc.copy(fore.quaternion); cl.getWorldQuaternion(qp); v4.set(p.x, .1 * SIZE + p.y, p.z);
        limb(qp, from, .305 * SIZE, .316 * SIZE, ax.arm, ax.fore, v4, v2.set(s * .9, .35, -.5).applyAxisAngle(Y, this.yaw), v1.set(0, 0, -1), arm.quaternion, fore.quaternion); blend(arm.quaternion, qb, k4); blend(fore.quaternion, qc, k4);
        qa.copy(qp).multiply(arm.quaternion).multiply(fore.quaternion).invert().multiply(this.palm(qb, S, v1.set(sin, -.3 - p.y * 3, cos).normalize(), v2.set(0, -1, 0))); hand.quaternion.slerp(qa, k4); }
      const curl = n['c' + S], sp_ = n['s' + S]; FINGERS.forEach((F, i) => { const c = curl + wave(t, 1.3 + i * .21, i * 1.7 + s) * .09 * live; b[`${F}1_${S}`].rotation.set((i - 1.4) * sp_ * 11 * D, 0, -s * c * 52 * D); b[`${F}2_${S}`].rotation.z = -s * c * 66 * D; b[`${F}3_${S}`].rotation.z = -s * c * 40 * D; });
      b['Thumb1_' + S].rotation.set(curl * 26 * D - sp_ * 14 * D, 0, -s * curl * 12 * D); b['Thumb2_' + S].rotation.set(curl * 20 * D, 0, 0);
    }
    this.wings(dt, t, live);
    if (roost) this.perch(); else this.legs(walks, sin, cos);
    if (this.face) this.lean(dt); else for (const k in this.offs) this.offs[k] *= Math.exp(-3 * dt);
    this.cloth(dt); this.gone = false;
  }

  /** On his rounds his claws trail along whatever is beside him: walls, bales, the coats of his own. She hears where he is. */
  rubs(S, s, dt, sp, sin, cos) {
    const o = this.rub[S]; let on = false; if (this.solid && this.mode === 'stalk' && !this.playing && !this.face && this.y < .02 && sp > .3 && sp < 2 && Math.abs(this.vyaw) < 1.2) {
      const y = 1.22, ox = cos * s, oz = -sin * s, bx = this.x - sin * .05, bz = this.z - cos * .05; let r = .42; if (!this.solid(bx + ox * .3, bz + oz * .3, y)) { while (r < 1.2 && !this.solid(bx + ox * r, bz + oz * r, y, r > .98)) r += .07; if (r < 1.2) { let lo = r - .07, hi = r; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; this.solid(bx + ox * m, bz + oz * m, y, m > .98) ? hi = m : lo = m; } r = lo; on = true; } }
      if (on) { o.r = o.k < .05 ? r : o.r + (r - o.r) * (1 - Math.exp(-14 * dt)); const w = o.r - .19; o.to.set(bx + ox * w - sin * .1, y + .03 * Math.sin(this.time * 2.1 + s), bz + oz * w - cos * .1); o.n.set(ox, 0, oz); this.palm(o.turn, S, v1.set(ox * .82 - sin * .55, .12, oz * .82 - cos * .55).normalize(), v2.set(ox * .35 + sin * .3, -.85, oz * .35 + cos * .3).normalize()); }
    }
    o.k += clamp((on ? 1 : 0) - o.k, -dt * 2.6, dt * 1.7); if (on && o.k > .9 && (this.scraped -= dt) < 0) { this.scraped = 1.1 + wave(this.time, 1.7) * .4; this.on('drags', V(o.to.x + o.n.x * .2, o.to.y, o.to.z + o.n.z * .2), clamp(sp, .4, 1)); } return o.k > .002 ? o : null;
  }

  // ---- Feet: one goes, one stays --------------------------------------------------------------------------------------------
  walk(dt, sp, sin, cos) {
    /* he is 2.4 m tall: .7 m a step on his rounds, bounds of 1.8 m with both feet in the air when he runs. every: from step to step, stance: a foot is down, len: it is on its way */
    const run = clamp((sp - 1.4) / 2.6, 0, 1), every = lerp(Math.min(.82, 1.1 / (sp + .5)), .46 - .015 * sp, run) * (1 - .3 * this.now.four), stance = every * lerp(1.2, .56, run), len = 2 * every - stance, pause = Math.max(0, every - len); this.gait = { every, stance, fly: every - stance }; const w = (lerp(.215, .14, clamp(sp / 2, 0, 1)) + .1 * this.now.knee) * SIZE;
    const lead = sp > .08 ? stance * .36 : 0, turn = clamp(this.vyaw * len * .7, -.5, .5), [a, b] = this.feet;
    for (const f of this.feet) {
      const hx = this.x + cos * f.side * w, hz = this.z - sin * f.side * w; f.rest += dt; if (this.foot?.S === f.S) { const k = 1 - Math.exp(-9 * dt), o = this.foot; f.x = lerp(f.x, o.to.x, k); f.z = lerp(f.z, o.to.z, k); f.y = lerp(f.y, o.to.y, k); f.pitch = lerp(f.pitch, o.pitch ?? 0, 1 - Math.exp(-24 * dt)); f.yaw = this.yaw; f.t = 1; f.rest = 0; continue; } if (f.y && f.t === 1) f.y = 0;
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.len); const left = (1 - f.t) * f.len, k = f.t; if (k < .7) { f.tx = hx + this.vx * (left + lead); f.tz = hz + this.vz * (left + lead); f.tyaw = this.yaw + turn; }
        const m = lerp(ease(clamp((k - .08) / .84, 0, 1)), k * (2 - k), .35 * run); f.x = lerp(f.fx, f.tx, m); f.z = lerp(f.fz, f.tz, m); f.yaw = f.fyaw + Math.atan2(Math.sin(f.tyaw - f.fyaw), Math.cos(f.tyaw - f.fyaw)) * m;
        f.y = f.high * Math.sin(Math.PI * Math.pow(k, .8)); f.pitch = k < .35 ? lerp(f.p0, .85 + run * .3, ease(k / .35)) : lerp(.85 + run * .3, .24, ease((k - .35) / .65)); // the claws hang, then reach for the floor first
        if (f.t === 1) { f.y = 0; f.rest = 0; this.last = f.side; this.hip.v -= (.45 - .1 * run) * clamp(sp * 1.4, .3, 1); /* it goes through all of him */ this.on('claw', v1.set(f.x, .05, f.z), clamp(.55 + sp * .2, .5, 1.1)); }
      } else { const back = sp > .25 ? ((this.x - f.x) * this.vx + (this.z - f.z) * this.vz) / sp / SIZE : 0; f.pitch += (clamp((back - .16) * 2.4, 0, 1.05) - f.pitch) * (1 - Math.exp(-15 * dt)); } // the heel comes up and he rolls over his claws before that foot goes
    }
    const miss = f => { if (this.foot?.S === f.S) return 0; const hx = this.x + cos * f.side * w + this.vx * lead, hz = this.z - sin * f.side * w + this.vz * lead; return Math.hypot(hx - f.x, hz - f.z) + Math.abs(Math.atan2(Math.sin(this.yaw - f.yaw), Math.cos(this.yaw - f.yaw))) * .22; };
    const f = miss(a) + (this.last === a.side ? -.06 : .06) > miss(b) ? a : b, o = f === a ? b : a, need = sp > .25 ? .12 : .17;
    if (f.t >= 1 && miss(f) > need && (o.t >= 1 ? o.rest >= pause : o.t * o.len >= every)) Object.assign(f, { t: 0, len: len * (sp > .25 ? 1 : 1.1), fx: f.x, fz: f.z, fyaw: f.yaw, p0: f.pitch, high: lerp(.085, .2, clamp(sp / 3, 0, 1)) * SIZE + .24 * run * (1 - this.now.four) });
    if (this.now.four < .05) return; // on all fours each hand goes with the other side's foot
    for (const p of this.paws) { const f = this.feet[p.side < 0 ? 1 : 0], hx = this.x + cos * p.side * .2 + sin * .86, hz = this.z - sin * p.side * .2 + cos * .86;
      if (p.t >= 1 && f.t > 0 && f.t < .3) Object.assign(p, { t: 0, fx: p.x, fz: p.z, len: f.len }); if (p.t >= 1) continue;
      p.t = Math.min(1, p.t + dt / p.len); const left = (1 - p.t) * p.len + lead, m = ease(p.t); p.x = lerp(p.fx, hx + this.vx * left, m); p.z = lerp(p.fz, hz + this.vz * left, m); p.y = .17 * Math.sin(Math.PI * p.t); if (p.t === 1) { p.y = 0; this.on('claw', v1.set(p.x, .05, p.z), .6); } }
  }
  legs(walks, sin, cos) {
    const n = this.now, b = this.b; for (const f of this.feet) {
      const S = f.S, s = f.side, th = b['Thigh_' + S], sh = b['Shin_' + S], ft = b['Foot_' + S]; let pitch = f.pitch, yaw = f.yaw;
      if (walks) { const ball = .16 * SIZE, up = .115 * SIZE, sp = Math.sin(pitch), cp = Math.cos(pitch), h = up * cp + ball * sp, z = ball + up * sp - ball * cp; v3.set(f.x + Math.sin(yaw) * z, this.y + f.y + h, f.z + Math.cos(yaw) * z); }
      else { yaw = this.yaw; pitch = lerp(.1, 1.05, n.hung); const x = s * lerp(.2, .13, n.hung) * SIZE, z = lerp(0, -.1, n.hung) * SIZE; v3.set(this.x + cos * x + sin * z, this.y + lerp(.115, .2, n.hung) * SIZE, this.z - sin * x + cos * z); } // toes just off the boards, like something hung up
      const ax = this.legAxis?.[S] ?? ((this.legAxis ??= {})[S] = { a: this.place['Shin_' + S].clone().sub(this.place['Thigh_' + S]).normalize(), b: this.place['Foot_' + S].clone().sub(this.place['Shin_' + S]).normalize() });
      const hip = v4.copy(th.position).applyMatrix4(b.Hips.matrixWorld); { const out = .34 + 1.1 * n.knee; v2.set(Math.sin(yaw) * .8 + sin * .6 + cos * s * out, 0, Math.cos(yaw) * .8 + cos * .6 - sin * s * out); } /* knee: how far they go apart */
      limb(this.q.hips, hip, .446 * SIZE, .4505 * SIZE, ax.a, ax.b, v3, v2, Z, th.quaternion, sh.quaternion);
      ft.quaternion.copy(qa.copy(this.q.hips).multiply(th.quaternion).multiply(sh.quaternion).invert()).multiply(qb.setFromAxisAngle(Y, yaw).multiply(qc.setFromAxisAngle(X, pitch)));
      const toe = walks ? (f.t < 1 ? .25 - Math.max(0, f.t - .6) * 1.6 : -pitch * .9) : .35; for (const i of [1, 2, 3]) b[`Toe${i}_${S}`].rotation.set(toe, (i - 2) * s * (f.t < 1 ? .16 : .04), 0);
      f.knee ??= V(); f.ank ??= V(); f.hip ??= V(); f.hip.copy(hip); f.ank.copy(v3); f.knee.copy(ax.a).multiplyScalar(.446 * SIZE).applyQuaternion(qa.copy(this.q.hips).multiply(th.quaternion)).add(hip);
    }
  }
  // Feet on the beam, everything else below it
  perch() {
    const b = this.b, n = this.now; for (const S of HANDS) { const s = SIDE[S], th = b['Thigh_' + S], sh = b['Shin_' + S], ft = b['Foot_' + S], ax = this.legAxis?.[S] ?? ((this.legAxis ??= {})[S] = { a: this.place['Shin_' + S].clone().sub(this.place['Thigh_' + S]).normalize(), b: this.place['Foot_' + S].clone().sub(this.place['Shin_' + S]).normalize() });
      const f = this.feet[s < 0 ? 0 : 1], hip = v4.copy(th.position).applyMatrix4(b.Hips.matrixWorld); this.m.localToWorld(v3.set(s * .13, .1, -.02)); v2.set(s * .7, 0, 1).applyQuaternion(this.q.hips);
      limb(this.q.hips, hip, .446 * SIZE, .4505 * SIZE, ax.a, ax.b, v3, v2, Z, th.quaternion, sh.quaternion); this.m.getWorldQuaternion(qb); ft.quaternion.copy(qa.copy(this.q.hips).multiply(th.quaternion).multiply(sh.quaternion).invert()).multiply(qb.multiply(qc.setFromAxisAngle(X, .3)));
      for (const i of [1, 2, 3]) b[`Toe${i}_${S}`].rotation.set(1.1, 0, 0); f.knee ??= V(); f.ank ??= V(); f.hip ??= V(); f.hip.copy(hip); f.ank.copy(v3); f.knee.copy(ax.a).multiplyScalar(.446 * SIZE).applyQuaternion(qa.copy(this.q.hips).multiply(th.quaternion)).add(hip); }
  }

  // ---- Wings: a hand each, with an arm of its own ------------------------------------------------------------------------------
  wings(dt, t, live) {
    const n = this.now, b = this.b, l = this.lag.wing; spring(l, 0, this.hip.v * 1.4 + this.speed * .03, 0, 70, 7, dt); const lag = clamp(l[0] * 26, -16, 16), F = n.fold, W = n.wide, R = n.wrap;
    for (const S of HANDS) { const s = SIDE[S], shiver = wave(t, 2.1, s) * 1.6 * live + wave(t, 9, s * 3) * .7 * live * (1 - F), z = (k, a) => { b[k + '_' + S].rotation.z = s * a * D; };
      const beat = n.beat; b['WingA_' + S].scale.setScalar(1 + W * .42); b['WingA_' + S].rotation.set(0, -s * (R * 62 - W * 6) * D, s * (-66 * F + 34 * W + beat - lag + shiver - 34 * R) * D, 'YXZ'); b['WingB_' + S].rotation.set(0, -s * R * 74 * D, s * (100 * F - 34 * W - beat * .5 + lag * .6 + 26 * R) * D, 'YXZ');
      z('WingC', -8 * F); b['W1a_' + S].rotation.set(0, -s * R * 30 * D, s * (-66 * F + 46 * W + beat * .3 + shiver) * D); z('W1b', -10 * F + 8 * W - beat * .2); z('W2a', -47 * F + 24 * W + beat * .2 + shiver * .7); z('W2b', -6 * F + 4 * W); z('W3a', -33 * F + 4 * W); z('W3b', -4 * F); z('Web', 50 * F - 26 * W - 10 * R);
    }
  }

  // ---- The coat: eleven chains of five links that fall, swing, meet his legs and drag ---------------------------------------------
  cloth(dt) {
    const hips = this.b.Hips, w = hips.matrixWorld, h0 = this.place.Hips, C = this.coat, held = this.flip; this.left = Math.min(.05, this.left + dt); if (this.gone) for (const c of C) for (const p of c) { p.p.copy(p.r).sub(h0).applyMatrix4(w); p.o.copy(p.p); } let steps = this.gone ? 12 : 0; if (!this.gone) while (this.left > .0083) { steps++; this.left -= 1 / 60; }
    const g = held ? 0 : -9.8 / 3600, stiff = [0, .27, .105, .048, .024, .014];
    for (let i = 0; i < steps; i++) {
      this.breeze = (this.breeze ?? 0) + 1 / 60; const gx = wave(this.breeze, 2.3) * this.wind * .0035, gz = (wave(this.breeze, 1.7, 3) - .5) * this.wind * .004;
      for (let c = 0; c < 11; c++) for (let j = 0; j < 6; j++) { const p = C[c][j]; v1.copy(p.r).sub(h0).applyMatrix4(w); if (!j) { p.o.copy(p.p); p.p.copy(v1); continue; }
        const px = p.p.x, py = p.p.y, pz = p.p.z, k = held ? .4 : stiff[j]; p.p.x += (px - p.o.x) * .966 + gx * (1 + .3 * Math.sin(c + this.breeze * 3)); p.p.y += (py - p.o.y) * .955 + g; p.p.z += (pz - p.o.z) * .966 + gz; p.o.set(px, py, pz); p.p.lerp(v1, k); }
      for (let r = 0; r < 2; r++) for (let c = 0; c < 11; c++) for (let j = 1; j < 6; j++) { const p = C[c][j], q = C[c][j - 1];
        if (c) { const o = C[c - 1][j], far = p.r.distanceTo(o.r) * SIZE, d = p.p.distanceTo(o.p) || 1e-4, want = clamp(d, far * .72, far * 1.3), m = (d - want) / d * .5; v1.copy(o.p).sub(p.p).multiplyScalar(m); p.p.add(v1); o.p.sub(v1); }
        if (!held) for (const f of this.feet) { if (!f.knee) continue; out(p.p, f.hip, f.knee, .112, .092, p.r, this.q.hips); out(p.p, f.knee, f.ank, .092, .078, p.r, this.q.hips); }
        v1.copy(p.p).sub(q.p); const d = v1.length() || 1e-4; p.p.copy(q.p).addScaledVector(v1, p.len / d); if (!held && p.p.y < this.y + .02) p.p.y = this.y + .02; }
    }
    for (let c = 0; c < 11; c++) { qp.copy(this.q.hips); for (let j = 0; j < 5; j++) { const a = C[c][j], q = C[c][j + 1], bone = this.b[`Coat${c}_${j}`]; v1.copy(q.r).sub(a.r).normalize(); v2.copy(q.p).sub(a.p).normalize().applyQuaternion(qa.copy(qp).invert()); bone.quaternion.setFromUnitVectors(v1, v2); qp.multiply(bone.quaternion); } }
  }

  // Bring his face to a point, by the hips and the back, without moving a foot
  lean(dt) {
    const { to, k = 1 } = this.face; this.b.Head.updateWorldMatrix(true, false); const at = v1.set(0, .02, .15).applyMatrix4(this.b.Head.matrixWorld); this.b.Head.getWorldDirection(v2); const e = v3.copy(to).sub(at).applyAxisAngle(Y, -this.yaw).divideScalar(SIZE), o = this.offs, r = dt * 2.6 * k;
    o.z = clamp(o.z + e.z * r, -.3, .34); o.x = clamp(o.x + e.x * r, -.2, .2); o.y = clamp(o.y - e.y * r * 60, -26, 34); this.miss = e.length();
  }
  /** The turn a hand needs for its fingers to point one way and its palm another. */
  palm(q, S, fingers, palm) { const s = SIDE[S]; frame(q, fingers, palm); return q.multiply(frame(qe, v6.set(s * .42, -.88, .22).normalize().clone(), v5.set(-s, 0, 0)).invert()); }
  /** Where a sound of his comes from. */
  /** Nothing of him is to be seen but his shadow. */
  set shade(on) { for (const m of this.mats) m.colorWrite = m.depthWrite = !on; }
  where(name) { const k = { claw: 'Foot_R', tap: 'Hand_R', scrape: 'Hand_R', knuckle: 'Hand_R', wing: 'WingB_R', wingopen: 'WingB_L', coat: 'Coat5_2', rope: 'Hand_L', bump: 'Hand_R' }[name] ?? 'Head'; return V().setFromMatrixPosition(this.b[k].matrixWorld); }
  // Every few seconds the neck does something a neck should not
  twitch(dt) { const w = this.tick; if ((w.at -= dt) < 0) { this.seed = this.seed * 16807 % 2147483647 || 1; const r = this.seed / 2147483647; w.at = w.to ? 1.6 + r * 5 : .12 + r * .5; w.to = w.to ? 0 : r > .5 ? 1 : -1; } w.k += (w.to - w.k) * (1 - Math.exp(-(w.to ? 34 : 7) * dt)); return w.k; }
}

// ---- Small tools ------------------------------------------------------------------------------------------------------------
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), v7 = V(), q3 = V(), qa = Q(), qb = Q(), qc = Q(), qp = Q(), qd = Q(), qe = Q(), m4 = new T.Matrix4();
const blend = (q, was, k) => { qd.copy(q); q.copy(was).slerp(qd, k); };
const euler = (o, x = 0, y = 0, z = 0) => o.rotation.set(x * D, y * D, z * D);
function spring(a, i, push, rest, k, c, dt) { a[i + 1] += ((rest - a[i]) * k - a[i + 1] * c + push * k) * dt; a[i] += a[i + 1] * dt; }
function frame(q, dir, pole) { v7.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize(); return q.setFromRotationMatrix(m4.makeBasis(v6.crossVectors(dir, v7), dir, v7)); }
// Two bones and a hinge. from, to and pole are in the world, a0 and b0 are the ways the bones point at rest, pole0 the hinge side at rest
function limb(parent, from, a, b, a0, b0, to, pole, pole0, upper, lower) {
  const way = v5.copy(to).sub(from), d = clamp(way.length(), Math.abs(a - b) + .01, a + b - .002); way.normalize(); const side = q3.copy(pole).addScaledVector(way, -pole.dot(way)).normalize(), c = (a * a + d * d - b * b) / (2 * a * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  const kx = way.x * c * a + side.x * s * a, ky = way.y * c * a + side.y * s * a, kz = way.z * c * a + side.z * s * a, sx = side.x, sy = side.y, sz = side.z; const ex = way.x * d - kx, ey = way.y * d - ky, ez = way.z * d - kz;
  const up = v5.set(kx, ky, kz).normalize(); frame(qd, up, q3.set(sx, sy, sz)); upper.copy(qd).multiply(frame(qe, a0, pole0).invert()); qd.copy(upper); const low = v5.set(ex, ey, ez).normalize(); frame(lower, low, q3.set(sx, sy, sz)); lower.multiply(frame(qe, b0, pole0).invert());
  lower.premultiply(qd.invert()); upper.premultiply(qe.copy(parent).invert());
}
// Push a point of cloth out of a leg, towards the side of the body it belongs to
function out(p, a, b, ra, rb, rest, hips) {
  const ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z, k = clamp(((p.x - a.x) * ax + (p.y - a.y) * ay + (p.z - a.z) * az) / (ax * ax + ay * ay + az * az), 0, 1), r = (ra + (rb - ra) * k) * SIZE; let dx = p.x - a.x - ax * k, dy = p.y - a.y - ay * k, dz = p.z - a.z - az * k; if (dx * dx + dy * dy + dz * dz > r * r) return;
  const o = v7.set(rest.x, 0, rest.z).normalize().multiplyScalar(.06).applyQuaternion(hips); dx += o.x; dz += o.z; const d = Math.hypot(dx, dy, dz) || 1; p.x = a.x + ax * k + dx / d * r; p.y = a.y + ay * k + dy / d * r; p.z = a.z + az * k + dz / d * r;
}
