// Everybody at the fair: thirteen people of a village in their best things, each with a mask of paper and paste he made himself. Two poses each, sewn and hung in art/crowd; what moves them is here. Built by tools/build-crowd.sh.
import * as T from 'three';
import { PEOPLE, STEPS } from './fair-map.js';
import { PI, UP, V, clamp, lerp, soft } from './kit.js';
import { dice } from './load.js';

const { abs, cos, exp, floor, hypot, max, min, sin, sqrt } = Math, UNIT = 1 / 2048, FINE = 126, KINDS = 9;
const PARENT = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', tail: 'chest', hem_f: 'pelvis', hem_l: 'pelvis', hem_b: 'pelvis', hem_r: 'pelvis' }; for (const s of 'lr') Object.assign(PARENT, { [`uarm_${s}`]: 'chest', [`larm_${s}`]: `uarm_${s}`, [`hand_${s}`]: `larm_${s}`, [`thigh_${s}`]: 'pelvis', [`calf_${s}`]: `thigh_${s}`, [`foot_${s}`]: `calf_${s}` });
/** What carries the thing he holds, and his hat: [on the steps, stopped]. null: the ground does */
const PROP = { lantern: ['hand_r', 'hand_r'], guitar: ['hand_r', 'chest'], basket: ['larm_l', 'larm_l'], jaguar: ['hand_r', 'hand_r'], cane: [null, null], cup: ['hand_r', 'hand_r'], seller: [null, 'chest'], candle: ['hand_r', 'hand_r'] }, HAT = { seller: ['chest', 'head'], hat: ['hand_r', 'hand_r'] };
/** The joined hands: from his wrist to where her palm lies in his, from her wrist to her palm, and how hers is turned against his: palm on palm, his fingers round the back of hers. From art/crowd/clasp.py */
const HIS = V(.0601, .0631, .0426), HERS = V(-.0465, -.0203, .0776), TURN = new T.Quaternion(-.2891, .9421, .0368, .1655);
const HEMS = ['hem_f', 'hem_l', 'hem_b', 'hem_r'], SIDES = ['l', 'r'].map((s, i) => ({ s, o: i ? -1 : 1, uarm: 'uarm_' + s, larm: 'larm_' + s, hand: 'hand_' + s, thigh: 'thigh_' + s, calf: 'calf_' + s, foot: 'foot_' + s })), REST = new T.Quaternion(), a_ = V(), b_ = V(), c_ = V(), d_ = V(), q_ = new T.Quaternion(), r_ = new T.Quaternion(), m_ = new T.Matrix4(), one = V(1, 1, 1), X = V(1, 0, 0);
/** Something slow that never repeats while anybody looks. -1..1 */
const drift = (t, k) => .5 * sin(t * .61 + k * 7.1) + .3 * sin(t * 1.07 + k * 3.7) + .2 * sin(t * 1.83 + k * 11.3), shiver = (t, k) => .6 * sin(t * 47 + k * 5) * sin(t * 7.3 + k) + .4 * sin(t * 61 + k * 9);
/** Running: how far a thigh is swung forward, how far its knee is bent, and how high the hip is above that foot */
const swings = p => .30 + .78 * sin(p), bends = p => .32 + 1.25 * max(0, cos(p - .25)) ** 1.3, stands = (J, p) => { const th = swings(p), low = th - bends(p); return J.foot_l.y + .13 * sin(clamp(-low * .7, 0, 1.2)) + J.thigh_l.distanceTo(J.calf_l) * cos(th) + J.calf_l.distanceTo(J.foot_l) * cos(low) + J.pelvis.y - J.thigh_l.y; };
/** Dancing: where a foot belongs, `ahead` seconds from now */
const home = (g, f, o, ahead, out) => { const x = o * .095, a = g.rotation.y + f.vy * ahead; return out.set(g.position.x + f.vx * ahead + x * cos(a) + .02 * sin(a), 0, g.position.z + f.vz * ahead - x * sin(a) + .02 * cos(a)); };

