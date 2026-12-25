// The rail and everybody hanging from it, the drivers on their posts in the yard, and the bare crossbars.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rail, railPoints, RAIL, HOOKS, GAP, FREE, HIM, STANDS, POSTS, HANG, ROOM } from './layout.js';
import { dice } from './load.js';
import { ghostCloth } from './ghost.js';

const N = HOOKS + STANDS.length + POSTS.length, YARD = HOOKS + STANDS.length, BAR = HANG.bar - 2.9; // models hang from their hook: y = 0 is the hook, the bar is at BAR, they face +z
const NEAR = 5, W2 = 5.15, DRY = .0035, TIP = .24; // metres for the good models; (radians/s)^2 of a body on its hook; friction in the hook, so that it really comes to rest; how far apart two sleeves are
const UP = new T.Vector3(0, 1, 0), up = new T.Vector3(), turn = new T.Quaternion(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Everything soft is bent here. aw: how much of a point belongs to the hem, the head, the hat, the rag.
const BEND = /* glsl */`
attribute vec4 aw; attribute vec4 sway; attribute vec4 look; attribute vec2 neck; uniform vec2 wind;
void bend(inout vec3 p, inout vec3 n) {
  if (aw.y > 0.) {
    vec3 c = vec3(0., ${(BAR + .12).toFixed(3)}, -.01); float a = look.x * aw.z, s = sin(a), k = cos(a); vec3 h = vec3(0., ${(BAR + .42).toFixed(3)}, 0.); p -= h; p.yz = mat2(k, s, -s, k) * p.yz; n.yz = mat2(k, s, -s, k) * n.yz; a = look.y * aw.z; s = sin(a); k = cos(a); p.xy = mat2(k, s, -s, k) * p.xy; n.xy = mat2(k, s, -s, k) * n.xy; p += h;
    a = sway.z * aw.y; s = sin(a); k = cos(a); p -= c; p.xz = mat2(k, -s, s, k) * p.xz; n.xz = mat2(k, -s, s, k) * n.xz;
    a = neck.x * aw.y; s = sin(a); k = cos(a); p.yz = mat2(k, s, -s, k) * p.yz; n.yz = mat2(k, s, -s, k) * n.yz; a = neck.y * aw.y; s = sin(a); k = cos(a); p.xy = mat2(k, s, -s, k) * p.xy; n.xy = mat2(k, s, -s, k) * n.xy; p += c;
  }
  float h = aw.x * aw.x, r = wind.x * h * (sin(p.x * 9. + p.y * 5. + wind.y * 7. + look.w) + sin(p.z * 11. - p.y * 7. + wind.y * 9.7)) * .035;
  float t = look.z * h; p.xz += vec2(p.z, -p.x) * t; n.xz += vec2(n.z, -n.x) * t;
  vec2 o = sway.xy * h; p.xz += o + n.xz * r; p.y += dot(o, o) * .45; n.y -= dot(n.xz, sway.xy) * aw.x * 1.6;
  p.y += sway.w * clamp(-p.y, 0., 1.); if (aw.w > .5 && look.w < 0.) p = vec3(0., ${BAR.toFixed(3)}, 0.);
}`;
const bent = wind => s => {
  s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + BEND);
  s.vertexShader = s.vertexShader.startsWith('#define STANDARD')
    ? s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, crow = position; bend(crow, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = crow;')
    : s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position, crow = normal; bend(transformed, crow);'); // shadows
};

// Rags stay rags far away: a small picture of a torn edge would fade to nothing.
const RAGS = /* glsl */`
  vec4 crowColor = texture2D(map, vMapUv); vec2 crowStep = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv))) * vec2(textureSize(map, 0)); crowColor.a *= 1. + clamp(log2(max(crowStep.x, crowStep.y)), 0., 5.) * .22; diffuseColor *= crowColor;`, KEEP = RAGS + /* glsl */` if (vViewPosition.z < .34) discard; /* whoever walks into one of them does not look through its cloth */ vec4 crowMore = texture2D(aoMap, vAoMapUv); diffuseColor.rgb *= mix(.4, 1., crowMore.r) * (1. + crowMore.b * 2.4);`, SOFT = /* glsl */`
  #include <lights_physical_fragment>
  float crowDull = min(1., .1 + dot(diffuseColor.rgb, vec3(4.))); material.specularColor *= crowDull; material.specularColorBlended *= crowDull; // the night inside a hole does not shine`, STRAW = /* glsl */`
  #include <normal_fragment_maps>
  if (vMapUv.x > .9258 && vMapUv.y > .707) normal = normalize(normal + 1.6 * normalize(vViewPosition)); // straw has no back`;

export class Crows {
  static needs = { models: ['c-coat', 'c-driver'], tex: ['c-coat', 'c-coat_n', 'c-coat_r', 'c-driver', 'c-driver_n', 'c-driver_r', 'c-iron', 'c-iron_n', 'c-iron_r', 'c-wood', 'c-wood_n', 'c-wood_r'] };
  constructor(scene, assets) {
    const d = dice(41), F = n => new Float32Array(N * n);
    this.scene = scene; this.lent = new Set(); /* hooks somebody else hangs on, see at() */ this.offset = 0; this.wind = { value: new T.Vector2() }; this.blow = 0; this.step = 1 / 60; this.ran = 0; this.ray = new T.Vector3();
    // b: how far it leans (metres sideways per metre down), v: how fast, h and hv: the same for the hem, t tv: twist, e ev: twist of the hem, a: where the head points, want: where it should, nod and tilt: how far the neck hangs to the front and to the side
    Object.assign(this, { bx: F(1), bz: F(1), vx: F(1), vz: F(1), hx: F(1), hz: F(1), wx: F(1), wz: F(1), t: F(1), tv: F(1), e: F(1), ev: F(1), a: F(1), want: F(1), nod: F(1), tilt: F(1), held: F(1), px: F(1), py: F(1), pz: F(1), ux: F(1), uz: F(1), near: new Uint8Array(N), full: new Uint8Array(N) });
    this.look = Array.from({ length: N }, (_, i) => { const w = .84 + d() * .32, c = d(); return { yaw: (d() - .5) * (i < HOOKS ? .5 : .16), drop: (d() - .5) * .11, tint: [w * (1 + c * .06), w, w * (1.02 - c * .1)], kind: d() * 4 | 0, hat: [(d() - .3) * .16, (d() - .5) * .22], head: (d() - .5) * .5, seed: .1 + d() * 6, side: d() < .5 ? -1 : 1 }; });
    this.list = Array.from({ length: N }, (_, i) => {
      if (i < HOOKS) return { i, x: 0, y: 0, z: 0, yaw: 0, swing: 0, kind: i === HIM ? 'him' : FREE.has(i) ? 'free' : 'body', floor: true };
      if (i < YARD) { const [x, z, yaw] = STANDS[i - HOOKS]; return { i, x, y: 2.9, z, yaw, swing: 0, kind: 'stand', floor: true }; }
      const p = POSTS[i - YARD]; return { i, x: p.x, y: 2.9, z: p.z, yaw: p.yaw, swing: 0, kind: 'post', floor: false };
    });
    for (let i = 0; i < N; i++) { this.full[i] = i < HOOKS ? this.list[i].kind === 'body' : i >= YARD && !POSTS[i - YARD].empty; this.a[i] = this.want[i] = this.look[i].head; }
    this.make(assets); this.place(true); this.update(0, null);
  }
  make({ models, tex }) {
    const add = o => { this.scene.add(o); return o; }, m4 = new T.Matrix4(), v3 = (...a) => new T.Vector3(...a);
    const cloth = kind => {
      const map = tex['c-' + kind], normalMap = tex[`c-${kind}_n`], r = tex[`c-${kind}_r`]; for (const t of [map, normalMap, r]) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; }
      const m = new T.MeshStandardMaterial({ map, normalMap, roughnessMap: r, aoMap: r, alphaTest: .5, side: T.DoubleSide, normalScale: new T.Vector2(1.3, 1.3) }); m.onBeforeCompile = s => { bent(this.wind)(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', KEEP).replace('#include <lights_physical_fragment>', SOFT).replace('#include <normal_fragment_maps>', STRAW); }; m.customProgramCacheKey = () => 'crow';
      m.depth = new T.MeshDepthMaterial(); m.distance = new T.MeshDistanceMaterial(); m.depth.onBeforeCompile = m.distance.onBeforeCompile = bent(this.wind); return m;
    }, shape = (kind, name) => { // unpacks the small numbers of the file into plain ones
      const o = models['c-' + kind].scene.getObjectByName(name), g = new T.BufferGeometry(), a = o.geometry.attributes, plain = (t, n) => { const f = new Float32Array(t.count * n); for (let i = 0; i < t.count; i++) for (let k = 0; k < n; k++) f[i * n + k] = t.getComponent(i, k); return new T.BufferAttribute(f, n); };
      o.updateMatrix(); g.setIndex(o.geometry.index); g.setAttribute('position', plain(a.position, 3).applyMatrix4(o.matrix)); g.setAttribute('normal', plain(a.normal, 3)); g.setAttribute('uv', plain(a.uv, 2)); g.setAttribute('aw', plain(a.color, 4)); return g;
    };
    const coat = cloth('coat'); this.near3 = [0, 1, 2, 3].map(i => this.crowd(shape('coat', 'near' + i), coat, HOOKS)); this.far = [0, 1, 2, 3].map(i => this.crowd(shape('coat', 'far' + i), coat, HOOKS)); this.bare = this.crowd(shape('coat', 'bare'), coat, HOOKS); this.held2 = this.crowd(shape('coat', 'pole'), coat, STANDS.length);
    const work = cloth('driver'); this.yard = [0, 1, 2].map(i => this.crowd(shape('driver', 'near' + i), work, 8)); this.yardFar = [0, 1, 2].map(i => this.crowd(shape('driver', 'far' + i), work, 8));
    const hard = (n, o) => { const map = tex['c-' + n], r = tex[`c-${n}_r`]; return new T.MeshStandardMaterial({ map, normalMap: tex[`c-${n}_n`], roughnessMap: r, aoMap: r, ...o }); }, iron = hard('iron', { color: 0x9a8a80, metalness: .35 }), wood = hard('wood', { color: 0x8d877c });
    // uv in metres, so that rust and grain keep their size on every piece
    const box = (w, h, d, x = 0, y = 0, z = 0, k = 2) => { const g = new T.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x * 1.7 + z, Y = p.getY(i) + y, Z = p.getZ(i) + x; Math.abs(n.getY(i)) > .5 ? u.setXY(i, X * k, Z * k) : Math.abs(n.getX(i)) > .5 ? u.setXY(i, Z * k, Y * k) : u.setXY(i, X * k, Y * k); } return g.translate(x, y, z); };
    const rod = (r, l, n = 8, open = false) => { const g = new T.CylinderGeometry(r, r, l, n, 1, open), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * r * 12, u.getY(i) * l * 2); return g; }, ring = (r, t, a = Math.PI * 2, n = 12) => new T.TorusGeometry(r, t, 4, n, a);
    // The beam: an I of iron swept along the rail, its lower flange .2 above the hooks.
    const P = railPoints().map(p => v3(...p)), n = P.length, I = [[-.05, .2], [.05, .2], [.05, .216], [.007, .222], [.007, .344], [.05, .35], [.05, .366], [-.05, .366], [-.05, .35], [-.007, .344], [-.007, .222], [-.05, .216]], pos = [], nor = [], uv = [], idx = []; let run = 0;
    const cut = P.map((p, i) => { const t = P[(i + 1) % n].clone().sub(P[(i + n - 1) % n]).normalize(), side = v3(-t.z, 0, t.x).normalize(); return { p, side, up: side.clone().cross(t).normalize() }; });
    for (let e = 0; e < I.length; e++) { const [ax, ay] = I[e], [bx, by] = I[(e + 1) % I.length], l = Math.hypot(bx - ax, by - ay); run = 0; for (let i = 0; i <= n; i++) { const c = cut[i % n]; if (i) run += P[i % n].distanceTo(P[i - 1]); for (const [x, y, w] of [[ax, ay, 0], [bx, by, l]]) { pos.push(...c.p.clone().addScaledVector(c.side, x).addScaledVector(c.up, y)); nor.push(...c.side.clone().multiplyScalar((by - ay) / l).addScaledVector(c.up, -(bx - ax) / l)); uv.push(run * 1.6, w * 3 + e * .13); } if (i < n) { const k = pos.length / 3 - 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
    const beam = new T.BufferGeometry(); beam.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); beam.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); beam.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); beam.setIndex(idx);
    const up = []; for (let s = 1.1; s < RAIL - 1; s += 2.62) { const p = rail(s), h = ROOM.hall.h - p.y - .36; up.push(mergeGeometries([box(.034, h, .012, 0, h / 2 + .36, .028), box(.034, h, .012, 0, h / 2 + .36, -.028), box(.15, .035, .13, 0, .382, 0), box(.05, .05, .09, 0, .42, 0), box(.2, .02, .2, 0, h + .35, 0)]).applyMatrix4(m4.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z))); }
    const rails = add(new T.Mesh(mergeGeometries([beam, ...up]), iron)); iron.side = T.DoubleSide; rails.castShadow = rails.receiveShadow = true;
    const wheel = (x, z) => rod(.032, .022, 7, true).rotateX(Math.PI / 2).translate(x, .25, z), hook = [box(.17, .15, .008, 0, .215, .068), box(.17, .15, .008, 0, .215, -.068), wheel(-.045, .045), wheel(.045, .045), wheel(-.045, -.045), wheel(.045, -.045), rod(.009, .17, 4).rotateX(Math.PI / 2).translate(0, .155, 0), box(.035, .05, .035, 0, .135, 0), ring(.02, .007, Math.PI * 2, 7).rotateY(Math.PI / 2).translate(0, .098, 0), ring(.032, .0085, Math.PI * 1.45, 9).rotateZ(Math.PI * .75).translate(0, .032, 0), rod(.0085, .03, 4).translate(0, .075, 0)];
    this.hooks = add(new T.InstancedMesh(mergeGeometries(hook), iron, HOOKS)); this.hooks.frustumCulled = false; this.hooks.receiveShadow = true; // 88 of them, too small for a shadow worth drawing them twice
    this.hooks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // Posts in the yard, stands in the hall. The grain of the picture lies across, a post wants it along.
    const grain = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); return g; };
    const post = this.post = add(new T.InstancedMesh(grain(mergeGeometries([box(.115, 2.36, .1, 0, 1.13, -.085, 1.1), rod(.034, 1.66).rotateZ(Math.PI / 2).translate(0, HANG.bar, 0)])), wood, POSTS.length + 1)), foot = [0, 1, 2].map(i => rod(.017, .62, 6).rotateZ(1.18).translate(-.27, .13, 0).rotateY(i * Math.PI * 2 / 3 + .5)), stand = add(new T.InstancedMesh(mergeGeometries([rod(.02, HANG.bar - .03).translate(0, HANG.bar / 2, 0), ...foot, rod(.03, .09).translate(0, .24, 0), rod(.034, .09).rotateZ(Math.PI / 2).translate(0, HANG.bar, 0), rod(.028, .12).translate(0, HANG.bar - .07, 0)]), iron, STANDS.length)), e = new T.Euler(), d = dice(5), one = v3(1, 1, 1), q = new T.Quaternion();
    POSTS.forEach((p, i) => post.setMatrixAt(i, m4.compose(v3(p.x, 0, p.z), q.setFromEuler(e.set((d() - .5) * .05, p.yaw, (d() - .5) * .06, 'YXZ')), one))); post.setMatrixAt(POSTS.length, m4.makeScale(0, 0, 0)); /* one more hole, for the night after */ STANDS.forEach(([x, z, yaw], i) => stand.setMatrixAt(i, m4.makeRotationY(yaw).setPosition(x, 0, z))); for (const o of [post, stand]) { o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); }
  }
  crowd(geo, mat, max) {
    const m = new T.InstancedMesh(geo.clone(), mat, max), a = n => new T.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(T.DynamicDrawUsage);
    m.instanceColor = a(3); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.geometry.setAttribute('sway', m.sway = a(4)); m.geometry.setAttribute('look', m.look = a(4)); m.geometry.setAttribute('neck', m.neck = a(2)); m.geometry.setAttribute('haste', m.haste = a(3)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0;
    if (mat.depth) { m.customDepthMaterial = mat.depth; m.customDistanceMaterial = mat.distance; } this.scene.add(m); return m;
  }

  /** Seen by him: black, and bright where they swing. */
  ghost(on) { this.eerie = on; this.pale ??= new Map(); for (const m of this.crowds) { m.real ??= m.material; if (!this.pale.has(m.real)) this.pale.set(m.real, ghostCloth(m.real, bent(this.wind), RAGS)); m.material = on ? this.pale.get(m.real) : m.real; } }

  // ---- Where everybody is ---------------------------------------------------------------------------------------------
  /** Hooks along the rail. still: put there, not carried there, so nobody starts to swing. */
  place(still) {
    for (let i = 0; i < HOOKS; i++) {
      const p = rail(i * GAP + this.offset), l = this.list[i], ux = still ? 0 : (p.x - this.px[i]) / this.step, uz = still ? 0 : (p.z - this.pz[i]) / this.step;
      if (!still) { const k = .52; this.vx[i] -= clamp(ux - this.ux[i], -1, 1) * k; this.vz[i] -= clamp(uz - this.uz[i], -1, 1) * k; } // the hook goes, the weight stays
      this.ux[i] = ux; this.uz[i] = uz; this.px[i] = l.x = p.x; this.py[i] = l.y = p.y; this.pz[i] = l.z = p.z; l.yaw = p.yaw; l.floor = p.y < 3.02;
    }
  }
  run(metres) { this.offset = (this.offset + metres) % RAIL; if (Math.abs(metres) > .5) { this.place(true); this.ran = 0; } else this.ran += metres; this.moved = true; }
  push(n, vx, vz) { if (n < 0 || n >= N || this.list[n].kind === 'stand') return; const k = n >= YARD ? .12 : .55; this.vx[n] += vx * k; this.vz[n] += vz * k; this.tv[n] += (vx * Math.cos(this.list[n].yaw) - vz * Math.sin(this.list[n].yaw) + (vx + vz) * .5) * .5 * this.look[n].side * k; }
  settle(n, k) { if (n >= 0 && n < N) this.held[n] = k; }
  /** Puts o where hook n is, and it swings like everybody. */
  at(n, o) { const l = this.list[n]; o.position.set(l.x, l.y, l.z); o.quaternion.setFromUnitVectors(UP, up.set(-this.bx[n], 1, -this.bz[n]).normalize()).multiply(turn.setFromAxisAngle(UP, l.yaw + this.look[n].yaw + this.t[n])); }
  gust(k) { this.blow = clamp(k, 0, 1); }
  him(on) { this.list[HIM].kind = on ? 'him' : 'free'; this.full[HIM] = 0; }
  body(n, on) { const l = this.list[n]; if (n >= YARD) this.full[n] = on ? 1 : 0; else if (n < HOOKS) { l.kind = on ? 'body' : 'free'; this.full[n] = on ? 1 : 0; } }
  /** yaw: the way in the world the face should point, null for back to rest. It only moves while nobody looks. */
  turn(n, yaw) { this.want[n] = yaw === null ? this.look[n].head : clamp(wrap(yaw - this.list[n].yaw - this.look[n].yaw), -1.9, 1.9); }
  /** By somebody's hands, and whoever looks sees it. */
  crook(n, nod, tilt, yaw = this.look[n].head) { this.nod[n] = nod; this.tilt[n] = tilt; this.a[n] = this.want[n] = yaw; }
  free(x, z, reach, ok = null) {
    let best = null; for (const l of this.list) { if (!(l.kind === 'free' || l.kind === 'stand') || !l.floor || ok && !ok(l)) continue; const d = Math.hypot(l.x - x, l.z - z); if (d <= reach && (!best || d < best.d)) best = { n: l.i, x: l.x, z: l.z, yaw: l.yaw, d, stand: l.kind === 'stand' }; }
    return best;
  }
  brush(x, z, r, vx, vz) {
    let hit = -1, most = 0; const speed = Math.hypot(vx, vz);
    for (let i = 0; i < N; i++) {
      if (!this.full[i] && !(i < HOOKS && this.list[i].kind === 'free')) continue; const l = this.list[i]; if (i < HOOKS && !l.floor) continue;
      const low = i < HOOKS ? 1.75 : 0, cx = l.x + this.bx[i] * low, cz = l.z + this.bz[i] * low; let dx = cx - x, dz = cz - z; if (dx * dx + dz * dz > 2.2) continue;
      const yaw = l.yaw + this.look[i].yaw + this.t[i], ax = Math.cos(yaw), az = -Math.sin(yaw), u = clamp(-(dx * ax + dz * az), -.42, .42); dx += ax * u; dz += az * u; // nearest point of the shoulders
      const d = Math.hypot(dx, dz) || 1e-4, deep = r + (this.full[i] ? .2 : .04) - d; if (deep <= 0) continue; const nx = dx / d, nz = dz / d, g = this.full[i] ? 1 : .25, stiff = i < HOOKS ? 1 : .06;
      const come = (vx - this.vx[i] * 1.75) * nx + (vz - this.vz[i] * 1.75) * nz, j = (Math.max(0, come) * .11 + deep * 14 * this.step) * g * stiff;
      this.vx[i] += nx * j; this.vz[i] += nz * j; this.tv[i] += u * (nx * -az + nz * ax) * -j * 1.8 + (vx * ax + vz * az) * .02 * stiff * Math.sign(nx * az - nz * ax || 1);
      const f = deep * (.3 + speed); if (f > most) { most = f; hit = i; }
    }
    return hit;
  }

  // ---- Once a frame -----------------------------------------------------------------------------------------------------
  move(dt) {
    const w = this.blow, c = this.wind.value.y, { bx, bz, vx, vz, hx, hz, wx, wz, t, tv, e, ev, held } = this;
    for (let i = 0; i < N; i++) {
      if (i >= HOOKS && i < YARD) continue; const post = i >= YARD, k = post ? 60 : W2, x = this.list[i].x, z = this.list[i].z, damp = Math.exp(-(post ? 3 : (this.full[i] ? .2 : .32) + w * .5) * dt - held[i] * 9 * dt), still = post ? .02 : DRY * 4;
      const h = 1 + held[i] * 3; let fx = -k * h * bx[i], fz = -k * h * bz[i], ft = -(post ? 40 : 1.7) * h * t[i];
      if (w) { const g = .55 + .45 * Math.sin(c * 1.1 + z * .22 + x * .09) + .3 * Math.sin(c * 3.9 + x * .5 + this.look[i].seed), s = Math.sin(c * 1.9 + this.look[i].seed * 3); fz -= w * g * (post ? 3 : 1.15); fx += w * s * .5; ft += w * s * g * 1.4; }
      vx[i] = (vx[i] + fx * dt) * damp; vz[i] = (vz[i] + fz * dt) * damp; tv[i] = (tv[i] + ft * dt) * Math.exp(-(post ? 4 : .45) * dt - held[i] * 5 * dt);
      const v = Math.hypot(vx[i], vz[i]), dry = still * dt; if (!w) { if (v <= dry && Math.abs(k * Math.hypot(bx[i], bz[i])) < still) { vx[i] = vz[i] = 0; } else if (v > 0) { const q = Math.max(0, v - dry) / v; vx[i] *= q; vz[i] *= q; } const q = still * 1.6; if (Math.abs(tv[i]) <= q * dt && Math.abs(ft) < q) tv[i] = 0; else tv[i] -= Math.sign(tv[i]) * Math.min(Math.abs(tv[i]), q * dt); }
      bx[i] = clamp(bx[i] + vx[i] * dt, -.75, .75); bz[i] = clamp(bz[i] + vz[i] * dt, -.75, .75); t[i] = clamp(t[i] + tv[i] * dt, -2.4, 2.4);
      // the hem comes after
      const q = Math.exp(-2.6 * dt); wx[i] = (wx[i] + (bx[i] - hx[i]) * 21 * dt) * q; wz[i] = (wz[i] + (bz[i] - hz[i]) * 21 * dt) * q; ev[i] = (ev[i] + (t[i] - e[i]) * 24 * dt) * q; hx[i] += wx[i] * dt; hz[i] += wz[i] * dt; e[i] += ev[i] * dt;
    }
    for (let i = 0; i < HOOKS; i++) { // sleeve against sleeve
      const j = (i + 1) % HOOKS, a = this.list[i], b = this.list[j]; if (!this.full[i] || !this.full[j] || Math.abs(a.yaw - b.yaw) > .3) continue;
      const ax = Math.cos(a.yaw), az = -Math.sin(a.yaw), gap = TIP + ((bx[j] - bx[i]) * ax + (bz[j] - bz[i]) * az) * 1.15, v = (vx[j] - vx[i]) * ax + (vz[j] - vz[i]) * az; if (gap > 0 || v > 0) continue;
      const p = -v * .62; vx[i] -= ax * p; vz[i] -= az * p; vx[j] += ax * p; vz[j] += az * p; tv[i] += p * .8 * this.look[i].side; tv[j] -= p * .8 * this.look[j].side;
    }
  }
  update(dt, camera) {
    dt = Math.min(dt, .1); this.high = (this.high ?? 0) + ((this.list[HIM].kind === 'him' ? 1 : 0) - (this.high ?? 0)) * (1 - Math.exp(-7 * dt)); if (dt > 0) {
      this.step = dt; if (this.moved || this.ux[0] || this.uz[0]) { this.place(false); this.moved = false; }
      this.wind.value.x = this.blow; this.wind.value.y += dt * this.blow; const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) this.move(dt / n); this.held.fill(0);
    }
    const all = this.crowds ??= [...this.near3, ...this.far, this.bare, this.held2, ...this.yard, ...this.yardFar], cam = camera?.position, dir = this.ray; for (const m of all) m.count = 0; if (camera) camera.getWorldDirection(dir);
    const wide = camera ? Math.cos(Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + .12) : 1;
    for (let i = 0; i < N; i++) {
      const l = this.list[i], o = this.look[i]; l.swing = this.vx[i] || this.vz[i] ? Math.sqrt(this.bx[i] ** 2 + this.bz[i] ** 2 + (this.vx[i] ** 2 + this.vz[i] ** 2) / W2) : 0; let m, d = 99;
      if (cam) { const x = l.x - cam.x, z = l.z - cam.z; d = Math.hypot(x, z, (l.y - .95 - cam.y) * .5); if (this.a[i] !== this.want[i] && dt > 0) { const y = l.y - .9 - cam.y, r = Math.hypot(x, y, z), seen = (x * dir.x + y * dir.y + z * dir.z) / r > wide; if (!seen) this.a[i] += clamp(this.want[i] - this.a[i], -dt * .7, dt * .7); } }
      this.near[i] = d < NEAR + (this.near[i] ? .5 : 0) ? 1 : 0;
      if (this.full[i] && !this.lent.has(i)) m = i >= YARD ? this.near[i] ? this.yard[i % this.yard.length] : this.yardFar[i % this.yardFar.length] : this.near[i] ? this.near3[o.kind] : this.far[o.kind]; else if (i < YARD) m = i < HOOKS ? this.bare : this.held2; else continue;
      const n = m.count++, A = m.instanceMatrix.array, a = n * 16, full = this.full[i], yaw = l.yaw + (full || i < HOOKS ? o.yaw * (full ? 1 : .4) : 0) + this.t[i], s = Math.sin(yaw), c = Math.cos(yaw), bx = this.bx[i], bz = this.bz[i], q = 1 / Math.hypot(bx, 1, bz), ux = -bx * q, uy = q, uz = -bz * q;
      let dot = c * ux - s * uz, X = c - ux * dot, Y = -uy * dot, Z = -s - uz * dot; const r = 1 / Math.hypot(X, Y, Z); X *= r; Y *= r; Z *= r;
      A[a] = X; A[a + 1] = Y; A[a + 2] = Z; A[a + 3] = 0; const up = i === HIM ? 1 - .31 * this.high : 1; A[a + 4] = ux * up; A[a + 5] = uy * up; A[a + 6] = uz * up; A[a + 7] = 0; A[a + 8] = Y * uz - Z * uy; A[a + 9] = Z * ux - X * uz; A[a + 10] = X * uy - Y * ux; A[a + 11] = 0; A[a + 12] = l.x; A[a + 13] = l.y; A[a + 14] = l.z; A[a + 15] = 1;
      const S = m.sway.array, L = m.look.array, C = m.instanceColor.array, k = n * 4, hx = (this.hx[i] - bx) * 2.6, hz = (this.hz[i] - bz) * 2.6;
      S[k] = hx * c - hz * s; S[k + 1] = hx * s + hz * c; S[k + 2] = this.a[i]; S[k + 3] = i < HOOKS && full ? o.drop : 0; L[k] = o.hat[0]; L[k + 1] = o.hat[1]; L[k + 2] = (this.e[i] - this.t[i]) * 1.3; L[k + 3] = i === HIM && l.kind === 'him' ? -1 : o.seed; m.neck.array[n * 2] = this.nod[i]; m.neck.array[n * 2 + 1] = this.tilt[i]; C[n * 3] = o.tint[0]; C[n * 3 + 1] = o.tint[1]; C[n * 3 + 2] = o.tint[2];
      if (this.eerie) { const H = m.haste.array; H[n * 3] = Math.hypot(this.vx[i], this.vz[i]); H[n * 3 + 1] = Math.abs(this.tv[i]); H[n * 3 + 2] = Math.hypot(this.wx[i], this.wz[i]); }
    }
    for (const m of all) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.sway.needsUpdate = m.look.needsUpdate = m.neck.needsUpdate = m.haste.needsUpdate = true; }
    if (dt === 0 || this.moved !== undefined) this.trolleys();
  }
  trolleys() {
    const A = this.hooks.instanceMatrix.array; for (let i = 0; i < HOOKS; i++) {
      const s = i * GAP + this.offset, p = rail(s - .05), q = rail(s + .05), r = 1 / Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), X = (q.x - p.x) * r, Y = (q.y - p.y) * r, Z = (q.z - p.z) * r, h = 1 / Math.hypot(X, Z), a = i * 16, l = this.list[i];
      A[a] = X; A[a + 1] = Y; A[a + 2] = Z; A[a + 3] = 0; A[a + 4] = -Y * X * h; A[a + 5] = 1 / h; A[a + 6] = -Y * Z * h; A[a + 7] = 0; A[a + 8] = -Z * h; A[a + 9] = 0; A[a + 10] = X * h; A[a + 11] = 0; A[a + 12] = l.x; A[a + 13] = l.y; A[a + 14] = l.z; A[a + 15] = 1;
    }
    this.hooks.instanceMatrix.needsUpdate = true;
  }
}