/** How each stuff looks from close by: the slope of its threads (r, g), how light (b), how rough (a). A piece of 64 mm each: cotton, wool, straw, skin, leather and wood, hair, light, the flecked shawl, pinstripe */
function weave() {
  const n = 128, roll = dice(11), R = new Float32Array(4096).map(roll), H = new Float32Array(n * n), L = new Float32Array(n * n), out = new Uint8Array(n * n * 4 * KINDS), at = (x, y, k = 0) => R[(x * 57 + y * 131 + k * 977) & 4095];
  const grain = (x, y, u, v, k) => { const p = n / u, q = n / v, i = floor(x / u), j = floor(y / v), a = soft(x / u - i, 0, 1), b = soft(y / v - j, 0, 1), i1 = (i + 1) % p, j1 = (j + 1) % q; return lerp(lerp(at(i, j, k), at(i1, j, k), a), lerp(at(i, j1, k), at(i1, j1, k), a), b); };
  const linen = (x, y) => { const i = x >> 2, j = y >> 2, a = sin((x % 4 + .5) * PI / 4) * (.7 + .5 * at(i, 3)), b = sin((y % 4 + .5) * PI / 4) * (.7 + .5 * at(5, j)); return (i + j) & 1 ? .25 * b + a : .25 * a + b; }, twill = (x, y) => .55 + .45 * cos((x + y) % 8 * PI / 4);
  const S = [.55, .5, .5, .19, .22, .7, 0, .5, .5], K = [
    (x, y) => { const h = linen(x, y); return [h, .84 + .18 * h + .05 * at(x >> 2, 1) + .05 * at(2, y >> 2)]; }, (x, y) => { const h = twill(x, y) + .6 * grain(x, y, 4, 4, 1); return [h, .74 + .26 * h]; }, (x, y) => { const h = grain(x, y, 2, 8, 2) + .5 * grain(x, y, 8, 2, 3); return [h, .78 + .30 * h]; },
    (x, y) => { const h = abs(grain(x, y, 4, 4, 4) - .5) * 2 + .5 * grain(x, y, 2, 2, 5); return [h, .94 + .09 * h]; }, (x, y) => { const h = grain(x, y, 2, 4, 6) * .5 + grain(x, y, 16, 16, 7); return [h, .86 + .18 * h]; }, (x, y) => { const h = grain(x, y, 64, 2, 8) + .6 * grain(x, y, 32, 1, 9); return [h, .55 + .56 * h]; }, () => [0, 1],
    (x, y) => { const h = linen(x, y), j = y >> 5, c = abs((x + (j & 1) * 8 + abs(y % 32 - 16) * .5) % 16 - 8), e = abs((y + 7 * at(x, 7)) % 32 - 16); return [h, .74 + .2 * h + 1.05 * soft(3.2 - c, 0, 1.6) * soft(12 - e, 0, 5) * (at(x >> 4, j, 3) > .22 ? 1 : .25)]; }, (x, y) => { const h = twill(x, y); return [h, .82 + .18 * h + (x % 32 > 14 && x % 32 < 17 ? .55 * (.6 + .6 * at(x, y)) : 0)]; }];
  for (let k = 0; k < KINDS; k++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [h, l] = K[k](x, y); H[y * n + x] = h; L[y * n + x] = l; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((k * n + y) * n + x) * 4, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[(y + 1) % n * n + x] - H[(y + n - 1) % n * n + x]; out[o] = clamp(.5 - dx * S[k] * .5, 0, 1) * 255; out[o + 1] = clamp(.5 - dy * S[k] * .5, 0, 1) * 255; out[o + 2] = clamp(L[y * n + x] * .5, 0, 1) * 255; out[o + 3] = 255; }
  }
  const t = new T.DataArrayTexture(out, n, n, KINDS); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Cloth, skin, straw and tin in one: which it is stands in the points' colour. on: how bright the lantern or the candle is; tin: how far the metal around a flame is held back */
function stuff(tex, threads, tin = 0) {
  const m = new T.MeshStandardMaterial({ map: tex['j-crowd'], normalMap: tex['j-crowd_n'], vertexColors: true, side: T.DoubleSide }), u = m.userData.u = { uWeave: { value: threads }, uOn: { value: 0 }, uFace: { value: .02 }, uFlick: { value: 1 }, uTin: { value: tin } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 shade; flat varying float vKind; varying vec2 vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = floor( color.a * 255. + .5 ); vShade = shade.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler2DArray uWeave; uniform float uOn, uFace, uFlick, uTin; flat varying float vKind; varying vec2 vShade; const float ROUGH[ 9 ] = float[ 9 ]( .93, .95, .70, .56, .52, .46, .3, .90, .93 );`)
      .replace('#include <map_fragment>', `vec4 gW = texture( uWeave, vec3( vMapUv * ${FINE}., vKind ), .7 ); int gKind = int( vKind ); vec2 gF = fwidth( vMapUv ) * ${FINE * 128}.; if ( gKind < 7 ) gW = mix( gW, textureLod( uWeave, vec3( .5, .5, vKind ), 7. ), smoothstep( 1., 3.5, max( gF.x, gF.y ) ) ); /* threads too fine for the screen would show as a grid of its own */ diffuseColor *= texture2D( map, vMapUv ); diffuseColor.rgb *= gW.b * 2.;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif ( gKind == 3 ) diffuseColor.rgb *= mix( 1., uFace, vShade.y ); if ( gKind == 6 ) diffuseColor.rgb *= .35;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ROUGH[ gKind ];')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2. - 1.; mapN.xy += ( gW.xy * 2. - 1. ) * mapN.z; normal = normalize( tbn * mapN );')
      .replace('#include <aomap_fragment>', '{ float o = gl_FrontFacing || gKind > 2 && gKind < 7 ? vShade.x : vShade.y; reflectedLight.indirectDiffuse *= o * o; reflectedLight.indirectSpecular *= o * o; reflectedLight.directDiffuse *= mix( .1, 1., smoothstep( .0, .6, o ) ); }\nif ( gKind < 3 || gKind > 6 ) reflectedLight.directSpecular = min( reflectedLight.directSpecular, reflectedLight.directDiffuse * .05 / max( diffuseColor.rgb, vec3( .02 ) ) ); /* seen along its folds cloth would gleam like brass */\nif ( gKind == 4 ) { vec3 d = reflectedLight.directDiffuse; reflectedLight.directDiffuse /= 1. + uOn * uTin * max( d.r, max( d.g, d.b ) ); reflectedLight.directSpecular /= 1. + uOn * uTin * reflectedLight.directSpecular; }\nif ( gKind == 3 ) reflectedLight.directSpecular *= mix( 1., uFace, vShade.y ); /* the story\'s light stands a hand away from the tin around the flame: it must not turn white */')
      .replace('#include <emissivemap_fragment>', 'if ( gKind == 4 ) totalEmissiveRadiance += uOn * uFlick * vShade.y * vec3( 1., .47, .13 ) * 1.5; if ( gKind == 6 ) { float f = abs( dot( normalize( vViewPosition ), normal ) ); totalEmissiveRadiance += uOn * uFlick * ( vec3( 1., .40, .09 ) * .9 + vec3( 1., .60, .22 ) * 7. * pow( f, 6. ) ); }');
  };
  m.customProgramCacheKey = () => 'crowd'; return m;
}
/** Painted paper: the brush went over one side, the newspaper shows on the other. In the relief's blue lies how rough it is */
function paper(tex) {
  const m = new T.MeshStandardMaterial({ map: tex['j-crowd-mask'], normalMap: tex['j-crowd-mask_n'], side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nbool gOut = fract( vMapUv.x * 4. ) > .77; /* a fin, an ear: painted beside the face, one thin sheet, and the paint comes through it */ if ( ! gl_FrontFacing ) diffuseColor.rgb = mix( vec3( .150, .112, .070 ) * ( .72 + .28 * step( .4, fract( vMapUv.y * 410. ) ) ), diffuseColor.rgb, gOut ? .55 : 0. );')
      .replace('#include <roughnessmap_fragment>', 'vec3 gN = texture2D( normalMap, vNormalMapUv ).xyz; float roughnessFactor = gl_FrontFacing ? gN.b : .95;')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3( gN.xy * 2. - 1., 0. ); mapN.z = sqrt( max( .06, 1. - dot( mapN.xy, mapN.xy ) ) ); normal = normalize( tbn * mapN );')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gl_FrontFacing || gOut ? 1.6 : .45; /* in the dark square the masks are what one finds first. Dark is only the inside */\nvec3 gD = reflectedLight.directDiffuse; reflectedLight.directDiffuse /= 1. + .6 * max( gD.r, max( gD.g, gD.b ) ); /* a candle under the chin: the paint stays to be seen */');
  };
  m.customProgramCacheKey = () => 'crowd-paper'; return m;
}
/** The points of one or two poses, and which way they look: worked out from the points that lie on each other */
function shapes(g) {
  const at = g.attributes, P = [at.position, at._there].filter(Boolean), n = at.position.count, I = g.index, seen = new Map(), w = new Uint32Array(n), xyz = P.map(p => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = p.getX(i); o[i * 3 + 1] = p.getY(i); o[i * 3 + 2] = p.getZ(i); } return o; });
  for (let i = 0; i < n; i++) { let k = ''; for (const o of xyz) k += `${o[i * 3]},${o[i * 3 + 1]},${o[i * 3 + 2]};`; if (!seen.has(k)) seen.set(k, i); w[i] = seen.get(k); }
  return xyz.map((o, side) => {
    const N = new Float32Array(n * 3), nor = new Float32Array(n * 3); for (let t = 0; t < I.count; t += 3) { const [i, j, k] = [0, 1, 2].map(c => I.getX(t + c) * 3), ax = o[j] - o[i], ay = o[j + 1] - o[i + 1], az = o[j + 2] - o[i + 2], bx = o[k] - o[i], by = o[k + 1] - o[i + 1], bz = o[k + 2] - o[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const c of [i, j, k]) { const e = w[c / 3] * 3; N[e] += x; N[e + 1] += y; N[e + 2] += z; } }
    for (let i = 0; i < n; i++) { const e = w[i] * 3, l = hypot(N[e], N[e + 1], N[e + 2]) || 1; for (let c = 0; c < 3; c++) nor[i * 3 + c] = l === 1 && !N[e + c] ? +(c === 1) : N[e + c] / l; }
    for (let i = 0; i < n * 3; i++) o[i] *= UNIT; const q = new T.BufferGeometry(); q.setIndex(I); q.setAttribute('position', new T.BufferAttribute(o, 3)); q.setAttribute('normal', new T.BufferAttribute(nor, 3)); for (const k of ['uv', 'color', 'skinIndex', 'skinWeight']) if (at[k]) q.setAttribute(k, at[k]);
    if (at._shade) { const s = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { s[i * 4] = (side ? at._shade.getY(i) : at._shade.getX(i)) * 255; s[i * 4 + 1] = (side ? at._shade.getW(i) : at._shade.getZ(i)) * 255; } q.setAttribute('shade', new T.BufferAttribute(s, 4, true)); }
    return q;
  });
}
const shadowed = o => { o.castShadow = o.receiveShadow = true; return o; };
export class Crowd {
  static needs = { models: ['j-crowd'], tex: ['j-crowd', 'j-crowd_n', 'j-crowd-mask', 'j-crowd-mask_n'] };
  constructor({ models, tex }) {
    const all = models['j-crowd'].scene, meta = all.getObjectByName('crowd').userData, threads = weave(), painted = paper(tex); this.meta = meta; this.g = new T.Group(); this.t = 0; this.grips = 0; this.shakes = {}; this.lights = { lantern: 0, jaguar: 0, candle: 0 }; this.who = {}; this.p_ = V();
    for (const { id } of PEOPLE) {
      const p = meta.people[id], [photo, frozen] = shapes(all.getObjectByName(id).geometry), g = new T.Group(), mesh = shadowed(new T.SkinnedMesh(photo, stuff(tex, threads, id === 'lantern' || id === 'jaguar' ? 10 : 0))), bones = meta.bones.map(n => { const b = new T.Bone(); b.name = n; return b; }), b = Object.fromEntries(bones.map(o => [o.name, o]));
      for (const n in PARENT) b[PARENT[n]].add(b[n]); g.add(b.pelvis, mesh); mesh.bind(new T.Skeleton(bones), m_.identity()); mesh.boundingSphere = new T.Sphere(V(0, .95, 0), id === 'seller' ? 2 : 1.35); g.visible = false; this.g.add(g);
      const rest = {}; for (const how of ['photo', 'frozen']) { const q = p.poses[how] ?? p.poses.photo, j = q.j.map(v => V(...v)), J = Object.fromEntries(meta.bones.map((n, i) => [n, j[i]])), f = q.head.turn, glow = q.glow && V(...q.glow).sub(J.prop); rest[how] = { j, J, glow, hang: q.hang && { at: V(...q.hang[0]), q: new T.Quaternion(...q.hang[1]), root: V(...q.hang[2]) }, wheels: q.wheels?.map(([c, d], i, l) => ({ on: i === l.length - 1 ? 'hand_l' : 'prop', at: V(...c).sub(J[i === l.length - 1 ? 'hand_l' : 'prop']), q: new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...d).normalize()) })), turn: new T.Quaternion().setFromRotationMatrix(m_.set(f[0], f[1], f[2], 0, f[3], f[4], f[5], 0, f[6], f[7], f[8], 0, 0, 0, 0, 1)), geo: how === 'photo' ? photo : frozen ?? photo }; }
      const band = new T.Group(), face = new T.Group(); band.add(face); b.head.add(band); // the mask turns about the back of his head, where the string sits
      const [worn, loose] = shapes(all.getObjectByName('mask-' + id).geometry), mask = shadowed(new T.Mesh(worn, painted)); face.add(mask); // loose: the string hangs behind it when nobody wears it
      this.who[id] = { id, g, mesh, bones, b, rest, band, face, mask, worn, loose, touch: meta.masks['mask-' + id].touch, how: null, pose: rest.photo, lift: 0, run: 0, seed: Object.keys(this.who).length * 1.37 + .4, still: 0, alive: 0, feet: null, high: p.poses.photo.head.at[1], fall: { p: V(), v: V(), w: V(), q: new T.Quaternion(), t: 0, since: 0, on: false } };
    }
    const lamp = this.lantern = new T.Group(); lamp.visible = false; lamp.add(this.lamp = shadowed(new T.Mesh(shapes(all.getObjectByName('lamp').geometry)[0], stuff(tex, threads, 10)))); this.g.add(lamp);
    this.pinwheels(); this.mothersHand(all.getObjectByName('hand').geometry, painted);
  }
  pinwheels() { // four blades of painted tin, each bent over to the middle
    const p = [], n = [], c = [], q = V(), r = V(), s = V(), red = [.34, .05, .04], tin = [.30, .29, .27], put = (a, b, d, col) => { q.subVectors(b, a); r.subVectors(d, a); s.crossVectors(q, r).normalize(); for (const v of [a, b, d]) { p.push(v.x, v.y, v.z); n.push(s.x, s.y, s.z); c.push(...col); } };
    for (let i = 0; i < 4; i++) { const at = (a, d, z) => V(cos(a + i * PI / 2) * d, sin(a + i * PI / 2) * d, z), o = V(0, 0, .002), tip = at(0, .062, .002), side = at(PI / 4, .078, .004), mid = at(.62, .046, .020), over = at(.9, .012, .014); put(o, tip, mid, red); put(tip, side, mid, red); put(mid, side, over, tin); put(o, mid, over, tin); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const w = this.wheels = shadowed(new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .42, metalness: .35 }), this.who.seller.rest.photo.wheels.length)); w.frustumCulled = false; const k = new T.Color(); for (let i = 0; i < w.count; i++) w.setColorAt(i, k.setRGB(...[[1, 1, 1], [.25, 1.6, 4], [1.1, 4, 1], [.5, 2.6, .8]][i % 4])); this.g.add(w); this.spin = 0;
  }
  /** Her right hand twice, lying there and holding on: grips is how far from the one to the other */
  mothersHand(geometry, m) {
    const [lies, holds] = shapes(geometry); this.hand = new T.Group(); this.hand.visible = false; this.hand.add(this.palm = shadowed(new T.Mesh(lies, m))); this.g.add(this.hand);
    this.grip = ['position', 'normal'].map(k => ({ at: lies.attributes[k], a: lies.attributes[k].array.slice(), b: holds.attributes[k].array })); this.held = 0;
  }
  holds(k) { if (k === this.held) return; this.held = k; for (const { at, a, b } of this.grip) { for (let i = 0; i < a.length; i++) at.array[i] = lerp(a[i], b[i], k); at.needsUpdate = true; } }
  /** The bones of one pose */
  stands(w, how) {
    const r = w.pose = w.rest[how] ?? w.rest.photo, k = +(how === 'frozen'), carry = (n, on) => { const b = w.b[n], to = on ? w.b[on] : w.g; if (b.parent !== to) to.add(b); return on; }, on = { ...PARENT, prop: carry('prop', PROP[w.id]?.[k] ?? null), hat: carry('hat', HAT[w.id]?.[k] ?? 'head'), hem_f: carry('hem_f', w.id === 'jaguar' ? 'chest' : 'pelvis') }; w.mesh.geometry = r.geo;
    this.meta.bones.forEach((n, i) => { const b = w.bones[i]; b.quaternion.identity(); b.position.copy(r.j[i]); if (on[n]) b.position.sub(r.J[on[n]]); w.mesh.skeleton.boneInverses[i].makeTranslation(-r.j[i].x, -r.j[i].y, -r.j[i].z); });
    w.band.position.set(0, .085, -.088).applyQuaternion(r.turn); w.band.quaternion.copy(r.turn); w.feet = null;
  }
  wears(w) { w.fall.on = false; w.mask.geometry = w.worn; w.band.add(w.face); w.face.position.set(0, -.012, .190); w.face.quaternion.identity(); }
  put(id, how) {
    const p = PEOPLE.find(p => p.id === id), w = this.who[id]; w.how = how; w.lift = w.run = w.still = w.flies = 0; w.g.visible = !!how && (how !== 'frozen' || !!p.frozen); this.wears(w); if (!w.g.visible) return; this.stands(w, how); w.alive = how === 'photo' ? .3 : .1;
    if (how === 'photo') { const [z, y] = STEPS.rows[p.photo[1]]; w.g.position.set(p.photo[0], y, z); w.g.rotation.y = p.photo[2]; } else { w.g.position.set(p.frozen[0], 0, p.frozen[1]); w.g.rotation.y = p.frozen[2]; }
  }
  /** With a place: somebody stands there now. Without one: where his light is, or his mask. */
  at(id, x, y, z, yaw) {
    const w = this.who[id]; if (x === undefined) { if (!w.pose.glow) { w.face.updateWorldMatrix(true, false); return this.p_.setFromMatrixPosition(w.face.matrixWorld); } w.b.prop.updateWorldMatrix(true, false); return this.p_.copy(w.pose.glow).applyMatrix4(w.b.prop.matrixWorld); }
    if (w.g.visible) { const far = hypot(x - w.g.position.x, z - w.g.position.z); w.alive = 1; if (far > .5) w.feet = null; else if (far > 1e-5 && (id === 'he' || id === 'she')) w.turns = .12; } w.g.position.set(x, y, z); w.g.rotation.y = yaw;
  }
  lifts(id, k) { this.who[id].lift = k; }
  mask(id) { return this.who[id].face; }
  runs(m) { this.who.jaguar.run = m; }
  falls(id) {
    const w = this.who[id], f = w.fall; w.face.updateWorldMatrix(true, false); w.face.matrixWorld.decompose(f.p, f.q, a_); w.g.visible = false; w.how = null; w.mask.geometry = w.loose; this.g.add(w.face); w.face.position.copy(f.p); w.face.quaternion.copy(f.q);
    f.v.set(.12 * sin(w.seed * 9), 0, .22 + .1 * sin(w.seed * 5)); f.w.set(1.6 + .8 * sin(w.seed * 7), .7 * sin(w.seed * 3), 1.1 * sin(w.seed * 11)); f.t = f.since = 0; f.on = true;
  }
  /** A paper mask on the way down: ten places that can touch, and the ground pushes back at each of them */
  tumbles(w, dt) {
    const f = w.fall; let floor_ = 0; for (const r of STEPS.rows) if (abs(r[0] - f.p.z) < .36) floor_ = max(floor_, r[1]); floor_ += .003; f.t += dt;
    for (let left = min(dt, .1); left > 1e-6; left -= 1 / 240) {
      const h = min(left, 1 / 240); f.v.y -= 9.8 * h; f.v.multiplyScalar(1 - .35 * h); f.w.multiplyScalar(1 - min(14, .6 + 1.3 * max(0, f.t - .8) ** 2) * h).clampLength(0, 15); f.p.addScaledVector(f.v, h); const s = f.w.length(); if (s > 1e-5) f.q.premultiply(q_.setFromAxisAngle(a_.copy(f.w).divideScalar(s), s * h));
      for (const c of w.touch) { a_.set(c[0], c[1], c[2]).applyQuaternion(f.q); const deep = floor_ - f.p.y - a_.y; if (deep <= 0) continue; f.p.y += deep * .3; b_.crossVectors(f.w, a_).add(f.v); if (b_.y > 0) continue; const j = -(1 + (b_.y < -.55 ? .38 : 0)) * b_.y / (1 + 190 * (a_.x * a_.x + a_.z * a_.z)); f.v.y += j; f.w.x += 190 * -a_.z * j; f.w.z += 190 * a_.x * j; const v = hypot(b_.x, b_.z); if (v > 1e-4) { const k = min(.55 * j, v / (1 + 190 * a_.lengthSq())) / v; c_.set(-b_.x * k, 0, -b_.z * k); f.v.add(c_); f.w.addScaledVector(d_.crossVectors(a_, c_), 190); } }
    }
    if (f.t - f.since > .2) { // it lies when it is slow and what touches the ground goes all the way round its middle
      f.since = f.t; const a = this.round ??= []; a.length = 0; for (const c of w.touch) { a_.set(c[0], c[1], c[2]).applyQuaternion(f.q); if (floor_ - f.p.y - a_.y > -.004) a.push(Math.atan2(a_.x, a_.z)); } a.sort((p, q) => p - q);
      let gap = a.length ? a[0] + 2 * PI - a.at(-1) : 9; for (let i = 1; i < a.length; i++) gap = max(gap, a[i] - a[i - 1]); if (f.t > 6 || (gap < PI && f.v.lengthSq() < .02 && f.w.lengthSq() < .5)) f.on = false;
    }
    w.face.position.copy(f.p); w.face.quaternion.copy(f.q);
  }
  update(dt) {
    const t = this.t += dt; for (const id in this.who) { const w = this.who[id]; if (w.fall.on) this.tumbles(w, dt); if (!w.g.visible) continue; w.still += dt; this.lives(w, t, dt); if (w.run) this.flees(w); else if (w.turns > 0) { w.turns -= dt; this.waltzes(w, dt); } if (w.pose.hang) this.braids(w, dt); } this.clasp();
    for (const id in this.lights) { const u = this.who[id].mesh.material.userData.u; u.uOn.value = this.lights[id] ?? 0; u.uFlick.value = .93 + .07 * sin(t * 13 + id.length) * sin(t * 7.7); } this.lamp.material.userData.u.uOn.value = 1; this.lamp.material.userData.u.uFlick.value = .92 + .08 * sin(t * 13) * sin(t * 7.7);
    const s = this.who.seller; this.wheels.visible = s.g.visible; if (s.g.visible) { this.spin += dt * (s.how === 'photo' ? 2.4 : 1.5) * (1 + .7 * drift(t, 3)); s.g.updateWorldMatrix(true, true); for (let i = 0; i < s.pose.wheels.length; i++) { const o = s.pose.wheels[i], b = s.b[o.on]; b.matrixWorld.decompose(a_, q_, b_); a_.copy(o.at).applyMatrix4(b.matrixWorld); q_.multiply(o.q).multiply(r_.setFromAxisAngle(c_.set(0, 0, 1), this.spin * (.6 + .23 * (i % 5)) + i * 1.7)); this.wheels.setMatrixAt(i, m_.compose(a_, q_, one)); } this.wheels.instanceMatrix.needsUpdate = true; }
    if (this.hand.visible) this.holds(clamp(this.grips + .03 * this.grips * shiver(t, 3), 0, 1.05));
  }
  /** Breath, weight, a look to the side; and what fear does to knees and hands */
  lives(w, t, dt) {
    const { b, seed: s } = w, k = this.shakes[w.id] ?? 0, a = w.alive, T_ = t + s * 9, S = shiver(t, s), breath = sin(T_ * 1.45) * (.25 + .75 * a) * .011, side = drift(T_ * .8, s) * a, swing = exp(-w.still * .45) * (w.how === 'frozen' ? 1 : .2), look = a * .30 * soft(abs(drift(T_ * .55, s + 2)), .15, .6) * Math.sign(drift(T_ * .55, s + 2));
    b.pelvis.position.copy(w.pose.J.pelvis); b.pelvis.position.x += .016 * side; b.pelvis.quaternion.identity(); b.pelvis.rotation.set(0, .03 * side, .018 * side); b.thigh_l.rotation.set(.010 * k * shiver(t, s + 3), 0, -.036 * side); b.thigh_r.rotation.copy(b.thigh_l.rotation); b.calf_l.rotation.x = .022 * k * S; b.calf_r.rotation.x = .022 * k * shiver(t, s + 1); b.foot_l.rotation.set(0, 0, .018 * side); b.foot_r.rotation.set(0, 0, .018 * side);
    b.spine.rotation.set(-breath * .5 + .012 * a * drift(T_, s + 4), .02 * side, -.024 * side); b.chest.rotation.set(-breath, .05 * a * drift(T_ * .7, s + 5) + .3 * look, -.012 * side + .004 * k * S); b.neck.rotation.set(breath * .8, .3 * look, 0); b.head.rotation.set(breath * .7 + .05 * a * drift(T_ * .9, s + 6) + .008 * k * S, .7 * look + .012 * k * shiver(t, s + 5), .04 * a * drift(T_ * .5, s + 7));
    for (const { o, uarm, larm, hand } of SIDES) { b[uarm].rotation.set(breath * .5 + .03 * a * drift(T_ * .8, s + 8 * o), 0, o * (.4 * breath + .02 * a * drift(T_ * .6, s + 9 * o))); b[larm].rotation.set(-.05 * a * drift(T_ * .9, s + 10 * o) + .012 * k * shiver(t, s + 6 * o), 0, 0); b[hand].rotation.set(.07 * a * drift(T_ * 1.1, s + 11 * o) + .035 * k * shiver(t, s + 7 * o), 0, .03 * k * shiver(t, s + 8 * o)); }
    const sw = swing * sin(w.still * 4.3), air = .5 + .5 * drift(t * .5, s); for (let i = 0; i < 4; i++) b[HEMS[i]].rotation.set(.030 * sw + .010 * air * sin(t * 1.9 + i * 1.6 + s), 0, .026 * sw + .009 * air * sin(t * 1.6 + i * 1.3 + s) + .03 * side); b.tail.rotation.set(.09 * sw + .025 * air * sin(t * 1.7 + s), 0, .06 * sw + .02 * air * sin(t * 1.3 + s * 2)); // the evening moves the cloth a little
    if (PROP[w.id] && w.pose.glow && w.id !== 'candle') b.prop.rotation.set(.05 * a * sin(T_ * 2.1) + .10 * sw + .16 * k * shiver(t * .55, s + 12), 0, .05 * a * sin(T_ * 1.7 + 1) + .07 * sw + .20 * k * shiver(t * .5, s + 13)); else if (w.id === 'basket') b.prop.rotation.set(.03 * a * sin(T_ * 1.9) + .05 * k * S, 0, .03 * a * sin(T_ * 1.6)); else b.prop.rotation.set(.012 * k * S, 0, .012 * k * shiver(t, s + 14));
    // the mask stays in his claw while the head behind it turns away
    const l = w.lift, u = w.mesh.material.userData.u; u.uFace.value = lerp(.02, .5, soft(l, .1, .8)); if (l > 0) { b.neck.rotation.y += .30 * l; b.neck.rotation.x += .10 * l; q_.setFromEuler(b.head.rotation); b.head.rotation.y += .62 * l; b.head.rotation.x += .16 * l; b.head.rotation.z -= .12 * l; r_.copy(b.head.quaternion).invert().multiply(q_); w.band.quaternion.copy(r_).multiply(w.pose.turn).multiply(q_.setFromAxisAngle(X, -l * .873)); } else w.band.quaternion.copy(w.pose.turn);
    if (b.hat.parent === b.head) { const { J, turn } = w.pose, h = b.hat; h.position.subVectors(J.hat, J.head); h.quaternion.identity(); if (l > 0) { h.quaternion.copy(r_).multiply(turn).multiply(q_.setFromAxisAngle(X, -1.4 * l)).multiply(q_.copy(turn).invert()); h.position.sub(w.band.position).applyQuaternion(h.quaternion).add(w.band.position); } } // the mask pushes his hat off his forehead and down his back
  }
  /** Turns a bone so that the next one lies that way, seen from the whole person. up: how the bone above it is turned */
  aim(w, bone, next, way, up, out) { a_.subVectors(w.pose.J[next], w.pose.J[bone]).normalize(); out.setFromUnitVectors(a_, b_.copy(way).normalize()); w.b[bone].quaternion.copy(q_.copy(up).invert()).multiply(out); }
  /** Two bones, A and B, that reach from a place to another one, in his own measures; what is between them bends towards `pole`. -> how the lower one is turned */
  reach(w, A, B, C, from, to, pole, up) {
    const J = w.pose.J, T1 = this.T1 ??= new T.Quaternion(), T2 = this.T2 ??= new T.Quaternion(), way = this.way_ ??= V(), L1 = J[A].distanceTo(J[B]), L2 = J[B].distanceTo(J[C]);
    way.subVectors(to, from); const d = min(way.length(), (L1 + L2) * .998), k = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = sqrt(max(0, L1 * L1 - k * k)); way.normalize(); pole.addScaledVector(way, -pole.dot(way)).normalize().multiplyScalar(h).addScaledVector(way, k); (this.d2_ ??= V()).copy(way).multiplyScalar(d).sub(pole); this.aim(w, A, B, pole, up, T1); this.aim(w, B, C, this.d2_, T1, T2); return T2;
  }
  /** Hip, knee and foot for a place where the foot shall be */
  leg(w, { thigh, calf, foot }, to, pitch, out) {
    const P = w.b.pelvis.quaternion, hip = this.hip_ ??= V(); hip.copy(w.b[thigh].position).applyQuaternion(P).add(w.b.pelvis.position); const low = this.reach(w, thigh, calf, foot, hip, to, (this.knee_ ??= V()).set(out, 0, 1), P); w.b[foot].quaternion.copy(q_.copy(low).invert()).multiply((this.T3 ??= new T.Quaternion()).setFromAxisAngle(X, pitch));
  }
  /** Her right hand lies in his left one, however the two of them sway */
  clasp() {
    const h = this.who.he, w = this.who.she, b = w.b; if (!h.g.visible || !w.g.visible || h.how !== 'frozen' || w.how !== 'frozen' || h.g.position.distanceTo(w.g.position) > .7) return;
    h.g.updateWorldMatrix(true, true); w.g.updateWorldMatrix(true, true); const Q = (this.Q_ ??= new T.Quaternion()).copy(w.g.quaternion).invert().multiply(h.b.hand_l.getWorldQuaternion(r_)).multiply(TURN), to = w.g.worldToLocal(h.b.hand_l.localToWorld((this.to_ ??= V()).copy(HIS))).sub(a_.copy(HERS).applyQuaternion(Q)), from = w.g.worldToLocal(b.uarm_r.getWorldPosition(this.hip_ ??= V())), C = (this.C_ ??= new T.Quaternion()).copy(b.pelvis.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion);
    b.hand_r.quaternion.copy(this.reach(w, 'uarm_r', 'larm_r', 'hand_r', from, to, (this.knee_ ??= V()).set(-.3, -1, -.3), C)).invert().multiply(Q);
  }
  /** Her braids fly while she turns and hang when she stands, and swing from where they grow */
  braids(w, dt) {
    const { at, q, root } = w.pose.hang, b = w.b.tail; w.flies += (+(w.turns > 0) - w.flies) * (1 - exp(-5 * dt)); q_.copy(b.quaternion); b.position.lerpVectors(at, w.pose.J.tail, w.flies).sub(root).applyQuaternion(q_).add(root).sub(w.pose.J.chest); b.quaternion.copy(q).slerp(r_.identity(), w.flies).premultiply(q_);
  }
  /** The couple: one foot stays where it stands while the other one goes. Everything else hangs on that */
  waltzes(w, dt) {
    const g = w.g, y = g.rotation.y, o = w.id === 'he' ? 1 : -1, s = sin(y), c = cos(y), f = w.feet ??= { l: { p: V(), from: V(), k: 1, up: 0 }, r: { p: V(), from: V(), k: 1, up: 0 }, x: g.position.x, z: g.position.z, y, vx: 0, vz: 0, vy: 0, next: o > 0 ? 'l' : 'r', since: 0, new: true }, e = 1 - exp(-10 * dt);
    if (dt > 1e-5) { let turn = y - f.y; turn -= 2 * PI * Math.round(turn / (2 * PI)); f.vx += ((g.position.x - f.x) / dt - f.vx) * e; f.vz += ((g.position.z - f.z) / dt - f.vz) * e; f.vy += (turn / dt - f.vy) * e; f.x = g.position.x; f.z = g.position.z; f.y = y; } f.since += dt; const speed = hypot(f.vx, f.vz), long = clamp(.42 - .09 * speed, .22, .42);
    if (f.new) for (const q of SIDES) { home(g, f, q.o, .1, f[q.s].p); f[q.s].k = 1; } f.new = false; const n = f[f.next], far = home(g, f, f.next === 'l' ? 1 : -1, 0, a_).distanceTo(n.p); if (f.l.k >= 1 && f.r.k >= 1 && (far > .15 || f.since > .62)) { n.k = 0; n.from.copy(n.p); f.since = 0; f.next = f.next === 'l' ? 'r' : 'l'; }
    for (const q of SIDES) { const p = f[q.s]; p.up = 0; if (p.k < 1) { p.k = min(1, p.k + dt / long); const k = p.k * p.k * (3 - 2 * p.k); home(g, f, q.o, (1 - p.k) * long + .5 * long, a_); p.p.lerpVectors(p.from, a_, k); p.up = sin(p.k * PI); } }
    const rise = .012 * cos(this.t * 4.5), lean = .035 * sin(this.t * 3 + .6); w.b.pelvis.position.copy(w.pose.J.pelvis); w.b.pelvis.position.y += -.022 + rise - g.position.y * .5; w.b.pelvis.quaternion.identity(); w.b.spine.rotation.set(0, 0, -o * lean); w.b.chest.rotation.set(-.02, 0, -o * lean * .4); w.b.head.rotation.set(-.03, o * .10 + .08 * sin(this.t * 1.1), o * lean);
    for (const q of SIDES) { const { p, up } = f[q.s], x = p.x - g.position.x, z = p.z - g.position.z; this.leg(w, q, (this.f_ ??= V()).set(x * c - z * s, .088 + .055 * up - g.position.y, x * s + z * c), .45 * up, q.o * .18); }
    const lx = f.vx * c - f.vz * s, lz = f.vx * s + f.vz * c, flare = clamp(abs(f.vy) / 3, 0, 1); for (let i = 0; i < 4; i++) { const a = i * PI / 2, wave = .04 * sin(this.t * 6.2 + i * 1.7); w.b[HEMS[i]].rotation.set(lz * .10 - .06 * (flare - .5) * cos(a) + wave, 0, -lx * .10 + .06 * (flare - .5) * sin(a) + wave * .7); } w.b.tail.rotation.set(.09 * sin(this.t * 3.1) + clamp(lz * .10, -.12, .14), 0, -.10 * sin(this.t * 2.6) - clamp(lx * .10, -.2, .2));
  }
  /** He runs, m metres so far. Two steps in 2.1 m */
  flees(w) {
    const m = w.run, p = m / 2.1 * 2 * PI, b = w.b, k = soft(m, 0, .8), J = w.pose.J, T1 = this.T1 ??= new T.Quaternion(), T2 = this.T2 ??= new T.Quaternion(), T3 = this.T3 ??= new T.Quaternion(), P = b.pelvis.quaternion;
    b.pelvis.position.copy(J.pelvis); b.pelvis.position.y += k * (max(J.pelvis.y - .055 + .045 * abs(sin(p + .5)), stands(J, p), stands(J, p + PI)) - J.pelvis.y); /* never lower than the leg he stands on */ b.pelvis.rotation.set(.12 * k, .14 * sin(p) * k, 0); b.spine.rotation.set(.12 * k, -.10 * sin(p) * k, 0); b.chest.rotation.set(.10 * k, -.16 * sin(p) * k, 0); b.neck.rotation.set(-.10 * k, 0, 0); b.head.rotation.set(-.12 * k, .10 * sin(m * 1.3) * k, 0);
    for (const { o, thigh, calf, foot } of SIDES) { const at = o > 0 ? p : p + PI, th = swings(at), low = th - bends(at); d_.set(0, -cos(th), sin(th)); this.aim(w, thigh, calf, d_, P, T1); b[thigh].quaternion.slerp(REST, 1 - k); d_.set(0, -cos(low), sin(low)); this.aim(w, calf, foot, d_, T1, T2); b[calf].quaternion.slerp(REST, 1 - k); b[foot].quaternion.copy(q_.copy(T2).invert()).multiply(T3.setFromAxisAngle(X, clamp(-low * .7, -.5, 1.2))).slerp(REST, 1 - k); }
    q_.copy(P).multiply(b.spine.quaternion).multiply(b.chest.quaternion); const C = (this.C_ ??= new T.Quaternion()).copy(q_); for (const { o, uarm, larm, hand } of SIDES) { const go = -o * sin(p), a = -.15 + .75 * go, e = 1.35 + .25 * go; d_.set(o * .28, -cos(a), sin(a)); this.aim(w, uarm, larm, d_, C, T1); b[uarm].quaternion.slerp(REST, 1 - k); d_.set(-o * .10, -cos(a + e), sin(a + e)); this.aim(w, larm, hand, d_, T1, T2); b[larm].quaternion.slerp(REST, 1 - k); }
    b.tail.rotation.set((.55 + .18 * sin(p * 2)) * k, 0, .15 * sin(p) * k); b.hem_f.rotation.set((-.72 - .12 * sin(p * 2 + 1)) * k, 0, .06 * sin(p) * k); b.hem_b.position.y = J.hem_b.y - J.pelvis.y + .12 * k; /* the seat of his trousers, drawn up between his legs */ b.prop.quaternion.copy(q_.copy(T2).invert()).slerp(r_.identity(), 1 - k).multiply(r_.setFromAxisAngle(X, .75 * sin(p * 1.0 + .6) * k)).multiply(r_.setFromAxisAngle(c_.set(0, 0, 1), .45 * sin(p * .5) * k));
  }
}
